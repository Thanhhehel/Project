ZaloTools-API-Dumper — Công cụ tự động tải và tổng hợp API ZaloTools ra tệp .txt
=================================================================================

1. Chức năng:
   - Kết nối tới tên miền máy chủ (mặc định đọc từ ../ZaloTools-KairoDev-Source/server.json
     là https://zalotool.nguyenchihuong.com, hoặc truyền --server <url>).
   - Tự động kiểm tra các endpoint công khai (/api/ui/latest, /updates/app/latest.yml);
     nếu máy chủ phát hành bản cập nhật UI (.json.gz), tự tải về giải nén và liệt kê
     các hàm window.zalo.* mới.
   - Trích xuất toàn bộ 56 REMOTE_CHANNELS, 9 LOCAL_CHANNELS, 3 LICENSE_CHANNELS,
     14 EVENT_CHANNELS, HTTP/SSE endpoints và chữ ký window.zalo.* từ mã nguồn client.
   - Nếu cung cấp key hợp lệ của bạn qua --key <KEY> kèm --probe-rpc, tool sẽ xác thực
     qua POST /api/auth, thăm dò chỉ-đọc các kênh RPC an toàn để ghi nhận schema trả về
     rồi tự đăng xuất (POST /api/logout).
   - Xuất toàn bộ kết quả vào tệp .txt (mặc định ../zalo-api-dump.txt).

2. Cách chạy:
   - Kết nối tên miền mặc định (https://zalotool.nguyenchihuong.com):
     node ZaloTools-API-Dumper/dump-zalo-apis.js

   - Kết nối kèm key hợp lệ của bạn để ghi nhận schema RPC:
     node ZaloTools-API-Dumper/dump-zalo-apis.js --server https://zalotool.nguyenchihuong.com --key <YOUR_KEY> --probe-rpc --out ./zalo-api-dump.txt

   - Chạy thử với máy chủ cục bộ dựng lại (ZaloTools-KairoDev-Server):
     node ZaloTools-API-Dumper/dump-zalo-apis.js --server http://127.0.0.1:8787 --key LOCAL-DEV-KEY-2026 --probe-rpc --out ./zalo-api-dump-local.txt
