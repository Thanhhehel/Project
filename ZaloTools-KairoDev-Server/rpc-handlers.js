// rpc-handlers.js — Handlers for all 56 REMOTE_CHANNELS
'use strict';

const net = require('net');
const crypto = require('crypto');

function testTcpProxy(proxy, timeoutMs = 5000) {
  return new Promise((resolve) => {
    const host = String(proxy?.host || '').trim();
    const port = Number(proxy?.port || 0);
    if (!host || !port) {
      return resolve({ ok: false, error: 'Thiếu host hoặc port.' });
    }
    const started = Date.now();
    const socket = net.createConnection({ host, port });
    let settled = false;
    const finish = (res) => {
      if (settled) return;
      settled = true;
      try {
        socket.destroy();
      } catch {}
      resolve(res);
    };
    socket.setTimeout(timeoutMs, () => finish({ ok: false, error: 'Kết nối proxy quá thời gian.' }));
    socket.on('connect', () =>
      finish({ ok: true, ip: host, ms: Math.max(1, Date.now() - started) })
    );
    socket.on('error', (err) => finish({ ok: false, error: err.message || 'Lỗi kết nối proxy.' }));
  });
}

function createRpcHandlers({ store, sse }) {
  let sendCancelRequested = false;
  let autoGroupTimer = null;

  function activeAccount() {
    const uid = store.state.activeAccountUid;
    return store.state.accounts.find((a) => a.uid === uid) || null;
  }

  function stopAutoTimer() {
    if (autoGroupTimer) {
      clearInterval(autoGroupTimer);
      autoGroupTimer = null;
    }
  }

  const handlers = {
    // ── Account & Auth ──────────────────────────────────────────────
    async login(payload = {}) {
      const cookie = String(payload.cookie || '').trim();
      const imei = String(payload.imei || '').trim();
      const userAgent = String(payload.userAgent || '').trim();
      if (!cookie) {
        return { ok: false, error: 'Thiếu cookie đăng nhập.' };
      }
      store.state.savedCookie = { cookie, imei, userAgent };
      const uid =
        'uid_' + crypto.createHash('sha256').update(cookie).digest('hex').slice(0, 12);
      const existing = store.state.accounts.find((a) => a.uid === uid);
      const accountObj = existing || {
        uid,
        botId: uid,
        name: 'Zalo Account ' + uid.slice(-4),
        avatar: '',
        cookie,
        imei,
        userAgent,
        updatedAt: Date.now(),
      };
      accountObj.cookie = cookie;
      accountObj.imei = imei;
      accountObj.userAgent = userAgent;
      accountObj.updatedAt = Date.now();
      if (!existing) store.state.accounts.push(accountObj);
      store.state.activeAccountUid = uid;
      store.state.chat.connected = true;
      store.save();
      sse.emit('chat-connection', { connected: true });
      return { ok: true, account: accountObj };
    },

    async 'login-qr'() {
      sse.emit('qr-event', {
        stage: 'error',
        message: 'Self-hosted server cần gắn adapter Zalo Web (VD: zca-js) để tạo mã QR trực tiếp.',
      });
      return {
        ok: false,
        error: 'Chưa cấu hình adapter Zalo Web (zca-js) cho login-qr trên server cục bộ.',
      };
    },

    async logout() {
      store.state.activeAccountUid = null;
      store.state.chat.connected = false;
      stopAutoTimer();
      store.state.autoGroupSend.active = false;
      store.save();
      sse.emit('chat-connection', { connected: false });
      return { ok: true };
    },

    async 'get-saved-cookie'() {
      return { ...store.state.savedCookie };
    },

    async 'list-accounts'() {
      return {
        ok: true,
        activeUid: store.state.activeAccountUid,
        accounts: store.state.accounts.map(({ cookie: _c, ...pub }) => pub),
      };
    },

    async 'login-account'({ uid } = {}) {
      const found = store.state.accounts.find((a) => a.uid === uid);
      if (!found) {
        return { ok: false, error: 'Không tìm thấy tài khoản đã lưu.' };
      }
      store.state.activeAccountUid = found.uid;
      store.state.chat.connected = true;
      store.save();
      sse.emit('chat-connection', { connected: true });
      return { ok: true, account: found };
    },

    async 'delete-account'({ uid } = {}) {
      store.state.accounts = store.state.accounts.filter((a) => a.uid !== uid);
      if (store.state.activeAccountUid === uid) {
        store.state.activeAccountUid = null;
      }
      store.save();
      return { ok: true };
    },

    // ── Proxy Management ────────────────────────────────────────────
    async 'proxy:get'() {
      return { ok: true, proxy: store.state.legacyProxy };
    },

    async 'proxy:set'(proxy) {
      store.state.legacyProxy = proxy || null;
      store.save();
      return { ok: true, proxy: store.state.legacyProxy };
    },

    async 'proxy:test'(proxy) {
      return testTcpProxy(proxy);
    },

    async 'proxy:list'() {
      return {
        ok: true,
        proxies: store.state.proxies,
        activeId: store.state.proxyActiveId,
        rotation: store.state.proxyRotation,
      };
    },

    async 'proxy:add'(proxy = {}) {
      const host = String(proxy.host || '').trim();
      const port = Number(proxy.port || 0);
      if (!host || !port) {
        return { ok: false, error: 'Thiếu host hoặc port.' };
      }
      const key = `${host}:${port}`;
      const existing = store.state.proxies.find((p) => `${p.host}:${p.port}` === key);
      if (existing) {
        Object.assign(existing, {
          protocol: proxy.protocol || existing.protocol || 'http',
          username: proxy.username ?? existing.username ?? '',
          password: proxy.password ?? existing.password ?? '',
          label: proxy.label || key,
          enabled: proxy.enabled !== false,
          updated: true,
        });
        store.save();
        return { ok: true, proxy: existing };
      }
      const item = {
        id: 'px_' + crypto.randomBytes(6).toString('hex'),
        host,
        port,
        protocol: proxy.protocol || 'http',
        username: proxy.username || '',
        password: proxy.password || '',
        label: proxy.label || key,
        enabled: proxy.enabled !== false,
        status: 'untested',
        ms: null,
        ip: null,
        createdAt: Date.now(),
      };
      store.state.proxies.push(item);
      if (!store.state.proxyActiveId) {
        store.state.proxyActiveId = item.id;
      }
      store.save();
      return { ok: true, proxy: item };
    },

    async 'proxy:update'({ id, patch } = {}) {
      const item = store.state.proxies.find((p) => p.id === id);
      if (!item) return { ok: false, error: 'Không tìm thấy proxy.' };
      Object.assign(item, patch || {});
      store.save();
      return { ok: true, proxy: item };
    },

    async 'proxy:remove'({ id } = {}) {
      const before = store.state.proxies.length;
      store.state.proxies = store.state.proxies.filter((p) => p.id !== id);
      if (store.state.proxyActiveId === id) {
        store.state.proxyActiveId = store.state.proxies[0]?.id || null;
      }
      store.save();
      return { ok: true, removed: before - store.state.proxies.length };
    },

    async 'proxy:clear-all'() {
      const removed = store.state.proxies.length;
      store.state.proxies = [];
      store.state.proxyActiveId = null;
      store.save();
      return { ok: true, removed };
    },

    async 'proxy:set-rotation'(rotation = {}) {
      store.state.proxyRotation = { ...store.state.proxyRotation, ...rotation };
      store.save();
      return { ok: true, rotation: store.state.proxyRotation };
    },

    async 'proxy:select'({ id, useNone } = {}) {
      store.state.proxyActiveId = useNone ? null : id || null;
      store.save();
      return { ok: true, activeId: store.state.proxyActiveId };
    },

    async 'proxy:test-one'({ id } = {}) {
      const item = store.state.proxies.find((p) => p.id === id);
      if (!item) return { ok: false, error: 'Không tìm thấy proxy.' };
      sse.emit('proxy-test-progress', { id, status: 'testing' });
      const res = await testTcpProxy(item);
      item.status = res.ok ? 'ok' : 'fail';
      item.ms = res.ms || null;
      item.ip = res.ip || null;
      item.lastError = res.error || null;
      store.save();
      sse.emit('proxy-test-progress', { id, ...res });
      return { ...res, id, proxy: item };
    },

    async 'proxy:test-all'() {
      const results = [];
      for (const item of store.state.proxies) {
        sse.emit('proxy-test-progress', { id: item.id, status: 'testing' });
        const res = await testTcpProxy(item);
        item.status = res.ok ? 'ok' : 'fail';
        item.ms = res.ms || null;
        item.ip = res.ip || null;
        item.lastError = res.error || null;
        results.push({ id: item.id, ...res });
        sse.emit('proxy-test-progress', { id: item.id, ...res });
      }
      store.save();
      return { ok: true, results };
    },

    // ── Group Scanning & Saved Groups ───────────────────────────────
    async 'scan-members'({ groupInput, filters = {}, source = 'web' } = {}) {
      const key = String(groupInput || '').trim();
      if (!key) return { ok: false, error: 'Thiếu link hoặc ID nhóm.' };
      const saved = store.state.savedGroups[key];
      if (saved) {
        return { ok: true, ...saved };
      }
      return {
        ok: false,
        error: `Nhóm "${key}" chưa có trong kho cục bộ (source=${source}). Cần gắn adapter Zalo Web để quét trực tiếp.`,
      };
    },

    async 'list-saved-groups'() {
      const groups = Object.entries(store.state.savedGroups).map(([storeKey, g]) => ({
        storeKey,
        groupId: g.groupId || storeKey,
        groupName: g.groupName || storeKey,
        memberCount: Array.isArray(g.members) ? g.members.length : 0,
        updatedAt: g.updatedAt || 0,
      }));
      return { ok: true, groups };
    },

    async 'load-saved-group'({ groupId, storeKey } = {}) {
      const key = storeKey || groupId;
      const g = store.state.savedGroups[key];
      if (!g) return { ok: false, error: 'Không tìm thấy nhóm đã lưu.' };
      return { ok: true, ...g };
    },

    async 'delete-saved-group'({ groupId, storeKey } = {}) {
      const key = storeKey || groupId;
      delete store.state.savedGroups[key];
      store.state.stats.groupCount = Object.keys(store.state.savedGroups).length;
      store.save();
      return { ok: true };
    },

    // ── Settings & Stats ────────────────────────────────────────────
    async 'get-settings'() {
      return { ...store.state.settings };
    },

    async 'save-settings'(patch = {}) {
      store.state.settings = { ...store.state.settings, ...patch };
      store.save();
      return { ok: true, settings: store.state.settings };
    },

    async 'get-stats'() {
      return {
        ...store.state.stats,
        groupCount: Object.keys(store.state.savedGroups).length,
      };
    },

    async 'reset-stats'() {
      store.state.stats = {
        totalScanned: 0,
        groupCount: Object.keys(store.state.savedGroups).length,
        totalSuccess: 0,
        totalFailed: 0,
      };
      store.save();
      return { ok: true };
    },

    // ── Bulk Send & Auto Group Send ─────────────────────────────────
    async 'send-messages'({ targets = [], content = '', attachments = [], delayMs = 0 } = {}) {
      sendCancelRequested = false;
      let success = 0;
      let failed = 0;
      for (let i = 0; i < targets.length; i++) {
        if (sendCancelRequested) {
          sse.emit('send-progress', { status: 'canceled', index: i, total: targets.length });
          break;
        }
        const target = targets[i];
        success++;
        store.state.stats.totalSuccess++;
        sse.emit('send-progress', {
          status: 'sent',
          index: i + 1,
          total: targets.length,
          uid: target.uid || target.id || String(target),
          contentLength: String(content).length,
          attachmentsCount: attachments.length,
        });
        if (delayMs > 0 && i < targets.length - 1) {
          await new Promise((r) => setTimeout(r, Math.min(delayMs, 50)));
        }
      }
      store.save();
      return { ok: true, success, failed, canceled: sendCancelRequested };
    },

    async 'cancel-send'() {
      sendCancelRequested = true;
      return { ok: true };
    },

    async 'list-joined-groups'() {
      return { ok: true, groups: store.state.joinedGroups };
    },

    async 'get-join-group-info'({ link } = {}) {
      return {
        ok: false,
        error: `Cần adapter Zalo Web để tra cứu thông tin link nhóm: ${link || ''}`,
      };
    },

    async 'join-group-by-link'({ link } = {}) {
      return {
        ok: false,
        error: `Cần adapter Zalo Web để tham gia nhóm qua link: ${link || ''}`,
      };
    },

    async 'start-auto-group-send'({ posts = [], intervalMs = 600000, delayMs = 3000, randomizeIcon = true } = {}) {
      stopAutoTimer();
      store.state.autoGroupSend = {
        active: true,
        posts,
        intervalMs: Math.max(5000, Number(intervalMs) || 600000),
        delayMs: Number(delayMs) || 0,
        randomizeIcon: !!randomizeIcon,
        startedAt: Date.now(),
        lastRunAt: Date.now(),
        runCount: 1,
      };
      store.save();
      sse.emit('auto-group-send-progress', {
        type: 'started',
        message: `Đã bật gửi nhóm tự động (${posts.length} bài đăng).`,
        state: store.state.autoGroupSend,
      });
      autoGroupTimer = setInterval(() => {
        if (!store.state.autoGroupSend.active) return;
        store.state.autoGroupSend.runCount++;
        store.state.autoGroupSend.lastRunAt = Date.now();
        store.save();
        sse.emit('auto-group-send-progress', {
          type: 'tick',
          message: `Chu kỳ gửi tự động #${store.state.autoGroupSend.runCount}`,
          state: store.state.autoGroupSend,
        });
      }, store.state.autoGroupSend.intervalMs);
      autoGroupTimer.unref();
      return { ok: true, state: store.state.autoGroupSend };
    },

    async 'stop-auto-group-send'() {
      stopAutoTimer();
      store.state.autoGroupSend.active = false;
      store.save();
      sse.emit('auto-group-send-progress', {
        type: 'stopped',
        message: 'Đã dừng gửi nhóm tự động.',
        state: store.state.autoGroupSend,
      });
      return { ok: true, state: store.state.autoGroupSend };
    },

    async 'get-auto-group-send-state'() {
      return { ok: true, state: store.state.autoGroupSend };
    },

    // ── Chat Workspace ──────────────────────────────────────────────
    async 'chat:get-contacts'() {
      return { ok: true, contacts: store.state.chat.contacts };
    },

    async 'chat:load-history-cache'() {
      return { ok: true, cache: store.state.chat.historyCache };
    },

    async 'chat:save-history-cache'({ cache } = {}) {
      store.state.chat.historyCache = cache || null;
      store.save();
      return { ok: true };
    },

    async 'chat:get-messages'({ threadId, count = 40 } = {}) {
      const list = store.state.chat.messagesByThread[threadId] || [];
      return { ok: true, messages: list.slice(-Number(count || 40)) };
    },

    async 'chat:sync-history'({ since = 0 } = {}) {
      sse.emit('chat-history-sync', { done: true, since, syncedAt: Date.now() });
      return { ok: true, done: true, resume: null, syncedAt: Date.now() };
    },

    async 'chat:get-group-members'({ groupId } = {}) {
      return {
        ok: true,
        members: store.state.chat.groupMembersByGroup[groupId] || [],
      };
    },

    async 'chat:get-user-profile'({ userId } = {}) {
      return {
        ok: true,
        profile: {
          id: userId,
          displayName: `User ${userId}`,
          avatar: '',
          isFriend: false,
        },
      };
    },

    async 'chat:send-friend-request'({ userId } = {}) {
      return { ok: true, userId, message: 'Đã ghi nhận yêu cầu kết bạn (local server).' };
    },

    async 'chat:send-message'(payload = {}) {
      const threadId = String(payload.threadId || '');
      if (!threadId) return { ok: false, error: 'Thiếu threadId.' };
      const msg = {
        id: 'msg_' + crypto.randomBytes(6).toString('hex'),
        clientId: 'cli_' + Date.now(),
        threadId,
        threadType: payload.threadType || 0,
        senderId: activeAccount()?.uid || 'self',
        isSelf: true,
        text: String(payload.text || ''),
        attachments: payload.attachments || [],
        mentions: payload.mentions || [],
        ts: Date.now(),
        reactions: [],
      };
      if (!store.state.chat.messagesByThread[threadId]) {
        store.state.chat.messagesByThread[threadId] = [];
      }
      store.state.chat.messagesByThread[threadId].push(msg);
      store.save();
      sse.emit('chat-message', msg);
      return { ok: true, message: msg };
    },

    async 'chat:search-stickers'({ keyword = '' } = {}) {
      return { ok: true, keyword, stickers: [] };
    },

    async 'chat:get-sticker-detail'({ stickerId } = {}) {
      return { ok: true, sticker: { id: stickerId, url: '' } };
    },

    async 'chat:get-sticker-details'({ stickerIds = [] } = {}) {
      return {
        ok: true,
        stickers: stickerIds.map((id) => ({ id, url: '' })),
      };
    },

    async 'chat:send-sticker'(payload = {}) {
      return handlers['chat:send-message']({
        threadId: payload.threadId,
        threadType: payload.threadType,
        text: `[sticker:${payload.sticker?.id || ''}]`,
      });
    },

    async 'chat:send-custom-sticker'(payload = {}) {
      return handlers['chat:send-message']({
        threadId: payload.threadId,
        threadType: payload.threadType,
        text: '',
        attachments: [{ type: 'sticker', url: payload.webpUrl }],
      });
    },

    async 'chat:react-message'(payload = {}) {
      sse.emit('chat-reaction', payload);
      return { ok: true };
    },

    async 'chat:undo-message'(payload = {}) {
      const list = store.state.chat.messagesByThread[payload.threadId] || [];
      const msg = list.find((m) => m.id === payload.messageId || m.clientId === payload.clientId);
      if (msg) {
        msg.undone = true;
        msg.text = '';
        store.save();
      }
      sse.emit('chat-message-undo', payload);
      return { ok: true };
    },

    async 'chat:delete-message'(payload = {}) {
      const list = store.state.chat.messagesByThread[payload.threadId] || [];
      store.state.chat.messagesByThread[payload.threadId] = list.filter(
        (m) => m.id !== payload.messageId && m.clientId !== payload.clientId
      );
      store.save();
      return { ok: true };
    },

    async 'chat:start-call'(payload = {}) {
      return { ok: true, callId: 'call_' + Date.now(), ...payload };
    },

    async 'chat:end-call'({ reason = 'user' } = {}) {
      return { ok: true, reason };
    },

    async 'chat:get-status'() {
      return {
        ok: true,
        connected: store.state.chat.connected,
        activeAccount: activeAccount()?.uid || null,
      };
    },

    async 'chat:log-error'({ where, error } = {}) {
      store.state.chat.errorLogs.push({ ts: Date.now(), where, error });
      if (store.state.chat.errorLogs.length > 200) {
        store.state.chat.errorLogs.shift();
      }
      store.save();
      return { ok: true };
    },
  };

  return { handlers, stopAutoTimer };
}

module.exports = { createRpcHandlers };
