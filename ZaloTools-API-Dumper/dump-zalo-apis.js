#!/usr/bin/env node
// dump-zalo-apis.js — Tự động kết nối máy chủ ZaloTools, kiểm tra metadata/UI bundle công khai,
// tùy chọn xác thực bằng key hợp lệ để ghi nhận schema RPC/SSE và xuất toàn bộ API ra tệp .txt.
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');
const https = require('https');
const zlib = require('zlib');
const crypto = require('crypto');

const DEFAULT_SOURCE_DIR = path.resolve(__dirname, '../ZaloTools-KairoDev-Source');
const DEFAULT_OUT_FILE = path.resolve(__dirname, '../zalo-api-dump.txt');

const READ_ONLY_RPC_PROBES = [
  { channel: 'get-settings', args: [] },
  { channel: 'get-stats', args: [] },
  { channel: 'list-accounts', args: [] },
  { channel: 'list-saved-groups', args: [] },
  { channel: 'list-joined-groups', args: [] },
  { channel: 'proxy:get', args: [] },
  { channel: 'proxy:list', args: [] },
  { channel: 'get-auto-group-send-state', args: [] },
  { channel: 'chat:get-status', args: [] },
  { channel: 'chat:get-contacts', args: [{ force: false }] },
  { channel: 'chat:load-history-cache', args: [] },
];

const CHANNEL_DESCRIPTIONS = {
  'login': 'Đăng nhập Zalo bằng cookie, imei, userAgent',
  'login-qr': 'Khởi tạo đăng nhập Zalo bằng mã QR (phát ảnh QR qua SSE qr-event)',
  'logout': 'Đăng xuất tài khoản Zalo hiện tại',
  'get-saved-cookie': 'Lấy cookie/imei/userAgent đã lưu gần nhất',
  'list-accounts': 'Liệt kê danh sách tài khoản Zalo đã lưu',
  'login-account': 'Chuyển/đăng nhập nhanh theo uid tài khoản đã lưu',
  'delete-account': 'Xóa tài khoản Zalo khỏi danh sách đã lưu',
  'proxy:get': 'Lấy cấu hình proxy đơn (legacy)',
  'proxy:set': 'Thiết lập cấu hình proxy đơn',
  'proxy:test': 'Kiểm tra nhanh kết nối & độ trễ 1 proxy',
  'proxy:list': 'Lấy danh sách proxy, activeId và cấu hình xoay IP',
  'proxy:add': 'Thêm hoặc cập nhật proxy theo host:port',
  'proxy:update': 'Cập nhật thuộc tính proxy (bật/tắt, auth)',
  'proxy:remove': 'Xóa 1 proxy theo id',
  'proxy:clear-all': 'Xóa toàn bộ danh sách proxy',
  'proxy:set-rotation': 'Cấu hình tự động xoay proxy khi lỗi / sau N tin nhắn',
  'proxy:select': 'Chọn proxy đang dùng hoặc tắt proxy',
  'proxy:test-one': 'Kiểm tra 1 proxy trong danh sách (phát SSE proxy-test-progress)',
  'proxy:test-all': 'Kiểm tra toàn bộ proxy trong danh sách',
  'scan-members': 'Quét thành viên nhóm Zalo theo link/ID và bộ lọc (phát SSE scan-members-progress)',
  'list-saved-groups': 'Liệt kê các nhóm đã quét và lưu trước đó',
  'load-saved-group': 'Tải danh sách thành viên của 1 nhóm đã lưu',
  'delete-saved-group': 'Xóa 1 nhóm đã lưu khỏi kho dữ liệu',
  'get-settings': 'Lấy cấu hình ứng dụng (theme, delayMs, randomizeIcon)',
  'save-settings': 'Lưu cấu hình ứng dụng',
  'get-stats': 'Lấy thống kê tổng quan (totalScanned, groupCount, totalSuccess, totalFailed)',
  'reset-stats': 'Đặt lại thống kê về 0',
  'send-messages': 'Gửi tin nhắn/tệp đính kèm hàng loạt (phát SSE send-progress)',
  'cancel-send': 'Hủy chiến dịch gửi hàng loạt đang chạy',
  'list-joined-groups': 'Liệt kê các nhóm Zalo tài khoản đã tham gia',
  'get-join-group-info': 'Xem trước thông tin nhóm từ link mời zalo.me/g/...',
  'join-group-by-link': 'Gửi yêu cầu tham gia nhóm Zalo bằng link mời',
  'start-auto-group-send': 'Bật lịch gửi bài tự động định kỳ vào các nhóm (phát SSE auto-group-send-progress)',
  'stop-auto-group-send': 'Dừng lịch gửi nhóm tự động',
  'get-auto-group-send-state': 'Lấy trạng thái bộ lập lịch gửi nhóm tự động',
  'chat:get-contacts': 'Tải danh bạ bạn bè và hội thoại nhóm',
  'chat:load-history-cache': 'Nạp cache lịch sử chat đã lưu',
  'chat:save-history-cache': 'Lưu cache lịch sử chat',
  'chat:get-messages': 'Lấy tin nhắn gần nhất của 1 hội thoại',
  'chat:sync-history': 'Đồng bộ lịch sử tin nhắn cũ (phát SSE chat-history-batch/sync)',
  'chat:get-group-members': 'Lấy danh sách thành viên trong nhóm chat',
  'chat:get-user-profile': 'Lấy hồ sơ người dùng trong chat/nhóm',
  'chat:send-friend-request': 'Gửi lời mời kết bạn theo userId',
  'chat:send-message': 'Gửi tin nhắn văn bản, tệp đính kèm, mention hoặc quote',
  'chat:search-stickers': 'Tìm kiếm sticker theo từ khóa',
  'chat:get-sticker-detail': 'Lấy chi tiết 1 sticker theo ID',
  'chat:get-sticker-details': 'Lấy chi tiết nhiều sticker theo mảng ID',
  'chat:send-sticker': 'Gửi sticker chuẩn Zalo',
  'chat:send-custom-sticker': 'Gửi sticker tùy biến từ URL .webp',
  'chat:react-message': 'Thả biểu cảm vào tin nhắn',
  'chat:undo-message': 'Thu hồi tin nhắn đã gửi',
  'chat:delete-message': 'Xóa tin nhắn',
  'chat:start-call': 'Khởi tạo cuộc gọi thoại/video',
  'chat:end-call': 'Kết thúc cuộc gọi',
  'chat:get-status': 'Kiểm tra trạng thái kết nối chat realtime',
  'chat:log-error': 'Gửi log lỗi giao diện chat lên server',
};

function parseArgs(argv) {
  const opts = {
    server: process.env.ZALOTOOL_SERVER || '',
    key: process.env.ZALOTOOL_KEY || '',
    deviceId: process.env.ZALOTOOL_DEVICE_ID || '',
    sourceDir: DEFAULT_SOURCE_DIR,
    outFile: DEFAULT_OUT_FILE,
    probeRpc: false,
    fetchUiBundle: true,
    timeoutMs: 15000,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--server' && argv[i + 1]) opts.server = argv[++i];
    else if (a === '--key' && argv[i + 1]) opts.key = argv[++i];
    else if (a === '--device-id' && argv[i + 1]) opts.deviceId = argv[++i];
    else if (a === '--source' && argv[i + 1]) opts.sourceDir = path.resolve(argv[++i]);
    else if (a === '--out' && argv[i + 1]) opts.outFile = path.resolve(argv[++i]);
    else if (a === '--probe-rpc') opts.probeRpc = true;
    else if (a === '--no-ui-bundle') opts.fetchUiBundle = false;
    else if (a === '--timeout' && argv[i + 1]) opts.timeoutMs = Number(argv[++i]) || 15000;
  }

  if (!opts.server) {
    try {
      const cfg = JSON.parse(fs.readFileSync(path.join(opts.sourceDir, 'server.json'), 'utf8'));
      if (cfg.serverUrl) opts.server = cfg.serverUrl;
    } catch {}
  }
  if (!opts.server) opts.server = 'https://zalotool.nguyenchihuong.com';
  opts.server = opts.server.replace(/\/+$/, '');

  if (!opts.deviceId) {
    const raw = [os.hostname(), os.platform(), os.arch(), 'api-dumper'].join('|');
    opts.deviceId = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 32);
  }
  return opts;
}

function httpRequest(baseUrl, method, endpoint, { json, headers = {}, timeout = 15000 } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(endpoint, baseUrl.endsWith('/') ? baseUrl : baseUrl + '/');
    const transport = url.protocol === 'https:' ? https : http;
    const body = json !== undefined ? Buffer.from(JSON.stringify(json)) : null;

    const req = transport.request(
      url,
      {
        method,
        headers: {
          'user-agent': 'ZaloTools-API-Dumper/1.0',
          'cache-control': 'no-cache',
          ...(body
            ? {
                'content-type': 'application/json',
                'content-length': body.length,
              }
            : {}),
          ...headers,
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          resolve({
            status: res.statusCode,
            headers: res.headers,
            buf,
            text: buf.toString('utf8'),
          });
        });
        res.on('error', reject);
      }
    );

    req.setTimeout(timeout, () => req.destroy(new Error(`Timeout after ${timeout}ms`)));
    req.on('error', reject);
    if (body) req.end(body);
    else req.end();
  });
}

function summarizeSchema(value, depth = 0) {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value !== 'object') return typeof value;
  if (depth >= 2) return Array.isArray(value) ? `Array(${value.length})` : 'Object';
  if (Array.isArray(value)) {
    if (!value.length) return 'Array(0)';
    return `Array(${value.length})<${summarizeSchema(value[0], depth + 1)}>`;
  }
  const pairs = Object.entries(value)
    .slice(0, 12)
    .map(([k, v]) => `${k}: ${summarizeSchema(v, depth + 1)}`);
  return `{ ${pairs.join(', ')}${Object.keys(value).length > 12 ? ', ...' : ''} }`;
}

function extractClientApis(sourceDir) {
  const result = {
    found: false,
    remoteChannels: [],
    localChannels: [],
    licenseChannels: [],
    eventChannels: [],
    preloadMethods: [],
    httpEndpoints: [],
  };

  const channelsPath = path.join(sourceDir, 'channels.js');
  if (fs.existsSync(channelsPath)) {
    result.found = true;
    const ch = require(channelsPath);
    result.remoteChannels = ch.REMOTE_CHANNELS || [];
    result.localChannels = ch.LOCAL_CHANNELS || [];
    result.licenseChannels = ch.LICENSE_CHANNELS || [];
    result.eventChannels = ch.EVENT_CHANNELS || [];
  }

  const preloadPath = path.join(sourceDir, 'preload.js');
  if (fs.existsSync(preloadPath)) {
    const code = fs.readFileSync(preloadPath, 'utf8');
    const re = /^\s+([a-zA-Z0-9_]+):\s*\(([^)]*)\)\s*=>/gm;
    let m;
    while ((m = re.exec(code)) !== null) {
      result.preloadMethods.push({ name: m[1], params: m[2].trim() });
    }
  }

  const remotePath = path.join(sourceDir, 'remote-client.js');
  const updaterPath = path.join(sourceDir, 'updater.js');
  const endpoints = new Set();
  for (const p of [remotePath, updaterPath]) {
    if (!fs.existsSync(p)) continue;
    const code = fs.readFileSync(p, 'utf8');
    for (const m of code.matchAll(/['"`](\/?(?:api|updates)\/[a-zA-Z0-9_./:-]+)['"`]/g)) {
      endpoints.add(m[1].startsWith('/') ? m[1] : '/' + m[1]);
    }
  }
  result.httpEndpoints = [...endpoints].sort();
  return result;
}

async function run() {
  const opts = parseArgs(process.argv.slice(2));
  const lines = [];
  const push = (s = '') => lines.push(s);

  push('===============================================================================');
  push('ZALOTOOLS KAIRODEV — BAO CAO TU DONG TAI & TONG HOP API');
  push('===============================================================================');
  push(`Thoi gian quet : ${new Date().toISOString()}`);
  push(`Ten mien/Server: ${opts.server}`);
  push(`Thu muc nguon  : ${opts.sourceDir}`);
  push(`Xac thuc key   : ${opts.key ? 'Co (da cung cap --key)' : 'Khong (chi quet public + nguon cuc bo)'}`);
  push('');

  // 1. Public endpoints check
  push('-------------------------------------------------------------------------------');
  push('1. KIEM TRA ENDPOINT CONG KHAI PHIA SERVER');
  push('-------------------------------------------------------------------------------');

  let uiLatest = null;
  try {
    const r = await httpRequest(opts.server, 'GET', '/api/ui/latest', { timeout: opts.timeoutMs });
    push(`[GET /api/ui/latest] HTTP ${r.status} | server=${r.headers.via || r.headers.server || 'unknown'}`);
    push(`  Body: ${r.text.trim().slice(0, 500)}`);
    if (r.status === 200) {
      try {
        uiLatest = JSON.parse(r.text);
      } catch {}
    }
  } catch (err) {
    push(`[GET /api/ui/latest] ERROR: ${err.message}`);
  }

  try {
    const r = await httpRequest(opts.server, 'GET', '/updates/app/latest.yml', { timeout: opts.timeoutMs });
    push(`[GET /updates/app/latest.yml] HTTP ${r.status}`);
    if (r.status === 200) {
      for (const l of r.text.trim().split('\n')) push(`  ${l}`);
    }
  } catch (err) {
    push(`[GET /updates/app/latest.yml] ERROR: ${err.message}`);
  }

  // If a UI bundle is published on the server, fetch and extract any new window.zalo.* APIs
  if (opts.fetchUiBundle && uiLatest && uiLatest.version && uiLatest.file) {
    push('');
    push(`[UI BUNDLE] Phat hien ban cap nhat UI v${uiLatest.version}: ${uiLatest.file}`);
    try {
      const r = await httpRequest(
        opts.server,
        'GET',
        '/updates/ui/' + encodeURIComponent(uiLatest.file),
        { timeout: 60000 }
      );
      if (r.status === 200) {
        const bundle = JSON.parse(zlib.gunzipSync(r.buf).toString('utf8'));
        const fileNames = Object.keys(bundle.files || {});
        push(`  Da tai & giai nen bundle (${r.buf.length} bytes), ${fileNames.length} tep: ${fileNames.join(', ')}`);
        const rjsB64 = bundle.files?.['renderer.js'];
        if (rjsB64) {
          const rjs = Buffer.from(rjsB64, 'base64').toString('utf8');
          const calls = [...new Set([...rjs.matchAll(/window\.zalo\.([a-zA-Z0-9_]+)/g)].map((m) => m[1]))].sort();
          push(`  Cac ham window.zalo.* trong UI bundle moi (${calls.length}): ${calls.join(', ')}`);
        }
      } else {
        push(`  Khong tai duoc bundle: HTTP ${r.status}`);
      }
    } catch (err) {
      push(`  Loi tai/giai nen bundle: ${err.message}`);
    }
  }
  push('');

  // 2. Local client source extraction
  push('-------------------------------------------------------------------------------');
  push('2. DANH MUC API TRICH XUAT TU MA NGUON CLIENT');
  push('-------------------------------------------------------------------------------');
  const clientApis = extractClientApis(opts.sourceDir);
  if (!clientApis.found) {
    push(`Khong tim thay channels.js tai ${opts.sourceDir}`);
  } else {
    push(`HTTP/SSE Endpoints (${clientApis.httpEndpoints.length}):`);
    for (const ep of clientApis.httpEndpoints) push(`  - ${ep}`);
    push('');

    push(`REMOTE_CHANNELS -> POST /api/rpc (${clientApis.remoteChannels.length} kenh):`);
    for (const ch of clientApis.remoteChannels) {
      push(`  - ${ch.padEnd(28)} : ${CHANNEL_DESCRIPTIONS[ch] || 'Kenh RPC ZaloTools'}`);
    }
    push('');

    push(`LOCAL_CHANNELS (${clientApis.localChannels.length} kenh):`);
    for (const ch of clientApis.localChannels) push(`  - ${ch}`);
    push('');

    push(`LICENSE_CHANNELS (${clientApis.licenseChannels.length} kenh):`);
    for (const ch of clientApis.licenseChannels) push(`  - ${ch}`);
    push('');

    push(`EVENT_CHANNELS -> GET /api/events SSE (${clientApis.eventChannels.length} kenh):`);
    for (const ch of clientApis.eventChannels) push(`  - ${ch}`);
    push('');

    push(`Preload window.zalo.* (${clientApis.preloadMethods.length} phuong thuc):`);
    for (const m of clientApis.preloadMethods) {
      push(`  - window.zalo.${m.name}(${m.params})`);
    }
  }
  push('');

  // 3. Optional authenticated read-only RPC probe (when user supplies their own --key)
  push('-------------------------------------------------------------------------------');
  push('3. KIEM TRA RPC CO XAC THUC (CHI CHAY KHI CO --key HOP LE)');
  push('-------------------------------------------------------------------------------');
  if (!opts.key) {
    push('Bo qua: chua cung cap --key (hoac bien moi truong ZALOTOOL_KEY).');
    push('De quet schema phan hoi RPC voi key hop le cua ban, chay:');
    push(`  node dump-zalo-apis.js --server ${opts.server} --key <YOUR_KEY> --probe-rpc`);
  } else {
    try {
      const authRes = await httpRequest(opts.server, 'POST', '/api/auth', {
        json: { key: opts.key.trim().toUpperCase(), deviceId: opts.deviceId },
        timeout: opts.timeoutMs,
      });
      let authJson = {};
      try {
        authJson = JSON.parse(authRes.text);
      } catch {}
      push(`[POST /api/auth] HTTP ${authRes.status} | ok=${!!authJson.ok} | message=${authJson.message || authJson.reason || ''}`);

      if (authJson.ok && authJson.token) {
        const token = authJson.token;
        if (opts.probeRpc) {
          for (const probe of READ_ONLY_RPC_PROBES) {
            try {
              let rpcRes = await httpRequest(opts.server, 'POST', '/api/rpc', {
                json: { channel: probe.channel, args: probe.args },
                headers: { authorization: 'Bearer ' + token },
                timeout: opts.timeoutMs,
              });
              let state = JSON.parse(rpcRes.text);
              let polls = 0;
              while (!state.done && state.id && polls < 10) {
                polls++;
                await new Promise((r) => setTimeout(r, 300));
                rpcRes = await httpRequest(opts.server, 'GET', '/api/rpc/' + encodeURIComponent(state.id), {
                  headers: { authorization: 'Bearer ' + token },
                  timeout: opts.timeoutMs,
                });
                state = JSON.parse(rpcRes.text);
              }
              push(
                `  [RPC ${probe.channel}] ok=${!!state.ok} | schema=${
                  state.ok ? summarizeSchema(state.value) : state.error
                }`
              );
            } catch (err) {
              push(`  [RPC ${probe.channel}] ERROR: ${err.message}`);
            }
          }
        }
        await httpRequest(opts.server, 'POST', '/api/logout', {
          headers: { authorization: 'Bearer ' + token },
          timeout: 5000,
        }).catch(() => {});
        push('[POST /api/logout] Da dong phien an toan.');
      }
    } catch (err) {
      push(`[POST /api/auth] ERROR: ${err.message}`);
    }
  }
  push('');

  fs.mkdirSync(path.dirname(opts.outFile), { recursive: true });
  fs.writeFileSync(opts.outFile, lines.join('\n') + '\n', 'utf8');
  console.log(`Saved API dump to ${opts.outFile} (${lines.length} lines)`);
}

run().catch((err) => {
  console.error('Fatal:', err.message || err);
  process.exit(1);
});
