/* WebSocket mínimo (RFC 6455) só com módulos do próprio Node: dispensa "npm install". */
const crypto = require('crypto');
const MAX = 64 * 1024;

function frame(op, data) {
  const n = data.length;
  let h;
  if (n < 126) h = Buffer.from([0x80 | op, n]);
  else if (n < 65536) { h = Buffer.alloc(4); h[0] = 0x80 | op; h[1] = 126; h.writeUInt16BE(n, 2); }
  else { h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([h, data]);
}

module.exports = function attach(server, onOpen) {
  server.on('upgrade', (req, socket, head) => {
    const key = req.headers['sec-websocket-key'];
    let sameHost = true;
    if (req.headers.origin) { try { sameHost = new URL(req.headers.origin).host === req.headers.host; } catch { sameHost = false; } }
    if (!key || !sameHost) { socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'); return; }
    const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
    socket.setNoDelay(true);

    let buf = Buffer.alloc(0), parts = [], partsLen = 0, open = true, alive = true;
    const ws = {
      onmessage: null, onclose: null,
      send(obj) { if (open && socket.writable) socket.write(frame(1, Buffer.from(JSON.stringify(obj)))); },
      close() { if (open && socket.writable) socket.end(frame(8, Buffer.alloc(0))); done(); }
    };
    const beat = setInterval(() => {
      if (!alive) { socket.destroy(); return done(); }
      alive = false;
      if (socket.writable) socket.write(frame(9, Buffer.alloc(0)));
    }, 10000);
    function done() {
      if (!open) return;
      open = false; clearInterval(beat);
      if (ws.onclose) ws.onclose();
    }
    function read(chunk) {
      alive = true;
      buf = buf.length ? Buffer.concat([buf, chunk]) : chunk;
      while (open && buf.length >= 2) {
        const fin = buf[0] & 0x80, op = buf[0] & 15, masked = buf[1] & 0x80;
        let n = buf[1] & 127, p = 2;
        if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); p = 4; }
        else if (n === 127) { if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); p = 10; }
        if (!masked || n + partsLen > MAX) { socket.destroy(); return done(); }
        if (buf.length < p + 4 + n) return;
        const mask = buf.subarray(p, p + 4), data = Buffer.from(buf.subarray(p + 4, p + 4 + n));
        for (let i = 0; i < n; i++) data[i] ^= mask[i & 3];
        buf = buf.subarray(p + 4 + n);
        if (op === 8) return ws.close();
        if (op === 9) { socket.write(frame(10, data)); continue; }
        if (op === 10) continue;
        parts.push(data); partsLen += n;
        if (!fin) continue;
        const text = Buffer.concat(parts).toString('utf8');
        parts = []; partsLen = 0;
        let msg;
        try { msg = JSON.parse(text); } catch { continue; }
        if (msg && typeof msg === 'object' && ws.onmessage) ws.onmessage(msg);
      }
    }
    socket.on('data', read);
    socket.on('close', done);
    socket.on('end', done);
    socket.on('error', done);
    onOpen(ws);
    if (head && head.length) read(head);
  });
};
