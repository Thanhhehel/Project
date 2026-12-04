[[Astrix](https://t.me/thaydungmodgameioss)]
# API Reference — ZaloTools KairoDev 2.0.0

Tài liệu trích xuất đầy đủ từ mã nguồn đã giải mã (`ZaloTools-KairoDev-Source/`), bao gồm toàn bộ HTTP REST/SSE endpoints phía server, các kênh IPC Electron và toàn bộ API `window.zalo.*` kèm tác dụng chi tiết.

---

## 1. HTTP REST & SSE Endpoints (Server Backend)

Base URL mặc định trong `server.json`: `https://zalotool.nguyenchihuong.com` (fallback cục bộ: `http://127.0.0.1:8787`, ghi đè qua biến môi trường `ZALOTOOL_SERVER`).

| Method | Endpoint | Auth | Payload / Query | Tác dụng |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth` | Không | `{ key, deviceId }` | Xác thực license key gắn với `deviceId` (SHA-256 của `hostname\|mac\|platform\|arch`). Trả về `{ ok, token, tokenTtlMs, expiresAt, reason, message }`. |
| `POST` | `/api/logout` | Bearer Token | — | Thu hồi Bearer token hiện tại phía server và dọn phiên đăng nhập. |
| `POST` | `/api/rpc` | Bearer Token | `{ channel, args }` | Gửi lời gọi thủ tục từ xa (RPC) tới một trong 56 kênh thuộc `REMOTE_CHANNELS`. Trả về `{ done, id, ok, value, error }`. Nếu `done === false`, client poll tiếp `GET /api/rpc/:id`. |
| `GET` | `/api/rpc/:id` | Bearer Token | Path param `id` | Poll kết quả tác vụ RPC bất đồng bộ cho đến khi `done === true`. Client tự retry tối đa 40 lần khi mất mạng. |
| `POST` | `/api/upload/check` | Bearer Token | `{ sha256, name }` | Kiểm tra chống trùng lặp tệp đính kèm theo mã băm SHA-256 trước khi upload. Nếu đã có trả về `{ exists: true, path }`. |
| `POST` | `/api/upload` | Bearer Token | Query `?name=<file>&sha256=<hex>`, body `application/octet-stream` | Upload luồng nhị phân tệp đính kèm (ảnh/tệp) lên server, trả về `{ ok, path }` để gắn vào tham số `attachments` của RPC. |
| `GET` | `/api/events` | Bearer Token | Header `Accept: text/event-stream`, tùy chọn `Last-Event-ID` | Mở kết nối Server-Sent Events (SSE) nhận sự kiện thời gian thực (QR, tiến độ gửi/quét, tin nhắn chat, reaction, undo, thu hồi license). |
| `GET` | `/api/ui/latest` | Không | — | Trả về manifest bản cập nhật giao diện (UI hot-update): `{ version, minShell, file, sha256, signature, notes }` hoặc `{ version: null }`. |
| `GET` | `/updates/ui/:file` | Không | Path param `file` | Tải gói cập nhật UI dạng `.json.gz`; client kiểm tra SHA-256 và xác minh chữ ký Ed25519 bằng `update-public.pem`. |
| `GET` | `/updates/app/latest.yml` | Không | — | Feed chuẩn `electron-updater` (generic provider) chứa thông tin phiên bản ứng dụng mới nhất và SHA-512 của bộ cài `.exe`. |
| `GET` | `/updates/app/:file` | Không | Path param `file` | Tải tệp bộ cài mới (ví dụ `ZaloTools-KairoDev-Setup-2.0.0.exe`). |
| `GET` | `/updates/app/:file.sig` | Không | Path param `file` | Tải chữ ký Ed25519 dạng base64 của tệp bộ cài để `Updater.verifyDownloadedApp()` xác minh trước khi cài đặt. |

---

## 2. Toàn bộ 56 `REMOTE_CHANNELS` (IPC -> `POST /api/rpc`)

### 2.1 Quản lý tài khoản & đăng nhập Zalo (7 kênh)
| Kênh IPC | Hàm `window.zalo.*` | Tham số | Tác dụng |
| --- | --- | --- | --- |
| `login` | `login(cookie, imei, userAgent)` | `{ cookie, imei, userAgent }` | Đăng nhập phiên Zalo Web bằng cookie, IMEI và User-Agent; lưu phiên và bật kết nối chat. |
| `login-qr` | `loginQr()` | — | Khởi tạo quy trình đăng nhập Zalo bằng mã QR (đẩy ảnh QR/trạng thái qua sự kiện `qr-event`). |
| `logout` | `logout()` | — | Đăng xuất tài khoản Zalo hiện tại, dừng các tiến trình nền liên quan. |
| `get-saved-cookie` | `getSavedCookie()` | — | Lấy lại `{ cookie, imei, userAgent }` đã lưu gần nhất để điền sẵn vào form đăng nhập. |
| `list-accounts` | `listAccounts()` | — | Liệt kê danh sách tài khoản Zalo đã lưu trên server để chuyển nhanh trên thanh rail/quản lý tài khoản. |
| `login-account` | `loginAccount(uid)` | `{ uid }` | Đăng nhập/chuyển nhanh sang một tài khoản Zalo đã lưu theo `uid`. |
| `delete-account` | `deleteAccount(uid)` | `{ uid }` | Xóa một tài khoản Zalo đã lưu khỏi danh sách. |

### 2.2 Quản lý Proxy & Xoay IP (12 kênh)
| Kênh IPC | Hàm `window.zalo.*` | Tham số | Tác dụng |
| --- | --- | --- | --- |
| `proxy:get` | `getProxy()` | — | Lấy cấu hình proxy đơn (legacy) đang áp dụng. |
| `proxy:set` | `setProxy(proxyConfig)` | `proxyConfig` | Thiết lập cấu hình proxy đơn ở màn hình Proxy Gate. |
| `proxy:test` | `testProxy(proxyConfig)` | `proxyConfig` | Kiểm tra nhanh kết nối của một proxy (trả về `{ ok, ip, ms, error }`). |
| `proxy:list` | `proxyList()` | — | Lấy toàn bộ danh sách proxy, `activeId` đang dùng và cấu hình xoay (`rotation`). |
| `proxy:add` | `proxyAdd(proxy)` | `{ host, port, protocol, username, password, label }` | Thêm proxy mới (hoặc cập nhật nếu trùng `host:port`). |
| `proxy:update` | `proxyUpdate(id, patch)` | `{ id, patch }` | Cập nhật thuộc tính của proxy (ví dụ bật/tắt `enabled`, sửa thông tin đăng nhập). |
| `proxy:remove` | `proxyRemove(id)` | `{ id }` | Xóa một proxy theo `id`. |
| `proxy:clear-all` | `proxyClearAll()` | — | Xóa toàn bộ danh sách proxy đã lưu. |
| `proxy:set-rotation` | `proxySetRotation(rotation)` | `{ autoRotateOnFail, rotateEveryMessages, ... }` | Lưu cấu hình tự động xoay proxy khi gửi lỗi hoặc sau mỗi N tin nhắn. |
| `proxy:select` | `proxySelect(id)` / `proxySelectNone()` | `{ id }` hoặc `{ useNone: true }` | Chọn proxy hoạt động chính hoặc tắt dùng proxy. |
| `proxy:test-one` | `proxyTestOne(id)` | `{ id }` | Kiểm tra kết nối và độ trễ của 1 proxy trong danh sách (phát `proxy-test-progress`). |
| `proxy:test-all` | `proxyTestAll()` | — | Kiểm tra hàng loạt toàn bộ proxy trong danh sách (phát `proxy-test-progress`). |

### 2.3 Quét thành viên & Kho nhóm đã lưu (4 kênh)
| Kênh IPC | Hàm `window.zalo.*` | Tham số | Tác dụng |
| --- | --- | --- | --- |
| `scan-members` | `scanMembers(groupInput, filters, source)` | `{ groupInput, filters, source }` | Quét danh sách thành viên nhóm Zalo theo link/ID nhóm, bộ lọc và nguồn (`web`). Phát tiến độ qua `scan-members-progress`. |
| `list-saved-groups` | `listSavedGroups()` | — | Lấy danh sách các nhóm đã quét và lưu trước đó để hiển thị dropdown/dashboard. |
| `load-saved-group` | `loadSavedGroup(groupId, storeKey, scanInput)` | `{ groupId, storeKey, scanInput }` | Tải lại danh sách thành viên của một nhóm đã lưu vào bảng làm việc. |
| `delete-saved-group` | `deleteSavedGroup(groupId, storeKey)` | `{ groupId, storeKey }` | Xóa nhóm đã lưu khỏi kho dữ liệu. |

### 2.4 Cài đặt & Thống kê (4 kênh)
| Kênh IPC | Hàm `window.zalo.*` | Tham số | Tác dụng |
| --- | --- | --- | --- |
| `get-settings` | `getSettings()` | — | Lấy cấu hình người dùng (`theme`, `delayMs`, `randomizeIcon`). |
| `save-settings` | `saveSettings(settings)` | `settings` | Lưu cấu hình người dùng. |
| `get-stats` | `getStats()` | — | Lấy thống kê tổng quan (`totalScanned`, `groupCount`, `totalSuccess`, `totalFailed`). |
| `reset-stats` | `resetStats()` | — | Đặt lại toàn bộ bộ đếm thống kê về 0. |

### 2.5 Gửi tin nhắn hàng loạt & Tự động gửi nhóm (8 kênh)
| Kênh IPC | Hàm `window.zalo.*` | Tham số | Tác dụng |
| --- | --- | --- | --- |
| `send-messages` | `sendMessages(payload)` | `{ targets, content, attachments, delayMs, randomizeIcon, ... }` | Gửi tin nhắn/tệp đính kèm hàng loạt tới danh sách thành viên đã chọn; báo tiến độ qua `send-progress`. |
| `cancel-send` | `cancelSend()` | — | Hủy ngang chiến dịch gửi tin nhắn hàng loạt đang chạy. |
| `list-joined-groups` | `listJoinedGroups()` | — | Lấy danh sách các nhóm Zalo mà tài khoản hiện tại đã tham gia. |
| `get-join-group-info` | `getJoinGroupInfo(link)` | `{ link }` | Xem trước thông tin nhóm (tên, số thành viên, avatar) từ link mời `https://zalo.me/g/...`. |
| `join-group-by-link` | `joinGroupByLink(link)` | `{ link }` | Gửi yêu cầu tham gia nhóm Zalo bằng link mời. |
| `start-auto-group-send` | `startAutoGroupSend(payload)` | `{ posts, intervalMs, delayMs, randomizeIcon }` | Bật lịch tự động đăng bài/gửi tin định kỳ vào các nhóm đã chọn; báo log qua `auto-group-send-progress`. |
| `stop-auto-group-send` | `stopAutoGroupSend()` | — | Dừng lịch gửi nhóm tự động đang chạy. |
| `get-auto-group-send-state` | `getAutoGroupSendState()` | — | Lấy trạng thái hiện tại của bộ lập lịch gửi nhóm tự động. |

### 2.6 Không gian Chat, Sticker & Cuộc gọi (21 kênh)
| Kênh IPC | Hàm `window.zalo.*` | Tham số | Tác dụng |
| --- | --- | --- | --- |
| `chat:get-contacts` | `getChatContacts(force)` | `{ force }` | Tải danh sách bạn bè & hội thoại nhóm cho cửa sổ Chat. |
| `chat:load-history-cache` | `loadChatHistoryCache()` | — | Nạp cache lịch sử tin nhắn đã lưu từ server/đĩa để hiển thị tức thì. |
| `chat:save-history-cache` | `saveChatHistoryCache(cache)` | `{ cache }` | Lưu snapshot cache lịch sử tin nhắn (tối đa 1000 hội thoại × 200 tin). |
| `chat:get-messages` | `getChatMessages(threadId, threadType, count)` | `{ threadId, threadType, count }` | Tải danh sách tin nhắn gần nhất của một hội thoại (mặc định 40 tin). |
| `chat:sync-history` | `syncChatHistory(since, maxPages, resume)` | `{ since, maxPages, resume }` | Đồng bộ lịch sử tin nhắn cũ theo phân trang; đẩy dữ liệu qua `chat-history-batch` và `chat-history-sync`. |
| `chat:get-group-members` | `getChatGroupMembers(groupId, force)` | `{ groupId, force }` | Lấy danh sách thành viên trong nhóm chat (hỗ trợ gợi ý `@mention` và xem hồ sơ). |
| `chat:get-user-profile` | `getChatUserProfile(userId, groupId)` | `{ userId, groupId }` | Lấy thông tin hồ sơ chi tiết của một người dùng trong chat/nhóm. |
| `chat:send-friend-request` | `sendChatFriendRequest(userId, message)` | `{ userId, message }` | Gửi lời mời kết bạn Zalo tới `userId`. |
| `chat:send-message` | `sendChatMessage(payload)` | `{ threadId, threadType, text, attachments, mentions, quote, ... }` | Gửi tin nhắn văn bản, tệp đính kèm, `@mention` hoặc trả lời trích dẫn trong hội thoại. |
| `chat:search-stickers` | `searchChatStickers(keyword)` | `{ keyword }` | Tìm kiếm sticker Zalo theo từ khóa. |
| `chat:get-sticker-detail` | `getChatStickerDetail(stickerId)` | `{ stickerId }` | Lấy chi tiết/URL hiển thị của 1 sticker theo ID. |
| `chat:get-sticker-details` | `getChatStickerDetails(stickerIds)` | `{ stickerIds }` | Lấy hàng loạt chi tiết/URL hiển thị của nhiều sticker theo mảng ID. |
| `chat:send-sticker` | `sendChatSticker(payload)` | `{ threadId, threadType, sticker }` | Gửi một sticker Zalo chuẩn vào hội thoại. |
| `chat:send-custom-sticker` | `sendChatCustomSticker(payload)` | `{ threadId, threadType, webpUrl, width, height }` | Gửi sticker tùy biến từ URL `.webp` (bao gồm 12 sticker mẫu trong `CHAT_CUSTOM_STICKERS`). |
| `chat:react-message` | `reactChatMessage(payload)` | `{ threadId, threadType, messageId, clientId, icon }` | Thả biểu cảm (`/-heart`, `/-strong`, `:>`, `:o`, `:-((`, `:-h`) vào tin nhắn. |
| `chat:undo-message` | `undoChatMessage(payload)` | `{ threadId, threadType, messageId, clientId }` | Thu hồi tin nhắn đã gửi. |
| `chat:delete-message` | `deleteChatMessage(payload)` | `{ threadId, threadType, messageId, clientId, senderId }` | Xóa tin nhắn phía cục bộ/tài khoản. |
| `chat:start-call` | `startChatCall(payload)` | `{ threadId, threadType, memberIds, video }` | Khởi tạo cuộc gọi thoại hoặc video. |
| `chat:end-call` | `endChatCall(reason)` | `{ reason }` | Kết thúc cuộc gọi đang diễn ra. |
| `chat:get-status` | `getChatStatus()` | — | Kiểm tra trạng thái kết nối realtime của phiên chat (`{ connected }`). |
| `chat:log-error` | `logChatError(where, error)` | `{ where, error }` | Ghi log lỗi phát sinh từ giao diện chat lên server. |

---

## 3. Các kênh IPC Cục bộ, License, Updater & Mobile Bridge

### 3.1 `LOCAL_CHANNELS` (xử lý trực tiếp trong `main.js`, 9 kênh)
| Kênh IPC | Hàm `window.zalo.*` | Tác dụng |
| --- | --- | --- |
| `confirm-dialog` | `confirmDialog(message, title)` | Mở hộp thoại xác nhận native (`Hủy` / `Đồng ý`), trả về `{ ok }`. |
| `info-dialog` | `infoDialog(message, title, type)` | Mở hộp thoại thông báo native (`OK`). |
| `pick-files` | `pickFiles()` | Mở hộp thoại chọn nhiều ảnh/tệp đính kèm từ máy cục bộ. |
| `chat:paste-image` | `pasteClipboardImage()` | Đọc ảnh từ clipboard, ghi ra tệp PNG tạm trong `<temp>/zalo-tool-paste/` để gửi đính kèm. |
| `chat:cleanup-temp-files` | `cleanupChatTempFiles(filePaths)` | Xóa các tệp ảnh tạm đã dán từ clipboard sau khi gửi hoặc hủy. |
| `chat:open-link` | `openChatLink(url)` | Mở liên kết `http://`/`https://` bằng trình duyệt mặc định (`shell.openExternal`). |
| `chat:copy-text` | `copyChatText(text)` | Sao chép chuỗi văn bản vào clipboard hệ thống. |
| `chat:copy-image` | `copyChatImage(url)` | Tải ảnh từ URL (tối đa 40 MB) và ghi vào clipboard dưới dạng `nativeImage`. |
| `chat:save-image` | `saveChatImage(url)` | Mở hộp thoại Save Dialog và tải lưu ảnh tin nhắn về ổ đĩa. |

### 3.2 `LICENSE_CHANNELS` (3 kênh)
| Kênh IPC | Hàm `window.zalo.*` | Tác dụng |
| --- | --- | --- |
| `license:get` | `getLicense()` | Đọc key đã lưu trong `<userData>/client.json` (hoặc `config.json` cũ) và `deviceId`. |
| `license:verify` | `verifyLicense(key, allowGrace)` | Gọi `POST /api/auth` để xác thực key với server và lưu thông tin kích hoạt nếu hợp lệ. |
| `license:clear` | `clearLicense()` | Xóa key đã lưu trên máy và gọi `POST /api/logout`. |

### 3.3 `UI & Updater` Channels (4 kênh invoke + 1 event)
| Kênh IPC | Hàm `window.zalo.*` | Tác dụng |
| --- | --- | --- |
| `ui:ready` | `uiReady()` | Báo cho `main.js` hủy watchdog 20 giây khi bản cập nhật UI nạp thành công. |
| `update:get` | `getUpdateStatus()` | Lấy trạng thái hiện tại của trình cập nhật UI & App. |
| `update:check` | `checkUpdates()` | Chủ động kiểm tra bản cập nhật UI (`/api/ui/latest`) và App (`/updates/app/latest.yml`). |
| `update:apply` | `applyUpdate()` | Áp dụng cập nhật (reload sang thư mục UI mới hoặc gọi `autoUpdater.quitAndInstall`). |
| `update-status` (event) | `onUpdateStatus(cb)` | Nhận cập nhật trạng thái tải/xác minh/sẵn sàng từ `Updater`. |

### 3.4 `mobile:*` Channels (khai báo trong `preload.js`, 5 kênh legacy chưa đăng ký trong `REMOTE_CHANNELS` bản 2.0.0)
- `mobile:get-config` (`getMobileConfig`)
- `mobile:save-config` (`saveMobileConfig`)
- `mobile:bridge-status` (`checkMobileBridge`)
- `mobile:login-start` (`startMobileLogin`)
- `mobile:login-answer` (`answerMobileLogin`)

---

## 4. Toàn bộ Sự kiện Realtime (`EVENT_CHANNELS` qua SSE -> `webContents.send`)

| Tên sự kiện | Hàm lắng nghe `window.zalo.*` | Tác dụng |
| --- | --- | --- |
| `qr-event` | `onQrEvent(cb)` | Trạng thái đăng nhập QR (`stage: 'qr'` kèm ảnh base64, đã quét, thành công, hết hạn/lỗi). |
| `send-progress` | `onSendProgress(cb)` | Tiến độ gửi tin nhắn hàng loạt (đã gửi, thất bại, xoay proxy `rotate`/`rotate-fail`, hoàn tất). |
| `scan-members-progress` | `onScanMembersProgress(cb)` | Tiến độ quét thành viên nhóm và đồng bộ UID roster. |
| `mobile-login-event` | `onMobileLoginEvent(cb)` | Sự kiện luồng đăng nhập mobile bridge (legacy). |
| `auto-group-send-progress` | `onAutoGroupSendProgress(cb)` | Log và trạng thái theo thời gian thực của bộ lập lịch tự động gửi nhóm. |
| `proxy-test-progress` | `onProxyTestProgress(cb)` | Tiến độ và kết quả kiểm tra từng proxy (`testing`, `ok`, `fail`, `ms`, `ip`). |
| `chat-message` | `onChatMessage(cb)` | Tin nhắn mới đến hoặc vừa gửi thành công trong cửa sổ Chat. |
| `chat-history-batch` | `onChatHistory(cb)` | Lô tin nhắn lịch sử trả về trong quá trình đồng bộ chat. |
| `chat-history-sync` | `onChatHistorySync(cb)` | Trạng thái tiến độ/hoàn tất của phiên đồng bộ lịch sử chat. |
| `chat-group-event` | `onChatGroupEvent(cb)` | Sự kiện thay đổi trong nhóm chat (thêm/xóa thành viên, đổi tên nhóm, yêu cầu tham gia). |
| `chat-reaction` | `onChatReaction(cb)` | Sự kiện 1 biểu cảm (reaction) mới trên tin nhắn. |
| `chat-reaction-batch` | `onChatReactionBatch(cb)` | Lô nhiều biểu cảm đồng bộ cùng lúc. |
| `chat-message-undo` | `onChatMessageUndo(cb)` | Sự kiện thu hồi một tin nhắn đã gửi. |
| `chat-connection` | `onChatConnection(cb)` | Trạng thái kết nối realtime của phiên chat (`{ connected: true/false }`). |
| `__license` (SSE nội bộ) | *(xử lý trong `RemoteClient`)* | Server chủ động thu hồi license -> xóa token, phát `license-revoked`, reload cửa sổ. |
| `__worker` (SSE nội bộ) | *(bỏ qua trong `RemoteClient`)* | Thông điệp keepalive/trạng thái worker nội bộ của server. |
