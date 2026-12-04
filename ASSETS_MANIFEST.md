[[Astrix](https://t.me/thaydungmodgameioss)]
# Assets & Server Images Manifest — ZaloTools KairoDev 2.0.0

Toàn bộ hình ảnh, sticker phía server/CDN, biểu tượng SVG và metadata cập nhật đã được trích xuất và lưu tại thư mục `extracted-assets/`.

## 1. Hình ảnh ứng dụng (trích từ `app.asar`)

| Tệp | Kích thước | SHA-256 | Nguồn |
| --- | ---: | --- | --- |
| `extracted-assets/app/zalo-tool-logo.png` | 389,836 bytes | `fe5dae6d608e543864f45b8492aa93255ad90746c95bafd7561f268900aaa799` | `resources/app.asar -> renderer/assets/zalo-tool-logo.png` |

## 2. Hình ảnh Sticker kéo từ máy chủ CDN (`CHAT_CUSTOM_STICKERS`, 12 tệp `.webp`)

Được khai báo trực tiếp trong `renderer/renderer.js` (`CHAT_CUSTOM_STICKERS`) và tải về thành công 12/12 tệp (HTTP 200):

| # | Tệp cục bộ | Trạng thái | Kích thước | SHA-256 (prefix) | URL gốc |
| ---: | --- | --- | ---: | --- | --- |
| 1 | `extracted-assets/stickers/sticker_01.webp` | HTTP 200 | 525,820 bytes | `364ead12caf81040...` | https://f39-zfcloud.zdn.vn/f1b5ef58d6b976e72fa8/8207231670446916173?createby=HaHuyHoang_Bot.webp |
| 2 | `extracted-assets/stickers/sticker_02.webp` | HTTP 200 | 4,214,886 bytes | `af70fa25e28f29e9...` | https://f39-zfcloud.zdn.vn/ab764d817dbfdde184ae/4106159129335951739?createby=NPH_Bot.webp |
| 3 | `extracted-assets/stickers/sticker_03.webp` | HTTP 200 | 906,790 bytes | `3c4399d6d9e1c521...` | https://f40-zfcloud.zdn.vn/b88bbb5381b221ec78a3/142171725256600001?createby=HaHuyHoang_Bot.webp |
| 4 | `extracted-assets/stickers/sticker_04.webp` | HTTP 200 | 160,018 bytes | `15901280caae72f2...` | https://f40-zfcloud.zdn.vn/d6dccd834e54ee0ab745/1766991801258927379?createby=NDQ_Bot.webp |
| 5 | `extracted-assets/stickers/sticker_05.webp` | HTTP 200 | 9,960 bytes | `3d8bbb55e3e5ac3f...` | https://f41-zfcloud.zdn.vn/44ddffd34734e76abe25/7093402548305041681?createby=HaHuyHoang_Bot.webp |
| 6 | `extracted-assets/stickers/sticker_06.webp` | HTTP 200 | 9,678 bytes | `15101779819b316a...` | https://f40-zfcloud.zdn.vn/28a3319c9f703f2e6661/96610170487640519?createby=HaHuyHoang_Bot.webp |
| 7 | `extracted-assets/stickers/sticker_07.webp` | HTTP 200 | 188,774 bytes | `06e2b9e974d23889...` | https://f38-zfcloud.zdn.vn/701696b8bbd41b8a42c5/456510219355936751?createby=HaHuyHoang_Bot.webp |
| 8 | `extracted-assets/stickers/sticker_08.webp` | HTTP 200 | 1,087,256 bytes | `bc78e4bc83228352...` | https://f39-zfcloud.zdn.vn/5fbf2e930d76ad28f467/854530751540408877?createby=HaHuyHoang_Bot.webp |
| 9 | `extracted-assets/stickers/sticker_09.webp` | HTTP 200 | 10,552 bytes | `deac9b11016c52c4...` | https://f39-zfcloud.zdn.vn/280bf99f6647c6199f56/418466785993844027?createby=HaHuyHoang_Bot.webp |
| 10 | `extracted-assets/stickers/sticker_10.webp` | HTTP 200 | 16,908 bytes | `790aa02ff99996ef...` | https://f39-zfcloud.zdn.vn/9ab0f65a999839c66089/5037140197439616083?createby=NDQ_Bot.webp |
| 11 | `extracted-assets/stickers/sticker_11.webp` | HTTP 200 | 4,394 bytes | `47389a7c1715eabe...` | https://f41-zfcloud.zdn.vn/381f9bac9741371f6e50/5034766591681264435?createby=HaHuyHoang_Bot.webp |
| 12 | `extracted-assets/stickers/sticker_12.webp` | HTTP 200 | 505,322 bytes | `759351e7840b9a5e...` | https://f40-zfcloud.zdn.vn/eeae4763da877ad92396/343557141076782127?createby=HaHuyHoang_Bot.webp |

## 3. Biểu tượng SVG giao diện (47 tệp)

Trích xuất toàn bộ 47 `<symbol>` từ SVG sprite trong `renderer/index.html` thành các tệp `.svg` độc lập tại `extracted-assets/icons/`:

`i-send.svg`, `i-bot.svg`, `i-megaphone.svg`, `i-link.svg`, `i-wallet.svg`, `i-power.svg`, `i-sun.svg`, `i-moon.svg`, `i-grid.svg`, `i-users.svg`, `i-user.svg`, `i-card.svg`, `i-globe.svg`, `i-refresh.svg`, `i-search.svg`, `i-folder.svg`, `i-folder-open.svg`, `i-trash.svg`, `i-paperclip.svg`, `i-list.svg`, `i-check.svg`, `i-x.svg`, `i-bar-chart.svg`, `i-check-circle.svg`, `i-x-circle.svg`, `i-activity.svg`, `i-file-text.svg`, `i-file.svg`, `i-settings.svg`, `i-mail.svg`, `i-palette.svg`, `i-save.svg`, `i-play.svg`, `i-square.svg`, `i-info.svg`, `i-smartphone.svg`, `i-key.svg`, `i-shield.svg`, `i-plus.svg`, `i-message.svg`, `i-phone.svg`, `i-video.svg`, `i-smile.svg`, `i-more.svg`, `i-pin.svg`, `i-edit.svg`, `i-tools.svg`

## 4. Metadata công khai kéo từ máy chủ `https://zalotool.nguyenchihuong.com`

| Tệp | Kích thước | SHA-256 |
| --- | ---: | --- |
| `extracted-assets/server-metadata/ui-latest.json` | 16 bytes | `4a9fc0ddd1faccc8b14b8c7bea56720b0f379853983b5d020a5c1c8a0fa6c8fa` |
| `extracted-assets/server-metadata/app-latest.yml` | 364 bytes | `d9d405d5ffd5e587706f9591b2f5877ca3ab4c17cc49408ec0b4b95695e699cf` |
| `extracted-assets/server-metadata/ZaloTools-KairoDev-Setup-2.0.0.exe.sig` | 88 bytes | `76c7667bad8bead7279c1c0dc81637e5ba1c9184fef4e1b579685145929b2ee4` |

- `ui-latest.json`: phản hồi `GET /api/ui/latest` (`{"version":null}`).
- `app-latest.yml`: phản hồi `GET /updates/app/latest.yml` (khớp SHA-512 với `ZaloTools-KairoDev-Setup-2.0.0.exe`).
- `ZaloTools-KairoDev-Setup-2.0.0.exe.sig`: chữ ký Ed25519 base64 (88 bytes) của bộ cài 2.0.0.
