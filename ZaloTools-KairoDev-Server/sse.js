// sse.js — Server-Sent Events (SSE) hub compatible with RemoteClient.connectEvents
'use strict';

class SseHub {
  constructor({ maxHistory = 200 } = {}) {
    this.clients = new Set(); // { res, token }
    this.nextId = 1;
    this.history = [];
    this.maxHistory = maxHistory;

    this.heartbeatTimer = setInterval(() => {
      for (const client of this.clients) {
        try {
          client.res.write(': ping\n\n');
        } catch {
          this.clients.delete(client);
        }
      }
    }, 20000);
    this.heartbeatTimer.unref();
  }

  addClient(res, token, lastEventId = 0) {
    res.writeHead(200, {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
    });
    res.write(': connected\n\n');

    const client = { res, token };
    this.clients.add(client);

    if (lastEventId > 0) {
      for (const ev of this.history) {
        if (ev.id > lastEventId && (!ev.token || ev.token === token)) {
          this._writeEvent(res, ev.id, ev.channel, ev.payload);
        }
      }
    }

    res.on('close', () => {
      this.clients.delete(client);
    });
  }

  emit(channel, payload, { token = null } = {}) {
    const id = this.nextId++;
    this.history.push({ id, channel, payload, token });
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }

    for (const client of this.clients) {
      if (token && client.token !== token) continue;
      try {
        this._writeEvent(client.res, id, channel, payload);
      } catch {
        this.clients.delete(client);
      }
    }
    return id;
  }

  _writeEvent(res, id, channel, payload) {
    const data = JSON.stringify({ channel, payload });
    res.write(`id: ${id}\ndata: ${data}\n\n`);
  }

  closeAll() {
    clearInterval(this.heartbeatTimer);
    for (const client of this.clients) {
      try {
        client.res.end();
      } catch {}
    }
    this.clients.clear();
  }
}

module.exports = { SseHub };
