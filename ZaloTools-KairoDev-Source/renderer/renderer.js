// renderer/renderer.js
let members = [];
let selected = new Set();
let attachments = [];
let filterText = '';
let memberRoleFilter = 'all';
let memberLockFilter = 'all';
let memberPage = 1;
let autoGroupPage = 1;
const LIST_PAGE_SIZE = 25;
let sending = false;
let account = {};
let currentGroupId = '';
let currentSavedKey = '';
let currentGroupUidMapping = null;
let settings = {
  theme: 'light',
  delayMs: 3000,
  randomizeIcon: true,
};
let proxyState = {
  proxies: [],
  rotation: {},
  activeId: null,
  rotateEveryMessages: 10,
};
let proxyTesting = new Map();
let proxyManagerStatus = '';
let autoGroups = [];
let selectedAutoGroupIds = new Set();
let autoGroupNames = {};
let autoGroupFilter = '';
let autoPosts = [
  {
    id: 'post-1',
    title: 'Bài đăng 1',
    content: '',
    attachments: [],
    groups: [],
  },
];
let currentAutoPostId = 'post-1';
let chatContacts = [];
let chatContactMap = new Map();
let chatMessages = new Map();
let chatActiveContact = null;
let chatFilter = 'all';
let chatSearch = '';
let chatAttachments = [];
let chatConnectionReady = false;
let chatLastSyncAt = 0;
let chatHistoryResume = null;
let chatHistorySyncing = false;
let chatHistorySyncTimer = null;
let chatDiskCacheSaveTimer = null;
let chatCacheHydrationPromise = Promise.resolve();
let chatGroupMembers = new Map();
let chatGroupMemberLoads = new Map();
let chatGroupRequests = new Map();
let chatMentionSelections = [];
let chatMentionContext = null;
let chatMentionActiveIndex = 0;
let chatNeedsBottom = new Set();
let chatDropHideTimer = null;
let chatReplyTarget = null;
let chatContextMessage = null;
let chatSelectionMode = false;
let chatSelectedMessages = new Set();
let chatStickerSearchTimer = null;
let chatStickerSearchRequest = 0;
let chatStickerCache = new Map();
let chatStickerLoads = new Map();
let chatStickerPending = new Map();
let chatStickerBatchTimer = null;
let chatCallTimer = null;
let chatCallStartedAt = 0;
let chatCallRequestToken = 0;
let chatCallEnding = false;
let chatUserProfile = null;
let chatUserProfileRequest = 0;
window.addEventListener('error', (ev) => {
  const loginErrorEl = document.getElementById('login-error');
  if (loginErrorEl) {
    loginErrorEl.textContent = 'Lỗi: ' + (ev.message || ev.error);
  }
});
window.addEventListener('unhandledrejection', (ev) => {
  const loginErrorEl = document.getElementById('login-error');
  if (loginErrorEl) {
    loginErrorEl.textContent = 'Lỗi: ' + (ev.reason?.message || ev.reason);
  }
});
if (!window.zalo) {
  document.addEventListener('DOMContentLoaded', () => {
    const loginErrorEl = document.getElementById('login-error');
    if (loginErrorEl) {
      loginErrorEl.textContent =
        'Lỗi nghiêm trọng: preload không nạp (window.zalo undefined). Bản đóng gói thiếu file.';
    }
  });
}
const $ = (id) => document.getElementById(id);
const ICN = {
  moon: '<svg class="ico" aria-hidden="true"><use href="#i-moon"></use></svg>',
  sun: '<svg class="ico" aria-hidden="true"><use href="#i-sun"></use></svg>',
  send: '<svg class="ico" aria-hidden="true"><use href="#i-send"></use></svg>',
  square: '<svg class="ico" aria-hidden="true"><use href="#i-square"></use></svg>',
  file: '<svg class="ico" aria-hidden="true"><use href="#i-file"></use></svg>',
  check: '<svg class="ico" aria-hidden="true"><use href="#i-check-circle"></use></svg>',
  x: '<svg class="ico" aria-hidden="true"><use href="#i-x-circle"></use></svg>',
};
const CHAT_REACTIONS = [
  {
    icon: '/-heart',
    emoji: '❤️',
    label: 'Yêu thích',
  },
  {
    icon: '/-strong',
    emoji: '👍',
    label: 'Thích',
  },
  {
    icon: ':>',
    emoji: '😂',
    label: 'Haha',
  },
  {
    icon: ':o',
    emoji: '😮',
    label: 'Wow',
  },
  {
    icon: ':-((',
    emoji: '😢',
    label: 'Buồn',
  },
  {
    icon: ':-h',
    emoji: '😡',
    label: 'Phẫn nộ',
  },
];
const CHAT_CUSTOM_STICKERS = [
  'https://f39-zfcloud.zdn.vn/f1b5ef58d6b976e72fa8/8207231670446916173?createby=HaHuyHoang_Bot.webp',
  'https://f39-zfcloud.zdn.vn/ab764d817dbfdde184ae/4106159129335951739?createby=NPH_Bot.webp',
  'https://f40-zfcloud.zdn.vn/b88bbb5381b221ec78a3/142171725256600001?createby=HaHuyHoang_Bot.webp',
  'https://f40-zfcloud.zdn.vn/d6dccd834e54ee0ab745/1766991801258927379?createby=NDQ_Bot.webp',
  'https://f41-zfcloud.zdn.vn/44ddffd34734e76abe25/7093402548305041681?createby=HaHuyHoang_Bot.webp',
  'https://f40-zfcloud.zdn.vn/28a3319c9f703f2e6661/96610170487640519?createby=HaHuyHoang_Bot.webp',
  'https://f38-zfcloud.zdn.vn/701696b8bbd41b8a42c5/456510219355936751?createby=HaHuyHoang_Bot.webp',
  'https://f39-zfcloud.zdn.vn/5fbf2e930d76ad28f467/854530751540408877?createby=HaHuyHoang_Bot.webp',
  'https://f39-zfcloud.zdn.vn/280bf99f6647c6199f56/418466785993844027?createby=HaHuyHoang_Bot.webp',
  'https://f39-zfcloud.zdn.vn/9ab0f65a999839c66089/5037140197439616083?createby=NDQ_Bot.webp',
  'https://f41-zfcloud.zdn.vn/381f9bac9741371f6e50/5034766591681264435?createby=HaHuyHoang_Bot.webp',
  'https://f40-zfcloud.zdn.vn/eeae4763da877ad92396/343557141076782127?createby=HaHuyHoang_Bot.webp',
];
const CHAT_EMOJI_SECTIONS = [
  {
    title: 'Gần đây',
    emojis: ['😝', '😂', '❤️', '👍', '😊', '🎉', '✨', '🙏'],
  },
  {
    title: 'Cảm xúc',
    emojis: [
      '😀',
      '😃',
      '😄',
      '😁',
      '😆',
      '😅',
      '😂',
      '🤣',
      '😊',
      '😇',
      '🙂',
      '🙃',
      '😉',
      '😌',
      '😍',
      '🥰',
      '😘',
      '😗',
      '😙',
      '😚',
      '😋',
      '😛',
      '😝',
      '😜',
      '🤪',
      '🤨',
      '🧐',
      '🤓',
      '😎',
      '🤩',
      '🥳',
      '😏',
      '😒',
      '😞',
      '😔',
      '😟',
      '😕',
      '🙁',
      '☹️',
      '😣',
      '😖',
      '😫',
      '😩',
      '🥺',
      '😢',
      '😭',
      '😤',
      '😠',
      '😡',
      '🤬',
      '🤯',
      '😳',
      '🥵',
      '🥶',
      '😱',
      '😨',
      '😰',
      '😥',
      '😓',
      '🤗',
      '🤔',
      '🤭',
      '🤫',
      '🤥',
      '😶',
      '😐',
      '😑',
      '😬',
      '🙄',
      '😯',
      '😦',
      '😧',
      '😮',
      '😲',
      '🥱',
      '😴',
      '🤤',
      '😪',
      '😵',
      '🤐',
    ],
  },
  {
    title: 'Cử chỉ',
    emojis: [
      '👍',
      '👎',
      '👌',
      '✌️',
      '🤞',
      '🤟',
      '🤘',
      '🤙',
      '👈',
      '👉',
      '👆',
      '👇',
      '☝️',
      '✋',
      '🤚',
      '🖐️',
      '🖖',
      '👋',
      '🤏',
      '💪',
      '🙏',
      '👏',
      '🙌',
      '🫶',
      '🤝',
      '💅',
      '👀',
      '💯',
      '🔥',
      '💖',
    ],
  },
];
function parseProxyString(arg) {
  const text = String(arg || '').trim();
  if (!text) {
    return null;
  }
  const val = text.match(/^([a-z][a-z\d+.-]*):\/\//i)?.[1]?.toLowerCase();
  if (val && val !== 'socks5' && val !== 'socks5h') {
    return null;
  }
  const val2 = (arg2) => {
    try {
      return decodeURIComponent(arg2 || '');
    } catch {
      return arg2 || '';
    }
  };
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : 'socks5://' + text);
    if (url.hostname && url.port) {
      return {
        host: url.hostname.replace(/^\[|\]$/g, ''),
        port: url.port,
        username: val2(url.username),
        password: val2(url.password),
      };
    }
  } catch {}
  const text2 = text.replace(/^(?:socks5h?|https?):\/\//i, '').replace(/\/+$/, '');
  let text3 = '';
  let text4 = '';
  let text5 = '';
  let text6 = '';
  if (text2.includes('@')) {
    const val3 = text2.lastIndexOf('@');
    const list = text2.slice(0, val3);
    const list2 = text2.slice(val3 + 1);
    const val4 = list.indexOf(':');
    text5 = val2(val4 >= 0 ? list.slice(0, val4) : list);
    text6 = val2(val4 >= 0 ? list.slice(val4 + 1) : '');
    const match = list2.match(/^\[?([^\]]+)\]?:([^:]+)$/);
    text3 = match?.[1] || '';
    text4 = match?.[2] || '';
  } else {
    const parts = text2.split(':');
    text3 = parts[0] || '';
    text4 = parts[1] || '';
    if (parts.length >= 4) {
      text5 = parts[2] || '';
      text6 = parts.slice(3).join(':');
    }
  }
  if (text3 || text4) {
    return {
      host: text3,
      port: text4,
      username: text5,
      password: text6,
    };
  } else {
    return null;
  }
}
function fillProxyFields(arg) {
  if (!arg) {
    return;
  }
  if (arg.host) {
    $('proxy-host').value = arg.host;
  }
  if (arg.port) {
    $('proxy-port').value = arg.port;
  }
  if (arg.username !== undefined) {
    $('proxy-user').value = arg.username || '';
  }
  if (arg.password !== undefined) {
    $('proxy-pass').value = arg.password || '';
  }
}
function collectProxy() {
  return {
    host: $('proxy-host').value.trim(),
    port: Number($('proxy-port').value) || 0,
    username: $('proxy-user').value.trim(),
    password: $('proxy-pass').value,
  };
}
function setProxyStatus(arg, arg2) {
  const proxyStatusEl = $('proxy-status');
  if (!proxyStatusEl) {
    return;
  }
  proxyStatusEl.textContent = arg || '';
  proxyStatusEl.className = 'proxy-status' + (arg2 ? ' ' + arg2 : '');
}
let proxyGateHasSaved = false;
function resetProxyTest() {
  const proxyContinueBtnEl = $('proxy-continue-btn');
  if (proxyContinueBtnEl) {
    proxyContinueBtnEl.disabled = !proxyGateHasSaved || !!$('proxy-host').value.trim();
  }
  setProxyStatus('');
}
async function refreshProxyGateSaved() {
  const proxyGateSavedEl = $('proxy-gate-saved');
  proxyGateHasSaved = false;
  try {
    const res = await window.zalo.proxyList();
    const length = (res?.proxies || []).filter((item) => item.enabled !== false).length;
    proxyGateHasSaved = length > 0;
    if (proxyGateSavedEl) {
      proxyGateSavedEl.textContent = length
        ? 'Đã có ' +
          length +
          ' proxy trong danh sách quản lý — có thể để trống, hệ thống tự chọn proxy.'
        : '';
      proxyGateSavedEl.classList.toggle('hidden', !length);
    }
  } catch {
    if (proxyGateSavedEl) {
      proxyGateSavedEl.classList.add('hidden');
    }
  }
  resetProxyTest();
}
function openLoginScreen() {
  $('proxy-gate').classList.add('hidden');
  $('login-screen').classList.remove('hidden');
}
async function testProxyNow() {
  const val = collectProxy();
  if (!val.host || !val.port) {
    setProxyStatus('Nhập host và port trước đã.', 'err');
    return;
  }
  const proxyTestBtnEl = $('proxy-test-btn');
  setBtnLoading(proxyTestBtnEl, true);
  proxyTestBtnEl.disabled = true;
  $('proxy-continue-btn').disabled = true;
  setProxyStatus('Đang kiểm tra proxy...', 'load');
  try {
    const res = await window.zalo.testProxy(val);
    if (res && res.ok) {
      setProxyStatus('Proxy hoạt động · IP: ' + (res.ip || '?') + ' · ' + res.ms + 'ms', 'ok');
      $('proxy-continue-btn').disabled = false;
    } else {
      setProxyStatus('Lỗi: ' + ((res && res.error) || 'proxy không hoạt động'), 'err');
      $('proxy-continue-btn').disabled = true;
    }
  } catch (val2) {
    setProxyStatus('Lỗi: ' + (val2?.message || val2), 'err');
  } finally {
    setBtnLoading(proxyTestBtnEl, false);
    proxyTestBtnEl.disabled = false;
  }
}
function bindProxyGate() {
  if (!$('proxy-continue-btn')) {
    return;
  }
  $('proxy-url').addEventListener('input', (ev) => {
    const val = parseProxyString(ev.target.value);
    if (val && (val.host || val.port)) {
      fillProxyFields(val);
    }
    resetProxyTest();
  });
  ['proxy-host', 'proxy-port', 'proxy-user', 'proxy-pass'].forEach((item) => {
    $(item).addEventListener('input', resetProxyTest);
  });
  $('proxy-test-btn').addEventListener('click', testProxyNow);
  $('proxy-continue-btn').addEventListener('click', async () => {
    const val = collectProxy();
    if (!val.host) {
      if (proxyGateHasSaved) {
        return openLoginScreen();
      }
      setProxyStatus('Bắt buộc nhập proxy SOCKS5 để tiếp tục.', 'err');
      return;
    }
    try {
      const res = await window.zalo.setProxy(val);
      if (res && res.ok === false) {
        setProxyStatus('Lỗi: ' + (res.error || 'proxy không hợp lệ'), 'err');
        return;
      }
    } catch (val2) {
      setProxyStatus('Lỗi: ' + (val2?.message || val2), 'err');
      return;
    }
    openLoginScreen();
  });
  const changeProxyBtnEl = $('change-proxy-btn');
  if (changeProxyBtnEl) {
    changeProxyBtnEl.addEventListener('click', () => {
      $('login-screen').classList.add('hidden');
      openProxyGate();
    });
  }
}
function setLicenseStatus(arg, arg2) {
  const licenseStatusEl = $('license-status');
  if (!licenseStatusEl) {
    return;
  }
  licenseStatusEl.textContent = arg || '';
  licenseStatusEl.className = 'proxy-status' + (arg2 ? ' ' + arg2 : '');
}
function openProxyGate() {
  const licenseGateEl = $('license-gate');
  if (licenseGateEl) {
    licenseGateEl.classList.add('hidden');
  }
  const proxyGateEl = $('proxy-gate');
  if (proxyGateEl) {
    proxyGateEl.classList.remove('hidden');
  }
  refreshProxyGateSaved();
}
async function activateLicense() {
  const text = $('license-input').value.trim();
  if (!text) {
    setLicenseStatus('Nhập key kích hoạt.', 'err');
    return;
  }
  const licenseActivateBtnEl = $('license-activate-btn');
  setBtnLoading(licenseActivateBtnEl, true);
  licenseActivateBtnEl.disabled = true;
  setLicenseStatus('Đang kích hoạt...', 'load');
  try {
    const res = await window.zalo.verifyLicense(text, false);
    if (res && res.ok) {
      setLicenseStatus('Kích hoạt thành công!', 'ok');
      setTimeout(openProxyGate, 400);
    } else {
      setLicenseStatus(res && res.message ? res.message : 'Key không hợp lệ.', 'err');
    }
  } catch (val) {
    setLicenseStatus('Lỗi: ' + (val?.message || val), 'err');
  } finally {
    setBtnLoading(licenseActivateBtnEl, false);
    licenseActivateBtnEl.disabled = false;
  }
}
function bindLicenseGate() {
  const licenseActivateBtnEl = $('license-activate-btn');
  if (!licenseActivateBtnEl) {
    return;
  }
  licenseActivateBtnEl.addEventListener('click', activateLicense);
  $('license-input').addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      activateLicense();
    }
  });
}
async function startGateFlow() {
  if (!$('license-gate')) {
    return;
  }
  let val = null;
  try {
    val = await window.zalo.getLicense();
  } catch (val2) {}
  if (val && val.key) {
    $('license-input').value = val.key;
    setLicenseStatus('Đang kiểm tra bản quyền...', 'load');
    try {
      const res = await window.zalo.verifyLicense(val.key, true);
      if (res && res.ok) {
        openProxyGate();
        return;
      }
      setLicenseStatus(
        res && res.message ? res.message : 'Key không còn hợp lệ, nhập key khác.',
        'err',
      );
    } catch (val2) {
      setLicenseStatus('Lỗi kiểm tra: ' + (val2?.message || val2), 'err');
    }
  } else {
    setLicenseStatus('');
  }
}
function setBtnLoading(arg, arg2) {
  if (arg2) {
    arg.classList.add('loading');
  } else {
    arg.classList.remove('loading');
  }
}
function esc(arg) {
  return String(arg).replace(
    /[&<>"]/g,
    (match) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
      })[match],
  );
}
function randomDelayText(arg) {
  const val = Math.max(0, Number(arg) || 0);
  if (!val) {
    return '0ms';
  }
  const val2 = Math.floor(val * 0.5);
  return val2 + '-' + val + 'ms';
}
function intervalText(arg) {
  const val = Math.max(0, Number(arg) || 0);
  if (!val) {
    return 'chưa đặt';
  }
  if (val % 3600000 === 0) {
    return val / 3600000 + ' giờ';
  }
  if (val % 60000 === 0) {
    return val / 60000 + ' phút';
  }
  return Math.round(val / 1000) + ' giây';
}
function formatNextRun(arg) {
  if (!arg) {
    return '';
  }
  return new Date(arg).toLocaleString('vi-VN', {
    hour12: false,
  });
}
function getSendStatus(arg) {
  return arg.sendStatus || 'pending';
}
function getStatusLabel(arg) {
  if (arg === 'sent') {
    return 'Đã gửi';
  }
  if (arg === 'failed') {
    return 'Lỗi';
  }
  return 'Chưa gửi';
}
function getWorkspaceStateKey(arg = account.botId) {
  return 'zalo-pr-current-workspace:' + String(arg || '');
}
function rememberCurrentWorkspace() {
  const str = String(account.botId || '');
  if (!str || (!currentSavedKey && !currentGroupId)) {
    return;
  }
  localStorage.setItem(
    getWorkspaceStateKey(str),
    JSON.stringify({
      storeKey: currentSavedKey || '',
      groupId: currentGroupId || '',
      savedAt: Date.now(),
    }),
  );
}
function shortAccountName(arg) {
  const text = String(arg || '').trim();
  if (text) {
    return text.slice(0, 2).toUpperCase();
  } else {
    return 'Z';
  }
}
function initials(arg) {
  const list = String(arg || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!list.length) {
    return 'Z';
  }
  const val = Array.from(list[0]);
  const val2 = Array.from(list.at(-1));
  const val3 = list.length === 1 ? val.slice(0, 2).join('') : '' + (val[0] || '') + (val2[0] || '');
  return val3.toLocaleUpperCase('vi-VN');
}
function fixUrl(arg) {
  const text = String(arg || '').trim();
  if (!text) {
    return '';
  }
  if (text.startsWith('//')) {
    return 'https:' + text;
  }
  if (text.startsWith('http://')) {
    return 'https://' + text.slice(7);
  }
  return text;
}
function notify(arg, arg2) {
  return window.zalo.infoDialog(arg, 'Thông báo', arg2);
}
async function confirmAsync(arg) {
  const res = await window.zalo.confirmDialog(arg, 'Xác nhận');
  return res.ok;
}
function applyTheme(arg) {
  settings.theme = arg === 'light' ? 'light' : 'dark';
  document.body.setAttribute('data-theme', settings.theme);
  $('theme-ico').innerHTML = settings.theme === 'light' ? ICN.sun : ICN.moon;
  document.querySelectorAll('.theme-opt').forEach((item) => {
    item.classList.toggle('active', item.dataset.theme === settings.theme);
  });
}
function switchTab(arg) {
  const set = new Set(['send', 'groups', 'dashboard', 'join', 'proxy', 'settings']);
  const val = set.has(arg) ? 'tools' : arg;
  document.querySelectorAll('.rail-btn[data-tab]').forEach((item) => {
    item.classList.toggle('active', item.dataset.tab === val);
  });
  document.querySelectorAll('.tab-page').forEach((item) => {
    item.classList.toggle('active', item.dataset.page === arg);
  });
  if (arg === 'dashboard') {
    refreshStats();
  }
  if (arg === 'proxy') {
    refreshProxyManager({
      silent: true,
    });
  }
  if (arg === 'chat' && chatActiveContact && chatNeedsBottom.has(chatActiveContact.id)) {
    chatNeedsBottom.delete(chatActiveContact.id);
    requestAnimationFrame(() => renderChatMessages(true));
  }
}
function proxyAddress(arg) {
  return (arg?.host || '?') + ':' + (arg?.port || '?');
}
function proxyStatusDetails(arg) {
  const entry = proxyTesting.get(arg.id);
  if (entry?.status === 'testing') {
    return {
      className: 'testing',
      text: 'Đang kiểm tra kết nối...',
    };
  }
  if (entry?.status === 'ok') {
    const list = [];
    if (entry.ip) {
      list.push('IP ' + entry.ip);
    }
    if (entry.ms) {
      list.push(entry.ms + 'ms');
    }
    return {
      className: 'ok',
      text: list.length ? 'Hoạt động · ' + list.join(' · ') : 'Hoạt động',
    };
  }
  if (entry?.status === 'fail') {
    return {
      className: 'fail',
      text: entry.error ? 'Lỗi: ' + entry.error : 'Kiểm tra thất bại',
    };
  }
  if (arg.status === 'ok') {
    const list = [];
    if (arg.publicIp) {
      list.push('IP ' + arg.publicIp);
    }
    if (arg.latencyMs) {
      list.push(arg.latencyMs + 'ms');
    }
    return {
      className: 'ok',
      text: list.length ? 'Hoạt động · ' + list.join(' · ') : 'Hoạt động',
    };
  }
  if (arg.status === 'fail') {
    return {
      className: 'fail',
      text: arg.lastError ? 'Lỗi: ' + arg.lastError : 'Kiểm tra thất bại',
    };
  }
  return {
    className: 'unknown',
    text: 'Chưa kiểm tra',
  };
}
function proxyUsageDetails(arg) {
  const list = [arg.username ? 'Có xác thực' : 'Không xác thực'];
  if (arg.useCount) {
    list.push('Đã dùng ' + arg.useCount + ' lần');
  }
  if (arg.failCount) {
    list.push('Lỗi liên tiếp ' + arg.failCount);
  }
  if (arg.lastCheckedAt) {
    try {
      list.push('Kiểm tra ' + new Date(arg.lastCheckedAt).toLocaleString('vi-VN'));
    } catch {}
  }
  return list.join(' · ');
}
function renderProxyManager() {
  const proxyListEl = $('proxy-list');
  if (!proxyListEl) {
    return;
  }
  const val = Array.isArray(proxyState.proxies) ? proxyState.proxies : [];
  const val2 = proxyState.rotation || {};
  const val3 = val.find((item) => item.id === proxyState.activeId) || null;
  const val4 = Math.max(1, Number(proxyState.rotateEveryMessages) || 10);
  $('proxy-count').textContent = String(val.length);
  $('proxy-rotate-every-messages').textContent = String(val4);
  $('proxy-auto-failover').checked = val2.autoRotateOnFail !== false;
  const proxyActiveSummaryEl = $('proxy-active-summary');
  if (val3) {
    proxyActiveSummaryEl.textContent =
      'Đang dùng: ' + (val3.label || proxyAddress(val3)) + ' (' + proxyAddress(val3) + ')';
    proxyActiveSummaryEl.classList.add('active');
  } else {
    proxyActiveSummaryEl.textContent = val.length
      ? 'Có ' +
        val.filter((item) => item.enabled).length +
        ' proxy bật · tự xoay sau mỗi ' +
        val4 +
        ' tin'
      : 'Chưa có proxy trong danh sách';
    proxyActiveSummaryEl.classList.remove('active');
  }
  const length = val.filter((item) => item.enabled).length;
  $('proxy-manager-status').textContent =
    proxyManagerStatus ||
    (val.length
      ? length +
        '/' +
        val.length +
        ' proxy đang bật · Tự xoay ngẫu nhiên sau mỗi ' +
        val4 +
        ' tin gửi thành công.'
      : 'Chưa có proxy. Dán danh sách ở phần phía trên để bắt đầu.');
  if (!val.length) {
    proxyListEl.innerHTML =
      '<div class="proxy-empty">Chưa có proxy nào. Bạn có thể dán nhiều proxy, mỗi proxy trên một dòng.</div>';
    return;
  }
  proxyListEl.innerHTML = val
    .map((item) => {
      const val5 = proxyStatusDetails(item);
      const val6 = item.id === proxyState.activeId;
      const val7 = val5.className === 'testing';
      const val8 = item.label || proxyAddress(item);
      return (
        '\n        <div class="proxy-row ' +
        (item.enabled ? '' : 'disabled') +
        ' ' +
        (val6 ? 'active' : '') +
        '" data-proxy-id="' +
        esc(item.id) +
        '">\n          <span class="proxy-status-dot ' +
        val5.className +
        '" title="' +
        esc(val5.text) +
        '"></span>\n          <div class="proxy-row-main">\n            <div class="proxy-row-title">\n              <code title="' +
        esc(proxyAddress(item)) +
        '">' +
        esc(val8) +
        '</code>\n              ' +
        (val6 ? '<span class="proxy-active-badge">Đang dùng</span>' : '') +
        '\n            </div>\n            <div class="proxy-row-meta">' +
        esc(proxyUsageDetails(item)) +
        '</div>\n            <div class="' +
        (val5.className === 'fail' ? 'proxy-row-error' : 'proxy-row-meta') +
        '">' +
        esc(val5.text) +
        '</div>\n          </div>\n          <label class="proxy-enabled-label" title="Bật/tắt proxy khỏi vòng xoay">\n            <input type="checkbox" data-proxy-enabled="' +
        esc(item.id) +
        '" ' +
        (item.enabled ? 'checked' : '') +
        ' /> Bật\n          </label>\n          <div class="proxy-row-actions">\n            <button class="btn btn-ghost" data-proxy-action="test" data-proxy-id="' +
        esc(item.id) +
        '" ' +
        (val7 ? 'disabled' : '') +
        '>\n              <svg class="ico" aria-hidden="true"><use href="#i-activity"></use></svg> ' +
        (val7 ? 'Đang test' : 'Kiểm tra') +
        '\n            </button>\n            <button class="btn btn-danger" data-proxy-action="remove" data-proxy-id="' +
        esc(item.id) +
        '">\n              <svg class="ico" aria-hidden="true"><use href="#i-trash"></use></svg> Xóa\n            </button>\n          </div>\n        </div>'
      );
    })
    .join('');
}
async function refreshProxyManager({ silent = false } = {}) {
  if (!$('proxy-list') || typeof window.zalo?.proxyList !== 'function') {
    return;
  }
  if (!silent) {
    proxyManagerStatus = 'Đang tải danh sách proxy...';
  }
  try {
    const res = await window.zalo.proxyList();
    if (!res?.ok) {
      throw new Error(res?.error || 'Không thể tải danh sách proxy.');
    }
    proxyState = {
      proxies: Array.isArray(res.proxies) ? res.proxies : [],
      rotation: res.rotation || {},
      activeId: res.activeId || null,
      rotateEveryMessages: res.rotateEveryMessages || 10,
    };
    if (!silent || !proxyManagerStatus) {
      proxyManagerStatus = '';
    }
  } catch (val) {
    proxyManagerStatus = 'Lỗi tải proxy: ' + (val?.message || val);
  }
  renderProxyManager();
}
function setProxyImportStatus(arg, arg2 = '') {
  const proxyImportStatusEl = $('proxy-import-status');
  if (!proxyImportStatusEl) {
    return;
  }
  proxyImportStatusEl.textContent = arg || '';
  proxyImportStatusEl.className = 'saved-hint' + (arg2 ? ' ' + arg2 : '');
}
async function importProxyList() {
  const proxyBulkInputEl = $('proxy-bulk-input');
  const list = proxyBulkInputEl.value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter((item) => item && !item.startsWith('#') && !item.startsWith('//'));
  if (!list.length) {
    setProxyImportStatus('Dán ít nhất một proxy.', 'err');
    return;
  }
  const list2 = list.map((item) => ({
    line: item,
    proxy: parseProxyString(item),
  }));
  const list3 = list2.filter(({ proxy: item }) => {
    const num4 = Number(item?.port);
    return !item?.host || !Number.isInteger(num4) || num4 < 1 || num4 > 65535;
  });
  const list4 = list2.filter(({ proxy: item }) => !list3.some((item2) => item2.proxy === item));
  const proxyImportBtnEl = $('proxy-import-btn');
  let num = 0;
  let num2 = 0;
  let num3 = 0;
  setBtnLoading(proxyImportBtnEl, true);
  proxyImportBtnEl.disabled = true;
  try {
    for (let i = 0; i < list4.length; i++) {
      const { proxy: val } = list4[i];
      setProxyImportStatus('Đang lưu ' + (i + 1) + '/' + list4.length + ' proxy...');
      const res = await window.zalo.proxyAdd({
        ...val,
        label: val.host + ':' + val.port,
      });
      if (res?.ok) {
        if (res.proxy?.updated) {
          num2++;
        } else {
          num++;
        }
      } else {
        num3++;
      }
    }
    proxyBulkInputEl.value = list3.map(({ line: item }) => item).join('\n');
    const list5 = [];
    if (num) {
      list5.push('đã thêm ' + num);
    }
    if (num2) {
      list5.push('cập nhật ' + num2 + ' proxy trùng');
    }
    if (list3.length) {
      list5.push(list3.length + ' dòng sai định dạng');
    }
    if (num3) {
      list5.push(num3 + ' dòng không lưu được');
    }
    setProxyImportStatus(
      list5.length ? list5.join(' · ') : 'Không có proxy hợp lệ.',
      list3.length || num3 ? 'err' : '',
    );
    proxyManagerStatus = '';
    await refreshProxyManager({
      silent: true,
    });
  } catch (val) {
    setProxyImportStatus('Lỗi lưu proxy: ' + (val?.message || val), 'err');
  } finally {
    setBtnLoading(proxyImportBtnEl, false);
    proxyImportBtnEl.disabled = false;
  }
}
async function saveProxyRotation() {
  const checked = $('proxy-auto-failover').checked;
  const proxySaveRotationBtnEl = $('proxy-save-rotation-btn');
  setBtnLoading(proxySaveRotationBtnEl, true);
  proxySaveRotationBtnEl.disabled = true;
  try {
    const res = await window.zalo.proxySetRotation({
      autoRotateOnFail: checked,
    });
    if (!res?.ok) {
      throw new Error(res?.error || 'Không thể lưu cấu hình xoay.');
    }
    proxyState.rotation = res.rotation || {
      ...proxyState.rotation,
      autoRotateOnFail: checked,
    };
    proxyManagerStatus = 'Đã lưu cài đặt tự đổi proxy khi lỗi mạng.';
    renderProxyManager();
  } catch (val) {
    proxyManagerStatus = 'Lỗi lưu cấu hình xoay: ' + (val?.message || val);
    renderProxyManager();
  } finally {
    setBtnLoading(proxySaveRotationBtnEl, false);
    proxySaveRotationBtnEl.disabled = false;
  }
}
async function testOneProxy(arg) {
  const found = proxyState.proxies.find((item) => item.id === arg);
  proxyTesting.set(arg, {
    status: 'testing',
  });
  proxyManagerStatus = 'Đang kiểm tra ' + (found?.label || proxyAddress(found)) + '...';
  renderProxyManager();
  try {
    const res = await window.zalo.proxyTestOne(arg);
    if (!res?.ok) {
      throw new Error(res?.error || 'Proxy không hoạt động.');
    }
    proxyManagerStatus =
      'Proxy ' +
      (found?.label || proxyAddress(found)) +
      ' hoạt động · IP ' +
      (res.ip || '?') +
      ' · ' +
      (res.ms || '?') +
      'ms';
  } catch (val) {
    proxyManagerStatus =
      'Proxy ' + (found?.label || proxyAddress(found)) + ' lỗi: ' + (val?.message || val);
  } finally {
    proxyTesting.delete(arg);
    await refreshProxyManager({
      silent: true,
    });
  }
}
async function testAllProxies() {
  if (!proxyState.proxies.length) {
    proxyManagerStatus = 'Chưa có proxy để kiểm tra.';
    renderProxyManager();
    return;
  }
  const proxyTestAllBtnEl = $('proxy-test-all-btn');
  proxyTesting = new Map(
    proxyState.proxies.map((item) => [
      item.id,
      {
        status: 'testing',
      },
    ]),
  );
  proxyManagerStatus = 'Đang kiểm tra ' + proxyState.proxies.length + ' proxy...';
  renderProxyManager();
  setBtnLoading(proxyTestAllBtnEl, true);
  proxyTestAllBtnEl.disabled = true;
  try {
    const res = await window.zalo.proxyTestAll();
    if (!res?.ok) {
      throw new Error(res?.error || 'Không thể kiểm tra danh sách proxy.');
    }
    const length = (res.results || []).filter((item) => item.ok).length;
    proxyManagerStatus =
      'Đã kiểm tra ' + (res.results?.length || 0) + ' proxy · ' + length + ' hoạt động.';
  } catch (val) {
    proxyManagerStatus = 'Lỗi kiểm tra proxy: ' + (val?.message || val);
  } finally {
    proxyTesting.clear();
    setBtnLoading(proxyTestAllBtnEl, false);
    proxyTestAllBtnEl.disabled = false;
    await refreshProxyManager({
      silent: true,
    });
  }
}
async function removeProxy(arg) {
  const found = proxyState.proxies.find((item) => item.id === arg);
  if (
    !(await confirmAsync('Xóa proxy ' + (found?.label || proxyAddress(found)) + ' khỏi danh sách?'))
  ) {
    return;
  }
  try {
    const res = await window.zalo.proxyRemove(arg);
    if (!res?.ok) {
      throw new Error(res?.error || 'Không thể xóa proxy.');
    }
    proxyManagerStatus = 'Đã xóa proxy.';
    await refreshProxyManager({
      silent: true,
    });
  } catch (val) {
    proxyManagerStatus = 'Lỗi xóa proxy: ' + (val?.message || val);
    renderProxyManager();
  }
}
async function clearAllProxies() {
  if (!proxyState.proxies.length) {
    return;
  }
  if (!(await confirmAsync('Xóa toàn bộ ' + proxyState.proxies.length + ' proxy đã lưu?'))) {
    return;
  }
  try {
    const res = await window.zalo.proxyClearAll();
    if (!res?.ok) {
      throw new Error(res?.error || 'Không thể xóa danh sách proxy.');
    }
    proxyManagerStatus = 'Đã xóa ' + (res.removed || 0) + ' proxy.';
    await refreshProxyManager({
      silent: true,
    });
  } catch (val) {
    proxyManagerStatus = 'Lỗi xóa danh sách proxy: ' + (val?.message || val);
    renderProxyManager();
  }
}
function bindProxyManager() {
  if (!$('proxy-list') || typeof window.zalo?.proxyList !== 'function') {
    return;
  }
  $('proxy-import-btn').addEventListener('click', importProxyList);
  $('proxy-save-rotation-btn').addEventListener('click', saveProxyRotation);
  $('proxy-refresh-btn').addEventListener('click', () => {
    proxyManagerStatus = '';
    refreshProxyManager();
  });
  $('proxy-test-all-btn').addEventListener('click', testAllProxies);
  $('proxy-clear-all-btn').addEventListener('click', clearAllProxies);
  $('proxy-list').addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-proxy-action]');
    if (!el) {
      return;
    }
    const { proxyAction: dataset, proxyId: dataset2 } = el.dataset;
    if (dataset === 'test') {
      testOneProxy(dataset2);
    }
    if (dataset === 'remove') {
      removeProxy(dataset2);
    }
  });
  $('proxy-list').addEventListener('change', async (ev) => {
    const el = ev.target.closest('[data-proxy-enabled]');
    if (!el) {
      return;
    }
    const proxyEnabled = el.dataset.proxyEnabled;
    try {
      const res = await window.zalo.proxyUpdate(proxyEnabled, {
        enabled: el.checked,
      });
      if (!res?.ok) {
        throw new Error(res?.error || 'Không thể cập nhật proxy.');
      }
      proxyManagerStatus = el.checked
        ? 'Đã bật proxy trong vòng xoay.'
        : 'Đã tắt proxy khỏi vòng xoay.';
      await refreshProxyManager({
        silent: true,
      });
    } catch (val) {
      proxyManagerStatus = 'Lỗi cập nhật proxy: ' + (val?.message || val);
      await refreshProxyManager({
        silent: true,
      });
    }
  });
  window.zalo.onProxyTestProgress((payload) => {
    if (!payload?.id) {
      return;
    }
    proxyTesting.set(payload.id, payload);
    proxyManagerStatus =
      'Đang kiểm tra ' +
      (payload.index || '?') +
      '/' +
      (payload.total || '?') +
      ': ' +
      (payload.label || 'proxy');
    renderProxyManager();
  });
  refreshProxyManager({
    silent: true,
  });
}
function chatCacheKey() {
  return 'zalo-chat-cache:' + String(account.botId || 'unknown');
}
function makeChatAvatar(arg, arg2 = 'friend') {
  const val = initials(arg || (arg2 === 'group' ? 'N' : 'Z'));
  const val2 = arg2 === 'group' ? '#0875e1' : '#0068ff';
  const val3 = arg2 === 'group' ? '#54a4ff' : '#55a7ff';
  const val4 =
    '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="' +
    val2 +
    '"/><stop offset="1" stop-color="' +
    val3 +
    '"/></linearGradient></defs><rect width="96" height="96" rx="48" fill="url(#g)"/><text x="48" y="58" text-anchor="middle" font-family="Arial,sans-serif" font-size="30" font-weight="700" fill="white">' +
    esc(val) +
    '</text></svg>';
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(val4);
}
function chatAvatar(arg) {
  return fixUrl(arg?.avatar) || makeChatAvatar(chatDisplayName(arg), arg?.type);
}
function chatDisplayName(arg) {
  return String(arg?.localName || arg?.name || arg?.id || 'Z').trim();
}
function normalizeChatHistoryResume(arg) {
  if (!arg || typeof arg !== 'object') {
    return null;
  }
  const val = Math.max(0, Number(arg.since) || 0);
  const val2 = (arg2) => ({
    cursor: arg2?.cursor ? String(arg2.cursor).slice(0, 200) : null,
    done: !!arg2?.done,
  });
  const obj = {
    since: val,
    checkpointAt: Math.max(0, Number(arg.checkpointAt) || 0),
    user: val2(arg.user),
    group: val2(arg.group),
  };
  if (obj.user.done && obj.group.done) {
    return null;
  } else {
    return obj;
  }
}
function loadChatCache() {
  chatMessages = new Map();
  chatLastSyncAt = 0;
  chatHistoryResume = null;
  try {
    const parsed = JSON.parse(localStorage.getItem(chatCacheKey()) || 'null');
    chatLastSyncAt = Math.max(0, Number(parsed?.lastSyncAt) || 0);
    chatHistoryResume = normalizeChatHistoryResume(parsed?.syncResume);
    if (Array.isArray(parsed?.contacts)) {
      chatContacts = parsed.contacts
        .filter((item) => item?.id)
        .map((item) => ({
          ...item,
          id: String(item.id),
          unread: 0,
        }));
      chatContactMap = new Map(chatContacts.map((item) => [item.id, item]));
      renderChatConversationList();
    }
    for (const item of parsed?.threads || []) {
      if (item?.id && Array.isArray(item.messages)) {
        chatMessages.set(String(item.id), item.messages.slice(-100));
      }
    }
    if (chatContacts.length) {
      renderChatConversationList();
    }
  } catch {}
  const str = String(account.botId || '');
  chatCacheHydrationPromise = (async () => {
    try {
      const res = await window.zalo.loadChatHistoryCache();
      if (!res?.ok || !res.cache || String(account.botId || '') !== str) {
        return;
      }
      const cache = res.cache;
      const map = new Map(
        (cache.contacts || [])
          .filter((item) => item?.id)
          .map((item) => [
            String(item.id),
            {
              ...item,
              id: String(item.id),
              unread: 0,
            },
          ]),
      );
      for (const item of chatContacts) {
        map.set(String(item.id), {
          ...map.get(String(item.id)),
          ...item,
        });
      }
      chatContacts = [...map.values()];
      chatContactMap = new Map(chatContacts.map((item) => [String(item.id), item]));
      for (const item of cache.threads || []) {
        if (!item?.id || !Array.isArray(item.messages)) {
          continue;
        }
        const val3 = chatMessages.get(String(item.id)) || [];
        const map2 = new Map();
        for (const item2 of [...item.messages, ...val3]) {
          const str2 = String(
            item2?.id || item2?.clientId || (item2?.timestamp || 0) + '-' + map2.size,
          );
          map2.set(str2, {
            ...map2.get(str2),
            ...item2,
          });
        }
        chatMessages.set(
          String(item.id),
          [...map2.values()].sort((a, b) => Number(a.timestamp) - Number(b.timestamp)).slice(-1000),
        );
      }
      const val = Math.max(0, Number(cache.lastSyncAt) || 0);
      const val2 = [chatHistoryResume, normalizeChatHistoryResume(cache.syncResume)]
        .filter((item) => item && item.since >= Math.max(chatLastSyncAt, val))
        .sort((a, b) => b.checkpointAt - a.checkpointAt);
      chatLastSyncAt = Math.max(chatLastSyncAt, val);
      chatHistoryResume = val2[0] || null;
      renderChatConversationList();
      if (chatActiveContact) {
        renderChatMessages();
      }
    } catch (val) {
      window.zalo.logChatError?.('load-disk-chat-cache', val?.message || String(val));
    }
  })();
}
function buildChatCachePayload(arg = 100, arg2 = 80) {
  const list = [...chatMessages.entries()]
    .map(([item, item2]) => ({
      id: item,
      messages: item2.slice(-arg),
    }))
    .filter((item) => item.messages.length)
    .sort((a, b) => (b.messages.at(-1)?.timestamp || 0) - (a.messages.at(-1)?.timestamp || 0))
    .slice(0, arg2);
  const list2 = chatContacts.slice(0, 1000).map((item) => ({
    id: item.id,
    type: item.type,
    name: item.name,
    avatar: item.avatar,
    online: item.online,
    memberCount: item.memberCount,
    pendingMemberIds: item.pendingMemberIds,
    pendingCount: item.pendingCount,
    localName: item.localName || '',
    pinned: !!item.pinned,
    lastActive: item.lastActive,
    lastMessage: item.lastMessage,
    lastMessageAt: item.lastMessageAt,
  }));
  return {
    threads: list,
    contacts: list2,
    lastSyncAt: chatLastSyncAt,
    syncResume: chatHistoryResume,
  };
}
function saveChatCache() {
  try {
    localStorage.setItem(chatCacheKey(), JSON.stringify(buildChatCachePayload(100, 80)));
  } catch {}
  clearTimeout(chatDiskCacheSaveTimer);
  const str = String(account.botId || '');
  chatDiskCacheSaveTimer = setTimeout(async () => {
    if (!str || String(account.botId || '') !== str) {
      return;
    }
    const res = await window.zalo.saveChatHistoryCache(buildChatCachePayload(1000, 200));
    if (!res?.ok) {
      window.zalo.logChatError?.('save-disk-chat-cache', res?.error || 'Unknown cache error');
    }
  }, 700);
}
function getChatHistoryCheckpoint() {
  if (chatHistoryResume) {
    return chatHistoryResume.since;
  }
  if (chatLastSyncAt) {
    return chatLastSyncAt;
  }
  let num = 0;
  for (const item of chatMessages.values()) {
    for (const item2 of item) {
      num = Math.max(num, Number(item2?.timestamp) || 0);
    }
  }
  return num;
}
function chatThreadMessages(arg) {
  const str = String(arg || '');
  if (!chatMessages.has(str)) {
    chatMessages.set(str, []);
  }
  return chatMessages.get(str);
}
function isChatWorkspaceVisible() {
  return (
    document.visibilityState !== 'hidden' &&
    !!document.querySelector('.tab-page[data-page="chat"].active')
  );
}
function appendChatMessage(arg, { persist = true, unread = true, render = true } = {}) {
  if (!arg?.threadId) {
    return;
  }
  const str = String(arg.threadId);
  const val = chatThreadMessages(str);
  const val2 = val.findIndex((item) => item.id === arg.id && item.id);
  if (val2 >= 0) {
    val[val2] = {
      ...val[val2],
      ...arg,
      media: arg.link ? null : arg.media || val[val2].media || null,
      sticker: arg.sticker || val[val2].sticker || null,
      link: arg.link || val[val2].link || '',
      linkTitle: arg.linkTitle || val[val2].linkTitle || '',
      linkDescription: arg.linkDescription || val[val2].linkDescription || '',
      linkThumb: arg.linkThumb || val[val2].linkThumb || '',
    };
    if (persist) {
      saveChatCache();
    }
    if (render && chatActiveContact?.id === str && isChatWorkspaceVisible()) {
      renderChatMessages();
    }
    return;
  }
  if (!String(arg.id || '').startsWith('local-') && arg.isSelf) {
    const val3 = val.findIndex(
      (item) =>
        String(item.id || '').startsWith('local-') &&
        item.text === arg.text &&
        (!arg.sticker ||
          Number(item.sticker?.id || 0) === Number(arg.sticker?.id || 0) ||
          String(item.sticker?.url || '') === String(arg.sticker?.url || '')) &&
        Math.abs(Number(item.timestamp) - Number(arg.timestamp)) < 15000,
    );
    if (val3 >= 0) {
      val.splice(val3, 1);
    }
  }
  val.push(arg);
  val.sort((a, b) => Number(a.timestamp) - Number(b.timestamp));
  if (val.length > 1000) {
    val.splice(0, val.length - 1000);
  }
  let entry = chatContactMap.get(str);
  if (!entry) {
    entry = {
      id: str,
      type: arg.threadType || 'friend',
      name: arg.senderName || 'Zalo ' + str,
      avatar: '',
      unread: 0,
    };
    chatContacts.push(entry);
    chatContactMap.set(str, entry);
  }
  entry.lastMessage =
    arg.text || (arg.sticker ? 'Sticker' : arg.media ? getChatMediaLabel(arg) : 'Tin nhắn mới');
  entry.lastMessageAt = Number(arg.timestamp) || Date.now();
  if (unread && !arg.isSelf && chatActiveContact?.id !== str) {
    entry.unread = (entry.unread || 0) + 1;
  }
  if (unread && (chatActiveContact?.id !== str || !isChatWorkspaceVisible())) {
    chatNeedsBottom.add(str);
  }
  if (persist) {
    saveChatCache();
  }
  if (render) {
    try {
      renderChatConversationList();
    } catch (val3) {
      window.zalo.logChatError?.('render-conversations', val3?.message || String(val3));
    }
    if (chatActiveContact?.id === str && isChatWorkspaceVisible()) {
      try {
        renderChatMessages();
      } catch (val3) {
        window.zalo.logChatError?.('render-messages', val3?.message || String(val3));
      }
    }
  }
}
function mergeChatMessages(arg, arg2) {
  for (const item of arg2 || []) {
    appendChatMessage(item, {
      persist: false,
      unread: false,
      render: false,
    });
  }
  saveChatCache();
  try {
    renderChatConversationList();
  } catch (val) {
    window.zalo.logChatError?.('render-merged-conversations', val?.message || String(val));
  }
  if (chatActiveContact?.id === String(arg)) {
    try {
      renderChatMessages();
    } catch (val) {
      window.zalo.logChatError?.('render-merged-messages', val?.message || String(val));
    }
  }
}
function appendChatHistoryBatch(arg) {
  const val = Array.isArray(arg?.messages) ? arg.messages : [];
  if (!val.length) {
    return;
  }
  for (const item of val) {
    appendChatMessage(item, {
      persist: false,
      unread: false,
      render: false,
    });
  }
  saveChatCache();
  try {
    renderChatConversationList();
  } catch (val2) {
    window.zalo.logChatError?.('render-history-conversations', val2?.message || String(val2));
  }
  if (chatActiveContact) {
    try {
      renderChatMessages();
    } catch (val2) {
      window.zalo.logChatError?.('render-history-messages', val2?.message || String(val2));
    }
  }
}
function chatLastMessage(arg) {
  return chatThreadMessages(arg.id).at(-1) || null;
}
function formatChatTime(arg) {
  const val = Number(arg) || 0;
  if (!val) {
    return '';
  }
  const date = new Date(val);
  const date2 = new Date();
  if (date.toDateString() === date2.toDateString()) {
    return date.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
  });
}
function renderChatConversationList() {
  const chatConversationListEl = $('chat-conversation-list');
  if (!chatConversationListEl) {
    return;
  }
  const scrollTop = chatConversationListEl.scrollTop;
  const text = chatSearch.trim().toLowerCase();
  const val = chatContacts
    .filter((item) => chatFilter === 'all' || item.type === chatFilter)
    .filter(
      (item) =>
        !text ||
        chatDisplayName(item).toLowerCase().includes(text) ||
        String(item.name || '')
          .toLowerCase()
          .includes(text) ||
        item.id.includes(text),
    )
    .sort((a, b) => {
      if (!!a.pinned !== !!b.pinned) {
        if (a.pinned) {
          return -1;
        } else {
          return 1;
        }
      }
      const val2 = chatLastMessage(a)?.timestamp || a.lastMessageAt || 0;
      const val3 = chatLastMessage(b)?.timestamp || b.lastMessageAt || 0;
      return val3 - val2 || chatDisplayName(a).localeCompare(chatDisplayName(b), 'vi');
    });
  if (!val.length) {
    chatConversationListEl.innerHTML =
      '<div class="chat-list-empty">Không tìm thấy bạn bè hoặc nhóm phù hợp.</div>';
    return;
  }
  chatConversationListEl.innerHTML = val
    .map((item) => {
      const val2 = chatLastMessage(item);
      const val3 =
        val2?.text ||
        (val2?.sticker
          ? 'Sticker'
          : val2?.media
            ? getChatMediaLabel(val2)
            : item.type === 'group' && item.pendingCount
              ? item.pendingCount + ' thành viên xin vào nhóm'
              : item.type === 'group'
                ? (item.memberCount || 0) + ' thành viên'
                : 'Bắt đầu trò chuyện');
      return (
        '<button class="chat-conversation ' +
        (chatActiveContact?.id === item.id ? 'active' : '') +
        '" data-chat-id="' +
        esc(item.id) +
        '">\n        <span class="chat-avatar-wrap">\n          <img class="chat-avatar chat-avatar-sm" src="' +
        esc(chatAvatar(item)) +
        '" alt="" referrerpolicy="no-referrer" />\n          ' +
        (item.online ? '<i class="online-dot"></i>' : '') +
        '\n        </span>\n        <span class="chat-conversation-body">\n          <span class="chat-conversation-top"><span class="chat-conversation-name">' +
        (item.pinned
          ? '<svg class="ico chat-pinned-indicator"><use href="#i-pin"></use></svg>'
          : '') +
        '<span>' +
        esc(chatDisplayName(item)) +
        '</span></span><span class="chat-conversation-time">' +
        formatChatTime(val2?.timestamp || item.lastMessageAt) +
        '</span></span>\n          <span class="chat-conversation-bottom"><span class="chat-conversation-preview">' +
        (val2?.isSelf ? 'Bạn: ' : '') +
        esc(val3) +
        '</span>' +
        (item.unread ? '<span class="chat-unread">' + Math.min(99, item.unread) + '</span>' : '') +
        '</span>\n        </span>\n      </button>'
      );
    })
    .join('');
  chatConversationListEl.querySelectorAll('[data-chat-id]').forEach((item) => {
    item.addEventListener('click', () => openChatContact(item.dataset.chatId));
  });
  requestAnimationFrame(() => {
    chatConversationListEl.scrollTop = Math.min(
      scrollTop,
      Math.max(0, chatConversationListEl.scrollHeight - chatConversationListEl.clientHeight),
    );
  });
}
function safeChatMediaUrl(arg) {
  const val = fixUrl(arg);
  if (/^(https:|blob:|data:(?:image|audio|video)\/)/i.test(val)) {
    return val;
  } else {
    return '';
  }
}
function getChatMediaKind(arg, arg2 = '') {
  const text = String(arg?.media?.kind || '').toLowerCase();
  if (['image', 'video', 'audio', 'file'].includes(text)) {
    return text;
  }
  const text2 = String(arg?.msgType || '').toLowerCase();
  const text3 = ((arg?.media?.name || '') + ' ' + arg2).toLowerCase();
  if (
    /voice|audio/.test(text2) ||
    /\.(?:aac|amr|flac|m4a|mp3|oga|ogg|opus|wav)(?:[?#\s]|$)/i.test(text3)
  ) {
    return 'audio';
  }
  if (
    text2.includes('video') ||
    /\.(?:3g2|3gp|avi|m4v|mkv|mov|mp4|mpeg|mpg|webm)(?:[?#\s]|$)/i.test(text3)
  ) {
    return 'video';
  }
  if (
    /photo|gif|image/.test(text2) ||
    /\.(?:avif|bmp|gif|jpe?g|png|webp)(?:[?#\s]|$)/i.test(text3) ||
    /^data:image\//i.test(arg2)
  ) {
    return 'image';
  }
  return 'file';
}
function getChatMediaLabel(arg) {
  const val = getChatMediaKind(arg, arg?.media?.url || arg?.media?.thumb || '');
  if (val === 'image') {
    return 'Ảnh';
  }
  if (val === 'video') {
    return 'Video';
  }
  if (val === 'audio') {
    return 'Tin nhắn thoại';
  }
  return arg?.media?.name || 'Tệp đính kèm';
}
function renderChatMedia(arg, arg2) {
  if (!arg?.media) {
    return '';
  }
  const val = getChatMediaKind(arg, arg2);
  const val2 = esc(
    arg.media.name ||
      (val === 'video' ? 'Video' : val === 'audio' ? 'Tin nhắn thoại' : 'Tệp đính kèm'),
  );
  if (val === 'image' && arg2) {
    return (
      '<div class="chat-message-media image"><img class="chat-message-image" data-chat-image="' +
      esc(arg2) +
      '" src="' +
      esc(arg2) +
      '" alt="Ảnh" referrerpolicy="no-referrer" /></div>'
    );
  }
  if (val === 'video' && arg2) {
    const val3 = safeChatMediaUrl(arg.media.thumb || '');
    return (
      '<div class="chat-message-media video"><video controls preload="metadata" playsinline src="' +
      esc(arg2) +
      '"' +
      (val3 ? ' poster="' + esc(val3) + '"' : '') +
      '></video></div>'
    );
  }
  if (val === 'audio' && arg2) {
    return (
      '<div class="chat-message-media audio"><span class="chat-message-audio-label">' +
      val2 +
      '</span><audio controls preload="metadata" src="' +
      esc(arg2) +
      '"></audio></div>'
    );
  }
  return '<div class="chat-message-media file">' + ICN.file + '<span>' + val2 + '</span></div>';
}
function safeChatLinkUrl(arg) {
  try {
    const url = new URL(String(arg || ''));
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      return url.toString();
    } else {
      return '';
    }
  } catch {
    return '';
  }
}
function renderChatTextWithLinks(arg) {
  const str = String(arg || '');
  const val = /https?:\/\/[^\s<>"']+/gi;
  let text = '';
  let num = 0;
  for (const item of str.matchAll(val)) {
    text += esc(str.slice(num, item.index));
    let val2 = item[0];
    let text2 = '';
    while (/[.,!?;:]$/.test(val2)) {
      text2 = val2.slice(-1) + text2;
      val2 = val2.slice(0, -1);
    }
    const val3 = safeChatLinkUrl(val2);
    text += val3
      ? '<button type="button" class="chat-inline-link" data-chat-link="' +
        esc(val3) +
        '">' +
        esc(val2) +
        '</button>' +
        esc(text2)
      : esc(item[0]);
    num = Number(item.index) + item[0].length;
  }
  return text + esc(str.slice(num));
}
async function openChatLink(arg) {
  const val = safeChatLinkUrl(arg);
  if (!val) {
    return;
  }
  const res = await window.zalo.openChatLink(val);
  if (!res?.ok) {
    const chatSendErrorEl = $('chat-send-error');
    chatSendErrorEl.textContent = res?.error || 'Không mở được liên kết.';
    chatSendErrorEl.classList.remove('hidden');
  }
}
function openChatImageViewer(arg) {
  const val = safeChatMediaUrl(arg);
  if (!val) {
    return;
  }
  $('chat-image-viewer-img').src = val;
  $('chat-image-viewer').classList.remove('hidden');
}
function closeChatImageViewer() {
  $('chat-image-viewer')?.classList.add('hidden');
  const chatImageViewerImgEl = $('chat-image-viewer-img');
  if (chatImageViewerImgEl) {
    chatImageViewerImgEl.removeAttribute('src');
  }
}
function formatChatProfileDob(arg) {
  const text = String(arg || '').trim();
  if (!text || text === '0') {
    return '';
  }
  if (/^\d{8}$/.test(text)) {
    if (/^(?:19|20)\d{6}$/.test(text)) {
      return text.slice(6, 8) + '/' + text.slice(4, 6) + '/' + text.slice(0, 4);
    }
    return text.slice(0, 2) + '/' + text.slice(2, 4) + '/' + text.slice(4);
  }
  return text.replace(/-/g, '/');
}
function formatChatProfileCreated(arg) {
  let val = Number(arg) || 0;
  if (!val) {
    return '';
  }
  if (val < 1000000000000) {
    val *= 1000;
  }
  const date = new Date(val);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}
function closeChatUserProfile() {
  chatUserProfileRequest++;
  chatUserProfile = null;
  $('chat-user-profile-overlay')?.classList.add('hidden');
}
function renderChatUserProfile({ loading = false, error = '' } = {}) {
  const val = chatUserProfile;
  if (!val) {
    return;
  }
  const str = String(val.name || val.id || 'Người dùng Zalo');
  const val2 = fixUrl(val.avatar) || makeChatAvatar(str);
  const val3 = safeChatMediaUrl(val.cover || '');
  $('chat-user-profile-name').textContent = str;
  $('chat-user-profile-zalo-name').textContent = str;
  $('chat-user-profile-avatar').src = val2;
  if (val3) {
    $('chat-user-profile-cover').src = val3;
  } else {
    $('chat-user-profile-cover').removeAttribute('src');
  }
  const text = String(val.status || '').trim();
  $('chat-user-profile-status').textContent = text;
  $('chat-user-profile-status').classList.toggle('hidden', !text);
  const val4 = val.gender === 0 ? 'Nam' : val.gender === 1 ? 'Nữ' : '';
  $('chat-user-profile-gender').textContent = val4;
  $('chat-user-profile-gender-row').classList.toggle('hidden', !val4);
  const val5 = formatChatProfileDob(val.dob);
  $('chat-user-profile-dob').textContent = val5;
  $('chat-user-profile-dob-row').classList.toggle('hidden', !val5);
  const val6 = formatChatProfileCreated(val.createdTs);
  $('chat-user-profile-created').textContent = val6;
  $('chat-user-profile-created-row').classList.toggle('hidden', !val6);
  $('chat-user-profile-stranger').classList.toggle('hidden', !!val.isFriend);
  const chatUserProfilePrimaryEl = $('chat-user-profile-primary');
  if (val.isFriend) {
    chatUserProfilePrimaryEl.dataset.profileAction = 'call';
    chatUserProfilePrimaryEl.innerHTML =
      '<svg class="ico"><use href="#i-phone"></use></svg> Gọi điện';
  } else if (val.friendRequestSent) {
    chatUserProfilePrimaryEl.dataset.profileAction = 'requested';
    chatUserProfilePrimaryEl.textContent = 'Đã gửi lời mời';
  } else {
    chatUserProfilePrimaryEl.dataset.profileAction = 'friend';
    chatUserProfilePrimaryEl.innerHTML =
      '<svg class="ico"><use href="#i-plus"></use></svg> Kết bạn';
  }
  chatUserProfilePrimaryEl.disabled = loading || !!val.friendRequestSent;
  $('chat-user-profile-message').disabled = loading;
  const chatUserProfileErrorEl = $('chat-user-profile-error');
  chatUserProfileErrorEl.textContent = error;
  chatUserProfileErrorEl.classList.toggle('hidden', !error);
}
async function openChatUserProfile(arg = {}) {
  const str = String(arg.id || '');
  if (!str || str === String(account.botId || '') || chatActiveContact?.type !== 'group') {
    return;
  }
  const val = getLoadedChatGroupMember(str);
  const found = chatContacts.find((item) => item.type === 'friend' && String(item.id) === str);
  chatUserProfile = {
    id: str,
    name: found?.name || val?.name || arg.name || str,
    avatar: found?.avatar || val?.avatar || arg.avatar || '',
    cover: '',
    status: '',
    gender: null,
    dob: '',
    createdTs: 0,
    isFriend: !!found,
    friendRequestSent: false,
  };
  $('chat-user-profile-overlay').classList.remove('hidden');
  renderChatUserProfile({
    loading: true,
  });
  const val2 = ++chatUserProfileRequest;
  try {
    const chatUserProfile2 = await window.zalo.getChatUserProfile(str, chatActiveContact.id);
    if (val2 !== chatUserProfileRequest || !chatUserProfile) {
      return;
    }
    if (!chatUserProfile2?.ok) {
      throw new Error(chatUserProfile2?.error || 'Không tải được thông tin tài khoản.');
    }
    chatUserProfile = {
      ...chatUserProfile,
      ...(chatUserProfile2.profile || {}),
      id: str,
      isFriend: !!chatUserProfile2.profile?.isFriend || !!found,
    };
    renderChatUserProfile();
    if (chatUserProfile2.warning) {
      window.zalo.logChatError?.('user-profile-partial', chatUserProfile2.warning);
    }
  } catch (val3) {
    if (val2 !== chatUserProfileRequest || !chatUserProfile) {
      return;
    }
    renderChatUserProfile({
      error: val3?.message || String(val3),
    });
  }
}
function ensureDirectChatContact(arg) {
  const str = String(arg?.id || '');
  let found = chatContacts.find((item) => item.type === 'friend' && String(item.id) === str);
  if (!found) {
    found = {
      id: str,
      type: 'friend',
      name: arg?.name || str,
      avatar: arg?.avatar || '',
      unread: 0,
    };
    chatContacts.unshift(found);
  } else {
    found.name = arg?.name || found.name;
    found.avatar = arg?.avatar || found.avatar;
  }
  chatContactMap.set(str, found);
  saveChatCache();
  renderChatConversationList();
  return found;
}
async function handleChatUserProfilePrimary() {
  if (!chatUserProfile) {
    return;
  }
  if (chatUserProfile.isFriend) {
    const val = ensureDirectChatContact(chatUserProfile);
    closeChatUserProfile();
    return startChatCall(false, val);
  }
  if (chatUserProfile.friendRequestSent) {
    return;
  }
  const id = chatUserProfile.id;
  renderChatUserProfile({
    loading: true,
  });
  const res = await window.zalo.sendChatFriendRequest(id);
  if (!chatUserProfile || chatUserProfile.id !== id) {
    return;
  }
  if (!res?.ok) {
    renderChatUserProfile({
      error: res?.error || 'Không gửi được lời mời kết bạn.',
    });
    return;
  }
  if (res.alreadyFriend) {
    chatUserProfile.isFriend = true;
    ensureDirectChatContact(chatUserProfile);
  } else {
    chatUserProfile.friendRequestSent = true;
  }
  renderChatUserProfile();
}
async function messageChatUserProfile() {
  if (!chatUserProfile) {
    return;
  }
  const val = ensureDirectChatContact(chatUserProfile);
  closeChatUserProfile();
  await openChatContact(val.id);
}
function cacheChatSticker(arg) {
  const val = Number(arg?.id) || 0;
  if (val) {
    chatStickerCache.set(val, arg);
  }
  return arg;
}
function loadChatStickerForMessage(arg, arg2) {
  const val = Number(arg2) || 0;
  if (!val || !chatActiveContact || chatStickerCache.has(val) || chatStickerLoads.has(val)) {
    return;
  }
  if (!chatStickerPending.has(val)) {
    chatStickerPending.set(val, new Set());
  }
  chatStickerPending.get(val).add(String(arg || ''));
  if (!chatStickerBatchTimer) {
    chatStickerBatchTimer = setTimeout(flushChatStickerDetails, 90);
  }
}
async function flushChatStickerDetails() {
  clearTimeout(chatStickerBatchTimer);
  chatStickerBatchTimer = null;
  const list = [...chatStickerPending.keys()].slice(0, 32);
  for (const item of list) {
    chatStickerPending.delete(item);
    chatStickerLoads.set(item, true);
  }
  if (!list.length) {
    return;
  }
  try {
    const chatStickerDetails = await window.zalo.getChatStickerDetails(list);
    if (!chatStickerDetails?.ok) {
      throw new Error(chatStickerDetails?.error || 'Không tải được sticker.');
    }
    for (const item of chatStickerDetails.stickers || []) {
      cacheChatSticker(item);
    }
    for (const item of chatMessages.values()) {
      for (const item2 of item) {
        const entry = chatStickerCache.get(Number(item2.sticker?.id) || 0);
        if (entry) {
          item2.sticker = {
            ...item2.sticker,
            ...entry,
          };
        }
      }
    }
    saveChatCache();
    if (chatActiveContact) {
      renderChatMessages();
    }
  } catch (val) {
    window.zalo.logChatError?.('load-sticker-details', val?.message || String(val));
  } finally {
    for (const item of list) {
      chatStickerLoads.delete(item);
    }
    if (chatStickerPending.size && !chatStickerBatchTimer) {
      chatStickerBatchTimer = setTimeout(flushChatStickerDetails, 350);
    }
  }
}
function hideChatStickerPicker() {
  $('chat-sticker-picker')?.classList.add('hidden');
  $('chat-emoji-btn')?.classList.remove('active');
}
function setChatStickerTab(arg) {
  const val = arg === 'custom' ? 'custom' : 'zalo';
  document.querySelectorAll('[data-sticker-tab]').forEach((item) => {
    item.classList.toggle('active', item.dataset.stickerTab === val);
  });
  $('chat-sticker-zalo-pane')?.classList.toggle('hidden', val !== 'zalo');
  $('chat-sticker-custom-pane')?.classList.toggle('hidden', val !== 'custom');
  if (val === 'custom') {
    renderChatEmojiPicker();
  }
  requestAnimationFrame(() => {
    if (val === 'zalo') {
      $('chat-sticker-search-input')?.focus();
    }
  });
}
function renderCustomChatStickerPresets() {
  const chatCustomStickerPresetsEl = $('chat-custom-sticker-presets');
  if (!chatCustomStickerPresetsEl) {
    return;
  }
  chatCustomStickerPresetsEl.innerHTML = CHAT_CUSTOM_STICKERS.map(
    (item, idx) =>
      '<button type="button" class="chat-sticker-item" data-custom-sticker-index="' +
      idx +
      '" title="Gửi sticker WebP">\n      <img src="' +
      esc(item) +
      '" alt="Sticker ' +
      (idx + 1) +
      '" loading="lazy" referrerpolicy="no-referrer" />\n    </button>',
  ).join('');
  chatCustomStickerPresetsEl.querySelectorAll('[data-custom-sticker-index]').forEach((item) => {
    item.addEventListener('click', () => {
      const el = item.querySelector('img');
      sendPresetChatSticker(
        CHAT_CUSTOM_STICKERS[Number(item.dataset.customStickerIndex)],
        item,
        Number(el?.naturalWidth) || 512,
        Number(el?.naturalHeight) || 512,
      );
    });
  });
}
function renderChatEmojiPicker() {
  const chatEmojiResultsEl = $('chat-emoji-results');
  if (!chatEmojiResultsEl || chatEmojiResultsEl.childElementCount) {
    return;
  }
  chatEmojiResultsEl.innerHTML = CHAT_EMOJI_SECTIONS.map(
    (item) =>
      '<section class="chat-emoji-section"><strong>' +
      esc(item.title) +
      '</strong><div>' +
      item.emojis
        .map(
          (item2) =>
            '<button type="button" data-chat-emoji="' + esc(item2) + '">' + item2 + '</button>',
        )
        .join('') +
      '</div></section>',
  ).join('');
  chatEmojiResultsEl.querySelectorAll('[data-chat-emoji]').forEach((item) => {
    item.addEventListener('click', () => {
      const chatMessageInputEl = $('chat-message-input');
      chatMessageInputEl.setRangeText(
        item.dataset.chatEmoji,
        chatMessageInputEl.selectionStart,
        chatMessageInputEl.selectionEnd,
        'end',
      );
      chatMessageInputEl.dispatchEvent(
        new Event('input', {
          bubbles: true,
        }),
      );
      chatMessageInputEl.focus();
    });
  });
}
function renderChatStickerResults(arg, arg2 = '') {
  const chatStickerResultsEl = $('chat-sticker-results');
  if (!chatStickerResultsEl) {
    return;
  }
  chatStickerResultsEl.classList.remove('hidden');
  if (!arg?.length) {
    chatStickerResultsEl.innerHTML =
      '<div class="chat-sticker-empty">' +
      esc(arg2 || 'Không tìm thấy sticker phù hợp.') +
      '</div>';
    return;
  }
  for (const item of arg) {
    cacheChatSticker(item);
  }
  chatStickerResultsEl.innerHTML = arg
    .map((item, idx) => {
      const val = safeChatMediaUrl(item.url || item.staticUrl || '');
      return (
        '<button type="button" class="chat-sticker-item" data-sticker-index="' +
        idx +
        '" title="' +
        esc(item.text || 'Gửi sticker') +
        '">\n      ' +
        (val
          ? '<img src="' +
            esc(val) +
            '" alt="Sticker" loading="lazy" referrerpolicy="no-referrer" />'
          : 'STK') +
        '\n    </button>'
      );
    })
    .join('');
  chatStickerResultsEl.querySelectorAll('[data-sticker-index]').forEach((item) => {
    item.addEventListener('click', () =>
      sendSelectedChatSticker(arg[Number(item.dataset.stickerIndex)], item),
    );
  });
}
async function searchChatStickers(arg) {
  const text = String(arg || '').trim();
  const val = ++chatStickerSearchRequest;
  if (text.length < 2) {
    $('chat-sticker-results')?.classList.add('hidden');
    return;
  }
  const chatStickerResultsEl = $('chat-sticker-results');
  chatStickerResultsEl.classList.remove('hidden');
  chatStickerResultsEl.innerHTML =
    '<div class="chat-sticker-empty"><span class="chat-spinner"></span></div>';
  try {
    const res = await window.zalo.searchChatStickers(text);
    if (val !== chatStickerSearchRequest) {
      return;
    }
    if (!res?.ok) {
      throw new Error(res?.error || 'Không tìm được sticker.');
    }
    renderChatStickerResults(res.stickers || []);
  } catch (val2) {
    if (val !== chatStickerSearchRequest) {
      return;
    }
    renderChatStickerResults([], val2?.message || String(val2));
  }
}
function scheduleChatStickerSearch() {
  clearTimeout(chatStickerSearchTimer);
  chatStickerSearchTimer = setTimeout(
    () => searchChatStickers($('chat-sticker-search-input')?.value),
    450,
  );
}
function toggleChatStickerPicker() {
  if (!chatActiveContact) {
    notify('Hãy chọn một cuộc trò chuyện trước khi gửi sticker.', 'warning');
    return;
  }
  const chatStickerPickerEl = $('chat-sticker-picker');
  const val = chatStickerPickerEl.classList.contains('hidden');
  if (!val) {
    hideChatStickerPicker();
    return;
  }
  hideChatMentionPicker();
  chatStickerPickerEl.classList.remove('hidden');
  $('chat-emoji-btn').classList.add('active');
  renderCustomChatStickerPresets();
  renderChatEmojiPicker();
  setChatStickerTab('zalo');
  if ($('chat-sticker-search-input').value.trim().length >= 2) {
    scheduleChatStickerSearch();
  }
}
async function sendPresetChatSticker(arg, arg2, arg3 = 512, arg4 = 512) {
  if (!chatActiveContact || !arg) {
    return;
  }
  const chatSendErrorEl = $('chat-send-error');
  arg2.disabled = true;
  chatSendErrorEl.classList.add('hidden');
  try {
    const res = await window.zalo.sendChatCustomSticker({
      threadId: chatActiveContact.id,
      threadType: chatActiveContact.type,
      webpUrl: arg,
      width: arg3,
      height: arg4,
    });
    if (!res?.ok) {
      throw new Error(res?.error || 'Không gửi được sticker WebP.');
    }
    appendChatMessage(res.message, {
      unread: false,
    });
    renderChatMessages(true);
    hideChatStickerPicker();
    if (res.warning) {
      notify(res.warning, 'warning');
    }
  } catch (val) {
    chatSendErrorEl.textContent = val?.message || String(val);
    chatSendErrorEl.classList.remove('hidden');
  } finally {
    arg2.disabled = false;
  }
}
async function sendSelectedChatSticker(arg, arg2) {
  if (!chatActiveContact || !arg) {
    return;
  }
  const chatSendErrorEl = $('chat-send-error');
  arg2.disabled = true;
  chatSendErrorEl.classList.add('hidden');
  try {
    const res = await window.zalo.sendChatSticker({
      threadId: chatActiveContact.id,
      threadType: chatActiveContact.type,
      sticker: arg,
    });
    if (!res?.ok) {
      throw new Error(res?.error || 'Không gửi được sticker.');
    }
    appendChatMessage(res.message, {
      unread: false,
    });
    renderChatMessages(true);
  } catch (val) {
    chatSendErrorEl.textContent = val?.message || String(val);
    chatSendErrorEl.classList.remove('hidden');
  } finally {
    arg2.disabled = false;
  }
}
function updateCustomChatStickerPreview() {
  const chatCustomStickerPreviewEl = $('chat-custom-sticker-preview');
  const chatCustomStickerErrorEl = $('chat-custom-sticker-error');
  const val = safeChatMediaUrl($('chat-custom-sticker-url')?.value || '');
  chatCustomStickerErrorEl.classList.add('hidden');
  chatCustomStickerErrorEl.textContent = '';
  if (!val) {
    chatCustomStickerPreviewEl.innerHTML = '<span>Dán link WebP để xem trước</span>';
    return;
  }
  chatCustomStickerPreviewEl.innerHTML =
    '<img src="' + esc(val) + '" alt="Xem trước sticker WebP" referrerpolicy="no-referrer" />';
  const el = chatCustomStickerPreviewEl.querySelector('img');
  el.addEventListener(
    'load',
    () => {
      if (Number(el.naturalWidth)) {
        $('chat-custom-sticker-width').value = String(el.naturalWidth);
      }
      if (Number(el.naturalHeight)) {
        $('chat-custom-sticker-height').value = String(el.naturalHeight);
      }
    },
    {
      once: true,
    },
  );
  el.addEventListener(
    'error',
    () => {
      chatCustomStickerPreviewEl.innerHTML = '<span>Không tải được WebP từ link này.</span>';
    },
    {
      once: true,
    },
  );
}
async function sendCustomChatSticker() {
  if (!chatActiveContact) {
    return;
  }
  const chatCustomStickerSendEl = $('chat-custom-sticker-send');
  const chatCustomStickerErrorEl = $('chat-custom-sticker-error');
  const text = String($('chat-custom-sticker-url').value || '').trim();
  if (!safeChatLinkUrl(text)) {
    chatCustomStickerErrorEl.textContent = 'Link WebP không hợp lệ.';
    chatCustomStickerErrorEl.classList.remove('hidden');
    return;
  }
  chatCustomStickerSendEl.disabled = true;
  chatCustomStickerErrorEl.classList.add('hidden');
  try {
    const res = await window.zalo.sendChatCustomSticker({
      threadId: chatActiveContact.id,
      threadType: chatActiveContact.type,
      webpUrl: text,
      width: Number($('chat-custom-sticker-width').value) || 512,
      height: Number($('chat-custom-sticker-height').value) || 512,
    });
    if (!res?.ok) {
      throw new Error(res?.error || 'Không gửi được custom sticker.');
    }
    appendChatMessage(res.message, {
      unread: false,
    });
    renderChatMessages(true);
    hideChatStickerPicker();
    if (res.warning) {
      notify(res.warning, 'warning');
    }
  } catch (val) {
    chatCustomStickerErrorEl.textContent = val?.message || String(val);
    chatCustomStickerErrorEl.classList.remove('hidden');
  } finally {
    chatCustomStickerSendEl.disabled = false;
  }
}
function chatReactionEmoji(arg) {
  return CHAT_REACTIONS.find((item) => item.icon === arg)?.emoji || '🙂';
}
function renderChatReactionSummary(arg) {
  const val =
    arg?.reactionByUser && typeof arg.reactionByUser === 'object' ? arg.reactionByUser : {};
  const map = new Map();
  for (const [item, item2] of Object.entries(val)) {
    if (!item2) {
      continue;
    }
    const val2 = map.get(item2) || {
      count: 0,
      self: false,
    };
    val2.count++;
    if (String(item) === String(account.botId || '')) {
      val2.self = true;
    }
    map.set(item2, val2);
  }
  if (!map.size) {
    return '';
  }
  return (
    '<div class="chat-reaction-summary">' +
    [...map.entries()]
      .map(
        ([item, item2]) =>
          '<span class="chat-reaction-badge ' +
          (item2.self ? 'self' : '') +
          '">' +
          chatReactionEmoji(item) +
          ' ' +
          item2.count +
          '</span>',
      )
      .join('') +
    '</div>'
  );
}
function renderPinnedChatMessage() {
  const chatPinnedMessageEl = $('chat-pinned-message');
  if (!chatPinnedMessageEl || !chatActiveContact) {
    return;
  }
  const val = chatThreadMessages(chatActiveContact.id)
    .filter((item) => item.pinned)
    .at(-1);
  if (!val) {
    chatPinnedMessageEl.classList.add('hidden');
    chatPinnedMessageEl.innerHTML = '';
    chatPinnedMessageEl.removeAttribute('data-pinned-message-id');
    return;
  }
  const val2 =
    val.text ||
    val.linkTitle ||
    (val.sticker ? 'Sticker' : val.media ? getChatMediaLabel(val) : '') ||
    'Tin nhắn đính kèm';
  chatPinnedMessageEl.innerHTML = '<strong>Tin nhắn đã ghim</strong><span>' + esc(val2) + '</span>';
  chatPinnedMessageEl.dataset.pinnedMessageId = val.id;
  chatPinnedMessageEl.classList.remove('hidden');
}
function getLoadedChatGroupMember(arg, arg2 = chatActiveContact?.id) {
  const str = String(arg || '');
  const entry = chatGroupMembers.get(String(arg2 || ''));
  return (
    [...(entry?.members || []), ...(entry?.pendingMembers || [])].find(
      (item) => String(item?.id || '') === str,
    ) || null
  );
}
function retainChatMediaPlayers(arg) {
  return [...arg.querySelectorAll('audio, video')]
    .map((item) => ({
      player: item,
      messageId: String(item.closest('[data-message-id]')?.dataset.messageId || ''),
      tagName: item.tagName.toLowerCase(),
      src: String(item.getAttribute('src') || ''),
      wasPlaying: !item.paused && !item.ended,
    }))
    .filter((item) => item.messageId && item.src);
}
function restoreChatMediaPlayers(arg, arg2) {
  for (const item of arg2 || []) {
    const el = arg.querySelector('[data-message-id="' + CSS.escape(item.messageId) + '"]');
    const val = el?.querySelector(item.tagName);
    const str = String(val?.getAttribute('src') || '');
    if (!val || str !== item.src) {
      if (item.wasPlaying) {
        item.player.pause();
      }
      continue;
    }
    if (item.tagName === 'video') {
      item.player.poster = val.poster;
    }
    val.replaceWith(item.player);
    if (item.wasPlaying && item.player.paused) {
      item.player.play().catch(() => {});
    }
  }
}
function renderChatMessages(arg = false) {
  if (!chatActiveContact) {
    return;
  }
  const chatMessageListEl = $('chat-message-list');
  const str = String(chatActiveContact.id);
  const val = chatThreadMessages(str);
  const scrollTop = chatMessageListEl.scrollTop;
  const val2 =
    chatMessageListEl.scrollHeight - chatMessageListEl.scrollTop - chatMessageListEl.clientHeight <
    96;
  const val3 = chatMessageListEl.childElementCount > 0;
  if (!val.length) {
    chatMessageListEl.innerHTML =
      '<div class="chat-list-empty">Chưa có tin nhắn. Hãy gửi lời chào đầu tiên!</div>';
    chatMessageListEl.dataset.chatThreadId = str;
    renderPinnedChatMessage();
    return;
  }
  const val4 =
    chatMessageListEl.dataset.chatThreadId === str ? retainChatMediaPlayers(chatMessageListEl) : [];
  let text = '';
  chatMessageListEl.innerHTML = val
    .map((item) => {
      const date = new Date(Number(item.timestamp) || Date.now());
      const val5 = date.toLocaleDateString('vi-VN', {
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
      });
      const val6 = val5 !== text ? '<div class="chat-day-separator">' + esc(val5) + '</div>' : '';
      text = val5;
      const str2 = String(item.senderId || '');
      const val7 = chatContactMap.get(str2) || getLoadedChatGroupMember(str2);
      const val8 = chatAvatar(
        val7 || {
          name: item.senderName || 'Z',
          type: 'friend',
        },
      );
      const val9 = !item.isSelf && chatActiveContact.type === 'group' && !!str2;
      const val10 = val9
        ? '<button type="button" class="chat-message-avatar-button" data-chat-user-profile="' +
          esc(str2) +
          '" title="Xem thông tin ' +
          esc(item.senderName || val7?.name || 'thành viên') +
          '"><img class="chat-avatar chat-message-avatar" src="' +
          esc(val8) +
          '" alt="" referrerpolicy="no-referrer" /></button>'
        : '<img class="chat-avatar chat-message-avatar" src="' +
          esc(val8) +
          '" alt="" referrerpolicy="no-referrer" />';
      const val11 = safeChatMediaUrl(item.media?.url || item.media?.thumb || '');
      const val12 = Number(item.sticker?.id) || 0;
      const val13 = val12 ? chatStickerCache.get(val12) : null;
      const val14 = safeChatMediaUrl(
        item.sticker?.url || val13?.url || item.sticker?.staticUrl || '',
      );
      const val15 = item.sticker
        ? '<div class="chat-message-sticker">' +
          (val14
            ? '<img data-chat-image="' +
              esc(val14) +
              '" src="' +
              esc(val14) +
              '" alt="Sticker" referrerpolicy="no-referrer" />'
            : val12
              ? '<div class="chat-message-sticker-loading" data-load-sticker="' +
                val12 +
                '" data-sticker-message="' +
                esc(item.id) +
                '"><span class="chat-spinner"></span></div>'
              : '<div class="chat-message-sticker-loading">Sticker</div>') +
          '</div>'
        : '';
      const val16 = /link|recommended|recommend/i.test(item.msgType || '')
        ? item.media?.url || item.media?.thumb || ''
        : '';
      const val17 = safeChatLinkUrl(item.link || val16);
      const val18 = item.media && !val17 && !item.sticker ? renderChatMedia(item, val11) : '';
      const val19 = safeChatMediaUrl(item.linkThumb || '');
      const val20 = val17
        ? '<button type="button" class="chat-link-card" data-chat-link="' +
          esc(val17) +
          '">\n            ' +
          (val19
            ? '<img src="' + esc(val19) + '" alt="" referrerpolicy="no-referrer" />'
            : '<span class="chat-link-card-icon">↗</span>') +
          '\n            <span class="chat-link-card-body">\n              <strong>' +
          esc(item.linkTitle || item.text || 'Mở liên kết') +
          '</strong>\n              ' +
          (item.linkDescription ? '<small>' + esc(item.linkDescription) + '</small>' : '') +
          '\n              <em>' +
          esc(val17) +
          '</em>\n            </span>\n          </button>'
        : '';
      const val21 =
        !!item.text && (!val17 || String(item.text).trim() !== String(item.linkTitle || '').trim());
      const val22 = !!item.sticker && !val21 && !val17 && !val18;
      const val23 = item.replyTo
        ? '<div class="chat-message-reply" data-scroll-message="' +
          esc(item.replyTo.id || '') +
          '"><strong>' +
          esc(item.replyTo.senderName || 'Tin nhắn trả lời') +
          '</strong><span>' +
          esc(item.replyTo.text || 'Tin nhắn đính kèm') +
          '</span></div>'
        : '';
      const val24 =
        item.pinned || item.starred
          ? '<span class="chat-message-flags">' +
            (item.pinned ? '📌' : '') +
            (item.starred ? '⭐' : '') +
            '</span>'
          : '';
      const val25 = renderChatReactionSummary(item);
      const val26 = chatSelectionMode
        ? '<input class="chat-message-select" type="checkbox" data-select-message="' +
          esc(item.id) +
          '" ' +
          (chatSelectedMessages.has(String(item.id)) ? 'checked' : '') +
          ' />'
        : '';
      const val27 =
        '<button type="button" class="chat-message-react-button" data-react-message="' +
        esc(item.id) +
        '" title="Thả cảm xúc">☺</button>';
      return (
        val6 +
        '<div class="chat-message-row ' +
        (item.isSelf ? 'self' : '') +
        ' ' +
        (chatSelectedMessages.has(String(item.id)) ? 'selected' : '') +
        '" data-message-id="' +
        esc(item.id) +
        '">\n        ' +
        val26 +
        '\n        ' +
        (item.isSelf ? '' : val10) +
        '\n        ' +
        (item.isSelf ? val27 : '') +
        '\n        <div class="chat-message-stack">\n          ' +
        (!item.isSelf && chatActiveContact.type === 'group' && item.senderName
          ? '<div class="chat-message-sender">' + esc(item.senderName) + '</div>'
          : '') +
        '\n          <div class="chat-message-bubble ' +
        (val22 ? 'sticker-only' : '') +
        '">' +
        val23 +
        (val21 ? '<span>' + renderChatTextWithLinks(item.text) + '</span>' : '') +
        val20 +
        val15 +
        val18 +
        '<small class="chat-message-time">' +
        val24 +
        formatChatTime(item.timestamp) +
        '</small></div>\n          ' +
        val25 +
        '\n        </div>\n        ' +
        (item.isSelf ? '' : val27) +
        '\n      </div>'
      );
    })
    .join('');
  chatMessageListEl.dataset.chatThreadId = str;
  restoreChatMediaPlayers(chatMessageListEl, val4);
  chatMessageListEl.querySelectorAll('[data-chat-image]').forEach((item) => {
    item.addEventListener('click', () => openChatImageViewer(item.dataset.chatImage));
  });
  chatMessageListEl.querySelectorAll('[data-chat-user-profile]').forEach((item) => {
    item.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const el = item.closest('[data-message-id]');
      const val5 = getChatMessageById(el?.dataset.messageId || '');
      openChatUserProfile({
        id: item.dataset.chatUserProfile,
        name: val5?.senderName || '',
        avatar: item.querySelector('img')?.src || '',
      });
    });
  });
  chatMessageListEl.querySelectorAll('[data-load-sticker]').forEach((item) => {
    loadChatStickerForMessage(item.dataset.stickerMessage, item.dataset.loadSticker);
  });
  chatMessageListEl.querySelectorAll('[data-chat-link]').forEach((item) => {
    item.addEventListener('click', (ev) => {
      ev.preventDefault();
      openChatLink(item.dataset.chatLink);
    });
  });
  chatMessageListEl.querySelectorAll('[data-message-id]').forEach((item) => {
    item.addEventListener('contextmenu', (ev) => {
      ev.preventDefault();
      openChatMessageMenu(item.dataset.messageId, ev.clientX, ev.clientY);
    });
  });
  chatMessageListEl.querySelectorAll('[data-react-message]').forEach((item) => {
    item.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const val5 = item.getBoundingClientRect();
      openChatMessageMenu(item.dataset.reactMessage, val5.left, val5.bottom, true);
    });
  });
  chatMessageListEl.querySelectorAll('[data-select-message]').forEach((item) => {
    item.addEventListener('change', () =>
      toggleSelectedChatMessage(item.dataset.selectMessage, item.checked),
    );
  });
  chatMessageListEl.querySelectorAll('[data-scroll-message]').forEach((item) => {
    item.addEventListener('click', () => scrollToChatMessage(item.dataset.scrollMessage));
  });
  renderPinnedChatMessage();
  requestAnimationFrame(() => {
    if (arg || !val3 || val2) {
      chatMessageListEl.scrollTop = chatMessageListEl.scrollHeight;
    } else {
      chatMessageListEl.scrollTop = Math.min(
        scrollTop,
        Math.max(0, chatMessageListEl.scrollHeight - chatMessageListEl.clientHeight),
      );
    }
  });
}
function getChatMessageById(arg, arg2 = chatActiveContact?.id) {
  if (!arg2) {
    return null;
  }
  const str = String(arg || '');
  return (
    chatThreadMessages(arg2).find(
      (item) => String(item.id || '') === str || String(item.clientId || '') === str,
    ) || null
  );
}
function scrollToChatMessage(arg) {
  const val = $('chat-message-list')?.querySelector(
    '[data-message-id="' + CSS.escape(String(arg || '')) + '"]',
  );
  if (!val) {
    return;
  }
  val.scrollIntoView({
    behavior: 'smooth',
    block: 'center',
  });
  val.animate(
    [
      {
        backgroundColor: 'rgba(0,104,255,.25)',
      },
      {
        backgroundColor: 'transparent',
      },
    ],
    {
      duration: 1200,
    },
  );
}
function hideChatMessageMenu() {
  chatContextMessage = null;
  $('chat-message-context-menu')?.classList.add('hidden');
}
function chatContextAction(arg, arg2, arg3, arg4 = false) {
  return (
    '<button type="button" class="chat-context-action ' +
    (arg4 ? 'danger' : '') +
    '" data-message-action="' +
    arg +
    '"><span class="chat-context-icon">' +
    arg2 +
    '</span><span>' +
    esc(arg3) +
    '</span></button>'
  );
}
function openChatMessageMenu(arg, arg2, arg3, arg4 = false) {
  const val = getChatMessageById(arg);
  if (!val) {
    return;
  }
  chatContextMessage = val;
  const chatMessageContextMenuEl = $('chat-message-context-menu');
  const val2 = safeChatMediaUrl(
    val.sticker?.url || val.sticker?.staticUrl || val.media?.url || val.media?.thumb || '',
  );
  const val3 = !!val2 && getChatMediaKind(val, val2) === 'image';
  const val4 =
    '<div class="chat-context-reactions">' +
    CHAT_REACTIONS.map(
      (item) =>
        '<button type="button" data-reaction-icon="' +
        esc(item.icon) +
        '" title="' +
        esc(item.label) +
        '">' +
        item.emoji +
        '</button>',
    ).join('') +
    '</div>';
  const val5 = arg4
    ? ''
    : [
        '<div class="chat-context-separator"></div>',
        chatContextAction('reply', '❞', 'Trả lời'),
        chatContextAction('share', '↗', 'Chia sẻ'),
        val3 ? chatContextAction('copy-image', '▣', 'Copy hình ảnh') : '',
        val3 ? chatContextAction('save-image', '↓', 'Lưu về máy') : '',
        '<div class="chat-context-separator"></div>',
        chatContextAction('pin', '📌', val.pinned ? 'Bỏ ghim tin nhắn' : 'Ghim tin nhắn'),
        chatContextAction('star', '☆', val.starred ? 'Bỏ đánh dấu tin nhắn' : 'Đánh dấu tin nhắn'),
        chatContextAction('select', '☷', 'Chọn nhiều tin nhắn'),
        chatContextAction('details', 'ⓘ', 'Xem chi tiết'),
        '<div class="chat-context-separator"></div>',
        val.isSelf && !String(val.id || '').startsWith('local-')
          ? chatContextAction('undo', '↶', 'Thu hồi', true)
          : '',
        chatContextAction('delete', '♲', 'Xóa chỉ ở phía tôi', true),
      ].join('');
  chatMessageContextMenuEl.innerHTML = val4 + val5;
  chatMessageContextMenuEl.classList.remove('hidden');
  const val6 = chatMessageContextMenuEl.getBoundingClientRect();
  chatMessageContextMenuEl.style.left =
    Math.max(8, Math.min(Number(arg2) || 0, window.innerWidth - val6.width - 8)) + 'px';
  chatMessageContextMenuEl.style.top =
    Math.max(8, Math.min(Number(arg3) || 0, window.innerHeight - val6.height - 8)) + 'px';
  chatMessageContextMenuEl.querySelectorAll('[data-reaction-icon]').forEach((item) => {
    item.addEventListener('click', () => reactToChatMessage(val, item.dataset.reactionIcon));
  });
  chatMessageContextMenuEl.querySelectorAll('[data-message-action]').forEach((item) => {
    item.addEventListener('click', () =>
      handleChatMessageAction(item.dataset.messageAction, val, val2),
    );
  });
}
function renderChatReplyPreview() {
  const chatReplyPreviewEl = $('chat-reply-preview');
  if (!chatReplyTarget) {
    chatReplyPreviewEl.classList.add('hidden');
    chatReplyPreviewEl.innerHTML = '';
    return;
  }
  const val =
    chatReplyTarget.text ||
    chatReplyTarget.linkTitle ||
    (chatReplyTarget.sticker
      ? 'Sticker'
      : chatReplyTarget.media
        ? getChatMediaLabel(chatReplyTarget)
        : '') ||
    'Tin nhắn đính kèm';
  chatReplyPreviewEl.innerHTML =
    '<span><strong>Trả lời ' +
    esc(chatReplyTarget.senderName || (chatReplyTarget.isSelf ? 'chính bạn' : 'tin nhắn')) +
    '</strong> · ' +
    esc(val) +
    '</span><button type="button" title="Hủy trả lời">×</button>';
  chatReplyPreviewEl.classList.remove('hidden');
  chatReplyPreviewEl.querySelector('button').addEventListener('click', () => {
    chatReplyTarget = null;
    renderChatReplyPreview();
  });
}
function startReplyToChatMessage(arg) {
  chatReplyTarget = arg;
  renderChatReplyPreview();
  hideChatMessageMenu();
  $('chat-message-input').focus();
}
function toggleSelectedChatMessage(arg, arg2 = true) {
  const str = String(arg || '');
  if (arg2) {
    chatSelectedMessages.add(str);
  } else {
    chatSelectedMessages.delete(str);
  }
  $('chat-selection-count').textContent = chatSelectedMessages.size + ' tin nhắn';
  $('chat-selection-bar').classList.toggle('hidden', !chatSelectionMode);
  const val = $('chat-message-list')?.querySelector('[data-message-id="' + CSS.escape(str) + '"]');
  val?.classList.toggle('selected', arg2);
}
function startChatMessageSelection(arg) {
  chatSelectionMode = true;
  chatSelectedMessages = new Set([String(arg.id)]);
  hideChatMessageMenu();
  renderChatMessages();
  $('chat-selection-count').textContent = '1 tin nhắn';
  $('chat-selection-bar').classList.remove('hidden');
}
function stopChatMessageSelection() {
  chatSelectionMode = false;
  chatSelectedMessages.clear();
  $('chat-selection-bar').classList.add('hidden');
  if (chatActiveContact) {
    renderChatMessages();
  }
}
async function reactToChatMessage(arg, arg2) {
  hideChatMessageMenu();
  if (!arg?.id || !arg?.clientId || String(arg.id).startsWith('local-')) {
    return;
  }
  const str = String(account.botId || 'self');
  const str2 = String(arg.reactionByUser?.[str] || '');
  const val = str2 === arg2 ? '' : String(arg2 || '');
  arg.reactionByUser = {
    ...(arg.reactionByUser || {}),
  };
  if (val) {
    arg.reactionByUser[str] = val;
  } else {
    delete arg.reactionByUser[str];
  }
  renderChatMessages();
  const res = await window.zalo.reactChatMessage({
    threadId: arg.threadId,
    threadType: arg.threadType,
    messageId: arg.id,
    clientId: arg.clientId,
    icon: val,
  });
  if (!res?.ok) {
    if (str2) {
      arg.reactionByUser[str] = str2;
    } else {
      delete arg.reactionByUser[str];
    }
    renderChatMessages();
    notify(res?.error || 'Không thả được cảm xúc.', 'error');
  } else {
    saveChatCache();
  }
}
function applyChatReaction(arg) {
  if (!arg?.threadId || !arg.messageId) {
    return;
  }
  const val =
    getChatMessageById(arg.messageId, String(arg.threadId)) ||
    getChatMessageById(arg.clientId, String(arg.threadId));
  if (!val) {
    return;
  }
  const str = String(arg.senderId || 'unknown');
  val.reactionByUser = {
    ...(val.reactionByUser || {}),
  };
  if (arg.icon) {
    val.reactionByUser[str] = arg.icon;
  } else {
    delete val.reactionByUser[str];
  }
  saveChatCache();
  if (chatActiveContact?.id === String(arg.threadId)) {
    renderChatMessages();
  }
}
function applyChatMessageUndo(arg) {
  if (!arg?.threadId || !arg.messageId) {
    return;
  }
  const val = getChatMessageById(arg.messageId, String(arg.threadId));
  if (!val) {
    return;
  }
  val.text = 'Tin nhắn đã được thu hồi';
  val.media = null;
  val.link = '';
  val.recalled = true;
  saveChatCache();
  if (chatActiveContact?.id === String(arg.threadId)) {
    renderChatMessages();
  }
}
async function handleChatMessageAction(arg, arg2, arg3) {
  hideChatMessageMenu();
  if (arg === 'reply') {
    return startReplyToChatMessage(arg2);
  }
  if (arg === 'share') {
    const val = arg2.text || arg2.link || arg3 || arg2.media?.name || '';
    const res = await window.zalo.copyChatText(val);
    return notify(
      res?.ok ? 'Đã sao chép nội dung để chia sẻ.' : res?.error || 'Không sao chép được.',
      res?.ok ? 'info' : 'error',
    );
  }
  if (arg === 'copy-image') {
    const res = await window.zalo.copyChatImage(arg3);
    return notify(
      res?.ok ? 'Đã copy hình ảnh.' : res?.error || 'Không copy được ảnh.',
      res?.ok ? 'info' : 'error',
    );
  }
  if (arg === 'save-image') {
    const res = await window.zalo.saveChatImage(arg3);
    if (!res?.canceled) {
      return notify(
        res?.ok ? 'Đã lưu ảnh: ' + res.filePath : res?.error || 'Không lưu được ảnh.',
        res?.ok ? 'info' : 'error',
      );
    }
    return;
  }
  if (arg === 'pin' || arg === 'star') {
    arg2[arg === 'pin' ? 'pinned' : 'starred'] = !arg2[arg === 'pin' ? 'pinned' : 'starred'];
    saveChatCache();
    renderChatMessages();
    return;
  }
  if (arg === 'select') {
    return startChatMessageSelection(arg2);
  }
  if (arg === 'details') {
    return notify(
      'Người gửi: ' +
        (arg2.senderName || arg2.senderId || '—') +
        '\nThời gian: ' +
        new Date(Number(arg2.timestamp) || Date.now()).toLocaleString('vi-VN') +
        '\nLoại: ' +
        (arg2.msgType || 'webchat') +
        '\nMsg ID: ' +
        arg2.id +
        '\nClient ID: ' +
        (arg2.clientId || '—'),
      'info',
    );
  }
  if (arg === 'undo') {
    if (!(await confirmAsync('Thu hồi tin nhắn này với mọi người?'))) {
      return;
    }
    const res = await window.zalo.undoChatMessage({
      threadId: arg2.threadId,
      threadType: arg2.threadType,
      messageId: arg2.id,
      clientId: arg2.clientId,
    });
    if (!res?.ok) {
      return notify(res?.error || 'Không thu hồi được tin nhắn.', 'error');
    }
    arg2.text = 'Tin nhắn đã được thu hồi';
    arg2.media = null;
    arg2.link = '';
    arg2.recalled = true;
    saveChatCache();
    renderChatMessages();
    return;
  }
  if (arg === 'delete') {
    if (!(await confirmAsync('Xóa tin nhắn này chỉ ở phía bạn?'))) {
      return;
    }
    if (!String(arg2.id || '').startsWith('local-')) {
      const res = await window.zalo.deleteChatMessage({
        threadId: arg2.threadId,
        threadType: arg2.threadType,
        messageId: arg2.id,
        clientId: arg2.clientId,
        senderId: arg2.senderId,
      });
      if (!res?.ok) {
        return notify(res?.error || 'Không xóa được tin nhắn.', 'error');
      }
    }
    const val = chatThreadMessages(arg2.threadId);
    const val2 = val.indexOf(arg2);
    if (val2 >= 0) {
      val.splice(val2, 1);
    }
    saveChatCache();
    renderChatMessages();
  }
}
function renderChatGroupRequests() {
  const chatGroupRequestsEl = $('chat-group-requests');
  if (!chatGroupRequestsEl) {
    return;
  }
  if (!chatActiveContact || chatActiveContact.type !== 'group') {
    chatGroupRequestsEl.classList.add('hidden');
    chatGroupRequestsEl.innerHTML = '';
    return;
  }
  const entry = chatGroupRequests.get(chatActiveContact.id);
  const val = Math.max(Number(entry?.totalPending) || 0, entry?.members?.length || 0);
  if (!val) {
    chatGroupRequestsEl.classList.add('hidden');
    chatGroupRequestsEl.innerHTML = '';
    return;
  }
  const list = (entry?.members || [])
    .map((item) => item.name || item.id)
    .filter(Boolean)
    .slice(0, 4);
  const val2 = val > list.length ? ' và ' + (val - list.length) + ' người khác' : '';
  chatGroupRequestsEl.innerHTML =
    '<strong>' +
    val +
    ' thành viên xin vào nhóm</strong><span>' +
    esc(list.join(', ') || 'Đang chờ duyệt') +
    esc(val2) +
    '</span>';
  chatGroupRequestsEl.classList.remove('hidden');
}
async function loadChatGroupMembers(arg, arg2 = false) {
  if (!arg || arg.type !== 'group') {
    return null;
  }
  const str = String(arg.id);
  if (!arg2 && chatGroupMembers.has(str)) {
    return chatGroupMembers.get(str);
  }
  if (chatGroupMemberLoads.has(str)) {
    return chatGroupMemberLoads.get(str);
  }
  const val = (async () => {
    try {
      const chatGroupMembers2 = await window.zalo.getChatGroupMembers(str, arg2);
      if (!chatGroupMembers2?.ok) {
        throw new Error(chatGroupMembers2?.error || 'Không tải được thành viên nhóm.');
      }
      const obj = {
        members: Array.isArray(chatGroupMembers2.members) ? chatGroupMembers2.members : [],
        pendingMembers: Array.isArray(chatGroupMembers2.pendingMembers)
          ? chatGroupMembers2.pendingMembers
          : [],
        pendingCount: Number(chatGroupMembers2.pendingCount) || 0,
        total: Number(chatGroupMembers2.total) || 0,
      };
      chatGroupMembers.set(str, obj);
      arg.memberIds = obj.members.map((item) => String(item.id));
      arg.memberCount = obj.total || arg.memberCount || obj.members.length;
      arg.pendingMemberIds = obj.pendingMembers.map((item) => String(item.id));
      arg.pendingCount = Math.max(obj.pendingCount, obj.pendingMembers.length);
      if (obj.pendingCount || obj.pendingMembers.length) {
        chatGroupRequests.set(str, {
          totalPending: Math.max(obj.pendingCount, obj.pendingMembers.length),
          members: obj.pendingMembers,
        });
      } else {
        chatGroupRequests.delete(str);
      }
      renderChatConversationList();
      if (chatActiveContact?.id === str) {
        $('chat-active-subtitle').textContent =
          (arg.memberCount || obj.members.length) + ' thành viên';
        renderChatGroupRequests();
        if (chatMentionContext) {
          updateChatMentionPicker();
        }
      }
      return obj;
    } catch (val2) {
      window.zalo.logChatError?.('load-group-members', val2?.message || String(val2));
      return null;
    } finally {
      chatGroupMemberLoads.delete(str);
    }
  })();
  chatGroupMemberLoads.set(str, val);
  return val;
}
function hideChatMentionPicker() {
  chatMentionContext = null;
  chatMentionActiveIndex = 0;
  const chatMentionPickerEl = $('chat-mention-picker');
  chatMentionPickerEl?.classList.add('hidden');
  if (chatMentionPickerEl) {
    chatMentionPickerEl.innerHTML = '';
  }
}
function chatMentionCandidates(arg = '') {
  if (!chatActiveContact || chatActiveContact.type !== 'group') {
    return [];
  }
  const entry = chatGroupMembers.get(chatActiveContact.id);
  const val = Array.isArray(entry?.members) ? entry.members : [];
  const list = [
    {
      id: '-1',
      name: 'Tất cả',
      avatar: '',
    },
    ...val,
  ].filter((item) => String(item.id) !== String(account.botId || ''));
  const val2 = String(arg || '')
    .trim()
    .toLocaleLowerCase('vi-VN');
  return list
    .filter(
      (item) =>
        !val2 ||
        String(item.name || '')
          .toLocaleLowerCase('vi-VN')
          .includes(val2) ||
        String(item.id || '').includes(val2),
    )
    .slice(0, 30);
}
function selectChatMention(arg) {
  if (!arg || !chatMentionContext) {
    return;
  }
  const chatMessageInputEl = $('chat-message-input');
  const val = '@' + (arg.name || arg.id);
  chatMessageInputEl.setRangeText(
    val + ' ',
    chatMentionContext.start,
    chatMentionContext.end,
    'end',
  );
  chatMentionSelections.push({
    uid: String(arg.id),
    token: val,
  });
  chatMessageInputEl.style.height = 'auto';
  chatMessageInputEl.style.height = Math.min(130, chatMessageInputEl.scrollHeight) + 'px';
  hideChatMentionPicker();
  chatMessageInputEl.focus();
}
function updateChatMentionPicker() {
  const chatMentionPickerEl = $('chat-mention-picker');
  const chatMessageInputEl = $('chat-message-input');
  if (
    !chatMentionPickerEl ||
    !chatMessageInputEl ||
    !chatActiveContact ||
    chatActiveContact.type !== 'group'
  ) {
    hideChatMentionPicker();
    return;
  }
  const selectionStart = chatMessageInputEl.selectionStart;
  if (selectionStart !== chatMessageInputEl.selectionEnd) {
    hideChatMentionPicker();
    return;
  }
  const list = chatMessageInputEl.value.slice(0, selectionStart);
  const match = list.match(/(?:^|\s)@([^\s@]*)$/u);
  if (!match) {
    hideChatMentionPicker();
    return;
  }
  const val = match[0].lastIndexOf('@');
  chatMentionContext = {
    start: selectionStart - match[0].length + val,
    end: selectionStart,
    query: match[1] || '',
  };
  const val2 = chatMentionCandidates(chatMentionContext.query);
  chatMentionActiveIndex = Math.min(chatMentionActiveIndex, Math.max(0, val2.length - 1));
  if (!chatGroupMembers.has(chatActiveContact.id)) {
    chatMentionPickerEl.innerHTML =
      '<div class="chat-mention-empty"><span class="chat-spinner"></span> Đang tải thành viên...</div>';
    chatMentionPickerEl.classList.remove('hidden');
    loadChatGroupMembers(chatActiveContact).then(() => {
      if (chatMentionContext) {
        updateChatMentionPicker();
      }
    });
    return;
  }
  if (!val2.length) {
    chatMentionPickerEl.innerHTML =
      '<div class="chat-mention-empty">Không tìm thấy thành viên.</div>';
    chatMentionPickerEl.classList.remove('hidden');
    return;
  }
  chatMentionPickerEl.innerHTML = val2
    .map(
      (item, idx) =>
        '<button type="button" class="chat-mention-item ' +
        (idx === chatMentionActiveIndex ? 'active' : '') +
        '" data-mention-index="' +
        idx +
        '">\n      <img class="chat-avatar" src="' +
        esc(
          chatAvatar({
            name: item.name,
            avatar: item.avatar,
            type: 'friend',
          }),
        ) +
        '" alt="" referrerpolicy="no-referrer" />\n      <span>' +
        esc(item.name || item.id) +
        '</span>\n    </button>',
    )
    .join('');
  chatMentionPickerEl.classList.remove('hidden');
  chatMentionPickerEl.querySelectorAll('[data-mention-index]').forEach((item) => {
    item.addEventListener('mousedown', (ev) => ev.preventDefault());
    item.addEventListener('click', () =>
      selectChatMention(val2[Number(item.dataset.mentionIndex)]),
    );
  });
}
function handleChatMentionKeydown(arg) {
  const chatMentionPickerEl = $('chat-mention-picker');
  if (
    !chatMentionPickerEl ||
    chatMentionPickerEl.classList.contains('hidden') ||
    !chatMentionContext
  ) {
    return false;
  }
  const val = chatMentionCandidates(chatMentionContext.query);
  if (arg.key === 'Escape') {
    arg.preventDefault();
    hideChatMentionPicker();
    return true;
  }
  if (arg.key === 'ArrowDown' || arg.key === 'ArrowUp') {
    arg.preventDefault();
    const val2 = arg.key === 'ArrowDown' ? 1 : -1;
    chatMentionActiveIndex = val.length
      ? (chatMentionActiveIndex + val2 + val.length) % val.length
      : 0;
    updateChatMentionPicker();
    return true;
  }
  if ((arg.key === 'Enter' || arg.key === 'Tab') && val.length) {
    arg.preventDefault();
    selectChatMention(val[chatMentionActiveIndex]);
    return true;
  }
  return false;
}
function buildChatMentions(arg) {
  const list = [];
  const list2 = [];
  for (const item of chatMentionSelections) {
    let val = String(arg).indexOf(item.token);
    while (
      val >= 0 &&
      list2.some((item2) => val < item2.end && val + item.token.length > item2.start)
    ) {
      val = String(arg).indexOf(item.token, val + item.token.length);
    }
    if (val < 0) {
      continue;
    }
    const obj = {
      start: val,
      end: val + item.token.length,
    };
    list2.push(obj);
    list.push({
      pos: val,
      uid: item.uid,
      len: item.token.length,
    });
  }
  return list.sort((a, b) => a.pos - b.pos);
}
function handleChatGroupEvent(arg) {
  if (arg?.kind !== 'join_request' || !arg.threadId) {
    return;
  }
  const str = String(arg.threadId);
  const entry = chatGroupMembers.get(str);
  const map = new Map((entry?.pendingMembers || []).map((item) => [String(item.id), item]));
  const list = (arg.memberIds || []).map(
    (item) =>
      map.get(String(item)) || {
        id: String(item),
        name: String(item),
        avatar: '',
      },
  );
  chatGroupRequests.set(str, {
    totalPending: Math.max(Number(arg.totalPending) || 0, list.length),
    members: list,
  });
  const entry2 = chatContactMap.get(str);
  if (entry2) {
    entry2.pendingCount = Math.max(Number(arg.totalPending) || 0, list.length);
    entry2.lastMessage = entry2.pendingCount + ' thành viên xin vào nhóm';
    entry2.lastMessageAt = Number(arg.timestamp) || Date.now();
    if (chatActiveContact?.id !== str) {
      entry2.unread = (entry2.unread || 0) + 1;
    }
    renderChatConversationList();
  }
  if (chatActiveContact?.id === str) {
    renderChatGroupRequests();
  }
  chatGroupMembers.delete(str);
  loadChatGroupMembers(
    entry2 || {
      id: str,
      type: 'group',
    },
  );
}
function updateActiveChatIdentity() {
  if (!chatActiveContact) {
    return;
  }
  $('chat-active-name').textContent = chatDisplayName(chatActiveContact);
  const chatActiveSubtitleEl = $('chat-active-subtitle');
  if (chatActiveContact.type === 'group') {
    chatActiveSubtitleEl.textContent =
      (chatActiveContact.memberCount || chatActiveContact.memberIds?.length || 0) + ' thành viên';
  } else if (chatActiveContact.localName) {
    chatActiveSubtitleEl.textContent =
      'Tên Zalo: ' + (chatActiveContact.name || chatActiveContact.id);
  } else {
    chatActiveSubtitleEl.textContent = chatActiveContact.online
      ? 'Đang hoạt động'
      : 'Sẵn sàng trò chuyện';
  }
  const chatPinBtnEl = $('chat-pin-btn');
  chatPinBtnEl.classList.toggle('active', !!chatActiveContact.pinned);
  chatPinBtnEl.setAttribute('aria-pressed', chatActiveContact.pinned ? 'true' : 'false');
  chatPinBtnEl.title = chatActiveContact.pinned
    ? 'Bỏ ghim cuộc trò chuyện'
    : 'Ghim cuộc trò chuyện';
  $('chat-rename-btn').classList.toggle('hidden', chatActiveContact.type !== 'friend');
}
function toggleActiveChatPin() {
  if (!chatActiveContact) {
    return;
  }
  chatActiveContact.pinned = !chatActiveContact.pinned;
  saveChatCache();
  renderChatConversationList();
  updateActiveChatIdentity();
}
function closeChatLocalNameDialog() {
  $('chat-local-name-overlay')?.classList.add('hidden');
}
function openChatLocalNameDialog() {
  if (!chatActiveContact || chatActiveContact.type !== 'friend') {
    return;
  }
  const chatLocalNameInputEl = $('chat-local-name-input');
  chatLocalNameInputEl.value = chatActiveContact.localName || '';
  $('chat-local-name-overlay').classList.remove('hidden');
  requestAnimationFrame(() => {
    chatLocalNameInputEl.focus();
    chatLocalNameInputEl.select();
  });
}
function saveChatLocalName(arg) {
  if (!chatActiveContact || chatActiveContact.type !== 'friend') {
    return;
  }
  chatActiveContact.localName = String(arg || '')
    .trim()
    .slice(0, 80);
  saveChatCache();
  renderChatConversationList();
  $('chat-active-avatar').src = chatAvatar(chatActiveContact);
  updateActiveChatIdentity();
  closeChatLocalNameDialog();
}
async function openChatContact(arg) {
  const entry = chatContactMap.get(String(arg));
  if (!entry) {
    return;
  }
  chatActiveContact = entry;
  chatNeedsBottom.delete(entry.id);
  chatMentionSelections = [];
  chatReplyTarget = null;
  chatSelectionMode = false;
  chatSelectedMessages.clear();
  hideChatMessageMenu();
  hideChatStickerPicker();
  renderChatReplyPreview();
  $('chat-selection-bar').classList.add('hidden');
  hideChatMentionPicker();
  entry.unread = 0;
  $('chat-room-empty').classList.add('hidden');
  $('chat-room-active').classList.remove('hidden');
  $('chat-active-avatar').src = chatAvatar(entry);
  updateActiveChatIdentity();
  $('chat-message-input').placeholder =
    entry.type === 'group'
      ? 'Nhập @ để nhắc thành viên, Enter để gửi...'
      : 'Nhập tin nhắn, Enter để gửi...';
  if (entry.type === 'group' && (entry.pendingCount || entry.pendingMemberIds?.length)) {
    chatGroupRequests.set(entry.id, {
      totalPending: Math.max(Number(entry.pendingCount) || 0, entry.pendingMemberIds?.length || 0),
      members: (entry.pendingMemberIds || []).map((item) => ({
        id: String(item),
        name: String(item),
        avatar: '',
      })),
    });
  }
  renderChatGroupRequests();
  renderChatConversationList();
  renderChatMessages(true);
  $('chat-message-input').focus();
  const chatMessages2 = await window.zalo.getChatMessages(entry.id, entry.type, 40);
  if (chatMessages2?.ok && chatMessages2.messages?.length) {
    mergeChatMessages(entry.id, chatMessages2.messages);
  }
  if (chatActiveContact?.id === entry.id) {
    chatNeedsBottom.delete(entry.id);
    renderChatMessages(true);
  }
  if (entry.type === 'group') {
    await loadChatGroupMembers(entry);
  }
}
function renderChatConnectionStatus(arg = '') {
  const chatApiStatusEl = $('chat-api-status');
  if (!chatApiStatusEl) {
    return;
  }
  chatApiStatusEl.classList.toggle('connected', chatConnectionReady);
  chatApiStatusEl.classList.toggle('disconnected', !chatConnectionReady);
  const val =
    arg ||
    (chatHistorySyncing
      ? 'Đang đồng bộ tin nhắn bỏ lỡ...'
      : chatConnectionReady
        ? 'Đã đồng bộ realtime'
        : 'Đang kết nối...');
  chatApiStatusEl.innerHTML = '<i></i> ' + esc(val);
}
async function syncMissedChatHistory() {
  if (!chatConnectionReady || chatHistorySyncing || !account.botId) {
    return;
  }
  const str = String(account.botId);
  await chatCacheHydrationPromise;
  if (!chatConnectionReady || chatHistorySyncing || String(account.botId || '') !== str) {
    return;
  }
  chatHistorySyncing = true;
  const val = normalizeChatHistoryResume(chatHistoryResume);
  renderChatConnectionStatus();
  try {
    const res = await window.zalo.syncChatHistory(getChatHistoryCheckpoint(), 50, val);
    if (!res?.ok) {
      throw new Error(res?.error || 'Không đồng bộ được lịch sử tin nhắn.');
    }
    chatHistoryResume = normalizeChatHistoryResume(res.resume);
    if (!res.truncated) {
      chatLastSyncAt = Math.max(chatLastSyncAt, Number(res.checkpointAt) || Date.now());
      chatHistoryResume = null;
    }
    saveChatCache();
    const val2 = Number(res.messages) || 0;
    renderChatConnectionStatus(
      res.stalled
        ? 'Tạm dừng sau ' + val2 + ' tin · sẽ tự thử lại'
        : res.truncated
          ? 'Đã lấy ' + val2 + ' tin · lịch sử còn nhiều, bấm Đồng bộ tin cũ để tiếp tục'
          : val2
            ? 'Đã bổ sung ' + val2 + ' tin nhắn'
            : 'Tin nhắn đã được cập nhật',
    );
    setTimeout(() => {
      if (!chatHistorySyncing && chatConnectionReady) {
        renderChatConnectionStatus();
      }
    }, 2200);
  } catch (val2) {
    window.zalo.logChatError?.('sync-missed-history', val2?.message || String(val2));
    renderChatConnectionStatus('Không đồng bộ được lịch sử · realtime vẫn hoạt động');
  } finally {
    chatHistorySyncing = false;
    setTimeout(() => {
      if (!chatHistorySyncing) {
        renderChatConnectionStatus();
      }
    }, 2600);
  }
}
async function syncChatHistoryManually() {
  if (!chatConnectionReady) {
    return notify('Zalo đang kết nối. Vui lòng thử lại sau ít giây.', 'warning');
  }
  if (chatHistorySyncing) {
    return;
  }
  const chatHistorySyncBtnEl = $('chat-history-sync-btn');
  const innerHTML = chatHistorySyncBtnEl.innerHTML;
  chatHistorySyncBtnEl.disabled = true;
  chatHistorySyncBtnEl.textContent = 'Đang đồng bộ...';
  try {
    await syncMissedChatHistory();
  } finally {
    chatHistorySyncBtnEl.disabled = false;
    chatHistorySyncBtnEl.innerHTML = innerHTML;
  }
}
function handleChatHistorySyncProgress(arg) {
  if (!arg || !chatHistorySyncing) {
    return;
  }
  if (arg.status === 'progress') {
    renderChatConnectionStatus('Đang đồng bộ · ' + (Number(arg.messages) || 0) + ' tin');
  }
}
function showChatConnection(arg) {
  chatConnectionReady = !!arg?.connected;
  if (!chatConnectionReady) {
    clearTimeout(chatHistorySyncTimer);
    renderChatConnectionStatus(arg?.error ? 'Mất kết nối' : 'Đang kết nối...');
    return;
  }
  renderChatConnectionStatus();
}
async function loadChatContacts(arg = false) {
  const chatConversationListEl = $('chat-conversation-list');
  if (!chatContacts.length) {
    chatConversationListEl.innerHTML =
      '<div class="chat-list-loading"><span class="chat-spinner"></span> Đang tải danh bạ...</div>';
  }
  try {
    const res = await Promise.race([
      window.zalo.getChatContacts(arg),
      new Promise((resolve, reject) =>
        setTimeout(() => reject(new Error('Quá thời gian tải danh bạ (30 giây).')), 30000),
      ),
    ]);
    if (!res?.ok) {
      throw new Error(res?.error || 'Lỗi không xác định');
    }
    const map = new Map(chatContacts.map((item) => [item.id, item]));
    chatContacts = [...(res.friends || []), ...(res.groups || [])]
      .filter((item) => item?.id)
      .map((item) => ({
        ...map.get(String(item.id)),
        ...item,
        id: String(item.id),
        name: String(item.name || item.id),
        unread: map.get(String(item.id))?.unread || 0,
      }));
    chatContactMap = new Map(chatContacts.map((item) => [item.id, item]));
    renderChatConversationList();
    saveChatCache();
    if (chatActiveContact) {
      const entry = chatContactMap.get(chatActiveContact.id);
      if (entry) {
        chatActiveContact = entry;
        updateActiveChatIdentity();
      }
    }
  } catch (val) {
    const val2 = val?.message || String(val);
    window.zalo.logChatError?.('load-contacts', val2);
    if (chatContacts.length) {
      renderChatConversationList();
    } else {
      chatConversationListEl.innerHTML =
        '<div class="chat-list-empty chat-load-failed"><span>Không tải được danh bạ.</span><small>' +
        esc(val2) +
        '</small><button type="button" id="chat-retry-contacts">Thử lại</button></div>';
      $('chat-retry-contacts')?.addEventListener('click', () => loadChatContacts(true));
    }
  }
}
async function sendCurrentChatMessage() {
  if (!chatActiveContact) {
    return;
  }
  const chatMessageInputEl = $('chat-message-input');
  let text = chatMessageInputEl.value.trim();
  if (!text && !chatAttachments.length) {
    return;
  }
  let val = chatActiveContact.type === 'group' ? buildChatMentions(text) : [];
  if (
    chatReplyTarget &&
    chatActiveContact.type === 'group' &&
    !chatReplyTarget.isSelf &&
    String(chatReplyTarget.senderId || '') &&
    String(chatReplyTarget.senderId) !== String(account.botId || '')
  ) {
    const entry = chatGroupMembers.get(chatActiveContact.id);
    const val2 = entry?.members?.find((arg) => String(arg.id) === String(chatReplyTarget.senderId));
    const text2 = String(
      val2?.name || chatReplyTarget.senderName || chatReplyTarget.senderId,
    ).trim();
    const val3 = '@' + text2;
    if (text.startsWith(val3)) {
      if (!val.some((item) => item.pos === 0 && item.uid === String(chatReplyTarget.senderId))) {
        val.unshift({
          pos: 0,
          uid: String(chatReplyTarget.senderId),
          len: val3.length,
        });
      }
    } else {
      const val4 = val3 + ' ';
      val = val.map((item) => ({
        ...item,
        pos: item.pos + val4.length,
      }));
      val.unshift({
        pos: 0,
        uid: String(chatReplyTarget.senderId),
        len: val3.length,
      });
      text = ('' + val4 + text).trimEnd();
    }
  }
  const chatSendBtnEl = $('chat-send-btn');
  const chatSendErrorEl = $('chat-send-error');
  chatSendBtnEl.disabled = true;
  chatSendErrorEl.classList.add('hidden');
  try {
    const res = await window.zalo.sendChatMessage({
      threadId: chatActiveContact.id,
      threadType: chatActiveContact.type,
      text: text,
      attachments: chatAttachments,
      mentions: val,
      replyTo: chatReplyTarget
        ? {
            id: chatReplyTarget.id,
            clientId: chatReplyTarget.clientId,
            senderId: chatReplyTarget.senderId,
            senderName: chatReplyTarget.senderName,
            text: chatReplyTarget.text,
            rawContent: chatReplyTarget.rawContent,
            msgType: chatReplyTarget.msgType,
            propertyExt: chatReplyTarget.propertyExt,
            timestamp: chatReplyTarget.timestamp,
            ttl: chatReplyTarget.ttl,
          }
        : null,
    });
    if (!res?.ok) {
      throw new Error(res?.error || 'Không gửi được tin nhắn.');
    }
    appendChatMessage(res.message, {
      unread: false,
    });
    if (res.warning) {
      notify(res.warning, 'warning');
    }
    renderChatMessages(true);
    chatMessageInputEl.value = '';
    chatMessageInputEl.style.height = 'auto';
    chatAttachments = [];
    chatMentionSelections = [];
    chatReplyTarget = null;
    hideChatMentionPicker();
    renderChatReplyPreview();
    renderChatAttachmentPreview();
  } catch (val2) {
    chatSendErrorEl.textContent = val2?.message || String(val2);
    chatSendErrorEl.classList.remove('hidden');
  } finally {
    chatSendBtnEl.disabled = false;
    chatMessageInputEl.focus();
  }
}
async function pickChatAttachments() {
  const res = await window.zalo.pickFiles();
  if (res?.files?.length) {
    for (const item of res.files) {
      if (!chatAttachments.some((item2) => item2.path === item.path)) {
        chatAttachments.push(item);
      }
    }
    renderChatAttachmentPreview();
  }
}
function cleanupTemporaryChatAttachments(arg = chatAttachments) {
  const list = (arg || []).filter((item) => item?.temporary && item?.path).map((item) => item.path);
  if (list.length) {
    window.zalo.cleanupChatTempFiles(list).catch(() => {});
  }
}
async function pasteChatClipboardImage(arg) {
  const val = Array.from(arg?.clipboardData?.items || []);
  const val2 = Array.from(arg?.clipboardData?.files || []);
  const val3 =
    val.some((item) => item.kind === 'file' && /^image\//i.test(item.type || '')) ||
    val2.some((item) => /^image\//i.test(item.type || ''));
  if (!val3) {
    return;
  }
  arg.preventDefault();
  if (!chatActiveContact) {
    return;
  }
  const chatSendErrorEl = $('chat-send-error');
  try {
    const res = await window.zalo.pasteClipboardImage();
    if (!res?.ok || !res.file?.path) {
      throw new Error(res?.error || 'Không đọc được ảnh trong clipboard.');
    }
    if (!chatAttachments.some((item) => item.path === res.file.path)) {
      chatAttachments.push(res.file);
    }
    if (chatSendErrorEl) {
      chatSendErrorEl.textContent = '';
      chatSendErrorEl.classList.add('hidden');
    }
    renderChatAttachmentPreview();
  } catch (val4) {
    if (chatSendErrorEl) {
      chatSendErrorEl.textContent = val4?.message || String(val4);
      chatSendErrorEl.classList.remove('hidden');
    }
  }
}
function isFileDrag(arg) {
  return Array.from(arg?.dataTransfer?.types || []).includes('Files');
}
function hideChatDropOverlay() {
  $('chat-drop-overlay')?.classList.add('hidden');
}
function addDroppedChatFiles(arg) {
  const list = [];
  for (const item of Array.from(arg || [])) {
    try {
      const val = window.zalo.getDroppedFilePath(item);
      if (!val) {
        continue;
      }
      list.push({
        path: val,
        name: item.name || val.split(/[\\/]/).pop() || 'Tệp đính kèm',
        size: Number(item.size) || 0,
        type: String(item.type || ''),
      });
    } catch (val) {
      window.zalo.logChatError?.('drop-file', val?.message || String(val));
    }
  }
  for (const item of list) {
    if (!chatAttachments.some((item2) => item2.path === item.path)) {
      chatAttachments.push(item);
    }
  }
  if (list.length) {
    const chatSendErrorEl2 = $('chat-send-error');
    if (chatSendErrorEl2) {
      chatSendErrorEl2.textContent = '';
      chatSendErrorEl2.classList.add('hidden');
    }
    renderChatAttachmentPreview();
    $('chat-message-input')?.focus();
    return;
  }
  const chatSendErrorEl = $('chat-send-error');
  if (chatSendErrorEl && chatActiveContact) {
    chatSendErrorEl.textContent =
      'Không đọc được file vừa thả. Hãy thử file lưu trực tiếp trên máy.';
    chatSendErrorEl.classList.remove('hidden');
  }
}
function renderChatAttachmentPreview() {
  const chatAttachmentPreviewEl = $('chat-attachment-preview');
  if (!chatAttachments.length) {
    chatAttachmentPreviewEl.classList.add('hidden');
    chatAttachmentPreviewEl.innerHTML = '';
    return;
  }
  chatAttachmentPreviewEl.classList.remove('hidden');
  chatAttachmentPreviewEl.innerHTML =
    '<span>' +
    ICN.file +
    ' ' +
    esc(chatAttachments[0].name) +
    (chatAttachments.length > 1 ? ' và ' + (chatAttachments.length - 1) + ' tệp khác' : '') +
    '</span><button type="button">Bỏ chọn</button>';
  chatAttachmentPreviewEl.querySelector('button').addEventListener('click', () => {
    cleanupTemporaryChatAttachments();
    chatAttachments = [];
    renderChatAttachmentPreview();
  });
}
async function startChatCall(arg = false, arg2 = chatActiveContact) {
  if (!arg2) {
    return;
  }
  const val = ++chatCallRequestToken;
  clearInterval(chatCallTimer);
  chatCallTimer = null;
  chatCallStartedAt = 0;
  const chatCallOverlayEl = $('chat-call-overlay');
  $('chat-call-avatar').src = chatAvatar(arg2);
  $('chat-call-name').textContent = chatDisplayName(arg2);
  $('chat-call-status').textContent = arg
    ? 'Đang kiểm tra gọi video...'
    : 'Đang gửi yêu cầu cuộc gọi...';
  chatCallOverlayEl.classList.remove('hidden');
  const res = await window.zalo.startChatCall({
    threadId: arg2.id,
    threadType: arg2.type,
    memberIds: arg2.memberIds || [],
    video: arg,
  });
  if (val !== chatCallRequestToken) {
    if (res?.ok) {
      window.zalo.endChatCall('closed-before-start').catch(() => {});
    }
    return;
  }
  if (!res?.ok) {
    $('chat-call-status').textContent = res?.error || 'Không khởi tạo được cuộc gọi';
    return;
  }
  chatCallStartedAt = Number(res.startedAt) || Date.now();
  const val2 = () => {
    const val3 = Math.max(0, Math.floor((Date.now() - chatCallStartedAt) / 1000));
    const val4 = String(Math.floor(val3 / 60)).padStart(2, '0');
    const val5 = String(val3 % 60).padStart(2, '0');
    $('chat-call-status').textContent = 'Đang duy trì cuộc gọi · ' + val4 + ':' + val5;
  };
  val2();
  chatCallTimer = setInterval(val2, 1000);
}
async function closeChatCall(arg = 'user') {
  chatCallRequestToken++;
  clearInterval(chatCallTimer);
  chatCallTimer = null;
  chatCallStartedAt = 0;
  $('chat-call-overlay').classList.add('hidden');
  if (chatCallEnding) {
    return;
  }
  chatCallEnding = true;
  try {
    await window.zalo.endChatCall(arg);
  } catch (val) {
    window.zalo.logChatError?.('end-call', val?.message || String(val));
  } finally {
    chatCallEnding = false;
  }
}
function resetChatState() {
  cleanupTemporaryChatAttachments();
  chatCallRequestToken++;
  clearInterval(chatCallTimer);
  chatCallTimer = null;
  chatCallStartedAt = 0;
  clearTimeout(chatHistorySyncTimer);
  chatHistorySyncTimer = null;
  clearTimeout(chatDiskCacheSaveTimer);
  chatDiskCacheSaveTimer = null;
  chatCacheHydrationPromise = Promise.resolve();
  chatHistorySyncing = false;
  chatLastSyncAt = 0;
  chatHistoryResume = null;
  $('chat-call-overlay')?.classList.add('hidden');
  chatContacts = [];
  chatContactMap = new Map();
  chatMessages = new Map();
  chatActiveContact = null;
  chatAttachments = [];
  chatGroupMembers = new Map();
  chatGroupMemberLoads = new Map();
  chatGroupRequests = new Map();
  chatMentionSelections = [];
  chatMentionContext = null;
  chatNeedsBottom = new Set();
  chatReplyTarget = null;
  chatContextMessage = null;
  chatSelectionMode = false;
  chatSelectedMessages = new Set();
  chatStickerSearchRequest++;
  clearTimeout(chatStickerSearchTimer);
  chatStickerSearchTimer = null;
  chatStickerCache = new Map();
  chatStickerLoads = new Map();
  chatStickerPending = new Map();
  clearTimeout(chatStickerBatchTimer);
  chatStickerBatchTimer = null;
  hideChatMessageMenu();
  hideChatStickerPicker();
  renderChatReplyPreview();
  $('chat-selection-bar')?.classList.add('hidden');
  $('chat-pinned-message')?.classList.add('hidden');
  clearTimeout(chatDropHideTimer);
  chatDropHideTimer = null;
  hideChatDropOverlay();
  closeChatImageViewer();
  closeChatUserProfile();
  closeChatLocalNameDialog();
  $('chat-room-active')?.classList.add('hidden');
  $('chat-room-empty')?.classList.remove('hidden');
}
async function tryLogin() {
  const text = $('cookie-input').value.trim();
  const text2 = $('imei-input').value.trim();
  const text3 = $('ua-input').value.trim();
  const loginErrorEl = $('login-error');
  loginErrorEl.textContent = '';
  if (!text) {
    loginErrorEl.textContent = 'Vui lòng dán cookie.';
    return;
  }
  const loginBtnEl = $('login-btn');
  setBtnLoading(loginBtnEl, true);
  loginBtnEl.disabled = true;
  try {
    const res = await window.zalo.login(text, text2, text3);
    if (!res.ok) {
      const val = res.error || 'Cookie không hợp lệ.';
      const val2 = /zpw_enk|null/.test(val)
        ? ' — imei có thể không khớp với cookie. Hãy nhập đúng imei của tài khoản.'
        : '';
      loginErrorEl.textContent = 'Đăng nhập thất bại: ' + val + val2;
      return;
    }
    enterApp(res);
  } catch (val) {
    loginErrorEl.textContent = 'Lỗi: ' + (val?.message || val);
  } finally {
    setBtnLoading(loginBtnEl, false);
    loginBtnEl.disabled = false;
  }
}
async function refreshAccounts() {
  const accounts = await window.zalo.listAccounts();
  const val = accounts.accounts || [];
  renderRailAccounts(val);
  const savedAccountsEl = $('saved-accounts');
  const accountListEl = $('account-list');
  if (!val.length) {
    savedAccountsEl.classList.add('hidden');
    $('login-forms').classList.remove('hidden');
    return;
  }
  savedAccountsEl.classList.remove('hidden');
  $('login-forms').classList.add('hidden');
  accountListEl.innerHTML = val
    .map((item) => {
      const val2 = item.avatar
        ? '<img src="' + esc(fixUrl(item.avatar)) + '" referrerpolicy="no-referrer" />'
        : '<img />';
      return (
        '\n      <div class="account-item" data-uid="' +
        esc(item.uid) +
        '">\n        ' +
        val2 +
        '\n        <div class="acc-meta">\n          <div class="acc-name">' +
        esc(item.displayName || 'Tài khoản Zalo') +
        '</div>\n          <div class="acc-uid">UID: ' +
        esc(item.uid) +
        '</div>\n        </div>\n        <button class="acc-del" data-uid="' +
        esc(item.uid) +
        '" title="Xóa">✖</button>\n      </div>'
      );
    })
    .join('');
  accountListEl.querySelectorAll('.account-item').forEach((item) => {
    item.addEventListener('click', (ev) => {
      if (ev.target.classList.contains('acc-del')) {
        return;
      }
      loginWithAccount(item.dataset.uid);
    });
  });
  accountListEl.querySelectorAll('.acc-del').forEach((item) => {
    item.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      await window.zalo.deleteAccount(item.dataset.uid);
      refreshAccounts();
    });
  });
}
function renderRailAccounts(arg) {
  const railAccountsEl = $('rail-accounts');
  if (!railAccountsEl) {
    return;
  }
  const val = arg || [];
  if (!val.length) {
    railAccountsEl.innerHTML = '';
    railAccountsEl.classList.add('hidden');
    return;
  }
  railAccountsEl.classList.remove('hidden');
  railAccountsEl.innerHTML = val
    .map((item) => {
      const val2 = String(item.uid) === String(account.botId || '');
      const val3 = item.avatar
        ? '<img src="' +
          esc(fixUrl(item.avatar)) +
          '" referrerpolicy="no-referrer" onerror="this.classList.add(\'hidden\')" />'
        : '<span>' + esc(shortAccountName(item.displayName)) + '</span>';
      return (
        '\n      <button class="rail-account ' +
        (val2 ? 'active' : '') +
        '" data-uid="' +
        esc(item.uid) +
        '" title="' +
        esc(item.displayName || item.uid) +
        '">\n        ' +
        val3 +
        '\n      </button>'
      );
    })
    .join('');
  railAccountsEl.querySelectorAll('.rail-account').forEach((item) => {
    item.addEventListener('click', () => switchSavedAccount(item.dataset.uid));
  });
}
async function loginWithAccount(arg) {
  const loginErrorEl = $('login-error');
  loginErrorEl.textContent = '';
  const el = document.querySelector('.account-item[data-uid="' + arg + '"]');
  if (el) {
    el.style.opacity = '0.5';
  }
  try {
    const res = await window.zalo.loginAccount(arg);
    if (!res.ok) {
      loginErrorEl.textContent =
        'Đăng nhập thất bại: ' +
        (res.error || '') +
        ' — phiên có thể đã hết hạn, hãy đăng nhập lại bằng QR/Cookie.';
      $('login-forms').classList.remove('hidden');
      return;
    }
    enterApp(res);
  } catch (val) {
    loginErrorEl.textContent = 'Lỗi: ' + (val?.message || val);
  } finally {
    if (el) {
      el.style.opacity = '';
    }
  }
}
function clearWorkState() {
  members = [];
  selected.clear();
  attachments = [];
  currentGroupId = '';
  currentSavedKey = '';
  filterText = '';
  memberRoleFilter = 'all';
  memberLockFilter = 'all';
  memberPage = 1;
  autoGroupPage = 1;
  if ($('search-input')) {
    $('search-input').value = '';
  }
  if ($('member-role-filter')) {
    $('member-role-filter').value = memberRoleFilter;
  }
  if ($('member-lock-filter')) {
    $('member-lock-filter').value = memberLockFilter;
  }
  if ($('member-list')) {
    $('member-list').innerHTML =
      '<div class="empty-state">Chua co thanh vien. Hay mo danh sach da luu hoac quet nhom.</div>';
  }
  updatePagination('member', 0, 1, 1);
  if ($('group-info')) {
    $('group-info').classList.add('hidden');
  }
  if ($('dash-progress')) {
    $('dash-progress').classList.add('hidden');
  }
  if ($('dash-idle')) {
    $('dash-idle').classList.remove('hidden');
  }
  if ($('attach-count')) {
    $('attach-count').textContent = '0 tep';
  }
  if ($('attach-list')) {
    $('attach-list').innerHTML = '';
  }
  updateSelectedCount();
}
async function switchSavedAccount(arg) {
  if (!arg) {
    return;
  }
  if (sending) {
    return notify('Dang gui tin, khong the doi tai khoan.', 'warning');
  }
  if (String(arg) === String(account.botId || '')) {
    return;
  }
  const el = document.querySelector('.rail-account[data-uid="' + arg + '"]');
  if (el) {
    el.classList.add('loading');
  }
  try {
    rememberCurrentWorkspace();
    await window.zalo.logout();
    clearWorkState();
    const res = await window.zalo.loginAccount(arg);
    if (!res.ok) {
      $('app-screen').classList.add('hidden');
      $('login-screen').classList.remove('hidden');
      $('login-error').textContent =
        'Dang nhap that bai: ' + (res.error || 'Phien da luu khong hop le.');
      await refreshAccounts();
      return;
    }
    enterApp(res);
  } catch (val) {
    notify('Loi doi tai khoan: ' + (val?.message || val), 'error');
  } finally {
    if (el) {
      el.classList.remove('loading');
    }
  }
}
function switchLoginMode(arg) {
  document.querySelectorAll('.login-tab').forEach((item) => {
    item.classList.toggle('active', item.dataset.mode === arg);
  });
  $('mode-qr').classList.toggle('hidden', arg !== 'qr');
  $('mode-cookie').classList.toggle('hidden', arg !== 'cookie');
  $('login-error').textContent = '';
}
let qrUnsub = null;
async function loginByQr() {
  const qrBtnEl = $('qr-btn');
  const loginErrorEl = $('login-error');
  loginErrorEl.textContent = '';
  setBtnLoading(qrBtnEl, true);
  qrBtnEl.disabled = true;
  $('qr-status').textContent = 'Đang lấy mã QR...';
  $('qr-status').className = 'qr-status';
  if (qrUnsub) {
    qrUnsub();
  }
  qrUnsub = window.zalo.onQrEvent((payload) => {
    if (payload.stage === 'qr') {
      $('qr-placeholder').classList.add('hidden');
      const qrImgEl = $('qr-img');
      qrImgEl.src = 'data:image/png;base64,' + payload.image;
      qrImgEl.classList.remove('hidden');
      $('qr-status').textContent = 'Mở Zalo trên điện thoại → Quét mã QR này.';
      $('qr-status').className = 'qr-status';
    } else if (payload.stage === 'scanned') {
      $('qr-status').textContent =
        'Đã quét bởi ' + (payload.displayName || 'tài khoản') + '. Xác nhận trên điện thoại...';
      $('qr-status').className = 'qr-status ok';
    } else if (payload.stage === 'expired') {
      $('qr-status').textContent = "Mã QR hết hạn. Bấm 'Lấy mã QR' để thử lại.";
      $('qr-status').className = 'qr-status warn';
    } else if (payload.stage === 'declined') {
      $('qr-status').textContent = 'Đăng nhập bị từ chối trên điện thoại.';
      $('qr-status').className = 'qr-status warn';
    }
  });
  try {
    const res = await window.zalo.loginQr();
    if (!res.ok) {
      loginErrorEl.textContent = 'Đăng nhập QR thất bại: ' + (res.error || '');
      $('qr-status').textContent = '';
      return;
    }
    enterApp(res);
  } catch (val) {
    loginErrorEl.textContent = 'Lỗi: ' + (val?.message || val);
  } finally {
    if (qrUnsub) {
      qrUnsub();
    }
    qrUnsub = null;
    setBtnLoading(qrBtnEl, false);
    qrBtnEl.disabled = false;
  }
}
function enterApp(arg) {
  account = arg;
  resetChatState();
  loadChatCache();
  $('login-screen').classList.add('hidden');
  $('app-screen').classList.remove('hidden');
  const val = arg.displayName || 'Tài khoản Zalo';
  const val2 = arg.botId ? 'UID: ' + arg.botId : '';
  $('account-name').textContent = val;
  $('account-id').textContent = val2;
  $('set-name').textContent = val;
  $('set-id').textContent = val2;
  $('chat-own-name').textContent = val;
  $('chat-own-avatar').src = fixUrl(arg.avatar) || makeChatAvatar(val);
  if (arg.avatar) {
    $('account-avatar').src = fixUrl(arg.avatar);
    $('set-avatar').src = fixUrl(arg.avatar);
  }
  refreshAccounts();
  refreshSavedGroups().then(restoreCurrentWorkspace);
  refreshAutoSendState();
  switchTab('chat');
  window.zalo.getChatStatus().then((res) => {
    showChatConnection({
      connected: !!res?.connected,
    });
  });
  loadChatContacts();
}
async function refreshSavedGroups() {
  const savedSelectEl = $('saved-select');
  const savedGroups = await window.zalo.listSavedGroups();
  const value = savedSelectEl.value;
  savedSelectEl.innerHTML = '<option value="">— Chọn nhóm đã quét trước đó —</option>';
  for (const item of savedGroups.groups || []) {
    const optionEl = document.createElement('option');
    optionEl.value = item.storeKey || item.groupId;
    optionEl.dataset.groupId = item.groupId;
    optionEl.textContent =
      item.groupName +
      ' (' +
      item.total +
      ')' +
      (item.shared ? ' • V6 dùng chung' : '') +
      (item.otherAccount ? ' • quét bởi ' + (item.accountName || 'tài khoản khác') : '');
    savedSelectEl.appendChild(optionEl);
  }
  if (value) {
    savedSelectEl.value = value;
  }
  if (savedSelectEl.value !== value) {
    currentSavedKey = '';
    currentGroupId = '';
  }
}
function applyMembers(arg, arg2 = {}) {
  const set = new Set();
  currentGroupId = arg.groupId || currentGroupId || '';
  currentSavedKey = arg.storeKey || currentSavedKey || currentGroupId;
  members = arg.members
    .map((item) => ({
      ...item,
      sendStatus: item.sendStatus || 'pending',
    }))
    .filter((item) => {
      if (set.has(item.id)) {
        return false;
      }
      set.add(item.id);
      return true;
    });
  currentGroupUidMapping = arg.shared
    ? {
        resolved: members.filter((item) => String(item.sendId || '').trim()).length,
        unresolved: members.filter((item) => !String(item.sendId || '').trim()).length,
      }
    : null;
  selected.clear();
  memberPage = 1;
  $('group-info').classList.remove('hidden');
  $('group-name').textContent = arg.groupName || 'Nhóm Zalo';
  $('group-count').textContent = members.length + ' thành viên';
  updateCampaignSummary();
  renderGroupProgressFromMembers();
  renderMembers();
  updateSelectedCount();
  if (arg2.remember !== false) {
    rememberCurrentWorkspace();
  }
}
function beginSavedGroupUidSyncIndicator(arg = $('load-saved-btn')) {
  if (!arg) {
    return () => {};
  }
  const textContent = arg.textContent;
  arg.textContent = 'Đang mở danh sách...';
  const val = window.zalo.onScanMembersProgress((payload) => {
    if (!payload?.automatic) {
      return;
    }
    if (payload.stage === 'uid-sync-roster') {
      arg.textContent = 'Đang quét roster UID Web...';
      return;
    }
    if (payload.stage === 'uid-sync-matching') {
      arg.textContent =
        'Đang đối chiếu UID Web: ' + (payload.resolved || 0) + '/' + (payload.total || 0);
      return;
    }
    const val2 = Number(payload.resolved || 0) + Number(payload.unresolved || 0);
    arg.textContent = 'Đang đối chiếu danh tính: ' + val2 + '/' + (payload.total || 0);
  });
  return () => {
    if (val) {
      val();
    }
    arg.textContent = textContent;
  };
}
async function restoreCurrentWorkspace() {
  const str = String(account.botId || '');
  if (!str) {
    return;
  }
  let val = null;
  try {
    val = JSON.parse(localStorage.getItem(getWorkspaceStateKey(str)) || 'null');
  } catch {
    val = null;
  }
  if (!val?.storeKey && !val?.groupId) {
    return;
  }
  const val2 = val.storeKey || val.groupId;
  const val3 = val.groupId || val2;
  const savedSelectEl = $('saved-select');
  if (savedSelectEl && [...savedSelectEl.options].some((item) => item.value === val2)) {
    savedSelectEl.value = val2;
  }
  const val4 = beginSavedGroupUidSyncIndicator();
  try {
    const res = await window.zalo.loadSavedGroup(val3, val2, $('group-input')?.value?.trim() || '');
    if (res.ok) {
      applyMembers(res, {
        remember: false,
      });
    }
  } catch {
  } finally {
    val4();
  }
}
function updateCampaignSummary() {
  const length = members.filter((item) => getSendStatus(item) === 'sent').length;
  const length2 = members.filter((item) => getSendStatus(item) === 'failed').length;
  const val = Math.max(0, members.length - length - length2);
  const val2 = currentGroupUidMapping
    ? ' | UID Web: ' +
      currentGroupUidMapping.resolved +
      ' | Chua doi chieu: ' +
      currentGroupUidMapping.unresolved
    : '';
  $('group-count').textContent =
    members.length +
    ' thanh vien | Chua gui: ' +
    val +
    ' | Da gui: ' +
    length +
    ' | Loi: ' +
    length2 +
    val2;
}
function getGroupProgressStats() {
  const length = members.length;
  const length2 = members.filter((item) => getSendStatus(item) === 'sent').length;
  const length3 = members.filter((item) => getSendStatus(item) === 'failed').length;
  const val = Math.max(0, length - length2 - length3);
  return {
    total: length,
    sent: length2,
    failed: length3,
    pending: val,
  };
}
function renderGroupProgressFromMembers(arg = '') {
  const { total: val, sent: val2, failed: val3, pending: val4 } = getGroupProgressStats();
  if (!val) {
    $('dash-progress').classList.add('hidden');
    $('dash-idle').classList.remove('hidden');
    return;
  }
  $('dash-idle').classList.add('hidden');
  $('dash-progress').classList.remove('hidden');
  const val5 = val2 + val3;
  const val6 = val ? Math.round((val5 / val) * 100) : 0;
  $('dash-progress-fill').style.width = val6 + '%';
  $('dash-sent').textContent = val2 + '/' + val;
  $('dash-ok').textContent = val2;
  $('dash-err').textContent = val3;
  $('dash-remain').textContent = val4;
  $('dash-current').textContent = arg || 'Tien trinh nhom: ' + val2 + '/' + val + ' da gui';
}
async function loadSavedGroup() {
  const value = $('saved-select').value;
  const val = $('saved-select').selectedOptions[0]?.dataset.groupId || value;
  if (!value) {
    return;
  }
  const loadSavedBtnEl = $('load-saved-btn');
  setBtnLoading(loadSavedBtnEl, true);
  loadSavedBtnEl.disabled = true;
  const val2 = beginSavedGroupUidSyncIndicator(loadSavedBtnEl);
  try {
    const res = await window.zalo.loadSavedGroup(val, value, $('group-input')?.value?.trim() || '');
    if (!res.ok) {
      notify(res.error || 'Không mở được nhóm đã lưu.', 'warning');
      return;
    }
    applyMembers(res);
    if (res.rescannedFrom) {
      notify(
        'Nhóm này do ' +
          res.rescannedFrom +
          ' quét trước đó. Đã tự quét lại bằng tài khoản hiện tại để gửi được; người đã được gửi vẫn giữ trạng thái "Đã gửi".',
        'info',
      );
      refreshSavedGroups();
    }
    if (res.autoUidSynced) {
      notify(
        'Đã gắn UID Web 9 số: ' +
          (res.autoUidSyncedCount || 0) +
          '/' +
          (res.autoUidFetchedCount || 0) +
          '; chưa đối chiếu: ' +
          (res.autoUidUnresolvedCount || 0) +
          '.',
        'info',
      );
    } else if (res.autoUidSyncError) {
      notify('Chưa đồng bộ được UID local: ' + res.autoUidSyncError, 'warning');
    }
  } catch (val3) {
    notify('Lỗi: ' + (val3?.message || val3), 'error');
  } finally {
    val2();
    setBtnLoading(loadSavedBtnEl, false);
    loadSavedBtnEl.disabled = false;
  }
}
async function deleteSavedGroup() {
  const value = $('saved-select').value;
  const val = $('saved-select').selectedOptions[0]?.dataset.groupId || value;
  if (!value) {
    return;
  }
  const val2 = $('saved-select').selectedOptions[0]?.textContent || value;
  if (!(await confirmAsync('Xóa nhóm đã lưu:\n' + val2 + '?'))) {
    return;
  }
  await window.zalo.deleteSavedGroup(val, value);
  if (value === currentSavedKey) {
    currentSavedKey = '';
    currentGroupId = '';
    localStorage.removeItem(getWorkspaceStateKey());
    clearWorkState();
  }
  await refreshSavedGroups();
}
async function scanMembers() {
  const text = $('group-input').value.trim();
  if (!text) {
    return;
  }
  const text2 = 'web';
  const obj = {
    excludeOwner: $('scan-exclude-owner')?.checked === true,
    excludeAdmins: $('scan-exclude-admin')?.checked === true,
    excludeLocked: $('scan-exclude-locked')?.checked === true,
  };
  const scanBtnEl = $('scan-btn');
  const textContent = scanBtnEl.textContent;
  setBtnLoading(scanBtnEl, true);
  scanBtnEl.disabled = true;
  const val = window.zalo.onScanMembersProgress((payload) => {
    const val2 = Number(payload.resolved || 0) + Number(payload.unresolved || 0);
    scanBtnEl.textContent = 'Đang hoàn tất danh sách: ' + val2 + '/' + (payload.total || 0);
  });
  try {
    const res = await window.zalo.scanMembers(text, obj, text2);
    if (!res.ok) {
      notify('Quét thất bại: ' + (res.error || ''), 'warning');
      return;
    }
    applyMembers(res);
    if (res.warning) {
      notify(res.warning, 'warning');
    }
    if (res.source === 'v6') {
      notify(
        'Đã quét danh sách từ API V6 / Mobile Bridge (dùng chung giữa các tài khoản).',
        'info',
      );
    }
    if (res.identityProgress && !res.identityProgress.deferredGlobalIds) {
      const identityProgress = res.identityProgress;
      const list = [
        'gUid (ID chung giữa các tài khoản): có ' +
          (identityProgress.resolved || 0) +
          '/' +
          (identityProgress.total || 0) +
          ' thành viên.',
      ];
      if (identityProgress.unresolved) {
        list.push(
          identityProgress.unresolved +
            ' thành viên không có gUid (ẩn/bị khoá) — vẫn gửi được bằng tài khoản này nhưng không dùng chung trạng thái.',
        );
      }
      if (identityProgress.merged) {
        list.push('Đã gộp ' + identityProgress.merged + ' thành viên trùng.');
      }
      notify(list.join('\n'), 'info');
    }
    refreshSavedGroups();
  } catch (val2) {
    notify('Lỗi: ' + (val2?.message || val2), 'error');
  } finally {
    if (val) {
      val();
    }
    scanBtnEl.textContent = textContent;
    setBtnLoading(scanBtnEl, false);
    scanBtnEl.disabled = false;
  }
}
function paginateList(arg, arg2) {
  const val = Math.max(1, Math.ceil(arg.length / LIST_PAGE_SIZE));
  const val2 = Math.min(Math.max(1, arg2), val);
  const val3 = (val2 - 1) * LIST_PAGE_SIZE;
  return {
    items: arg.slice(val3, val3 + LIST_PAGE_SIZE),
    currentPage: val2,
    totalPages: val,
    start: val3,
  };
}
function updatePagination(arg, arg2, arg3, arg4) {
  const val = $(arg + '-pagination');
  if (!val) {
    return;
  }
  const val2 = arg2 > 0;
  val.classList.toggle('hidden', !val2);
  if (!val2) {
    return;
  }
  $(arg + '-page-summary').textContent =
    'Hiển thị ' +
    ((arg3 - 1) * LIST_PAGE_SIZE + 1) +
    '–' +
    Math.min(arg3 * LIST_PAGE_SIZE, arg2) +
    ' / ' +
    arg2;
  $(arg + '-page-current').textContent = 'Trang ' + arg3 + ' / ' + arg4;
  $(arg + '-page-prev').disabled = arg3 <= 1;
  $(arg + '-page-next').disabled = arg3 >= arg4;
}
function renderMembers() {
  const memberListEl = $('member-list');
  const val = getVisibleMembers();
  if (!members.length) {
    updatePagination('member', 0, 1, 1);
    memberListEl.innerHTML =
      '<div class="empty-state">Chưa có thành viên. Hãy quét nhóm ở cột bên trái.</div>';
    return;
  }
  if (!val.length) {
    updatePagination('member', 0, 1, 1);
    memberListEl.innerHTML = '<div class="empty-state">Không tìm thấy thành viên phù hợp.</div>';
    return;
  }
  const val2 = paginateList(val, memberPage);
  memberPage = val2.currentPage;
  updatePagination('member', val.length, val2.currentPage, val2.totalPages);
  memberListEl.innerHTML = val2.items
    .map((item) => {
      const val3 = selected.has(item.id) ? 'checked' : '';
      const val4 = selected.has(item.id) ? 'selected' : '';
      const val5 = item.avatar
        ? '<img class="member-avatar" src="' +
          esc(fixUrl(item.avatar)) +
          '" referrerpolicy="no-referrer" onerror="this.style.visibility=\'hidden\'" />'
        : '<div class="member-avatar"></div>';
      const val6 = getSendStatus(item);
      const val7 = getMemberRole(item);
      const val8 = val7 === 'owner' ? 'Trưởng nhóm' : val7 === 'admin' ? 'Phó nhóm' : 'Thành viên';
      const val9 = item.locked === true;
      const list = (
        [item.globalMemberId, item.id]
          .map((item2) => String(item2 || ''))
          .find((item2) => item2.startsWith('guid:')) || ''
      ).slice(5);
      return (
        '\n      <div class="member-row ' +
        val4 +
        '" data-uid="' +
        esc(item.id) +
        '">\n        <input type="checkbox" ' +
        val3 +
        ' />\n        ' +
        val5 +
        '\n        <span class="member-name">' +
        esc(item.name) +
        '</span>\n        <span class="member-role role-' +
        val7 +
        '">' +
        val8 +
        '</span>\n        ' +
        (val9 ? '<span class="member-lock">Tài khoản bị khóa</span>' : '') +
        '\n        <span class="member-status status-' +
        esc(val6) +
        '">' +
        esc(getStatusLabel(val6)) +
        '</span>\n        <span class="member-uid">' +
        esc(list) +
        '</span>\n      </div>'
      );
    })
    .join('');
  memberListEl.querySelectorAll('.member-row').forEach((item) => {
    item.addEventListener('click', (ev) => {
      const uid = item.dataset.uid;
      if (ev.target.tagName !== 'INPUT') {
        const el = item.querySelector('input');
        el.checked = !el.checked;
      }
      const checked = item.querySelector('input').checked;
      if (checked) {
        selected.add(uid);
      } else {
        selected.delete(uid);
      }
      item.classList.toggle('selected', checked);
      updateSelectedCount();
    });
  });
}
function getMemberRole(arg) {
  const text = String(arg?.role || 'member').toLowerCase();
  if (text === 'owner' || text === 'admin') {
    return text;
  } else {
    return 'member';
  }
}
function getVisibleMembers() {
  const text = filterText.trim().toLowerCase();
  return members.filter((item) => {
    const text2 = String(item?.name || '').toLowerCase();
    const text3 = String(item?.id || '').toLowerCase();
    if (text && !text2.includes(text) && !text3.includes(text)) {
      return false;
    }
    if (memberRoleFilter !== 'all' && getMemberRole(item) !== memberRoleFilter) {
      return false;
    }
    if (memberLockFilter === 'locked' && item?.locked !== true) {
      return false;
    }
    if (memberLockFilter === 'active' && item?.locked === true) {
      return false;
    }
    return true;
  });
}
function updateSelectedCount() {
  $('selected-count').textContent = selected.size;
  $('send-btn').disabled = selected.size === 0 || sending;
}
function selectAllVisible() {
  getVisibleMembers().forEach((item) => selected.add(item.id));
  renderMembers();
  updateSelectedCount();
}
function selectByStatus(arg) {
  const set = new Set(arg);
  selected.clear();
  getVisibleMembers()
    .filter((item) => set.has(getSendStatus(item)))
    .forEach((item) => selected.add(item.id));
  renderMembers();
  updateSelectedCount();
}
function deselectAll() {
  selected.clear();
  renderMembers();
  updateSelectedCount();
}
async function pickAttachments() {
  const res = await window.zalo.pickFiles();
  if (res.files && res.files.length) {
    for (const item of res.files) {
      if (!attachments.find((item2) => item2.path === item.path)) {
        attachments.push(item);
      }
    }
    renderAttachments();
  }
}
function renderAttachments() {
  $('attach-count').textContent = attachments.length + ' tệp';
  const attachListEl = $('attach-list');
  attachListEl.innerHTML = attachments
    .map(
      (item, idx) =>
        '\n      <div class="attach-item">\n        <span>' +
        ICN.file +
        ' ' +
        esc(item.name) +
        '</span>\n        <button data-i="' +
        idx +
        '" title="Xóa">✖</button>\n      </div>',
    )
    .join('');
  attachListEl.querySelectorAll('button').forEach((item) => {
    item.addEventListener('click', () => {
      attachments.splice(Number(item.dataset.i), 1);
      renderAttachments();
    });
  });
}
function getCurrentAutoPost() {
  let found = autoPosts.find((item) => item.id === currentAutoPostId);
  if (!found) {
    found = autoPosts[0];
    currentAutoPostId = found?.id || 'post-1';
  }
  return found;
}
function renderAutoPostSelector() {
  const autoPostSelectEl = $('auto-post-select');
  if (!autoPostSelectEl) {
    return;
  }
  autoPostSelectEl.innerHTML = autoPosts
    .map((item, idx) => {
      const val = item.title || 'Bài đăng ' + (idx + 1);
      return '<option value="' + esc(item.id) + '">' + esc(val) + '</option>';
    })
    .join('');
  autoPostSelectEl.value = currentAutoPostId;
}
function rememberGroupNames(arg) {
  (arg || []).forEach((item) => {
    const str = String(item.groupId || item.id || '');
    if (str) {
      autoGroupNames[str] = item.groupName || autoGroupNames[str] || str;
    }
  });
}
function setAutoGroupSelection(arg) {
  rememberGroupNames(arg);
  selectedAutoGroupIds = new Set(
    (arg || []).map((item) => String(item.groupId || item.id || '')).filter(Boolean),
  );
  renderAutoGroupList();
}
function updateAutoGroupCount() {
  const autoGroupCountEl = $('auto-group-count');
  if (autoGroupCountEl) {
    autoGroupCountEl.textContent = selectedAutoGroupIds.size + ' / ' + autoGroups.length;
  }
}
function renderAutoGroupList() {
  const autoGroupListEl = $('auto-group-list');
  if (!autoGroupListEl) {
    return;
  }
  updateAutoGroupCount();
  if (!autoGroups.length) {
    updatePagination('auto-group', 0, 1, 1);
    autoGroupListEl.innerHTML =
      '<div class="empty-state">Bấm "Lấy nhóm" để tải danh sách nhóm bạn đang tham gia.</div>';
    return;
  }
  const text = autoGroupFilter.trim().toLowerCase();
  const list = autoGroups.filter(
    (item) =>
      !text ||
      (item.groupName || '').toLowerCase().includes(text) ||
      String(item.groupId).includes(text),
  );
  if (!list.length) {
    updatePagination('auto-group', 0, 1, 1);
    autoGroupListEl.innerHTML = '<div class="empty-state">Không tìm thấy nhóm phù hợp.</div>';
    return;
  }
  const val = paginateList(list, autoGroupPage);
  autoGroupPage = val.currentPage;
  updatePagination('auto-group', list.length, val.currentPage, val.totalPages);
  autoGroupListEl.innerHTML = val.items
    .map((item) => {
      const str = String(item.groupId);
      const val2 = selectedAutoGroupIds.has(str);
      const val3 = item.avatar
        ? '<img class="member-avatar" src="' +
          esc(fixUrl(item.avatar)) +
          '" referrerpolicy="no-referrer" onerror="this.style.visibility=\'hidden\'" />'
        : '<div class="member-avatar"></div>';
      const val4 = item.total ? item.total + ' TV' : '';
      return (
        '\n      <div class="member-row ' +
        (val2 ? 'selected' : '') +
        '" data-gid="' +
        esc(str) +
        '">\n        <input type="checkbox" ' +
        (val2 ? 'checked' : '') +
        ' />\n        ' +
        val3 +
        '\n        <span class="member-name">' +
        esc(item.groupName || str) +
        '</span>\n        <span class="member-status">' +
        esc(val4) +
        '</span>\n        <span class="member-uid">' +
        esc(str) +
        '</span>\n      </div>'
      );
    })
    .join('');
  autoGroupListEl.querySelectorAll('.member-row').forEach((item) => {
    item.addEventListener('click', (ev) => {
      const gid = item.dataset.gid;
      if (ev.target.tagName !== 'INPUT') {
        const el = item.querySelector('input');
        el.checked = !el.checked;
      }
      const checked = item.querySelector('input').checked;
      if (checked) {
        selectedAutoGroupIds.add(gid);
      } else {
        selectedAutoGroupIds.delete(gid);
      }
      item.classList.toggle('selected', checked);
      const val2 = getCurrentAutoPost();
      if (val2) {
        val2.groups = getSelectedAutoGroups();
      }
      updateAutoGroupCount();
      updateAutoPostSummary();
    });
  });
}
function renderAutoPostAttachments() {
  const val = getCurrentAutoPost();
  const autoAttachListEl = $('auto-attach-list');
  if (!val || !autoAttachListEl) {
    return;
  }
  $('auto-attach-count').textContent = val.attachments.length + ' tệp';
  autoAttachListEl.innerHTML = val.attachments
    .map(
      (item, idx) =>
        '\n      <div class="attach-item">\n        <span>' +
        ICN.file +
        ' ' +
        esc(item.name) +
        '</span>\n        <button data-i="' +
        idx +
        '" title="Xóa">✖</button>\n      </div>',
    )
    .join('');
  autoAttachListEl.querySelectorAll('button').forEach((item) => {
    item.addEventListener('click', () => {
      val.attachments.splice(Number(item.dataset.i), 1);
      renderAutoPostAttachments();
      updateAutoPostSummary();
    });
  });
}
function applyCurrentAutoPostToForm() {
  const val = getCurrentAutoPost();
  if (!val) {
    return;
  }
  $('auto-post-title').value = val.title || '';
  $('auto-content-input').value = val.content || '';
  setAutoGroupSelection(val.groups || []);
  renderAutoPostAttachments();
  renderAutoPostSelector();
  updateAutoPostSummary();
}
function saveCurrentAutoPostFromForm() {
  const val = getCurrentAutoPost();
  if (!val) {
    return null;
  }
  val.title = $('auto-post-title').value.trim() || val.title || 'Bài đăng';
  val.content = $('auto-content-input').value;
  val.groups = getSelectedAutoGroups();
  renderAutoPostSelector();
  updateAutoPostSummary();
  return val;
}
function updateAutoPostSummary() {
  const val = getConfiguredAutoPosts();
  const val2 = val.reduce((acc, item) => acc + item.groups.length, 0);
  if (!val.length) {
    setAutoStatus('Mỗi bài đăng có nội dung, đính kèm và danh sách nhóm riêng.');
    return;
  }
  setAutoStatus('Đã cấu hình ' + val.length + ' bài đăng, tổng ' + val2 + ' lượt gửi nhóm.');
}
function getConfiguredAutoPosts() {
  return autoPosts
    .map((item, idx) => ({
      ...item,
      title: item.title || 'Bài đăng ' + (idx + 1),
      groups: Array.isArray(item.groups) ? item.groups : [],
      attachments: Array.isArray(item.attachments) ? item.attachments : [],
    }))
    .filter((item) => item.groups.length && (item.content.trim() || item.attachments.length));
}
async function pickAutoAttachments() {
  const val = getCurrentAutoPost();
  if (!val) {
    return;
  }
  const res = await window.zalo.pickFiles();
  if (res.files && res.files.length) {
    for (const item of res.files) {
      if (!val.attachments.find((item2) => item2.path === item.path)) {
        val.attachments.push(item);
      }
    }
    renderAutoPostAttachments();
    updateAutoPostSummary();
  }
}
function addAutoPost() {
  saveCurrentAutoPostFromForm();
  const val = autoPosts.length + 1;
  const obj = {
    id: 'post-' + Date.now(),
    title: 'Bài đăng ' + val,
    content: '',
    attachments: [],
    groups: [],
  };
  autoPosts.push(obj);
  currentAutoPostId = obj.id;
  applyCurrentAutoPostToForm();
}
async function deleteAutoPost() {
  if (autoPosts.length <= 1) {
    return notify('Cần giữ ít nhất một bài đăng nhóm.', 'warning');
  }
  const val = getCurrentAutoPost();
  if (!(await confirmAsync('Xóa ' + (val?.title || 'bài đăng') + '?'))) {
    return;
  }
  autoPosts = autoPosts.filter((item) => item.id !== currentAutoPostId);
  currentAutoPostId = autoPosts[0].id;
  applyCurrentAutoPostToForm();
}
function saveAutoPost() {
  const val = saveCurrentAutoPostFromForm();
  if (!val) {
    return;
  }
  notify('Đã lưu ' + val.title + ': ' + val.groups.length + ' nhóm.', 'info');
}
function getSelectedAutoGroups() {
  return [...selectedAutoGroupIds].filter(Boolean).map((item) => ({
    groupId: item,
    groupName: autoGroupNames[item] || item,
  }));
}
function getAutoIntervalMs() {
  const val = Math.max(1, Number($('auto-interval-value').value) || 0);
  const value = $('auto-interval-unit').value;
  return val * (value === 'hour' ? 3600000 : 60000);
}
function setAutoStatus(arg, arg2 = false) {
  const autoSendStatusEl = $('auto-send-status');
  if (!autoSendStatusEl) {
    return;
  }
  autoSendStatusEl.textContent = arg;
  autoSendStatusEl.classList.toggle('auto-active', arg2);
}
function renderAutoGroups(arg) {
  autoGroups = arg || [];
  autoGroupPage = 1;
  rememberGroupNames(autoGroups);
  setAutoGroupSelection(getCurrentAutoPost()?.groups || []);
}
async function refreshAutoGroups() {
  const refreshAutoGroupsBtnEl = $('refresh-auto-groups-btn');
  setBtnLoading(refreshAutoGroupsBtnEl, true);
  refreshAutoGroupsBtnEl.disabled = true;
  try {
    const joinedGroups = await window.zalo.listJoinedGroups();
    if (!joinedGroups.ok) {
      notify('Không lấy được danh sách nhóm: ' + (joinedGroups.error || ''), 'warning');
      return;
    }
    renderAutoGroups(joinedGroups.groups || []);
    setAutoStatus(
      'Đã lấy ' + (joinedGroups.groups?.length || 0) + ' nhóm. Chọn nhóm và bật autosend.',
    );
  } catch (val) {
    notify('Lỗi lấy nhóm: ' + (val?.message || val), 'error');
  } finally {
    setBtnLoading(refreshAutoGroupsBtnEl, false);
    refreshAutoGroupsBtnEl.disabled = false;
  }
}
async function refreshAutoSendState() {
  try {
    const autoGroupSendState = await window.zalo.getAutoGroupSendState();
    const val = autoGroupSendState.state || {};
    if (val.active) {
      setAutoStatus(
        'Đang bật: ' +
          (val.posts?.length || 0) +
          ' bài, ' +
          (val.groups?.length || 0) +
          ' lượt nhóm, mỗi ' +
          intervalText(val.intervalMs) +
          '. Lần tới: ' +
          formatNextRun(val.nextRunAt),
        true,
      );
    }
  } catch {}
}
async function startAutoGroupSend() {
  saveCurrentAutoPostFromForm();
  const val = getConfiguredAutoPosts();
  if (!val.length) {
    return notify('Cấu hình ít nhất một bài đăng có nội dung/đính kèm và nhóm nhận.', 'warning');
  }
  const val2 = getAutoIntervalMs();
  const val3 = val.reduce((acc, item) => acc + item.groups.length, 0);
  if (
    !(await confirmAsync(
      'Bật autosend định kỳ cho ' +
        val.length +
        ' bài đăng / ' +
        val3 +
        ' lượt nhóm?\nChu kỳ: ' +
        intervalText(val2),
    ))
  ) {
    return;
  }
  const res = await window.zalo.startAutoGroupSend({
    posts: val,
    intervalMs: val2,
    delayMs: Number(settings.delayMs) || 0,
    randomizeIcon: !!settings.randomizeIcon,
  });
  if (!res.ok) {
    return notify('Bật autosend thất bại: ' + (res.error || ''), 'warning');
  }
  const val4 = res.state || {};
  setAutoStatus(
    'Đã bật: ' +
      (val4.posts?.length || val.length) +
      ' bài, ' +
      (val4.groups?.length || val3) +
      ' lượt nhóm, mỗi ' +
      intervalText(val4.intervalMs) +
      '. Lần tới: ' +
      formatNextRun(val4.nextRunAt),
    true,
  );
}
async function stopAutoGroupSend() {
  const res = await window.zalo.stopAutoGroupSend();
  if (!res.ok) {
    return notify('Tắt autosend thất bại: ' + (res.error || ''), 'warning');
  }
  setAutoStatus('Đã tắt autosend định kỳ.');
}
function appendAutoGroupLog(arg) {
  const sendLogEl = $('send-log');
  const divEl = document.createElement('div');
  const val = arg.status === 'fail' || arg.type === 'error' ? 'fail' : 'ok';
  divEl.className = 'log-line ' + val;
  const val2 = arg.postTitle ? arg.postTitle + ' -> ' : '';
  const val3 = arg.groupName
    ? '' + val2 + arg.groupName + ' (' + arg.groupId + ')'
    : 'Autosend nhóm';
  let text = '';
  if (arg.type === 'start') {
    text = 'Bắt đầu gửi autosend ' + (arg.total || 0) + ' lượt nhóm';
  } else if (arg.type === 'finish') {
    text = 'Hoàn tất autosend: OK ' + (arg.success || 0) + ' | Lỗi ' + (arg.fail || 0);
  } else if (arg.type === 'error') {
    text = 'Lỗi autosend: ' + (arg.error || 'Thất bại');
  } else {
    text = arg.status === 'ok' ? 'Đã gửi nhóm' : 'Lỗi: ' + (arg.error || 'Thất bại');
  }
  divEl.innerHTML =
    '<span class="log-time">' +
    nowTime() +
    '</span>' +
    ('<span class="log-uid">' + esc(val3) + '</span>') +
    ('<span class="log-msg">' + esc(text) + '</span>');
  sendLogEl.appendChild(divEl);
  sendLogEl.scrollTop = sendLogEl.scrollHeight;
}
function setJoinStatus(arg, arg2 = false) {
  const joinGroupStatusEl = $('join-group-status');
  if (!joinGroupStatusEl) {
    return;
  }
  joinGroupStatusEl.textContent = arg;
  joinGroupStatusEl.classList.toggle('auto-active', arg2);
}
function renderJoinGroupInfo(arg) {
  const joinGroupInfoEl = $('join-group-info');
  if (!arg) {
    joinGroupInfoEl.classList.add('hidden');
    return;
  }
  joinGroupInfoEl.classList.remove('hidden');
  $('join-group-name').textContent = arg.groupName || 'Nhóm Zalo';
  $('join-group-members').textContent = arg.totalMember
    ? arg.totalMember + ' thành viên'
    : arg.groupId
      ? 'ID: ' + arg.groupId
      : '';
  $('join-group-desc').textContent = arg.desc || '';
  const joinGroupAvatarEl = $('join-group-avatar');
  if (arg.avatar) {
    joinGroupAvatarEl.src = fixUrl(arg.avatar);
    joinGroupAvatarEl.classList.remove('hidden');
  } else {
    joinGroupAvatarEl.removeAttribute('src');
    joinGroupAvatarEl.classList.add('hidden');
  }
}
async function previewJoinGroup() {
  const text = $('join-link-input').value.trim();
  if (!text) {
    return notify('Nhập link nhóm trước.', 'warning');
  }
  const previewJoinGroupBtnEl = $('preview-join-group-btn');
  setBtnLoading(previewJoinGroupBtnEl, true);
  previewJoinGroupBtnEl.disabled = true;
  try {
    const joinGroupInfo = await window.zalo.getJoinGroupInfo(text);
    if (!joinGroupInfo.ok) {
      renderJoinGroupInfo(null);
      setJoinStatus('Không lấy được thông tin nhóm: ' + (joinGroupInfo.error || ''), false);
      return;
    }
    renderJoinGroupInfo(joinGroupInfo.group);
    setJoinStatus('Đã lấy thông tin nhóm. Có thể bấm Tham gia.', true);
  } catch (val) {
    notify('Lỗi xem thông tin nhóm: ' + (val?.message || val), 'error');
  } finally {
    setBtnLoading(previewJoinGroupBtnEl, false);
    previewJoinGroupBtnEl.disabled = false;
  }
}
async function joinGroupByLink() {
  const text = $('join-link-input').value.trim();
  if (!text) {
    return notify('Nhập link nhóm trước.', 'warning');
  }
  if (!(await confirmAsync('Tham gia nhóm theo link này?'))) {
    return;
  }
  const joinGroupBtnEl = $('join-group-btn');
  setBtnLoading(joinGroupBtnEl, true);
  joinGroupBtnEl.disabled = true;
  try {
    const res = await window.zalo.joinGroupByLink(text);
    if (!res.ok) {
      setJoinStatus('Tham gia thất bại: ' + (res.error || ''), false);
      return;
    }
    setJoinStatus(res.message || 'Đã gửi yêu cầu tham gia nhóm.', true);
    refreshAutoGroups();
  } catch (val) {
    notify('Lỗi tham gia nhóm: ' + (val?.message || val), 'error');
  } finally {
    setBtnLoading(joinGroupBtnEl, false);
    joinGroupBtnEl.disabled = false;
  }
}
async function sendToSelected() {
  if (sending) {
    await window.zalo.cancelSend();
    return;
  }
  const list = [...selected];
  if (!list.length) {
    return;
  }
  const list2 = list.map(
    (item) =>
      members.find((item2) => item2.id === item) || {
        id: item,
      },
  );
  const list3 = list2.filter((item) => !String(item.sendId || '').trim());
  const list4 = list2.filter((item) => String(item.sendId || '').trim());
  if (list3.length) {
    notify(
      'Bỏ qua ' + list3.length + ' thành viên: chưa có UID Web 9 số của tài khoản hiện tại.',
      'warning',
    );
  }
  if (!list4.length) {
    return;
  }
  const list5 = list4.map((item) => ({
    id: item.id,
    sendId: item.sendId,
  }));
  const value = $('content-input').value;
  const val = Number(settings.delayMs) || 0;
  const val2 = !!settings.randomizeIcon;
  if (!value.trim() && !attachments.length) {
    notify('Nhập nội dung hoặc đính kèm tệp trước khi gửi.', 'warning');
    return;
  }
  if (
    !(await confirmAsync(
      'Gửi tin nhắn riêng cho ' +
        list5.length +
        ' người?\nDelay random mỗi tin: ' +
        randomDelayText(val),
    ))
  ) {
    return;
  }
  sending = true;
  const sendBtnEl = $('send-btn');
  sendBtnEl.innerHTML = ICN.square + ' Dừng gửi';
  sendBtnEl.disabled = false;
  renderGroupProgressFromMembers('Bat dau gui tiep...');
  clearSendLog();
  const val3 = window.zalo.onSendProgress((payload) => {
    const val4 = payload.status === 'rotate' || payload.status === 'rotate-fail';
    if (val4) {
      if (payload.status === 'rotate') {
        proxyState.activeId = payload.proxyId || proxyState.activeId;
        proxyManagerStatus =
          'Đã xoay proxy lần ' +
          (payload.rotationNumber || '?') +
          ': ' +
          (payload.proxyLabel || 'proxy mới') +
          '.';
      } else {
        proxyManagerStatus = 'Không thể xoay proxy: ' + (payload.error || 'không rõ lỗi');
      }
      renderProxyManager();
    } else if (payload.status === 'ok' || payload.status === 'fail') {
      const found = members.find((item) => item.id === payload.uid);
      if (found) {
        found.sendStatus = payload.status === 'ok' ? 'sent' : 'failed';
        found.lastError = payload.error || '';
        found.sentAt = Date.now();
        updateCampaignSummary();
        renderMembers();
      }
    }
    updateDashProgress(payload);
    appendSendLog(payload);
  });
  try {
    const res = await window.zalo.sendMessages({
      targets: list5,
      content: value,
      attachments: attachments,
      delayMs: val,
      randomizeIcon: val2,
      groupId: currentSavedKey || currentGroupId,
    });
    if (res.ok) {
      finishDashProgress(res);
    } else {
      notify('Gửi thất bại: ' + (res.error || ''), 'warning');
    }
  } catch (val4) {
    notify('Lỗi: ' + (val4?.message || val4), 'error');
  } finally {
    if (val3) {
      val3();
    }
    sending = false;
    sendBtnEl.innerHTML = ICN.send + ' Gửi cho người đã chọn';
    updateSelectedCount();
    refreshStats();
  }
}
function showDashProgress(arg) {
  $('dash-idle').classList.add('hidden');
  $('dash-progress').classList.remove('hidden');
  $('dash-progress-fill').style.width = '0%';
  $('dash-sent').textContent = '0';
  $('dash-ok').textContent = '0';
  $('dash-err').textContent = '0';
  $('dash-remain').textContent = arg;
  $('dash-current').textContent = 'Bắt đầu gửi...';
}
function updateDashProgress(arg) {
  if (arg.status === 'rotate') {
    renderGroupProgressFromMembers(
      'Đã xoay proxy lần ' + (arg.rotationNumber || '?') + ': ' + (arg.proxyLabel || 'proxy mới'),
    );
    return;
  }
  if (arg.status === 'rotate-fail') {
    renderGroupProgressFromMembers('Không thể xoay proxy: ' + (arg.error || 'không rõ lỗi'));
    return;
  }
  if (arg.status === 'skip') {
    renderGroupProgressFromMembers('Bỏ qua UID ' + arg.uid + (arg.error ? ' - ' + arg.error : ''));
    return;
  }
  renderGroupProgressFromMembers(
    (arg.status === 'ok' ? 'OK ' : 'FAIL ') +
      ('UID ' + arg.uid) +
      (arg.error ? ' - ' + arg.error : ''),
  );
}
function finishDashProgress(arg) {
  renderGroupProgressFromMembers(
    'Hoan tat: OK ' +
      arg.success +
      ' | Loi ' +
      arg.fail +
      (arg.stopReason ? ' (' + arg.stopReason + ')' : arg.cancelled ? ' (da dung)' : ''),
  );
}
function clearSendLog() {
  $('send-log').innerHTML = '';
}
function nowTime() {
  const date = new Date();
  return date.toLocaleTimeString('vi-VN', {
    hour12: false,
  });
}
function appendSendLog(arg) {
  const sendLogEl = $('send-log');
  if (arg.status === 'rotate' || arg.status === 'rotate-fail') {
    const val4 = arg.status === 'rotate';
    const divEl2 = document.createElement('div');
    divEl2.className = 'log-line ' + (val4 ? 'info' : 'fail');
    divEl2.innerHTML =
      '<span class="log-time">' +
      nowTime() +
      '</span><span class="log-uid">Proxy</span>' +
      ('<span class="log-msg">' +
        (val4
          ? '↻ Đã xoay lần ' +
            esc(arg.rotationNumber || '?') +
            ': ' +
            esc(arg.proxyLabel || 'proxy mới')
          : ICN.x + ' Không thể xoay: ' + esc(arg.error || 'không rõ lỗi')) +
        '</span>');
    sendLogEl.appendChild(divEl2);
    sendLogEl.scrollTop = sendLogEl.scrollHeight;
    return;
  }
  const found = members.find((item) => item.id === arg.uid);
  const val = found ? found.name + ' (' + arg.uid + ')' : arg.uid;
  const val2 = arg.status === 'ok';
  const val3 = arg.status === 'skip';
  const divEl = document.createElement('div');
  divEl.className = 'log-line ' + (val2 ? 'ok' : val3 ? 'info' : 'fail');
  divEl.innerHTML =
    '<span class="log-time">' +
    nowTime() +
    '</span>' +
    ('<span class="log-uid">' + esc(val) + '</span>') +
    ('<span class="log-msg">' +
      (val2
        ? ICN.check + ' Đã gửi'
        : val3
          ? '↷ ' + esc(arg.error || 'Đã bỏ qua')
          : ICN.x + ' ' + esc(arg.error || 'Thất bại')) +
      '</span>');
  sendLogEl.appendChild(divEl);
  sendLogEl.scrollTop = sendLogEl.scrollHeight;
}
async function refreshStats() {
  const stats = await window.zalo.getStats();
  $('stat-scanned').textContent = stats.totalScanned || 0;
  $('stat-groups').textContent = stats.groupCount || 0;
  $('stat-success').textContent = stats.totalSuccess || 0;
  $('stat-fail').textContent = stats.totalFail || 0;
  const savedGroups = await window.zalo.listSavedGroups();
  const dashGroupsEl = $('dash-groups');
  const val = savedGroups.groups || [];
  if (!val.length) {
    dashGroupsEl.innerHTML = '<div class="dash-idle">Chưa lưu nhóm nào.</div>';
  } else {
    dashGroupsEl.innerHTML = val
      .map(
        (item) =>
          '\n      <div class="dash-group-row">\n        <span class="g-name">' +
          esc(item.groupName) +
          '</span>\n        <span class="g-count">' +
          item.total +
          ' TV</span>\n      </div>',
      )
      .join('');
  }
}
async function resetStats() {
  if (!(await confirmAsync('Reset toàn bộ số liệu tin đã gửi?'))) {
    return;
  }
  await window.zalo.resetStats();
  members = members.map((item) => ({
    ...item,
    sendStatus: 'pending',
    sentAt: null,
    sentBy: '',
    lastError: '',
  }));
  updateCampaignSummary();
  renderMembers();
  refreshStats();
}
async function loadSettings() {
  settings = await window.zalo.getSettings();
  applyTheme(settings.theme);
  $('set-delay').value = settings.delayMs;
  $('set-randomize').checked = !!settings.randomizeIcon;
}
async function saveSettings() {
  settings.delayMs = Math.max(0, Number($('set-delay').value) || 0);
  settings.randomizeIcon = $('set-randomize').checked;
  await window.zalo.saveSettings(settings);
  const settingsSavedEl = $('settings-saved');
  settingsSavedEl.textContent = '✓ Đã lưu';
  setTimeout(() => (settingsSavedEl.textContent = ''), 2000);
}
async function logout() {
  if (sending) {
    return notify('Đang gửi tin, không thể đăng xuất.', 'warning');
  }
  rememberCurrentWorkspace();
  await window.zalo.stopAutoGroupSend();
  await window.zalo.logout();
  clearWorkState();
  $('app-screen').classList.add('hidden');
  $('login-screen').classList.remove('hidden');
  $('cookie-input').value = '';
  $('login-error').textContent = '';
  resetChatState();
  switchTab('chat');
  refreshAccounts();
}
function init() {
  $('login-btn').addEventListener('click', tryLogin);
  $('cookie-input').addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && ev.ctrlKey) {
      tryLogin();
    }
  });
  $('toggle-ua').addEventListener('click', () => {
    $('ua-input').classList.toggle('hidden');
  });
  $('qr-btn').addEventListener('click', loginByQr);
  document.querySelectorAll('.login-tab').forEach((item) => {
    item.addEventListener('click', () => switchLoginMode(item.dataset.mode));
  });
  $('add-account-btn').addEventListener('click', () => {
    $('login-forms').classList.remove('hidden');
  });
  document.querySelectorAll('.rail-btn[data-tab]').forEach((item) => {
    item.addEventListener('click', () => switchTab(item.dataset.tab));
  });
  document.querySelectorAll('[data-tool-tab]').forEach((item) => {
    item.addEventListener('click', () => switchTab(item.dataset.toolTab));
  });
  bindProxyManager();
  ['chat-conversation-list', 'chat-message-list', 'rail-accounts'].forEach((item) => {
    const val = $(item);
    if (!val) {
      return;
    }
    val.addEventListener(
      'wheel',
      (ev) => {
        if (Math.abs(ev.deltaY) <= Math.abs(ev.deltaX) || val.scrollHeight <= val.clientHeight) {
          return;
        }
        const val2 = ev.deltaMode === 1 ? 20 : ev.deltaMode === 2 ? val.clientHeight : 1;
        const scrollTop = val.scrollTop;
        val.scrollTop += ev.deltaY * val2;
        if (val.scrollTop !== scrollTop) {
          ev.preventDefault();
        }
      },
      {
        passive: false,
      },
    );
  });
  document.addEventListener('dragenter', (ev) => {
    if (!isFileDrag(ev)) {
      return;
    }
    ev.preventDefault();
    clearTimeout(chatDropHideTimer);
    if (chatActiveContact) {
      $('chat-drop-overlay').classList.remove('hidden');
    }
  });
  document.addEventListener('dragover', (ev) => {
    if (!isFileDrag(ev)) {
      return;
    }
    ev.preventDefault();
    ev.dataTransfer.dropEffect = 'copy';
    clearTimeout(chatDropHideTimer);
    if (chatActiveContact) {
      $('chat-drop-overlay').classList.remove('hidden');
    }
  });
  document.addEventListener('dragleave', () => {
    clearTimeout(chatDropHideTimer);
    chatDropHideTimer = setTimeout(hideChatDropOverlay, 90);
  });
  document.addEventListener('drop', (ev) => {
    if (!isFileDrag(ev)) {
      return;
    }
    ev.preventDefault();
    clearTimeout(chatDropHideTimer);
    hideChatDropOverlay();
    if (chatActiveContact) {
      addDroppedChatFiles(ev.dataTransfer.files);
    } else {
      notify('Hãy chọn một cuộc trò chuyện trước khi thả file.', 'warning');
    }
  });
  $('chat-refresh-btn').addEventListener('click', () => loadChatContacts(true));
  $('chat-history-sync-btn').addEventListener('click', syncChatHistoryManually);
  $('chat-search-input').addEventListener('input', (ev) => {
    chatSearch = ev.target.value;
    renderChatConversationList();
  });
  document.querySelectorAll('[data-chat-filter]').forEach((item) => {
    item.addEventListener('click', () => {
      chatFilter = item.dataset.chatFilter;
      document.querySelectorAll('[data-chat-filter]').forEach((item2) => {
        item2.classList.toggle('active', item2 === item);
      });
      renderChatConversationList();
    });
  });
  $('chat-message-input').addEventListener('input', (ev) => {
    ev.target.style.height = 'auto';
    ev.target.style.height = Math.min(130, ev.target.scrollHeight) + 'px';
    updateChatMentionPicker();
  });
  $('chat-message-input').addEventListener('paste', pasteChatClipboardImage);
  $('chat-message-input').addEventListener('keydown', (ev) => {
    if (handleChatMentionKeydown(ev)) {
      return;
    }
    if (ev.key === 'Enter' && !ev.shiftKey) {
      ev.preventDefault();
      sendCurrentChatMessage();
    }
  });
  $('chat-send-btn').addEventListener('click', sendCurrentChatMessage);
  $('chat-attach-btn').addEventListener('click', pickChatAttachments);
  document.querySelectorAll('[data-sticker-tab]').forEach((item) => {
    item.addEventListener('click', () => setChatStickerTab(item.dataset.stickerTab));
  });
  $('chat-sticker-search-input').addEventListener('input', scheduleChatStickerSearch);
  $('chat-custom-sticker-toggle').addEventListener('click', () => {
    const chatCustomStickerFormEl = $('chat-custom-sticker-form');
    const val = chatCustomStickerFormEl.classList.contains('hidden');
    chatCustomStickerFormEl.classList.toggle('hidden', !val);
    $('chat-custom-sticker-toggle').textContent = val ? 'Đóng' : '+ Thêm WebP';
    if (val) {
      requestAnimationFrame(() => $('chat-custom-sticker-url').focus());
    }
  });
  $('chat-custom-sticker-url').addEventListener('input', updateCustomChatStickerPreview);
  $('chat-custom-sticker-url').addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      sendCustomChatSticker();
    }
  });
  $('chat-custom-sticker-send').addEventListener('click', sendCustomChatSticker);
  $('chat-active-avatar').addEventListener('click', () =>
    openChatImageViewer($('chat-active-avatar').src),
  );
  $('chat-image-viewer-close').addEventListener('click', closeChatImageViewer);
  $('chat-image-viewer').addEventListener('click', (ev) => {
    if (ev.target === ev.currentTarget) {
      closeChatImageViewer();
    }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !$('chat-image-viewer').classList.contains('hidden')) {
      closeChatImageViewer();
    }
    if (ev.key === 'Escape' && !$('chat-user-profile-overlay').classList.contains('hidden')) {
      closeChatUserProfile();
    }
    if (ev.key === 'Escape' && !$('chat-message-context-menu').classList.contains('hidden')) {
      hideChatMessageMenu();
    }
    if (ev.key === 'Escape' && !$('chat-sticker-picker').classList.contains('hidden')) {
      hideChatStickerPicker();
    }
  });
  $('chat-pinned-message').addEventListener('click', (ev) =>
    scrollToChatMessage(ev.currentTarget.dataset.pinnedMessageId),
  );
  $('chat-selection-close').addEventListener('click', stopChatMessageSelection);
  document.addEventListener('pointerdown', (ev) => {
    const chatMessageContextMenuEl = $('chat-message-context-menu');
    if (
      !chatMessageContextMenuEl.classList.contains('hidden') &&
      !chatMessageContextMenuEl.contains(ev.target) &&
      !ev.target.closest?.('[data-react-message]')
    ) {
      hideChatMessageMenu();
    }
    const chatStickerPickerEl = $('chat-sticker-picker');
    if (
      !chatStickerPickerEl.classList.contains('hidden') &&
      !chatStickerPickerEl.contains(ev.target) &&
      !ev.target.closest?.('#chat-emoji-btn')
    ) {
      hideChatStickerPicker();
    }
  });
  $('chat-emoji-btn').addEventListener('click', (ev) => {
    ev.stopPropagation();
    toggleChatStickerPicker();
  });
  $('chat-pin-btn').addEventListener('click', toggleActiveChatPin);
  $('chat-user-profile-close').addEventListener('click', closeChatUserProfile);
  $('chat-user-profile-overlay').addEventListener('click', (ev) => {
    if (ev.target === ev.currentTarget) {
      closeChatUserProfile();
    }
  });
  $('chat-user-profile-primary').addEventListener('click', handleChatUserProfilePrimary);
  $('chat-user-profile-message').addEventListener('click', messageChatUserProfile);
  $('chat-rename-btn').addEventListener('click', openChatLocalNameDialog);
  $('chat-local-name-close').addEventListener('click', closeChatLocalNameDialog);
  $('chat-local-name-save').addEventListener('click', () =>
    saveChatLocalName($('chat-local-name-input').value),
  );
  $('chat-local-name-reset').addEventListener('click', () => saveChatLocalName(''));
  $('chat-local-name-overlay').addEventListener('click', (ev) => {
    if (ev.target === ev.currentTarget) {
      closeChatLocalNameDialog();
    }
  });
  $('chat-local-name-input').addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      saveChatLocalName(ev.currentTarget.value);
    } else if (ev.key === 'Escape') {
      closeChatLocalNameDialog();
    }
  });
  $('chat-voice-call-btn').addEventListener('click', () => startChatCall(false));
  $('chat-video-call-btn').addEventListener('click', () => startChatCall(true));
  $('chat-info-btn').addEventListener('click', () => {
    if (!chatActiveContact) {
      return;
    }
    const val =
      chatActiveContact.type === 'group'
        ? chatDisplayName(chatActiveContact) +
          '\n' +
          (chatActiveContact.memberCount || chatActiveContact.memberIds?.length || 0) +
          ' thành viên\nID: ' +
          chatActiveContact.id
        : '' +
          chatDisplayName(chatActiveContact) +
          (chatActiveContact.localName ? '\nTên Zalo: ' + chatActiveContact.name : '') +
          '\nUID: ' +
          chatActiveContact.id;
    notify(val, 'info');
  });
  $('chat-call-close').addEventListener('click', () => closeChatCall('close'));
  $('chat-call-end').addEventListener('click', () => closeChatCall('hangup'));
  $('chat-call-overlay').addEventListener('click', (ev) => {
    if (ev.target === ev.currentTarget) {
      closeChatCall('overlay');
    }
  });
  window.zalo.onChatMessage((payload) => appendChatMessage(payload));
  window.zalo.onChatHistory(appendChatHistoryBatch);
  window.zalo.onChatHistorySync(handleChatHistorySyncProgress);
  window.zalo.onChatGroupEvent(handleChatGroupEvent);
  window.zalo.onChatReaction(applyChatReaction);
  window.zalo.onChatReactionBatch((payload) => {
    for (const item of payload?.items || []) {
      applyChatReaction(item);
    }
  });
  window.zalo.onChatMessageUndo(applyChatMessageUndo);
  window.zalo.onChatConnection(showChatConnection);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !chatActiveContact || !isChatWorkspaceVisible()) {
      return;
    }
    if (chatNeedsBottom.has(chatActiveContact.id)) {
      chatNeedsBottom.delete(chatActiveContact.id);
      renderChatMessages(true);
    }
  });
  $('theme-toggle').addEventListener('click', () => {
    const val = settings.theme === 'light' ? 'dark' : 'light';
    applyTheme(val);
    window.zalo.saveSettings({
      theme: val,
    });
  });
  document.querySelectorAll('.theme-opt').forEach((item) => {
    item.addEventListener('click', () => {
      applyTheme(item.dataset.theme);
      window.zalo.saveSettings({
        theme: item.dataset.theme,
      });
    });
  });
  $('scan-btn').addEventListener('click', scanMembers);
  $('group-input').addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      scanMembers();
    }
  });
  $('load-saved-btn').addEventListener('click', loadSavedGroup);
  $('delete-saved-btn').addEventListener('click', deleteSavedGroup);
  $('saved-select').addEventListener('dblclick', loadSavedGroup);
  $('search-input').addEventListener('input', (ev) => {
    filterText = ev.target.value;
    memberPage = 1;
    renderMembers();
  });
  $('member-role-filter').addEventListener('change', (ev) => {
    memberRoleFilter = ev.target.value;
    memberPage = 1;
    renderMembers();
  });
  $('member-lock-filter').addEventListener('change', (ev) => {
    memberLockFilter = ev.target.value;
    memberPage = 1;
    renderMembers();
  });
  $('member-page-prev').addEventListener('click', () => {
    memberPage -= 1;
    renderMembers();
  });
  $('member-page-next').addEventListener('click', () => {
    memberPage += 1;
    renderMembers();
  });
  $('select-all-btn').addEventListener('click', selectAllVisible);
  $('select-pending-btn').addEventListener('click', () => selectByStatus(['pending', 'failed']));
  $('select-failed-btn').addEventListener('click', () => selectByStatus(['failed']));
  $('deselect-btn').addEventListener('click', deselectAll);
  $('attach-btn').addEventListener('click', pickAttachments);
  $('send-btn').addEventListener('click', sendToSelected);
  $('refresh-auto-groups-btn').addEventListener('click', refreshAutoGroups);
  $('auto-group-search').addEventListener('input', (ev) => {
    autoGroupFilter = ev.target.value;
    autoGroupPage = 1;
    renderAutoGroupList();
  });
  $('auto-group-page-prev').addEventListener('click', () => {
    autoGroupPage -= 1;
    renderAutoGroupList();
  });
  $('auto-group-page-next').addEventListener('click', () => {
    autoGroupPage += 1;
    renderAutoGroupList();
  });
  bindProxyGate();
  bindLicenseGate();
  startGateFlow();
  $('auto-post-select').addEventListener('change', (ev) => {
    saveCurrentAutoPostFromForm();
    currentAutoPostId = ev.target.value;
    applyCurrentAutoPostToForm();
  });
  $('add-auto-post-btn').addEventListener('click', addAutoPost);
  $('delete-auto-post-btn').addEventListener('click', deleteAutoPost);
  $('save-auto-post-btn').addEventListener('click', saveAutoPost);
  $('auto-attach-btn').addEventListener('click', pickAutoAttachments);
  $('auto-post-title').addEventListener('input', () => {
    const val = getCurrentAutoPost();
    if (val) {
      val.title = $('auto-post-title').value;
    }
    renderAutoPostSelector();
  });
  $('auto-content-input').addEventListener('input', () => {
    const val = getCurrentAutoPost();
    if (val) {
      val.content = $('auto-content-input').value;
    }
  });
  $('start-auto-send-btn').addEventListener('click', startAutoGroupSend);
  $('stop-auto-send-btn').addEventListener('click', stopAutoGroupSend);
  window.zalo.onAutoGroupSendProgress((payload) => {
    appendAutoGroupLog(payload);
    if (payload.state?.active) {
      setAutoStatus(
        'Đang bật: ' +
          (payload.state.posts?.length || 0) +
          ' bài, ' +
          (payload.state.groups?.length || 0) +
          ' lượt nhóm, mỗi ' +
          intervalText(payload.state.intervalMs) +
          '. Lần tới: ' +
          formatNextRun(payload.state.nextRunAt),
        true,
      );
    } else if (payload.type === 'finish') {
      setAutoStatus(
        'Vừa gửi xong autosend: OK ' + (payload.success || 0) + ' | Lỗi ' + (payload.fail || 0),
        true,
      );
    }
    refreshStats();
  });
  $('refresh-stats').addEventListener('click', refreshStats);
  $('reset-stats').addEventListener('click', resetStats);
  $('clear-log').addEventListener('click', clearSendLog);
  $('preview-join-group-btn').addEventListener('click', previewJoinGroup);
  $('join-group-btn').addEventListener('click', joinGroupByLink);
  $('join-link-input').addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      previewJoinGroup();
    }
  });
  $('save-settings').addEventListener('click', saveSettings);
  $('logout-btn').addEventListener('click', logout);
  applyCurrentAutoPostToForm();
  loadSettings();
  refreshAccounts();
  window.zalo.getSavedCookie().then((res) => {
    if (res.cookie) {
      $('cookie-input').value = res.cookie;
    }
    if (res.imei) {
      $('imei-input').value = res.imei;
    }
    if (res.userAgent) {
      $('ua-input').value = res.userAgent;
    }
  });
}
init();
(function setupUpdates() {
  const zalo = window.zalo;
  if (!zalo || typeof zalo.getUpdateStatus !== 'function') {
    return;
  }
  let text = '';
  const divEl = document.createElement('div');
  divEl.className = 'update-banner hidden';
  divEl.innerHTML =
    '<span class="update-banner-text"></span><button type="button" class="btn btn-primary update-banner-apply">Cập nhật ngay</button><button type="button" class="update-banner-close" title="Để sau">×</button>';
  document.body.appendChild(divEl);
  function val(arg) {
    const val4 = arg.app || {};
    const val5 = arg.ui || {};
    if (val4.state === 'ready') {
      return {
        ready: true,
        key: 'app' + val4.version,
        text:
          'Đã tải bản ứng dụng ' +
          val4.version +
          '. Bấm "Cập nhật ngay" để cài (app sẽ tự mở lại).',
      };
    }
    if (val5.state === 'ready') {
      return {
        ready: true,
        key: 'ui' + val5.version,
        text:
          'Đã tải giao diện ' +
          val5.version +
          (val5.notes ? ' — ' + val5.notes : '') +
          '. Bấm "Cập nhật ngay" để áp dụng.',
      };
    }
    if (val4.state === 'downloading') {
      return {
        text: 'Đang tải bản ứng dụng ' + (val4.version || '') + '... ' + (val4.percent || 0) + '%',
      };
    }
    if (val4.state === 'verifying') {
      return {
        text: 'Đang kiểm tra chữ ký bản cập nhật...',
      };
    }
    if (val5.state === 'downloading') {
      return {
        text: 'Đang tải giao diện ' + (val5.version || '') + '...',
      };
    }
    if (val4.state === 'checking' || val5.state === 'checking') {
      return {
        text: 'Đang kiểm tra cập nhật...',
      };
    }
    if (val5.state === 'needs-app') {
      return {
        text:
          'Giao diện ' +
          val5.version +
          ' cần ứng dụng ' +
          val5.minShell +
          ' trở lên — sẽ tự cập nhật khi có bản ứng dụng mới.',
      };
    }
    if (val4.state === 'error') {
      return {
        err: true,
        text: 'Lỗi cập nhật ứng dụng: ' + (val4.error || 'không rõ'),
      };
    }
    if (val5.state === 'error') {
      return {
        err: true,
        text: 'Lỗi cập nhật giao diện: ' + (val5.error || 'không rõ'),
      };
    }
    if (arg.checkedAt) {
      return {
        text: 'Bạn đang dùng bản mới nhất.' + (val5.note ? ' ' + val5.note : ''),
      };
    }
    return {
      text: 'Chưa kiểm tra cập nhật.',
    };
  }
  function val2(arg) {
    if (!arg) {
      return;
    }
    const val4 = val(arg);
    const verAppEl = $('ver-app');
    if (verAppEl) {
      verAppEl.textContent = arg.appVersion || '—';
    }
    const verUiEl = $('ver-ui');
    if (verUiEl) {
      verUiEl.textContent = (arg.uiVersion || '—') + (arg.uiSource === 'builtin' ? ' (gốc)' : '');
    }
    const updateStatusEl = $('update-status');
    if (updateStatusEl) {
      updateStatusEl.textContent = val4.text;
      updateStatusEl.style.color = val4.err ? 'var(--danger, #e5484d)' : '';
    }
    const updateApplyBtnEl = $('update-apply-btn');
    if (updateApplyBtnEl) {
      updateApplyBtnEl.classList.toggle('hidden', !val4.ready);
    }
    divEl.querySelector('.update-banner-text').textContent = val4.text;
    divEl.classList.toggle('hidden', !val4.ready || text === val4.key);
    divEl.dataset.key = val4.key || '';
  }
  async function val3() {
    const res = await zalo.confirmDialog(
      'Áp dụng bản cập nhật ngay bây giờ? Màn hình sẽ được tải lại.',
      'Cập nhật',
    );
    if (!res?.ok) {
      return;
    }
    await zalo.applyUpdate();
  }
  zalo.onUpdateStatus(val2);
  zalo
    .getUpdateStatus()
    .then(val2)
    .catch(() => {});
  $('update-check-btn')?.addEventListener('click', () => {
    const updateCheckBtnEl = $('update-check-btn');
    updateCheckBtnEl.disabled = true;
    zalo
      .checkUpdates()
      .then(val2)
      .catch(() => {})
      .finally(() => {
        updateCheckBtnEl.disabled = false;
      });
  });
  $('update-apply-btn')?.addEventListener('click', val3);
  divEl.querySelector('.update-banner-apply').addEventListener('click', val3);
  divEl.querySelector('.update-banner-close').addEventListener('click', () => {
    text = divEl.dataset.key || '';
    divEl.classList.add('hidden');
  });
})();
window.zalo?.uiReady?.();
