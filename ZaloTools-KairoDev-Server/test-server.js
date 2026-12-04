// test-server.js — End-to-end verification of reconstructed server with reconstructed RemoteClient
'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');

const { createAppServer } = require('./server');
const { RemoteClient } = require('../ZaloTools-KairoDev-Source/remote-client');
const { REMOTE_CHANNELS } = require('../ZaloTools-KairoDev-Source/channels');

function httpGetJson(url) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () =>
          resolve({ status: res.statusCode, body: JSON.parse(Buffer.concat(chunks).toString('utf8')) })
        );
      })
      .on('error', reject);
  });
}

(async () => {
  const { server } = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`[test] Server started at ${baseUrl}`);

  const client = new RemoteClient({ serverUrl: baseUrl });
  const receivedEvents = [];
  client.on('event', (ch, payload) => receivedEvents.push({ ch, payload }));

  try {
    // 1. Health & public UI latest
    const health = await httpGetJson(`${baseUrl}/health`);
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.body.ok, true);

    const uiLatest = await httpGetJson(`${baseUrl}/api/ui/latest`);
    assert.strictEqual(uiLatest.status, 200);
    assert.ok('version' in uiLatest.body);

    // 2. Authenticate
    const authRes = await client.authenticate('LOCAL-DEV-KEY-2026', 'test-device-001');
    assert.strictEqual(authRes.ok, true);
    assert.ok(client.token.length > 10);

    // Give SSE a brief moment to connect
    await new Promise((r) => setTimeout(r, 150));

    // 3. RPC: settings, stats, proxy CRUD, chat message + SSE event
    const settings = await client.invoke('get-settings', []);
    assert.ok(settings && typeof settings.delayMs === 'number');

    const savedSettings = await client.invoke('save-settings', [{ theme: 'dark', delayMs: 2500 }]);
    assert.strictEqual(savedSettings.ok, true);
    assert.strictEqual(savedSettings.settings.theme, 'dark');

    const addedProxy = await client.invoke('proxy:add', [{ host: '127.0.0.1', port }]);
    assert.strictEqual(addedProxy.ok, true);
    const testedProxy = await client.invoke('proxy:test-one', [{ id: addedProxy.proxy.id }]);
    assert.strictEqual(testedProxy.ok, true);
    assert.ok(testedProxy.ms >= 1);

    // 4. File upload dedup via attachments in RPC
    const tmpFile = path.join(os.tmpdir(), `zalotools-test-${Date.now()}.txt`);
    fs.writeFileSync(tmpFile, 'hello-zalotools-upload-test', 'utf8');
    const sentMsg = await client.invoke('chat:send-message', [
      { threadId: 'thread-1', threadType: 0, text: 'hello', attachments: [{ path: tmpFile, name: 'test.txt' }] },
    ]);
    assert.strictEqual(sentMsg.ok, true);
    assert.ok(sentMsg.message.attachments[0].path.includes('uploads'));
    fs.rmSync(tmpFile, { force: true });

    // Wait briefly for SSE delivery
    await new Promise((r) => setTimeout(r, 150));
    assert.ok(
      receivedEvents.some((e) => e.ch === 'chat-message' && e.payload.threadId === 'thread-1'),
      'Expected chat-message SSE event'
    );

    // 5. Verify all 56 REMOTE_CHANNELS have handlers registered
    const { handlers } = require('./rpc-handlers').createRpcHandlers({
      store: { state: {} },
      sse: { emit() {} },
    });
    const missing = REMOTE_CHANNELS.filter((ch) => typeof handlers[ch] !== 'function');
    assert.deepStrictEqual(missing, [], `Missing handlers: ${missing.join(', ')}`);

    // 6. Logout
    await client.logout();
    assert.strictEqual(client.token, '');

    console.log(`[test] ALL PASS (56/56 REMOTE_CHANNELS registered, HTTP+RPC+Upload+SSE verified)`);
  } finally {
    client.stopEvents();
    server.close();
  }
})();
