// preload.js
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

let webUtils = null;
try {
  ({ webUtils } = require('electron'));
} catch {}

contextBridge.exposeInMainWorld('zalo', {
  login: (cookie, imei, userAgent) =>
    ipcRenderer.invoke('login', { cookie, imei, userAgent }),
  loginQr: () => ipcRenderer.invoke('login-qr'),
  testProxy: (proxyConfig) => ipcRenderer.invoke('proxy:test', proxyConfig),
  setProxy: (proxyConfig) => ipcRenderer.invoke('proxy:set', proxyConfig),
  getProxy: () => ipcRenderer.invoke('proxy:get'),

  verifyLicense: (key, allowGrace) =>
    ipcRenderer.invoke('license:verify', { key, allowGrace }),
  getLicense: () => ipcRenderer.invoke('license:get'),
  clearLicense: () => ipcRenderer.invoke('license:clear'),

  onQrEvent: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('qr-event', handler);
    return () => ipcRenderer.removeListener('qr-event', handler);
  },

  logout: () => ipcRenderer.invoke('logout'),
  listAccounts: () => ipcRenderer.invoke('list-accounts'),
  loginAccount: (uid) => ipcRenderer.invoke('login-account', { uid }),
  deleteAccount: (uid) => ipcRenderer.invoke('delete-account', { uid }),
  getSavedCookie: () => ipcRenderer.invoke('get-saved-cookie'),

  scanMembers: (groupInput, filters = {}, source = 'web') =>
    ipcRenderer.invoke('scan-members', { groupInput, filters, source }),

  getMobileConfig: () => ipcRenderer.invoke('mobile:get-config'),
  saveMobileConfig: (config) => ipcRenderer.invoke('mobile:save-config', config),
  checkMobileBridge: () => ipcRenderer.invoke('mobile:bridge-status'),
  startMobileLogin: (phone, password) =>
    ipcRenderer.invoke('mobile:login-start', { phone, password }),
  answerMobileLogin: (value) =>
    ipcRenderer.invoke('mobile:login-answer', { value }),

  listSavedGroups: () => ipcRenderer.invoke('list-saved-groups'),
  loadSavedGroup: (groupId, storeKey, scanInput) =>
    ipcRenderer.invoke('load-saved-group', { groupId, storeKey, scanInput }),
  deleteSavedGroup: (groupId, storeKey) =>
    ipcRenderer.invoke('delete-saved-group', { groupId, storeKey }),

  pickFiles: () => ipcRenderer.invoke('pick-files'),
  getDroppedFilePath: (file) => webUtils?.getPathForFile?.(file) || file?.path || '',
  pasteClipboardImage: () => ipcRenderer.invoke('chat:paste-image'),
  cleanupChatTempFiles: (filePaths) =>
    ipcRenderer.invoke('chat:cleanup-temp-files', { filePaths }),
  openChatLink: (url) => ipcRenderer.invoke('chat:open-link', { url }),
  copyChatText: (text) => ipcRenderer.invoke('chat:copy-text', { text }),
  copyChatImage: (url) => ipcRenderer.invoke('chat:copy-image', { url }),
  saveChatImage: (url) => ipcRenderer.invoke('chat:save-image', { url }),

  reactChatMessage: (payload) => ipcRenderer.invoke('chat:react-message', payload),
  undoChatMessage: (payload) => ipcRenderer.invoke('chat:undo-message', payload),
  deleteChatMessage: (payload) => ipcRenderer.invoke('chat:delete-message', payload),

  sendMessages: (payload) => ipcRenderer.invoke('send-messages', payload),
  cancelSend: () => ipcRenderer.invoke('cancel-send'),
  listJoinedGroups: () => ipcRenderer.invoke('list-joined-groups'),
  getJoinGroupInfo: (link) => ipcRenderer.invoke('get-join-group-info', { link }),
  joinGroupByLink: (link) => ipcRenderer.invoke('join-group-by-link', { link }),
  startAutoGroupSend: (payload) => ipcRenderer.invoke('start-auto-group-send', payload),
  stopAutoGroupSend: () => ipcRenderer.invoke('stop-auto-group-send'),
  getAutoGroupSendState: () => ipcRenderer.invoke('get-auto-group-send-state'),

  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  getStats: () => ipcRenderer.invoke('get-stats'),
  resetStats: () => ipcRenderer.invoke('reset-stats'),

  getChatContacts: (force = false) =>
    ipcRenderer.invoke('chat:get-contacts', { force }),
  loadChatHistoryCache: () => ipcRenderer.invoke('chat:load-history-cache'),
  saveChatHistoryCache: (cache) =>
    ipcRenderer.invoke('chat:save-history-cache', { cache }),
  getChatMessages: (threadId, threadType, count = 40) =>
    ipcRenderer.invoke('chat:get-messages', { threadId, threadType, count }),
  syncChatHistory: (since = 0, maxPages = 50, resume = null) =>
    ipcRenderer.invoke('chat:sync-history', { since, maxPages, resume }),
  getChatGroupMembers: (groupId, force = false) =>
    ipcRenderer.invoke('chat:get-group-members', { groupId, force }),
  getChatUserProfile: (userId, groupId) =>
    ipcRenderer.invoke('chat:get-user-profile', { userId, groupId }),
  sendChatFriendRequest: (userId, message = '') =>
    ipcRenderer.invoke('chat:send-friend-request', { userId, message }),
  sendChatMessage: (payload) => ipcRenderer.invoke('chat:send-message', payload),
  searchChatStickers: (keyword) =>
    ipcRenderer.invoke('chat:search-stickers', { keyword }),
  getChatStickerDetail: (stickerId) =>
    ipcRenderer.invoke('chat:get-sticker-detail', { stickerId }),
  getChatStickerDetails: (stickerIds) =>
    ipcRenderer.invoke('chat:get-sticker-details', { stickerIds }),
  sendChatSticker: (payload) => ipcRenderer.invoke('chat:send-sticker', payload),
  sendChatCustomSticker: (payload) =>
    ipcRenderer.invoke('chat:send-custom-sticker', payload),
  startChatCall: (payload) => ipcRenderer.invoke('chat:start-call', payload),
  endChatCall: (reason = 'user') => ipcRenderer.invoke('chat:end-call', { reason }),
  getChatStatus: () => ipcRenderer.invoke('chat:get-status'),
  logChatError: (where, error) =>
    ipcRenderer.invoke('chat:log-error', { where, error: String(error || '') }),

  confirmDialog: (message, title) =>
    ipcRenderer.invoke('confirm-dialog', { message, title }),
  infoDialog: (message, title, type) =>
    ipcRenderer.invoke('info-dialog', { message, title, type }),

  onSendProgress: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('send-progress', handler);
    return () => ipcRenderer.removeListener('send-progress', handler);
  },
  onScanMembersProgress: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('scan-members-progress', handler);
    return () => ipcRenderer.removeListener('scan-members-progress', handler);
  },
  onMobileLoginEvent: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('mobile-login-event', handler);
    return () => ipcRenderer.removeListener('mobile-login-event', handler);
  },
  onAutoGroupSendProgress: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('auto-group-send-progress', handler);
    return () => ipcRenderer.removeListener('auto-group-send-progress', handler);
  },
  onChatMessage: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('chat-message', handler);
    return () => ipcRenderer.removeListener('chat-message', handler);
  },
  onChatHistory: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('chat-history-batch', handler);
    return () => ipcRenderer.removeListener('chat-history-batch', handler);
  },
  onChatHistorySync: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('chat-history-sync', handler);
    return () => ipcRenderer.removeListener('chat-history-sync', handler);
  },
  onChatGroupEvent: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('chat-group-event', handler);
    return () => ipcRenderer.removeListener('chat-group-event', handler);
  },
  onChatReaction: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('chat-reaction', handler);
    return () => ipcRenderer.removeListener('chat-reaction', handler);
  },
  onChatReactionBatch: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('chat-reaction-batch', handler);
    return () => ipcRenderer.removeListener('chat-reaction-batch', handler);
  },
  onChatMessageUndo: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('chat-message-undo', handler);
    return () => ipcRenderer.removeListener('chat-message-undo', handler);
  },
  onChatConnection: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('chat-connection', handler);
    return () => ipcRenderer.removeListener('chat-connection', handler);
  },

  uiReady: () => ipcRenderer.invoke('ui:ready'),
  getUpdateStatus: () => ipcRenderer.invoke('update:get'),
  checkUpdates: () => ipcRenderer.invoke('update:check'),
  applyUpdate: () => ipcRenderer.invoke('update:apply'),
  onUpdateStatus: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('update-status', handler);
    return () => ipcRenderer.removeListener('update-status', handler);
  },

  proxyList: () => ipcRenderer.invoke('proxy:list'),
  proxyAdd: (proxy) => ipcRenderer.invoke('proxy:add', proxy),
  proxyUpdate: (id, patch) => ipcRenderer.invoke('proxy:update', { id, patch }),
  proxyRemove: (id) => ipcRenderer.invoke('proxy:remove', { id }),
  proxyClearAll: () => ipcRenderer.invoke('proxy:clear-all'),
  proxySetRotation: (rotation) => ipcRenderer.invoke('proxy:set-rotation', rotation),
  proxySelect: (id) => ipcRenderer.invoke('proxy:select', { id }),
  proxySelectNone: () => ipcRenderer.invoke('proxy:select', { useNone: true }),
  proxyTestOne: (id) => ipcRenderer.invoke('proxy:test-one', { id }),
  proxyTestAll: () => ipcRenderer.invoke('proxy:test-all'),
  onProxyTestProgress: (callback) =>
    ipcRenderer.on('proxy-test-progress', (_event, payload) => callback(payload)),
});
