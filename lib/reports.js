/* ============================================================
   KHUNG 7 BÁO CÁO PHÒNG KẾ TOÁN - HQ GROUP
   Sửa file này để thêm/bớt KPI, cột bảng, biểu đồ.
   Kiểu cột (type): text | num | money | usd | rate | pct | date
   ============================================================ */

import { SAN_DANG_BAN } from '@/lib/cpvDims';

/* ============================================================
   TẦNG 3 — BÁO CÁO KINH DOANH RIÊNG TỪNG TEAM (theo BU)
   Dùng chung nguồn đơn hàng BE với PKT8 nhưng lọc đúng Team;
   phân quyền từng team trong Nguồn & Cấu hình (tick mã HQS100…).
   ============================================================ */

/* Tháng ĐANG CHẠY (09/2026) — file chủ đạo đọc live.
   Đo ngày 07/09 trước khi đổi: xuất 3.775.864 byte trong 1,54s và 19,9s,
   37.425 dòng · tiêu đề dòng 4 · 48 cột — đúng khuôn file BE cũ. Đối chiếu
   thêm cho chắc vì cột trùng tên: hai cột "Tỷ giá tuần" thì cột SAU (25.286)
   là REV, cột trước (25.803) là CO; ba cột "Giá vốn" thì cột đứng ngay trước
   "Lợi Nhuận" mới là VND (1,133 tỷ), hai cột kia là số phụ. Cả hai đều khớp
   quy tắc /api/cpv đang dùng nên không phải sửa route.

   ĐỌC THEO HAI ĐƯỜNG. Đường CHÍNH là BẢN CÔNG BỐ, đường dự phòng là /export
   trên file gốc — và thứ tự này quan trọng, đừng đảo lại.

   Đo ngày 15/09. Bài học lớn nhất: ĐO TỪ GITHUB KHÔNG DỰ ĐOÁN ĐƯỢC VERCEL.
     10:14, từ GitHub:  export 5/5 lượt · 1,3–1,6s · công bố 3/5 lượt
     10:47, từ GitHub:  export 1/3 lượt · lượt được mất 163s
     10:53, QUA VERCEL: export 0/3 lượt · HTTP 400 sau 240s mỗi lượt
     11:07, QUA VERCEL: công bố 1/2 lượt · lượt được mất 38,7s
   Tôi từng đặt export làm đường chính theo số đo GitHub, kết quả là trang hỏng
   sạch vì qua Vercel đường đó trả 400. Nguồn nào cũng phải đo QUA VERCEL rồi
   mới chốt.

   Đường gviz thì KHÔNG dùng được cho file này: tải nhanh nhưng bỏ trống tên
   cột "Thành tiền GMV" nên đọc ra tiền bằng 0.

   Cả ba đường đều đang xuống sức đúng như T7, T8 hồi trước. Sau khi nới hạn
   chờ thì 6/6 lượt gọi thử đọc được, nhưng lượt đọc NGUỘI mất tới 158s và 65s
   — tức vẫn còn chậm, chỉ là không còn báo lỗi. Cách dứt điểm là chụp định kỳ
   vào datalake như đã làm với ví; ĐÃ LÀM ngày 06/10, xem chup-be.yml. */

/* ĐANG KHÔNG ĐỌC LIVE FILE NÀO — cả CPV_SHEET_URL lẫn CPV_API để rỗng.
   Lý do, đo ngày 06/10:

   · T9 ĐÃ CHỐT SỔ vào lib/data/cpv-2026-09.json (21.823 đơn · 9.249.562.393 đ,
     gồm 21.595 đơn BE + 228 đơn file API sàn). Để nguồn live vẫn trỏ vào
     chính file BE T9 là tự bắn vào chân: lượt nào đọc được thì trang hiện số
     LIVE của tab 49 cột thay cho số đã chốt, mà hai bên không bằng nhau; lượt
     nào hụt thì đốt 65–158s vô ích.

   · T10 thì Google KHÔNG CHO VERCEL ĐỌC. Hai link chị Quinh gửi, đo cả hai:
       từ GitHub   công bố 0/3 (307 rỗng · 500 trang đăng nhập) · export 1/3
       qua Vercel  công bố 0/2 · export 0/2 — HTTP 400 sau 240s mỗi lượt
     Nên T10 đi đường chụp định kỳ vào lib/data/cpv-2026-10.json.

   MỞ LẠI LIVE KHI NÀO: khi có link XUẤT BẢN của file tháng đang chạy đọc được
   QUA VERCEL (đường công bố là đường duy nhất Vercel từng đọc nổi file BE).
   Lúc đó điền CPV_SHEET_URL + CPV_SHEET_URL_B rồi đo lại bằng
   .github/workflows/soi-be-t10.yml trước khi tin. */
const CPV_SHEET_URL = '';
const CPV_SHEET_URL_B = '';
/* Link file BE T10 giữ lại ở đây để lúc cần đo lại không phải đi tìm.
   Dùng cho .github/workflows/chup-be.yml (chạy từ GitHub nên export đọc được). */
const CPV_BE_T10_FILE_ID = '1VeH7CuRPzvszaERe3NXWtCQqnxUmNgf7InfFG40ocR4';
const CPV_BE_T10_PUB = '2PACX-1vQbcMrCmvi-9hAOTCyrjyO87Jgylu1sv32R7zkX54eM3ELITOItCvQBE4S4iMZSj96bazjQQX6kVpL_';
/* T7/2026 ĐÃ CHỐT SỔ ngày 17/08 — số nằm trong lib/data/cpv-2026-07.json,
   không đọc live nữa. Bỏ được một file 25.124 dòng khỏi mỗi lượt mở trang. */
/* Các tháng ĐANG chạy đọc live tại đây; tháng đã chốt sổ được đóng gói
   tĩnh vào lib/data (datalake) và bật qua cờ hist — xem app/api/cpv.
   T5 · T6 · T7/2026 đã chuyển vào datalake. Sang tháng mới: đổi CPV_SHEET_URL
   sang file tháng mới rồi đẩy file tháng vừa qua xuống đây; khi chốt sổ thì
   snapshot vào datalake và bỏ hẳn khỏi danh sách.

   T8/2026 KHÔNG có ở đây dù chưa chốt sổ: đo ngày 07/09 thì bản công bố của
   file BE T8 hỏng 0/5 lượt, lượt nào cũng trả HTTP 307 rỗng sau 110s. Ngày
   26/08 file này còn ra 3/5 lượt trong 0,70s, tức là nó vừa hỏng hẳn chứ
   không phải chậm. Để nó trong danh sách thì mỗi lượt mở trang đốt 150s thử
   lại một file chắc chắn không ra, mà cuối cùng vẫn thiếu T8 — thà thiếu
   nhanh. Muốn có lại số T8 thì cần xuất bản lại file, hoặc tải file về rồi
   đẩy vào datalake như đã làm với T7. */
const CPV_MAINS = [];

/* PKT6 — Lịch sử ví HQS10000: tab THVí Tiền của file tháng đang chạy.
   Doanh thu thực nhận về ví (sau phí), chỉ dòng cột Tìm = DT. */
/* File Báo cáo kinh doanh Ritokey (team C300) — nguồn cho PKT12 */
const RITOKEY_SHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSkiE47m3g4BL1e6qSEfuyg3uKXqWneiLm_zDBfOsr_hWU4slODT0xE9K1bNJpI9afseGjEQ9PZUtRQ/pubhtml';

/* File FINANCIAL REPORT_A10GG (tab Phân bổ) — nguồn cho PKT13 và PKT20.
   Là bảng kết quả kinh doanh THEO THÁNG, không có số theo ngày; tiền về
   chậm ~45 ngày nên tháng vừa qua thường còn RE = 0. Tháng chưa tới để
   số dự trù và bị /api/a10gg loại khỏi phần số thật. */
const A10GG_SHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQvtnyjWuhaqHvTs9rLjzGSDlZKWYww6GROPe3kDW1FBRCFrdLnuYJKXVJslEltOMWy7HpYyOqWRjJG/pubhtml';
/* Khai gid ở CẢ hai chỗ: sheetQuery append 'gid' theo từng file (mặc định
   '0' nếu bỏ trống) và set 'gids' từ qs — để trống gid thì app đi đòi nhầm
   tab 0 và Google trả 401. */
const A10GG_SHEET = { url: A10GG_SHEET_URL, gid: '1620350371', qs: { gids: '1620350371' } };

/* File FINANCIAL REPORT_CHARGING (tab TOA) — nguồn cho PKT14 và PKT20.
   Cũng là bảng kết quả kinh doanh THEO THÁNG. Giá vốn ăn ~92% doanh thu
   nên biên rất mỏng. Tháng chưa tới đã ghi sẵn khoản phân bổ OP nên PL7
   âm — /api/charging loại các tháng đó khỏi số thật. */
const CHARGING_SHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRoJlJPjNblPMAmO8vrfmC-JWe_dCY7ub4Joqd0exc6oAMnEpDYrUle8QLuBrenFOFGdFtXfTE7TtAR/pubhtml';
const CHARGING_SHEET = { url: CHARGING_SHEET_URL, gid: '894789387', qs: { gids: '894789387' } };

/* File Báo cáo kinh doanh QLTT (C100 + C200) — nguồn cho PKT21 và PKT20.
   T1–T6 đã chốt trong lib/data/qltt-2026.json; các tháng còn lại đọc trực
   tiếp từ bản công bố này (khuôn tab y hệt bản chốt). */
const QLTT_SHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vR2ufGWQkzgBr-F0hibPVNPwfKehx62qEB4EabwaA1du8-J07iZdkKBGrqAGMnDieFVJb7AhvbmqQGx/pubhtml';
/* Bản công bố của file QLTT đang ở chế độ MỘT TAB nên trang pubhtml không
   có menu để dò gid — khai thẳng gid từng tab. T8 hiện thiếu 2 tab:
   "Doanh thu Minigame T8" (đã dừng) và "Giá vốn Minigame tự động T8"
   (chưa có), thiếu tab nào thì API bỏ qua tab đó chứ không bỏ cả tháng. */
const QLTT_TABS = [
  'Bán nick T7:400765897',
  'Bán nick T8:1993907780',
  'DV Tự động T7:155307356',
  'DV Tự động T8:1292063564',
  'Doanh thu Minigame T7:1843769043',
  'DT - GV DV Thủ công T7:0',
  'DT - GV DV Thủ công T8:251239352',
  'Giá vốn Minigame tự động T7:1052756758',
].join(';');
const QLTT_SHEET = { url: QLTT_SHEET_URL, endpoint: '/api/qltt', qs: { thang: '7,8', tabs: QLTT_TABS } };

/* File Báo cáo TIỀN (bộ 12 tab của PKT) — nguồn cho PKT3 · PKT4 */
const TIEN_SHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTLTvWG0zTceE2zZ1-f-8EDouwxfQUWj-LBDj0K4qXsbvOO1mdp2pbt7pqvraPj6gfTnq0oQORAIRWb/pubhtml';

/* Tab "Đơn tạo mới" của Báo cáo đơn hàng V3 — nguồn cho PKT11 · PKT15 */
const TAOMOI_SHEET = {
  url: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSUiGboCHbRCVwRjkmSAHw5i262tY1oJ9ihAvo9Z4y-p2dfQhbE8QJar0E4udWCnQkGQq8mfWpQUo7u/pubhtml?gid=209599086&single=true',
  gid: '209599086',
  mains: [
    { url: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vT6q4Xjo6q-t7OphvaD9bet4Wl4BRC6hOqoXBrtf5O-F8LhIp-whTlw0qHMFuu5hQNJuowmxcJhK-oJ/pubhtml?gid=1925426186&single=true', gid: '1925426186' },
  ],
};

/* Ví T7/2026 ĐÃ CHỐT SỔ ngày 17/08 — nằm trong lib/data/vi-2026-07.json.
   Bỏ đọc live cũng vá luôn một lỗi: bản publish của file ví T7 đã đổi cấu
   trúc nên /api/vi trả 502 "Không tìm thấy dòng tiêu đề tab THVí Tiền". */
/* Mã bản công bố của file ví T8 — giữ lại để chạy lại ảnh chụp khi cần:
   chup-vi.yml với kiểu 'pub', mã 2PACX-1vTmigt_mS16GnHQ5qpx2jxv_0F9irT-
   jJt6c3KyfUrTn2AgbZVZ4d5Q0fBvoINSmnMJHm5GcDU58ai2, gid 1425184209. */
/* Các tháng ví ĐANG CHẠY — mỗi tháng một file riêng. Tab ví chỉ ghi SỐ NGÀY
   trong tháng nên từng file phải kèm month/year. Tháng chốt sổ thì đóng gói
   vào datalake lib/data/vi-*.json (T4–T7 đã chốt) và bỏ khỏi danh sách này.

   T9 KHÔNG đọc live: đo ngày 07/09 thì Google xuất file ví T9 hụt hẳn — bản
   công bố 0/2 lượt, export 0/3 lượt (lượt nào cũng HTTP 307 rỗng sau 110s),
   chỉ còn đường gviz mà cũng chỉ 1/5 lượt và mất 38–44s. Bốn lần bấm hỏng ba
   thì không dùng được. Thay bằng ảnh chụp mỗi 2 tiếng vào datalake
   lib/data/vi-2026-09.json — xem .github/workflows/chup-vi.yml — rồi để cờ
   hist kéo lên. Ngày nào Google xuất lại được thì thêm một mục vào mains là
   quay về đọc live, /api/vi tự bỏ bản chụp của tháng đã có số live.

   T8 cũng đã vào datalake (lib/data/vi-2026-08.json) ngày 07/09, chụp thẳng từ
   bản công bố vì file ví T8 vẫn xuất bản được. Nên PKT6 giờ KHÔNG đọc live
   file ví nào nữa — mở trang là ra số ngay, không phụ thuộc Google có xuất
   nổi hay không. Đó cũng là câu trả lời cho "dữ liệu nặng quá". */
const VI_LIVE = {
  url: '',
  mains: [],
  hist: true,
};
/* File API trực tiếp từ sàn — hiện chỉ có G1, G2; được ưu tiên khi trùng Order ID.
   Mỗi tháng một file, KHÔNG cuốn chiếu: đo ngày 07/09 thì file T8 có 352 dòng
   và toàn bộ là 08/2026, không có dòng T9 nào. Thiếu file tháng mới là báo cáo
   hụt hẳn phần đơn tự động — tháng 7 phần này là 781.906.237 đ trên tổng
   8.524.646.772 đ, khoảng 9%. */
/* File đơn tự động T9 — cùng file bot đang dùng. Soi ngày 07/09: đúng 31 cột y
   hệt file T8, có cột Giá vốn [23]. Là bản THÔ (không có Thành tiền lẫn cột tỷ
   giá) nên /api/cpv tự quy đổi bằng REV/CO — giống hệt đường đi của file T8. */
const CPV_API_T9_URL = 'https://docs.google.com/spreadsheets/d/1GpOFicbNTmkxCCe9488516LPx31ryZTAVwS9hSxEL7U/edit?gid=0';
/* File API sàn T7, T8 và GIỜ CẢ T9 đã gói vào datalake cùng lượt chốt sổ tháng
   đó — đọc thêm ở đây nữa là cộng dồn hai lần. Chỉ để lại tháng đang chạy.

   ĐANG RỖNG: T9 chốt sổ ngày 06/10 (228 đơn API đã nằm trong cpv-2026-09.json),
   còn file API sàn T10 thì CHƯA ĐƯỢC đưa vào — soi ngày 06/10 thấy 27 dòng ghi
   Giá vốn bằng VND thay vì USD, chị Quinh bảo để sau. Đưa vào trước khi sửa là
   giá vốn của 27 đơn đó to gấp 25.000 lần.
   /api/cpv giờ cũng tự bỏ dòng API của tháng đã lấy từ datalake, nên kể cả
   quên thì không còn cộng đôi — nhưng vẫn giữ danh sách này đúng. */
const CPV_API = [];

/* ---------------------------------------------------------------------
   NGUỒN RIÊNG CHO BOT CPV — "Báo cáo đơn hàng V3"

   Vì sao tách khỏi PKT8: file CPV BE cũ Google xuất bản không nổi nữa. Đo
   ngày 17/08: bản publish của file BE hỏng 5/5 lượt, mỗi lượt treo hết 120s
   rồi trả HTTP 307 rỗng. Hai file V3 do service account đẩy ra thì 5/5 lượt
   thành công, tab đơn hàng 14.600 dòng tải trong 1,05s — nhanh hơn ~300 lần.

   Đây là bản xuất THÔ: có Doanh thu USD, KHÔNG có Thành tiền VND, tỷ giá,
   BU. /api/cpv tự quy đổi VND bằng REV Rate ở lib/data/ty-gia-tuan.json và
   gán BU bằng map sàn→BU ở lib/data/san-bu.json.

   Tab đơn hàng là gid 0, KHÔNG phải gid 1245992231 — gid đó là bảng tổng
   hợp theo ngày, không có Order ID nên /api/cpv không đọc được.

   Web (PKT8, PKT20, trang team và sàn) tạm thời vẫn giữ nguồn cũ; chạy bot
   ổn vài hôm rồi mới chuyển. */
/* Tháng 8 — giữ lại để bot còn số SO CÙNG KỲ cho tới khi T8 chốt sổ vào
   datalake; chốt xong thì bỏ khỏi mains cho nhẹ. */
/* Mã hai file T8 — giữ lại để tra khi cần đối chiếu, không còn đọc nữa vì
   T8 đã nằm trong lib/data/cpv-2026-08.json:
     đơn hàng  1AIJYxsS-SKcE-DVFWom0DqQsGJmvIo03JzBViCLJe3M
     tự động   1MgKdAkn_shglL0xoduuUnqhKTmJDwpCilUnJgwpmAEQ */
/* Tháng 9 — file tháng ĐANG CHẠY. Sang tháng mới: đổi hai dòng này sang file
   tháng mới, đẩy file tháng vừa qua xuống mains. */
const CPV_V3_URL = 'https://docs.google.com/spreadsheets/d/10EBQ6uFLK_wlfzbxw1KQIxu3QZYpWGrO4u35bFcL2yA/edit?gid=0';
const CPV_API_V3_URL = 'https://docs.google.com/spreadsheets/d/1GpOFicbNTmkxCCe9488516LPx31ryZTAVwS9hSxEL7U/edit?gid=0';
/* Tháng 10 — file ĐƠN HÀNG CHÍNH. Chị Quinh gọi là "link bắn api", nhưng đo
   ngày 01/10 thì đây là file đơn hàng đầy đủ chứ không phải file phụ:
     T10 (file này)      368 đơn · 19 sàn · 368 đơn trong nửa ngày đầu tháng
     đơn hàng T9 (chính) 21.529 đơn · 25 sàn · 718 đơn/ngày
     tự động T9 (phụ)    228 đơn · 1 sàn (G1) · 10 đơn/ngày
   Cơ cấu sàn cũng khớp file chính T9, GO1 đứng đầu ở cả hai. Đặt nhầm nó làm
   file phụ thì /api/cpv loại hết đơn nằm ngoài khoảng ngày của file chính —
   bot báo 0 đơn cho tháng 10 mà không báo lỗi.

   Chỉ dùng được bản công bố: link /edit chị đưa trả trang đăng nhập (file chưa
   mở "ai có link"). Mở quyền thì có thêm đường dự phòng.

   LƯU Ý số liệu, chưa chặn vì bot không dùng tới: cột Giá vốn của file này
   LẪN HAI ĐƠN VỊ — 282 dòng ghi USD đúng (3,69 · 1,47 · 16,1) nhưng 27 dòng
   ghi bằng VND (109000 · 329000 · 2199000 cho đơn doanh thu chỉ 5–99 USD).
   File T9 không có dòng nào như vậy. Bot chỉ dùng thanh_tien, doanh_thu_usd,
   so_don nên tin bot đúng; nhưng ĐỪNG đưa file này vào CPV_API/CPV_SHEET_URL
   của web khi chưa sửa nguồn — /api/cpv sẽ hiểu 109000 là USD rồi nhân tỷ giá
   CO, thành 2,82 tỷ đồng giá vốn cho một đơn doanh thu 5,13 USD. */
const CPV_V3_T10_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQu2DaU7ZJYev-aVlli-xArdakHP1BTCdJgJCaFmCJbvxYNM19FHakx99kHSisRJ2w6SMFR5zDzqsvi/pubhtml?gid=0&single=true';

/* Tháng 11 — file ĐANG CHẠY của bot. Đo ngày 01/11 QUA VERCEL (chính Vercel
   là bên đọc, vì bot gọi bc-pkt.vercel.app/api/bot/cpv):

     bản công bố gid=0            ĐỌC ĐƯỢC · 240 dòng · 239 đơn Hoàn Tất
     export (link /edit) gid=0    ĐỌC ĐƯỢC · 240 dòng · y hệt
     bản công bố gid=1512098159   HTTP 401
     export gid=1512098159        đọc được nhưng KHÔNG PHẢI tab đơn hàng

   TAB ĐƠN HÀNG LÀ GID 0. Link /edit chị Quinh đưa ghi gid=1512098159 nhưng
   đó chỉ là tab đang mở lúc copy link — soi ra là bảng phụ 96 dòng 4 cột
   (Order ID · Mã giao dịch trên sàn · order.tranid), không có cột ngày lẫn
   trạng thái. Cắm gid đó là bot báo 0 đơn mà không báo lỗi.

   Khuôn cột y hệt file V3 T10: 31 cột, tiêu đề ngay dòng 0, Ngày hoàn tất
   [16] · Trạng thái [18] · Doanh thu [7] · Giá vốn [23], KHÔNG có cột Thành
   tiền lẫn cột tỷ giá — tức bản THÔ, /api/cpv tự quy đổi USD → VND bằng bảng
   tỷ giá tuần. Giống đường đi của T10.

   LẠI LẪN ĐƠN VỊ Ở CỘT GIÁ VỐN, đúng như T10: 190 dòng ghi USD, 2 dòng ghi
   bằng VND. Bot chỉ dùng thanh_tien · doanh_thu_usd · so_don nên không ảnh
   hưởng, nhưng ĐỪNG đưa file này vào CPV_SHEET_URL/CPV_API của web khi chưa
   sửa nguồn — /api/cpv sẽ hiểu con số VND đó là USD rồi nhân tỷ giá. */
const CPV_V3_T11_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQKVL2GuVWoliN6Az9xj4DNHsEV1o_nZNfBwOjHbNJsCWRhBKoiNrLEHngslyin06O3u_31ArJjyVsm/pubhtml?gid=0&single=true';
const CPV_V3_T11_URL_B = 'https://docs.google.com/spreadsheets/d/1SOmLSjAHwPfkrTQtJlNn3nFenl4-wMNVzmm34F6-zjA/edit?gid=0';

/* Tháng 12 — file ĐANG CHẠY của bot. Đo ngày 01/12 QUA VERCEL:
     bản công bố gid=0       ĐỌC ĐƯỢC · 200 trong 1,67s · 212 dòng
     export gid=0            HTTP 401
     export gid=554021263    HTTP 401
   CHỈ CÓ ĐƯỜNG CÔNG BỐ, không có đường dự phòng: file đã Publish to web
   nhưng CHƯA mở "Anyone with the link → Viewer", nên /export vẫn 401. Mở
   quyền xem thì điền thêm urlb là có hai đường.

   Khuôn cột y hệt T10 và T11: 31 cột, tiêu đề dòng 0, Doanh thu [7] ·
   Ngày hoàn tất [16] · Trạng thái [18] · Giá vốn [23], KHÔNG có cột Thành
   tiền nên /api/cpv tự quy đổi USD → VND bằng bảng tỷ giá tuần.

   Cột Giá vốn của file này SẠCH (0 dòng lẫn đơn vị, khác T10 và T11). Nhưng
   cột DOANH THU thì có: ngày 01/12 hai dòng sàn KL1 ghi 2.335.651 và 141.808
   vào ô USD — chiếm 99,88% doanh thu ngày. Chốt chặn ô lẫn đơn vị trong
   app/api/cpv/route.js loại chúng ra và bot nêu tên đơn trong tin. */
const CPV_V3_T12_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ5lsKomgIdQX8JRhmK3hfCvyfD1-d6D1Jb9SFsDOXf0nv5BtmWVfm1OF8U1GdPu8Ul6YX6dlXZwh6h/pubhtml?gid=0&single=true';

export const BOT_CPV_SHEET = {
  /* Tháng ĐANG CHẠY đứng ở url. Sang tháng mới: đổi hai dòng T12 ở trên sang
     file tháng mới, và CHỈ đẩy tháng vừa qua xuống mains khi tháng đó CHƯA
     chốt vào datalake. */
  url: CPV_V3_T12_URL,
  gid: '0',
  /* T11 PHẢI ở đây: datalake KHÔNG có cpv-2026-11.json — hai job chụp vẫn trỏ
     tháng 10 suốt cả tháng 11 nên tháng 11 chưa được chốt sổ. Không khai ở
     đây thì khối "so cùng kỳ" của bot trống, và mùng 1 tháng 12 bot bắn ra
     "0 đơn · ▼100%" như đã xảy ra.
     Chốt sổ tháng 11 vào datalake xong thì bỏ dòng này đi — để file live của
     tháng đã chốt ở đây là số lấy theo bản live thay cho bản đã chốt sổ. */
  mains: [{ url: CPV_V3_T11_URL, urlb: CPV_V3_T11_URL_B, gid: '0' }],
  /* Chưa có file đơn tự động cho T12. */
  api: [],
  label: 'Báo cáo đơn hàng V3 12/2026 · tab đơn hàng (gid 0)',
};

/* ---------------------------------------------------------------------------
   Nguồn + chỗ bắn của bot "CPV theo LSGD" (lịch sử giao dịch sàn).

   Khác hẳn bot CPV theo BE: nguồn này là BẢNG ĐÃ GỘP SẴN (số đơn và tiền
   theo nhóm × ngày), không có từng đơn, và doanh thu là SAU phí sàn & phí
   rút nên KHÔNG so được với GMV của bot kia.

   Đo ngày 10/12 qua Vercel: bản công bố gid=564238438 đọc được 200 trong
   ~0,7–1,4s, 242 dòng × 38 cột. Chưa có đường dự phòng.

   chat_id và thread_id suy từ link topic t.me/c/3918036673/1016 — không
   phải điều bí mật (token mới là), để thẳng đây cho dễ tra. */
/* ---------------------------------------------------------------------------
   TẮT bot CPV theo BE — chị Quinh yêu cầu ngày 16/12.

   KHÔNG tắt bằng cách bỏ lịch gọi: đồng hồ đang chạy nằm ngoài repo (gọi
   mỗi giờ phút 52) và chỉ biết địa chỉ /api/bot/cpv; bot LSGD lấy đồng hồ
   bằng chuyến kéo đặt trong chính route đó. Chặn đường gọi là bot LSGD
   chết theo mà không ai ngờ.

   Nên route vẫn chạy, vẫn kéo bot LSGD, chỉ bỏ phần việc của chính nó.

   Bật lại: đổi cờ này thành false, hoặc đặt BOT_CPV_BAT=1 trên Vercel nếu
   cần bật gấp mà chưa kịp deploy. */
export const BOT_CPV_TAT = true;

export const BOT_LSGD_SHEET = {
  url: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQixCYaeu1pDTbtSq9ViB1eJRRG5Kaw1cPILnBZ7y8m13LrTZsxikP8HFDBQgl0cT5cXQOaqh1d70CD/pubhtml?gid=564238438&single=true',
  gid: '564238438',
  /* Tab thứ hai của CÙNG file: doanh thu REV theo SPDV và theo Game.
     Chỉ nhóm REV, chỉ có tiền theo ngày (không có số đơn theo ngày). */
  url_spdv:
    'https://docs.google.com/spreadsheets/d/e/2PACX-1vQixCYaeu1pDTbtSq9ViB1eJRRG5Kaw1cPILnBZ7y8m13LrTZsxikP8HFDBQgl0cT5cXQOaqh1d70CD/pubhtml?gid=777005&single=true',
  gid_spdv: '777005',
  chat_id: '-1003918036673',
  thread_id: 1016,
  label: 'Báo cáo giao dịch sàn · tab LSGD (gid 564238438)',
};

const cpvTeamReport = (code, bu) => ({
  code,
  slug: code.toLowerCase(),
  name: `Báo cáo kinh doanh ${code}`,
  short: code,
  nav: `${code} (${bu})`,
  tier: 3,
  sla: 'Ngày 5',
  periods: ['day', 'week', 'month'],
  defaultPeriod: 'month',
  source: 'Đơn hàng BE HQS',
  sheet: { url: CPV_SHEET_URL, urlb: CPV_SHEET_URL_B, gid: '0', mains: CPV_MAINS, hist: true, mode: 'order_cpv', teamFilter: code, api: CPV_API, label: `Đơn hàng BE · Team ${code}` },
  /* Kiểu xem thứ 2: CPV theo lịch sử ví (thực nhận sau phí), lọc theo team */
  sheetVi: { ...VI_LIVE, mode: 'order_cpv', endpoint: '/api/vi', teamFilter: code, label: `Lịch sử ví · Team ${code}` },
  purpose: [
    `Doanh thu, giá vốn, lợi nhuận của Team ${code} (${bu}) theo từng ngày đang thế nào?`,
    'Sàn nào của team bán tốt, sàn nào biên mỏng; SPDV nào là chủ lực?',
    'Số đơn thành công, thất bại, hoàn hủy của team trong kỳ là bao nhiêu?',
  ],
  kpis: [
    { key: 'doanh_thu_usd', code: 'USD', label: 'Doanh thu gốc (USD)', type: 'usd' },
    { key: 'gmv', code: 'GMV', label: 'Doanh thu (VND)', type: 'money' },
    { key: 'cogs', code: 'CO', label: 'Giá vốn (VND)', type: 'money', tone: 'loss' },
    { key: 'loi_nhuan', code: 'GP', label: 'Lợi nhuận gộp', type: 'money', tone: 'auto' },
    { key: 'ty_le_co', code: '%CO', label: '% Giá vốn / Doanh thu', type: 'pct', tone: 'warn' },
    { key: 'bien_ln', code: '%GP', label: 'Biên lợi nhuận gộp', type: 'pct', tone: 'auto' },
    { key: 'so_don', code: 'ORD', label: 'Số đơn Hoàn Tất', type: 'num' },
  ],
  tables: [
    {
      id: 'cpv_ngay',
      title: `Doanh thu – Giá vốn theo NGÀY · ${code}`,
      totals: true,
      columns: [
        { key: 'ngay', label: 'Ngày', type: 'text' },
        { key: 'so_don', label: 'Số đơn', type: 'num' },
        { key: 'doanh_thu_usd', label: 'Doanh thu (USD)', type: 'usd' },
        { key: 'thanh_tien', label: 'Doanh thu (VND)', type: 'money' },
        { key: 'gia_von', label: 'Giá vốn (VND)', type: 'money' },
        { key: 'loi_nhuan', label: 'Lợi nhuận', type: 'money' },
        { key: 'ty_le_co', label: '% CO/DT', type: 'pct', totalOf: ['gia_von', 'thanh_tien'] },
        { key: 'bien_ln', label: 'Biên LN', type: 'pct', totalOf: ['loi_nhuan', 'thanh_tien'] },
      ],
    },
    {
      id: 'cpv_san',
      title: `Doanh thu – Giá vốn theo SÀN · ${code}`,
      totals: true,
      columns: [
        { key: 'san', label: 'Sàn', type: 'text' },
        { key: 'so_don', label: 'Số đơn', type: 'num' },
        { key: 'doanh_thu_usd', label: 'Doanh thu (USD)', type: 'usd' },
        { key: 'thanh_tien', label: 'Doanh thu (VND)', type: 'money' },
        { key: 'gia_von', label: 'Giá vốn (VND)', type: 'money' },
        { key: 'loi_nhuan', label: 'Lợi nhuận', type: 'money' },
        { key: 'ty_le_co', label: '% CO/DT', type: 'pct', totalOf: ['gia_von', 'thanh_tien'] },
        { key: 'bien_ln', label: 'Biên LN', type: 'pct', totalOf: ['loi_nhuan', 'thanh_tien'] },
      ],
    },
    {
      id: 'kqkd_spdv',
      title: `Báo cáo theo SPDV · ${code}`,
      totals: true,
      columns: [
        { key: 'spdv', label: 'SPDV', type: 'text' },
        { key: 'so_don', label: 'Số đơn A3', type: 'num' },
        { key: 'gmv', label: 'GMV', type: 'money' },
        { key: 'gia_von', label: 'CO', type: 'money' },
        { key: 'pl1', label: 'PL1', type: 'money' },
        { key: 'pct_pl1', label: '% PL1/GMV', type: 'pct', totalOf: ['pl1', 'gmv'] },
        { key: 'pl2a', label: 'PL2A', type: 'money' },
        { key: 'pct_pl2a', label: '% PL2A/GMV', type: 'pct', totalOf: ['pl2a', 'gmv'] },
        { key: 'arpo', label: 'ARPO', type: 'money', totalOf: ['gmv', 'so_don'] },
      ],
    },
    {
      id: 'don_spdv',
      title: `Báo cáo ĐƠN HÀNG theo SPDV · ${code}`,
      totals: true,
      columns: [
        { key: 'spdv', label: 'SPDV', type: 'text' },
        { key: 'so_don', label: 'Đơn thành công', type: 'num' },
        { key: 'don_fail', label: 'Đơn thất bại', type: 'num' },
        { key: 'ti_le_fail', label: 'Tỉ lệ thất bại', type: 'pct', totalOf: ['don_fail', ['so_don', 'don_fail', 'don_huy']] },
        { key: 'don_huy', label: 'Đơn hoàn hủy', type: 'num' },
        { key: 'ti_le_huy', label: 'Tỉ lệ hoàn hủy', type: 'pct', totalOf: ['don_huy', ['so_don', 'don_fail', 'don_huy']] },
      ],
    },
  ],
  /* Bộ biểu đồ giống hệt PKT8, số liệu đã lọc theo team */
  charts: [
    { id: 'c_ngay', title: `Doanh thu theo ngày = Giá vốn + Lợi nhuận (xếp chồng) & % CO/DT · ${code}`, type: 'bar', table: 'cpv_ngay', x: 'ngay', series: [{ key: 'gia_von', label: 'Giá vốn', stack: true }, { key: 'loi_nhuan', label: 'Lợi nhuận', stack: true }, { key: 'ty_le_co', label: '% CO/DT', kind: 'line' }] },
    { id: 'c_thang', title: `So sánh theo THÁNG (xếp chồng) & % CO/DT · ${code}`, type: 'bar', table: 'cpv_thang', x: 'thang', series: [{ key: 'gia_von', label: 'Giá vốn', stack: true }, { key: 'loi_nhuan', label: 'Lợi nhuận', stack: true }, { key: 'ty_le_co', label: '% CO/DT', kind: 'line' }] },
    { id: 'c_kqkd_thang', title: `GMV – PL1 – PL2A theo THÁNG · ${code}`, type: 'bar', table: 'cpv_thang', x: 'thang', series: [{ key: 'gmv', label: 'GMV' }, { key: 'pl1', label: 'PL1' }, { key: 'pl2a', label: 'PL2A' }, { key: 'pct_pl1', label: '% PL1/GMV', kind: 'line' }, { key: 'pct_pl2a', label: '% PL2A/GMV', kind: 'line' }] },
    { id: 'c_don_thang', title: `Đơn hàng theo THÁNG · ${code}`, type: 'bar', table: 'cpv_thang', x: 'thang', series: [{ key: 'so_don', label: 'Hoàn tất' }, { key: 'don_fail', label: 'Thất bại' }, { key: 'don_huy', label: 'Hoàn hủy' }, { key: 'ti_le_fail', label: 'Tỉ lệ thất bại', kind: 'line' }, { key: 'ti_le_huy', label: 'Tỉ lệ hoàn hủy', kind: 'line' }] },
    { id: 'c_team', title: `GMV – PL1 – PL2A của team · ${code}`, type: 'bar', table: 'kqkd_team', x: 'team', series: [{ key: 'gmv', label: 'GMV' }, { key: 'pl1', label: 'PL1' }, { key: 'pl2a', label: 'PL2A' }, { key: 'pct_pl1', label: '% PL1/GMV', kind: 'line' }, { key: 'pct_pl2a', label: '% PL2A/GMV', kind: 'line' }] },
    { id: 'c_spdv', title: `GMV – PL1 – PL2A theo SPDV · ${code}`, type: 'bar', table: 'kqkd_spdv', x: 'spdv', series: [{ key: 'gmv', label: 'GMV' }, { key: 'pl1', label: 'PL1' }, { key: 'pl2a', label: 'PL2A' }, { key: 'pct_pl1', label: '% PL1/GMV', kind: 'line' }, { key: 'pct_pl2a', label: '% PL2A/GMV', kind: 'line' }] },
    { id: 'c_san', title: `Doanh thu theo Sàn = Giá vốn + Lợi nhuận (xếp chồng) & % CO/DT · ${code}`, type: 'bar', table: 'cpv_san', x: 'san', series: [{ key: 'gia_von', label: 'Giá vốn', stack: true }, { key: 'loi_nhuan', label: 'Lợi nhuận', stack: true }, { key: 'ty_le_co', label: '% CO/DT', kind: 'line' }] },
    { id: 'c_don_bu', title: `Số đơn theo BU · ${code}`, type: 'bar', table: 'cpv_bu', x: 'bu', series: [{ key: 'so_don', label: 'Số đơn Hoàn Tất' }] },
    { id: 'c_don_spdv', title: `Số đơn theo SPDV · ${code}`, type: 'bar', table: 'don_spdv', x: 'spdv', series: [{ key: 'so_don', label: 'Số đơn Hoàn Tất' }] },
  ],
});

/* Hai đơn vị của QLTT — cùng một nguồn, mỗi trang lọc đúng team của mình.
   HQC100 = team VX101 (gồm cả AST) · HQSC200 = team WGG. Tổng hai đơn vị
   nằm ở PKT20 (CPV HQ Holdings). */
const qlttTeamReport = (code, donVi, teamKey) => ({
  code,
  slug: code.toLowerCase(),
  name: `Báo cáo CPV QLTT ${donVi}`,
  short: `CPV ${donVi}`,
  nav: `CPV QLTT — ${donVi} · ${teamKey}`,
  tier: 3,
  sla: 'Ngày 5',
  periods: ['day', 'week', 'month'],
  defaultPeriod: 'month',
  source: 'Báo cáo kinh doanh QLTT · T1–T6 bản chốt, tháng đang chạy đọc trực tiếp',
  sheet: { ...QLTT_SHEET, mode: 'qltt', teamFilter: teamKey, label: `Báo cáo kinh doanh QLTT · ${donVi}` },
  purpose: [
    `${donVi} (team ${teamKey}) đang bán được bao nhiêu, giá vốn ăn bao nhiêu phần doanh thu?`,
    'Nhóm hàng nào là chủ lực — bán nick, dịch vụ tự động, dịch vụ thủ công hay minigame?',
    'Tháng đang chạy đi được tới đâu so với các tháng đã chốt?',
  ],
  kpis: [
    { key: 'gmv', code: 'GMV', label: 'Doanh số (GMV)', type: 'money' },
    { key: 'cogs', code: 'COGS', label: 'Giá vốn + phải trả NCC', type: 'money', tone: 'loss' },
    { key: 'pl1', code: 'PL1', label: 'Lãi gộp (GMV − COGS)', type: 'money', tone: 'auto' },
    { key: 'ty_le_co', code: '%CO', label: '% COGS / GMV', type: 'pct', tone: 'warn' },
    { key: 'bien_pl1', code: '%PL1', label: 'Biên lãi gộp', type: 'pct', tone: 'auto' },
    { key: 'so_don', code: 'ORD', label: 'Số đơn', type: 'num' },
    { key: 'co', code: 'CO', label: 'Giá vốn hàng', type: 'money' },
    { key: 'ar', code: 'AR', label: 'Phải trả CTV ngoài', type: 'money', tone: 'warn' },
  ],
  tables: [
    {
      id: 'qltt_thang',
      title: `Kết quả theo THÁNG · ${donVi}`,
      totals: true,
      hint: `Chỉ lấy đơn của team ${teamKey}${teamKey === 'VX101' ? ' (đã gộp AST)' : ''}. Giá vốn của CTV Ngoài xếp vào AR (phải trả NCC), phần còn lại vào CO; COGS = CO + AR.`,
      columns: [
        { key: 'thang', label: 'Tháng', type: 'text' },
        { key: 'so_don', label: 'Số đơn', type: 'num' },
        { key: 'gmv', label: 'GMV', type: 'money' },
        { key: 'co', label: 'CO', type: 'money' },
        { key: 'ar', label: 'AR', type: 'money' },
        { key: 'cogs', label: 'COGS', type: 'money' },
        { key: 'pl1', label: 'PL1', type: 'money' },
        { key: 'ty_le_co', label: '% COGS/GMV', type: 'pct', totalOf: ['cogs', 'gmv'] },
        { key: 'bien_pl1', label: 'Biên PL1', type: 'pct', totalOf: ['pl1', 'gmv'] },
        { key: 'nguon', label: 'Nguồn', type: 'text' },
      ],
    },
    {
      id: 'qltt_nhom_thang',
      title: 'GMV theo NHÓM HÀNG (từng tháng)',
      totals: true,
      hint: 'Bán nick · Dịch vụ tự động · Dịch vụ thủ công · Minigame — bóc từ chính các tab chi tiết.',
      columns: [
        { key: 'thang', label: 'Tháng', type: 'text' },
        { key: 'gmv_ban_nick', label: 'Bán nick', type: 'money' },
        { key: 'gmv_dv_tu_dong', label: 'DV tự động', type: 'money' },
        { key: 'gmv_dv_thu_cong', label: 'DV thủ công', type: 'money' },
        { key: 'gmv_minigame', label: 'Minigame', type: 'money' },
        { key: 'co_ban_nick', label: 'CO bán nick', type: 'money' },
        { key: 'co_dv_tu_dong', label: 'CO tự động', type: 'money' },
        { key: 'co_dv_thu_cong', label: 'CO thủ công', type: 'money' },
        { key: 'co_minigame', label: 'CO minigame', type: 'money' },
      ],
    },
    {
      id: 'qltt_ngay',
      title: `Chi tiết theo NGÀY · ${donVi}`,
      totals: true,
      columns: [
        { key: 'ngay', label: 'Ngày', type: 'text' },
        { key: 'so_don', label: 'Số đơn', type: 'num' },
        { key: 'gmv', label: 'GMV', type: 'money' },
        { key: 'co', label: 'CO', type: 'money' },
        { key: 'ar', label: 'AR', type: 'money' },
        { key: 'cogs', label: 'COGS', type: 'money' },
        { key: 'pl1', label: 'PL1', type: 'money' },
        { key: 'ty_le_co', label: '% COGS/GMV', type: 'pct', totalOf: ['cogs', 'gmv'] },
        { key: 'nguon', label: 'Nguồn', type: 'text' },
      ],
    },
    {
      id: 'qltt_team',
      title: 'Đối chiếu với đơn vị còn lại',
      totals: true,
      hint: 'Bảng này luôn hiện đủ cả hai đơn vị của QLTT để so sánh, không bị lọc theo trang.',
      columns: [
        { key: 'team', label: 'Đơn vị', type: 'text' },
        { key: 'so_don', label: 'Số đơn', type: 'num' },
        { key: 'gmv', label: 'GMV', type: 'money' },
        { key: 'cogs', label: 'COGS', type: 'money' },
        { key: 'pl1', label: 'PL1', type: 'money' },
        { key: 'ty_le_co', label: '% COGS/GMV', type: 'pct', totalOf: ['cogs', 'gmv'] },
        { key: 'bien_pl1', label: 'Biên PL1', type: 'pct', totalOf: ['pl1', 'gmv'] },
      ],
    },
  ],
  /* Ba biểu đồ đầu dùng chung bảng qltt_auto: chọn một tháng / một tuần thì
     vẽ từng ngày, xem cả năm thì vẽ từng tháng (giống PKT12). */
  charts: [
    { id: 'c_thang', title: 'GMV = COGS + PL1 (xếp chồng)', autoTitle: true, type: 'bar', table: 'qltt_auto', x: 'nhan', series: [{ key: 'cogs', label: 'COGS', stack: true, color: '#189BD8' }, { key: 'pl1', label: 'PL1', stack: true }, { key: 'ty_le_co', label: '% COGS/GMV', kind: 'line' }], tip: [{ key: 'gmv', label: 'GMV' }, { key: 'co', label: 'CO' }, { key: 'ar', label: 'AR' }, { key: 'so_don', label: 'Số đơn', type: 'num' }] },
    { id: 'c_nhom', title: 'GMV theo nhóm hàng', autoTitle: true, type: 'bar', table: 'qltt_auto', x: 'nhan', series: [{ key: 'gmv_ban_nick', label: 'Bán nick', stack: true, color: '#189BD8' }, { key: 'gmv_dv_tu_dong', label: 'DV tự động', stack: true, color: '#7E9C00' }, { key: 'gmv_dv_thu_cong', label: 'DV thủ công', stack: true, color: '#00A99D' }, { key: 'gmv_minigame', label: 'Minigame', stack: true, color: '#D96F00' }], tip: [{ key: 'gmv', label: 'GMV' }, { key: 'so_don', label: 'Số đơn', type: 'num' }] },
    { id: 'c_don', title: 'GMV (cột) & số đơn (đường)', autoTitle: true, type: 'bar', table: 'qltt_auto', x: 'nhan', series: [{ key: 'gmv', label: 'GMV' }, { key: 'so_don', label: 'Số đơn', kind: 'line', num: true, color: '#D96F00' }], tip: [{ key: 'cogs', label: 'COGS' }, { key: 'pl1', label: 'PL1' }] },
    { id: 'c_team', title: 'Đối chiếu hai đơn vị QLTT = COGS + PL1', type: 'bar', table: 'qltt_team', x: 'team', series: [{ key: 'cogs', label: 'COGS', stack: true, color: '#189BD8' }, { key: 'pl1', label: 'PL1', stack: true }, { key: 'ty_le_co', label: '% COGS/GMV', kind: 'line' }], tip: [{ key: 'gmv', label: 'GMV' }, { key: 'so_don', label: 'Số đơn', type: 'num' }] },
  ],
});

const CPV_TEAM_REPORTS = [
  cpvTeamReport('HQS100', 'BU1'),
  cpvTeamReport('HQS200', 'BU2'),
  cpvTeamReport('HQS400', 'BU4'),
  cpvTeamReport('HQS500', 'BU5'),
];

/* ------------------------------------------------------------------
   Tầng lead SÀN: 1 BU có nhiều sàn, mỗi sàn 1 lead phụ trách →
   mỗi sàn 1 trang riêng để admin cấp quyền đúng sàn cho từng lead
   (Cấu hình → phân quyền trang). Sàn mới thì thêm vào datalake
   lib/data/san-bu.json — danh sách dưới đây tự suy ra từ đó, chỉ lấy
   sàn đang bán hàng. */
const SAN_LIST = SAN_DANG_BAN.map((r) => r.ma).sort();

const cpvSanReport = (san) => ({
  code: `SÀN ${san}`,
  slug: `san-${san.toLowerCase()}`,
  name: `Báo cáo kinh doanh sàn ${san}`,
  short: san,
  nav: `Sàn ${san}`,
  tier: 5,
  sla: 'Ngày',
  periods: ['day', 'week', 'month'],
  defaultPeriod: 'month',
  source: 'Đơn hàng BE HQS',
  sheet: { url: CPV_SHEET_URL, urlb: CPV_SHEET_URL_B, gid: '0', mains: CPV_MAINS, hist: true, mode: 'order_cpv', sanFilter: san, api: CPV_API, label: `Đơn hàng BE · Sàn ${san}` },
  /* Kiểu xem thứ 2: CPV theo lịch sử ví (thực nhận sau phí), lọc theo sàn */
  sheetVi: { ...VI_LIVE, mode: 'order_cpv', endpoint: '/api/vi', sanFilter: san, label: `Lịch sử ví · Sàn ${san}` },
  purpose: [
    `Doanh thu, giá vốn, lợi nhuận của sàn ${san} theo từng ngày đang thế nào?`,
    `SPDV nào của sàn ${san} là chủ lực, biên lợi nhuận ra sao?`,
    `Số đơn thành công, thất bại, hoàn hủy của sàn ${san} trong kỳ là bao nhiêu?`,
  ],
  kpis: [
    { key: 'doanh_thu_usd', code: 'USD', label: 'Doanh thu gốc (USD)', type: 'usd' },
    { key: 'gmv', code: 'GMV', label: 'Doanh thu (VND)', type: 'money' },
    { key: 'cogs', code: 'CO', label: 'Giá vốn (VND)', type: 'money', tone: 'loss' },
    { key: 'loi_nhuan', code: 'GP', label: 'Lợi nhuận gộp', type: 'money', tone: 'auto' },
    { key: 'ty_le_co', code: '%CO', label: '% Giá vốn / Doanh thu', type: 'pct', tone: 'warn' },
    { key: 'bien_ln', code: '%GP', label: 'Biên lợi nhuận gộp', type: 'pct', tone: 'auto' },
    { key: 'so_don', code: 'ORD', label: 'Số đơn Hoàn Tất', type: 'num' },
  ],
  tables: [
    {
      id: 'cpv_ngay',
      title: `Doanh thu – Giá vốn theo NGÀY · Sàn ${san}`,
      totals: true,
      columns: [
        { key: 'ngay', label: 'Ngày', type: 'text' },
        { key: 'so_don', label: 'Số đơn', type: 'num' },
        { key: 'doanh_thu_usd', label: 'Doanh thu (USD)', type: 'usd' },
        { key: 'thanh_tien', label: 'Doanh thu (VND)', type: 'money' },
        { key: 'gia_von', label: 'Giá vốn (VND)', type: 'money' },
        { key: 'loi_nhuan', label: 'Lợi nhuận', type: 'money' },
        { key: 'ty_le_co', label: '% CO/DT', type: 'pct', totalOf: ['gia_von', 'thanh_tien'] },
        { key: 'bien_ln', label: 'Biên LN', type: 'pct', totalOf: ['loi_nhuan', 'thanh_tien'] },
      ],
    },
    {
      id: 'kqkd_spdv',
      title: `Báo cáo theo SPDV · Sàn ${san}`,
      totals: true,
      columns: [
        { key: 'spdv', label: 'SPDV', type: 'text' },
        { key: 'so_don', label: 'Số đơn A3', type: 'num' },
        { key: 'gmv', label: 'GMV', type: 'money' },
        { key: 'gia_von', label: 'CO', type: 'money' },
        { key: 'pl1', label: 'PL1', type: 'money' },
        { key: 'pct_pl1', label: '% PL1/GMV', type: 'pct', totalOf: ['pl1', 'gmv'] },
        { key: 'pl2a', label: 'PL2A', type: 'money' },
        { key: 'pct_pl2a', label: '% PL2A/GMV', type: 'pct', totalOf: ['pl2a', 'gmv'] },
        { key: 'arpo', label: 'ARPO', type: 'money', totalOf: ['gmv', 'so_don'] },
      ],
    },
    {
      id: 'don_spdv',
      title: `Báo cáo ĐƠN HÀNG theo SPDV · Sàn ${san}`,
      totals: true,
      columns: [
        { key: 'spdv', label: 'SPDV', type: 'text' },
        { key: 'so_don', label: 'Đơn thành công', type: 'num' },
        { key: 'don_fail', label: 'Đơn thất bại', type: 'num' },
        { key: 'ti_le_fail', label: 'Tỉ lệ thất bại', type: 'pct', totalOf: ['don_fail', ['so_don', 'don_fail', 'don_huy']] },
        { key: 'don_huy', label: 'Đơn hoàn hủy', type: 'num' },
        { key: 'ti_le_huy', label: 'Tỉ lệ hoàn hủy', type: 'pct', totalOf: ['don_huy', ['so_don', 'don_fail', 'don_huy']] },
      ],
    },
  ],
  /* Bộ biểu đồ như trang team, bỏ các biểu đồ theo sàn/BU vì chỉ còn 1 sàn */
  charts: [
    { id: 'c_ngay', title: `Doanh thu theo ngày = Giá vốn + Lợi nhuận (xếp chồng) & % CO/DT · Sàn ${san}`, type: 'bar', table: 'cpv_ngay', x: 'ngay', series: [{ key: 'gia_von', label: 'Giá vốn', stack: true }, { key: 'loi_nhuan', label: 'Lợi nhuận', stack: true }, { key: 'ty_le_co', label: '% CO/DT', kind: 'line' }] },
    { id: 'c_thang', title: `So sánh theo THÁNG (xếp chồng) & % CO/DT · Sàn ${san}`, type: 'bar', table: 'cpv_thang', x: 'thang', series: [{ key: 'gia_von', label: 'Giá vốn', stack: true }, { key: 'loi_nhuan', label: 'Lợi nhuận', stack: true }, { key: 'ty_le_co', label: '% CO/DT', kind: 'line' }] },
    { id: 'c_kqkd_thang', title: `GMV – PL1 – PL2A theo THÁNG · Sàn ${san}`, type: 'bar', table: 'cpv_thang', x: 'thang', series: [{ key: 'gmv', label: 'GMV' }, { key: 'pl1', label: 'PL1' }, { key: 'pl2a', label: 'PL2A' }, { key: 'pct_pl1', label: '% PL1/GMV', kind: 'line' }, { key: 'pct_pl2a', label: '% PL2A/GMV', kind: 'line' }] },
    { id: 'c_don_thang', title: `Đơn hàng theo THÁNG · Sàn ${san}`, type: 'bar', table: 'cpv_thang', x: 'thang', series: [{ key: 'so_don', label: 'Hoàn tất' }, { key: 'don_fail', label: 'Thất bại' }, { key: 'don_huy', label: 'Hoàn hủy' }, { key: 'ti_le_fail', label: 'Tỉ lệ thất bại', kind: 'line' }, { key: 'ti_le_huy', label: 'Tỉ lệ hoàn hủy', kind: 'line' }] },
    { id: 'c_spdv', title: `GMV – PL1 – PL2A theo SPDV · Sàn ${san}`, type: 'bar', table: 'kqkd_spdv', x: 'spdv', series: [{ key: 'gmv', label: 'GMV' }, { key: 'pl1', label: 'PL1' }, { key: 'pl2a', label: 'PL2A' }, { key: 'pct_pl1', label: '% PL1/GMV', kind: 'line' }, { key: 'pct_pl2a', label: '% PL2A/GMV', kind: 'line' }] },
    { id: 'c_don_spdv', title: `Số đơn theo SPDV · Sàn ${san}`, type: 'bar', table: 'don_spdv', x: 'spdv', series: [{ key: 'so_don', label: 'Số đơn Hoàn Tất' }] },
  ],
});

const CPV_SAN_REPORTS = SAN_LIST.map(cpvSanReport);

export const REPORTS = [
  /* ---------------------------------------------------------- PKT1 */
  {
    code: 'PKT1',
    slug: 'pkt1',
    name: 'Báo cáo TỈ GIÁ',
    short: 'TỈ GIÁ',
    nav: 'Tỉ giá & vị thế ngoại tệ',
    tier: 2,
    sla: 'Ngày 1',
    periods: ['day', 'week', 'month'],
    defaultPeriod: 'day',
    source: 'HQS - BẢNG TỶ GIÁ HÀNG TUẦN',
    /* Đọc trực tiếp Google Sheet (File → Share → Publish to web).
       PKT cập nhật tỉ giá hàng tuần vào file này, web tự đọc — không cần nạp tay. */
    sheet: {
      url: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRBzYH7dMHHBU1PhVf368oCNlLhKhGFclc4VuH9nucqShlrk5fxbYtUUBUUAbYXzm7c3nXO6P7Yb9vQ/pubhtml?gid=1739295342&single=true',
      /* Tab WEEKLY RATE Ver2 — bảng trải ngang, mỗi tuần một khối cột, có đủ
         REV Rate và CO Rate. Trước đọc tab gid 0 chỉ có bảng tổng quan; tab
         Ver1 đã bỏ, không dùng nữa.
         Đường thứ hai là gviz trên file gốc — đo ngày 07/09 thì cả hai đường
         đều ra và ra cùng 19 tuần với số y hệt, còn /export của file gốc trả
         trang đăng nhập (file chưa mở "ai có link") nên KHÔNG dùng được. */
      gid: '1739295342',
      urls: ['https://docs.google.com/spreadsheets/d/1tMLW_mB8U08CQvE-lPBoLYAbjjs2Cc78t5bLHWTsK48/gviz/tq?tqx=out:csv&gid=1739295342&headers=0'],
      mode: 'weekly_matrix',
      table: 'weekly_rate',
      label: 'HQS - BẢNG TỶ GIÁ HÀNG TUẦN · tab tỷ giá tuần',
    },
    purpose: [
      'Hôm nay áp tỷ giá nào để ghi nhận doanh thu, giá vốn, thanh toán ngoại tệ?',
      'Tháng này lãi/lỗ chênh lệch tỷ giá bao nhiêu, ăn vào lợi nhuận bao nhiêu %?',
      'HQ đang giữ bao nhiêu ngoại tệ (USDT/USD/PAYPAL), biến động 1% ảnh hưởng bao nhiêu tiền?',
    ],
    kpis: [
      { key: 'rub_usdt', code: 'ER1', label: 'RUB/USDT — Playerok', type: 'rate', note: 'TB lần rút tuần trước' },
      { key: 'idr_usdt', code: 'ER1', label: 'IDR/USDT — Itemku', type: 'rate', note: 'TB lần rút tuần trước' },
      { key: 'usdt_vnd_co', code: 'ER2-CO', label: 'USDT/VND — Tỉ giá giá vốn', type: 'rate', note: 'Tỉ giá thực' },
      { key: 'usdt_vnd_rev', code: 'ER2-RE', label: 'USDT/VND — Tỉ giá doanh thu', type: 'rate', note: 'CO Rate − 2%' },
      { key: 'bien_dong_7d', code: 'Δ7D', label: 'Biến động USDT/VND 7 ngày', type: 'pct', tone: 'auto', note: 'Ngưỡng cảnh báo 2%' },
      { key: 'so_du_ngoai_te', code: 'FX-POS', label: 'Số dư ngoại tệ quy đổi VND', type: 'money' },
      { key: 'cltg_thang', code: 'FX-P&L', label: 'Lãi/lỗ chênh lệch tỉ giá tháng', type: 'money', tone: 'auto' },
      { key: 'cltg_tren_ln', code: '%LN', label: '% CLTG ăn vào lợi nhuận', type: 'pct', tone: 'warn' },
      { key: 'sensitivity_1pct', code: '±1%', label: 'Ảnh hưởng khi tỉ giá đổi 1%', type: 'money', tone: 'flip' },
    ],
    tables: [
      {
        id: 'weekly_rate',
        title: 'Tỉ giá tuần (WEEKLY RATE) — áp dụng ghi nhận sổ',
        hint: 'Tự đọc từ Google Sheet, mỗi tuần một dòng. Lệch > 2% so tuần trước → dùng tỉ giá thực tế thứ Hai.',
        hidden: true, // đã có bảng ma trận LIVE đọc thẳng từ sheet, không hiển thị bản trùng
        columns: [
          { key: 'nam', label: 'Năm', type: 'text' },
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 'tuan', label: 'Tuần', type: 'text' },
          { key: 'tu_ngay', label: 'Từ ngày', type: 'text' },
          { key: 'den_ngay', label: 'Đến ngày', type: 'text' },
          { key: 'rub_usdt', label: 'RUB/USDT', type: 'rate' },
          { key: 'rub_vnd', label: 'RUB/VND', type: 'rate' },
          { key: 'idr_usdt', label: 'IDR/USDT', type: 'rate' },
          { key: 'idr_vnd', label: 'IDR/VND', type: 'rate' },
          { key: 'eur_usdt', label: 'USDT/EUR', type: 'rate' },
          { key: 'usdt_vnd_co', label: 'USDT/VND (CO)', type: 'rate' },
          { key: 'usdt_vnd_rev', label: 'USDT/VND (REV)', type: 'rate' },
          { key: 'usd_vnd', label: 'USD/VND', type: 'rate' },
          { key: 'gap_2_tuan', label: 'Gap 2 tuần', type: 'pct' },
          { key: 'vuot_nguong', label: 'Vượt ngưỡng 2%', type: 'text' },
        ],
      },
      {
        id: 'daily_rate',
        title: 'Tỉ giá ngày (DAILY RATE) — theo dõi thị trường',
        hint: 'Nguồn: sheet BC.N. Dùng để so sánh với tỉ giá nội bộ đang áp.',
        hidden: true, // dữ liệu ngày chỉ hiển thị qua biểu đồ xu hướng, không bày bảng
        columns: [
          { key: 'ngay', label: 'Ngày', type: 'date' },
          { key: 'tuan', label: 'Tuần', type: 'text' },
          { key: 'rub_usdt', label: 'RUB/USDT', type: 'rate' },
          { key: 'rub_vnd', label: 'RUB/VND', type: 'rate' },
          { key: 'idr_usdt', label: 'IDR/USDT', type: 'rate' },
          { key: 'idr_vnd', label: 'IDR/VND', type: 'rate' },
          { key: 'usdt_vnd', label: 'USDT/VND', type: 'rate' },
          { key: 'usd_vnd', label: 'USD/VND', type: 'rate' },
          { key: 'eur_usdt', label: 'EUR/USDT', type: 'rate' },
          { key: 'bd_rub_usdt', label: 'Biến động RUB/USDT', type: 'pct' },
          { key: 'bd_usdt_vnd', label: 'Biến động USDT/VND', type: 'pct' },
        ],
      },
      {
        id: 'fx_position',
        title: 'Vị thế ngoại tệ đang nắm giữ',
        hint: 'Số dư cuối kỳ theo từng ví/sàn. Cột “Ảnh hưởng ±1%” = Quy đổi VND × 1%.',
        hidden: true,
        columns: [
          { key: 'loai_tien', label: 'Loại tiền', type: 'text' },
          { key: 'vi_san', label: 'Ví / Sàn', type: 'text' },
          { key: 'so_du', label: 'Số dư nguyên tệ', type: 'num' },
          { key: 'ty_gia', label: 'Tỉ giá quy đổi', type: 'rate' },
          { key: 'quy_doi_vnd', label: 'Quy đổi VND', type: 'money' },
          { key: 'ti_trong', label: 'Tỉ trọng', type: 'pct' },
          { key: 'anh_huong_1pct', label: 'Ảnh hưởng ±1%', type: 'money' },
        ],
      },
      {
        id: 'fx_pl',
        title: 'Lãi/lỗ chênh lệch tỉ giá theo tháng',
        hidden: true,
        columns: [
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 'cltg_thuc_hien', label: 'CLTG đã thực hiện', type: 'money' },
          { key: 'cltg_danh_gia', label: 'CLTG đánh giá lại', type: 'money' },
          { key: 'tong_cltg', label: 'Tổng CLTG', type: 'money' },
          { key: 'pl2', label: 'PL2 tháng', type: 'money' },
          { key: 'ty_le', label: 'CLTG / PL2', type: 'pct' },
        ],
      },
    ],
    charts: [
      { id: 'c_rate', title: 'Xu hướng tỉ giá theo ngày', type: 'line', table: 'daily_rate', x: 'ngay', series: [{ key: 'usdt_vnd', label: 'USDT/VND' }, { key: 'usd_vnd', label: 'USD/VND' }] },
      { id: 'c_rub', title: 'RUB/VND & IDR/VND', type: 'line', table: 'daily_rate', x: 'ngay', series: [{ key: 'rub_vnd', label: 'RUB/VND' }, { key: 'idr_vnd', label: 'IDR/VND' }] },
    ],
  },

  /* ---------------------------------------------------------- PKT2 */
  /* ---------------------- Tầng 1: Điều hành ---------------------- */
  /* --------------------------------------------------------- PKT20 */
  {
    code: 'PKT20',
    slug: 'pkt20',
    name: 'Báo cáo CPV HQ Holdings',
    short: 'CPV HOLDINGS',
    nav: 'CPV HQ Holdings (toàn tập đoàn)',
    tier: 1,
    sla: 'Ngày 5',
    periods: ['day', 'week', 'month'],
    defaultPeriod: 'month',
    source: 'Gộp: đơn hàng BE HQS · lịch sử ví HQS · Daily.Report Ritokey · Báo cáo QLTT · FINANCIAL REPORT A10GG · FINANCIAL REPORT CHARGING',
    /* Bản BE (mặc định) và bản theo VÍ — nút chuyển nằm ở đầu trang.
       Ritokey chỉ có bản BE nên luôn đọc chung một nguồn. */
    sheet: {
      url: CPV_SHEET_URL,
      urlb: CPV_SHEET_URL_B,
      gid: '0',
      mains: CPV_MAINS,
      hist: true,
      mode: 'holdings',
      api: CPV_API,
      label: 'HQ Holdings theo BE',
    },
    sheetVi: {
      ...VI_LIVE,
      mode: 'holdings',
      kind: 'vi',
      endpoint: '/api/vi',
      label: 'HQ Holdings theo lịch sử ví',
    },
    sheetRitokey: { url: RITOKEY_SHEET_URL, qs: { gids: '851205159' } },
    sheetQltt: QLTT_SHEET,
    sheetA10gg: A10GG_SHEET,
    sheetCharging: CHARGING_SHEET,
    srcLabel: { be: 'HQ theo BE', vi: 'HQ theo ví' },
    purpose: [
      'Cả tập đoàn đang có bao nhiêu GMV, doanh thu (RE) và giá vốn (CO) trong kỳ?',
      'Đơn vị nào — HQS, Ritokey, QLTT, HQ Thailand — đóng góp bao nhiêu phần doanh thu?',
      'So giữa các team: team nào doanh thu lớn, team nào giá vốn ăn mòn biên lãi?',
    ],
    kpis: [
      { key: 're', code: 'RE', label: 'Doanh thu toàn tập đoàn', type: 'money' },
      { key: 'co', code: 'CO', label: 'Giá vốn', type: 'money', tone: 'loss' },
      { key: 'pl1', code: 'PL1', label: 'Lãi gộp (RE − CO)', type: 'money', tone: 'auto' },
      { key: 'ty_le_co', code: '%CO', label: '% Giá vốn / Doanh thu', type: 'pct', tone: 'warn' },
      { key: 'bien_pl1', code: '%PL1', label: 'Biên lãi gộp (PL1/RE)', type: 'pct', tone: 'auto' },
      { key: 'so_don', code: 'ORD', label: 'Số đơn', type: 'num' },
      { key: 'gmv', code: 'GMV', label: 'Doanh số (GMV)', type: 'money' },
    ],
    tables: [
      {
        id: 'hq_don_vi',
        title: 'So sánh theo ĐƠN VỊ',
        totals: true,
        hint: 'GMV = doanh số trên đơn · RE = doanh thu ghi nhận (HQS BE: GMV − phí sàn · bản ví: tiền thực nhận · Ritokey: dòng Doanh thu của file · A10GG: dòng RE của báo cáo kết quả kinh doanh) · CO = giá vốn · PL1 = RE − CO. A10GG chỉ có số theo THÁNG và tiền về chậm ~45 ngày nên tháng vừa qua thường còn RE = 0 dù chi phí đã ghi; tháng dự trù không được cộng vào. File A10GG không tách GMV riêng nên lấy GMV = RE cho đồng nhất, và không ghi số đơn nên cột Số đơn của A10GG bằng 0. Charging cũng chỉ có số theo THÁNG, GMV = RE, và các tháng chưa tới (mới chỉ ghi trước chi phí phân bổ) đã bị loại. HQ Thailand chưa nối nguồn nên đang bằng 0.',
        columns: [
          { key: 'don_vi', label: 'Đơn vị', type: 'text' },
          { key: 'nguon', label: 'Nguồn số', type: 'text' },
          { key: 'so_don', label: 'Số đơn', type: 'num' },
          { key: 'gmv', label: 'GMV', type: 'money' },
          { key: 're', label: 'RE', type: 'money' },
          { key: 'co', label: 'CO', type: 'money' },
          { key: 'pl1', label: 'PL1', type: 'money' },
          { key: 'ty_le_co', label: '% CO/RE', type: 'pct', totalOf: ['co', 're'] },
          { key: 'bien_pl1', label: 'Biên PL1', type: 'pct', totalOf: ['pl1', 're'] },
          { key: 'ty_trong', label: 'Tỉ trọng RE', type: 'pct', totalOf: ['re', 're'] },
        ],
      },
      {
        id: 'hq_team',
        title: 'So sánh theo TEAM',
        totals: true,
        hint: 'Team của HQS lấy từ BU trên file đơn hàng; Ritokey đứng riêng là C300.',
        columns: [
          { key: 'team', label: 'Team', type: 'text' },
          { key: 'don_vi', label: 'Đơn vị', type: 'text' },
          { key: 'so_don', label: 'Số đơn', type: 'num' },
          { key: 'gmv', label: 'GMV', type: 'money' },
          { key: 're', label: 'RE', type: 'money' },
          { key: 'co', label: 'CO', type: 'money' },
          { key: 'pl1', label: 'PL1', type: 'money' },
          { key: 'ty_le_co', label: '% CO/RE', type: 'pct', totalOf: ['co', 're'] },
          { key: 'bien_pl1', label: 'Biên PL1', type: 'pct', totalOf: ['pl1', 're'] },
          { key: 'ty_trong', label: 'Tỉ trọng RE', type: 'pct', totalOf: ['re', 're'] },
        ],
      },
      {
        id: 'hq_thang',
        title: 'Toàn tập đoàn theo THÁNG',
        totals: true,
        columns: [
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 'so_don', label: 'Số đơn', type: 'num' },
          { key: 'gmv', label: 'GMV', type: 'money' },
          { key: 're', label: 'RE', type: 'money' },
          { key: 'co', label: 'CO', type: 'money' },
          { key: 'pl1', label: 'PL1', type: 'money' },
          { key: 'ty_le_co', label: '% CO/RE', type: 'pct', totalOf: ['co', 're'] },
          { key: 'bien_pl1', label: 'Biên PL1', type: 'pct', totalOf: ['pl1', 're'] },
        ],
      },
    ],
    charts: [
      { id: 'c_don_vi', title: 'Doanh thu theo ĐƠN VỊ = Giá vốn + PL1 (xếp chồng)', type: 'bar', table: 'hq_don_vi', x: 'don_vi', series: [{ key: 'co', label: 'Giá vốn', stack: true }, { key: 'pl1', label: 'PL1', stack: true }, { key: 'ty_le_co', label: '% CO/RE', kind: 'line' }], tip: [{ key: 're', label: 'Doanh thu' }, { key: 'gmv', label: 'GMV' }, { key: 'so_don', label: 'Số đơn', type: 'num' }] },
      { id: 'c_team', title: 'Doanh thu theo TEAM = Giá vốn + PL1 (xếp chồng)', type: 'bar', table: 'hq_team', x: 'team', series: [{ key: 'co', label: 'Giá vốn', stack: true }, { key: 'pl1', label: 'PL1', stack: true }, { key: 'ty_le_co', label: '% CO/RE', kind: 'line' }], tip: [{ key: 're', label: 'Doanh thu' }, { key: 'gmv', label: 'GMV' }, { key: 'so_don', label: 'Số đơn', type: 'num' }] },
      { id: 'c_thang', title: 'Toàn tập đoàn theo THÁNG', type: 'bar', table: 'hq_thang', x: 'thang', series: [{ key: 'co', label: 'Giá vốn', stack: true }, { key: 'pl1', label: 'PL1', stack: true }, { key: 'ty_le_co', label: '% CO/RE', kind: 'line' }], tip: [{ key: 're', label: 'Doanh thu' }, { key: 'gmv', label: 'GMV' }, { key: 'so_don', label: 'Số đơn', type: 'num' }] },
      { id: 'c_ty_trong', title: 'Tỉ trọng doanh thu giữa các TEAM', type: 'pie', table: 'hq_team', x: 'team', series: [{ key: 're', label: 'Doanh thu' }] },
    ],
  },

  /* ------------------------------------------------- PKT21 · PKT22 */
  qlttTeamReport('PKT21', 'HQC100', 'VX101'),
  qlttTeamReport('PKT22', 'HQSC200', 'WGG'),

  {
    code: 'PKT2',
    slug: 'pkt2',
    name: 'Báo cáo KQKD (P&L)',
    short: 'KQKD',
    nav: 'KQKD — P&L theo Sàn / BU',
    tier: 1,
    sla: 'Ngày 15',
    periods: ['month', 'quarter', 'year'],
    defaultPeriod: 'month',
    source: '2026 PnL_HQG FINANCIAL REPORT · TOA A10GG · TOA Charging',
    /* Hai dự án đọc trực tiếp, đổ vào bảng pnl_don_vi — xem PnlDonViBoard */
    sheetDonVi: { a10gg: A10GG_SHEET, charging: CHARGING_SHEET },
    purpose: [
      'Tháng này HQ lãi hay lỗ bao nhiêu, theo từng Sàn / BU / Khối KD / toàn HQGroup?',
      'Lợi nhuận đến từ đâu, mất ở đâu — dòng chi phí nào đang ăn mòn biên?',
      'Số này có tin được không (giá vốn đã map đủ chưa, hoàn hủy & khuyến mại đã trừ chưa)?',
    ],
    kpis: [
      { key: 'gmv', code: 'GMV', label: 'Tổng giá trị giao dịch', type: 'money' },
      { key: 're', code: 'RE', label: 'Doanh thu net (RE1+RE2)', type: 'money' },
      { key: 'cogs', code: 'COGS', label: 'Giá vốn (CO1+CO2+CO3)', type: 'money', tone: 'loss' },
      { key: 'pl1', code: 'PL1', label: 'Lãi sau giá vốn', type: 'money', tone: 'auto' },
      { key: 'pl2a', code: 'PL2A', label: 'Lãi sau phí sàn & phí rút', type: 'money', tone: 'auto' },
      { key: 'pl2', code: 'PL2', label: 'Lãi sau chi phí trực tiếp', type: 'money', tone: 'auto' },
      { key: 'pl7', code: 'PL7', label: 'Lãi sau chi phí gián tiếp', type: 'money', tone: 'auto' },
      { key: 'bien_pl2', code: '%PL2', label: 'Biên PL2 / RE', type: 'pct', tone: 'auto' },
      { key: 'fg', code: 'FG', label: 'Flip Gain', type: 'money', tone: 'flip' },
    ],
    tables: [
      {
        id: 'pnl_main',
        title: 'P&L theo cây khái niệm tài chính HQS',
        hint: 'Giữ nguyên mã chỉ số để đối chiếu với từ điển khái niệm HQS. Bấm dải nút phía trên để đổi đơn vị — Tổng 2 dự án · A10GG · Charging. Các tầng TỰ TÍNH: PL1 = RE − COGS · PL2 = PL1 − SE − ME − OP − FI · PL7 = PL2 − OV − CA − OT, và PL7 tự tính được đối chiếu lại với dòng PL7 ghi trên file (hiện khớp 0 đồng). Dòng để TRỐNG là file không tách được (GMV theo mô hình, CO2/CO3, AR); dòng bằng 0 là hai đơn vị này thật sự không có khoản đó (RR, SF, CF, FG) nên PL2A = PL1. Kỳ trước và %MoM để trống vì dải lọc là tuỳ ý, không có kỳ trước xác định để so.',
        columns: [
          { key: 'ma', label: 'Mã', type: 'text' },
          { key: 'khoan_muc', label: 'Khoản mục', type: 'text' },
          { key: 'cong_thuc', label: 'Công thức', type: 'text' },
          { key: 'ky_nay', label: 'Kỳ này', type: 'money' },
          { key: 'ky_truoc', label: 'Kỳ trước', type: 'money' },
          { key: 'mom', label: '% MoM', type: 'pct' },
          { key: 'luy_ke', label: 'Lũy kế năm', type: 'money' },
          { key: 'tren_re', label: '% / RE', type: 'pct' },
        ],
        seed: [
          { ma: 'GMV1', khoan_muc: 'GMV mô hình Tự nhập bán', cong_thuc: 'GMV100..104' },
          { ma: 'GMV2', khoan_muc: 'GMV mô hình Flip', cong_thuc: 'GMV200..204' },
          { ma: 'RR', khoan_muc: 'Giảm trừ doanh thu (hoàn hủy)', cong_thuc: 'RR1 + RR2' },
          { ma: 'AR', khoan_muc: 'Phải trả NCC / Sàn Flip', cong_thuc: 'AR1 + AR2' },
          { ma: 'RE', khoan_muc: 'DOANH THU NET', cong_thuc: 'RE1 + RE2' },
          { ma: 'CO1', khoan_muc: 'Giá vốn hàng bán', cong_thuc: 'CO100..104' },
          { ma: 'CO2', khoan_muc: 'Giá vốn cung ứng (nhân sự xử lý đơn)', cong_thuc: 'CO200 + CO201' },
          { ma: 'CO3', khoan_muc: 'Giá vốn die / thất thoát / dự phòng', cong_thuc: 'CO300 + CO301' },
          { ma: 'PL1', khoan_muc: 'LÃI SAU GIÁ VỐN', cong_thuc: 'RE − COGS' },
          { ma: 'SF', khoan_muc: 'Phí sàn', cong_thuc: 'SF1 + SF2' },
          { ma: 'CF', khoan_muc: 'Phí rút tiền (gồm quy đổi USDT)', cong_thuc: 'Phí thực rút + FV × biến phí' },
          { ma: 'PL2A', khoan_muc: 'LÃI SAU PHÍ BÁN HÀNG', cong_thuc: 'PL1 − SF − CF' },
          { ma: 'SE', khoan_muc: 'Chi phí nhân sự bán hàng', cong_thuc: 'SE1 + SE2' },
          { ma: 'ME', khoan_muc: 'Chi phí marketing / ads', cong_thuc: 'ME1 + ME2' },
          { ma: 'OP', khoan_muc: 'Chi phí vận hành trực tiếp', cong_thuc: 'OP1 + OP2' },
          { ma: 'FI', khoan_muc: 'Chi phí tài chính & thuế', cong_thuc: 'FI1 + FI2' },
          { ma: 'FG', khoan_muc: 'Flip Gain', cong_thuc: 'FG1 + FG2' },
          { ma: 'PL2', khoan_muc: 'LÃI SAU CHI PHÍ TRỰC TIẾP', cong_thuc: 'PL201 + PL202 + FG' },
          { ma: 'OV', khoan_muc: 'Chi phí nhân sự gián tiếp (BOD, BO)', cong_thuc: 'OVS+OVC+OVE+OVP+OVD' },
          { ma: 'CA', khoan_muc: 'Chi phí tài sản & khấu hao', cong_thuc: 'CA1 + CA2' },
          { ma: 'OT', khoan_muc: 'Chi phí khác', cong_thuc: '' },
          { ma: 'PL7', khoan_muc: 'LỢI NHUẬN SAU CÙNG', cong_thuc: 'PL2 − OV − CA − OT' },
        ],
      },
      {
        id: 'pnl_by_dim',
        title: 'P&L bóc theo Sàn / BU / Khối kinh doanh',
        hint: 'Mỗi dòng là 1 đối tượng. Cột “Chiều” để lọc: Sàn, BU, Khối, Group.',
        columns: [
          { key: 'chieu', label: 'Chiều', type: 'text' },
          { key: 'ten', label: 'Tên', type: 'text' },
          { key: 'gmv', label: 'GMV', type: 'money' },
          { key: 'rr', label: 'RR', type: 'money' },
          { key: 're', label: 'RE', type: 'money' },
          { key: 'cogs', label: 'COGS', type: 'money' },
          { key: 'pl1', label: 'PL1', type: 'money' },
          { key: 'sf', label: 'SF', type: 'money' },
          { key: 'cf', label: 'CF', type: 'money' },
          { key: 'pl2a', label: 'PL2A', type: 'money' },
          { key: 'se', label: 'SE', type: 'money' },
          { key: 'me', label: 'ME', type: 'money' },
          { key: 'op', label: 'OP', type: 'money' },
          { key: 'fi', label: 'FI', type: 'money' },
          { key: 'fg', label: 'FG', type: 'money' },
          { key: 'pl2', label: 'PL2', type: 'money' },
          { key: 'bien_pl2', label: '% PL2/RE', type: 'pct' },
        ],
      },
      {
        id: 'dq_check',
        title: 'Kiểm tra chất lượng số liệu trước khi chốt',
        hint: 'Theo SOP ghi nhận doanh thu – giá vốn. Đủ 5 dòng xanh mới được phát hành P&L.',
        columns: [
          { key: 'chi_tieu', label: 'Chỉ tiêu kiểm tra', type: 'text' },
          { key: 'so_don', label: 'Số đơn', type: 'num' },
          { key: 'gia_tri', label: 'Giá trị', type: 'money' },
          { key: 'trang_thai', label: 'Trạng thái', type: 'text' },
          { key: 'nguoi_xu_ly', label: 'Người xử lý', type: 'text' },
          { key: 'han', label: 'Hạn xử lý', type: 'date' },
        ],
        seed: [
          { chi_tieu: 'Đơn thiếu ID lô hàng / SKU (chưa map được giá vốn) — case 6c' },
          { chi_tieu: 'Đơn lệch tháng: tiền vào ví T(n), BE confirm T(n+1) — case 6b' },
          { chi_tieu: 'Tiền vào ví nhưng không có BE — case 6a' },
          { chi_tieu: 'BE Hoàn tất nhưng sàn đã hủy/refund — case 6g' },
          { chi_tieu: 'Chênh DT giữa BE và ví (phí sàn / tỉ giá) > $0.05 — case 6f' },
          { chi_tieu: 'Chargeback / khiếu nại chưa đảo bút toán — case 4d' },
          { chi_tieu: 'Đơn freeze U7buy còn treo — case 6e' },
        ],
      },
    ],
    charts: [
      { id: 'c_pl2_dim', title: 'PL2 theo đối tượng', type: 'bar', table: 'pnl_by_dim', x: 'ten', series: [{ key: 'pl2', label: 'PL2' }] },
      { id: 'c_re_cogs', title: 'RE và COGS theo đối tượng', type: 'bar', table: 'pnl_by_dim', x: 'ten', series: [{ key: 're', label: 'RE' }, { key: 'cogs', label: 'COGS' }] },
    ],
  },

  /* --------------------------------------------------------- PKT30 */
  {
    code: 'PKT30',
    slug: 'sop-ke-toan',
    name: 'SOP Phòng Kế toán',
    short: 'SOP PKT',
    nav: 'SOP Phòng Kế toán',
    tier: 1,
    sla: 'Ver 1.0',
    periods: ['month'],
    defaultPeriod: 'month',
    source: 'Repo sop-pkt · data-noibo.js (bản chép trong lib/sop)',
    /* Trang tài liệu — không đọc Google Sheet, không lọc thời gian */
    sheet: { mode: 'sop', kind: 'nb' },
    purpose: [
      'Từng vị trí trong Phòng Kế toán làm việc theo quy trình nào, ai chịu trách nhiệm khâu nào?',
      'Các vị trí bàn giao cho nhau cái gì, vào lúc nào?',
      'Mỗi quy trình có những chốt kiểm soát nào bắt buộc phải giữ?',
    ],
    kpis: [],
    tables: [],
    charts: [],
  },

  /* ---------------------------------------------------------- PKT3 */
  {
    code: 'PKT3',
    slug: 'pkt3',
    name: 'Báo cáo DÒNG TIỀN',
    short: 'DÒNG TIỀN',
    nav: 'Dòng tiền & dự báo chi trả',
    tier: 1,
    sla: 'Ngày 5',
    periods: ['week', 'month', 'quarter'],
    defaultPeriod: 'month',
    source: 'File Báo cáo TIỀN (MISA T1–T6 · sao kê T7+ · HubPay · Balance)',
    /* Đọc thẳng tab 7_BCLCTT + 0_DASHBOARD của file Báo cáo TIỀN */
    sheet: {
      url: TIEN_SHEET_URL,
      mode: 'cash_flow',
      label: 'Báo cáo TIỀN ver4 · 2026',
      /* Danh sách gid các tab PKT gửi — server tự nhận vai trò từng tab
         theo nội dung nên không cần đúng thứ tự. Thêm tab mới cứ nối vào. */
      qs: { gids: '116298870,959678702,513088085,1068979883,731668787,2029983632' },
    },
    purpose: [
      'Kỳ này tiền vào bao nhiêu, ra bao nhiêu, còn lại bao nhiêu — theo từng loại tiền?',
      'Lợi nhuận trên sổ có biến thành tiền thật không, nếu không thì tiền đang nằm ở đâu (tồn kho / công nợ)?',
      'Tuần/tháng tới có đủ tiền trả NCC, CTV, lương, IDOL không?',
    ],
    kpis: [
      { key: 'tien_dau_ky', code: 'CF-OB', label: 'Tiền đầu kỳ', type: 'money' },
      { key: 'tong_thu', code: 'CF-IN', label: 'Tổng tiền vào', type: 'money', tone: 'gain' },
      { key: 'tong_chi', code: 'CF-OUT', label: 'Tổng tiền ra', type: 'money', tone: 'loss' },
      { key: 'tien_cuoi_ky', code: 'CF-CB', label: 'Tiền cuối kỳ', type: 'money' },
      { key: 'ocf', code: 'OCF', label: 'Dòng tiền hoạt động KD', type: 'money', tone: 'auto' },
      { key: 'gap_ln_tien', code: 'GAP', label: 'Chênh lệch PL2 − OCF', type: 'money', tone: 'warn' },
      { key: 'so_ngay_du_tra', code: 'RUNWAY', label: 'Số ngày tiền đủ chi trả', type: 'num', tone: 'auto' },
      { key: 'tien_bi_chon', code: 'TRAP', label: 'Tiền đang bị chôn (tồn + phải thu)', type: 'money', tone: 'warn' },
    ],
    tables: [
      {
        id: 'cf_thang',
        title: 'BCLCTT theo tháng (B03a-DNN) — đọc trực tiếp từ file Báo cáo TIỀN',
        hint: 'T1–T6 lấy từ sổ MISA · T7 trở đi từ sao kê. Mã 20/30/40 là 3 dòng tiền thuần, mã 70 là tiền cuối kỳ.',
        columns: [
          { key: 'ma', label: 'Mã', type: 'text' },
          { key: 'chi_tieu', label: 'Chỉ tiêu', type: 'text' },
          { key: 't1', label: 'T1', type: 'money' },
          { key: 't2', label: 'T2', type: 'money' },
          { key: 't3', label: 'T3', type: 'money' },
          { key: 't4', label: 'T4', type: 'money' },
          { key: 't5', label: 'T5', type: 'money' },
          { key: 't6', label: 'T6', type: 'money' },
          { key: 't7', label: 'T7', type: 'money' },
          { key: 't8', label: 'T8', type: 'money' },
          { key: 'luy_ke', label: 'Luỹ kế', type: 'money' },
        ],
      },
      {
        id: 'cf_tien',
        title: 'Dòng tiền theo loại tiền — luỹ kế 2026',
        hint: 'Tách từ 2 bản BCLCTT của file: sổ VNĐ và sổ ngoại tệ (đã quy đổi VNĐ theo bảng tỷ giá). Cột Tổng là bản chính thức.',
        columns: [
          { key: 'ma', label: 'Mã', type: 'text' },
          { key: 'chi_tieu', label: 'Chỉ tiêu', type: 'text' },
          { key: 'vnd', label: 'Sổ VNĐ', type: 'money' },
          { key: 'ngoai_te_qd', label: 'Sổ ngoại tệ (quy đổi VNĐ)', type: 'money' },
          { key: 'tong', label: 'Tổng hợp', type: 'money' },
        ],
      },
      {
        id: 'cf_kiem_soat',
        title: 'Khối kiểm soát — phải sạch trước khi phát hành',
        hint: 'Dòng C là chênh lệch giữa biến động tiền theo sổ và BCLCTT; dòng E chỉ hiện OK khi đã gán hết mã B03a.',
        columns: [
          { key: 'chi_tieu', label: 'Chỉ tiêu kiểm soát', type: 'text' },
          { key: 't7', label: 'T7', type: 'money' },
          { key: 't8', label: 'T8', type: 'money' },
          { key: 'luy_ke', label: 'Luỹ kế', type: 'money' },
          { key: 'trang_thai', label: 'Trạng thái', type: 'text' },
        ],
      },
      {
        id: 'viec_ton',
        title: 'Việc tồn đang chặn phát hành báo cáo',
        hint: 'Lấy từ khối G của tab 0_DASHBOARD — mỗi dòng là một việc phải xử lý xong số mới dùng được.',
        columns: [
          { key: 'viec', label: 'Việc', type: 'text' },
          { key: 'so_luong', label: 'Số lượng', type: 'text' },
          { key: 'ai', label: 'Ai làm', type: 'text' },
          { key: 'chan', label: 'Đang chặn', type: 'text' },
        ],
      },
      {
        id: 'cf_summary',
        title: 'Dòng tiền tổng hợp theo loại tiền',
        columns: [
          { key: 'khoan_muc', label: 'Khoản mục', type: 'text' },
          { key: 'ma', label: 'Mã', type: 'text' },
          { key: 'vnd', label: 'VND', type: 'money' },
          { key: 'usdt', label: 'USDT', type: 'num' },
          { key: 'usd', label: 'USD', type: 'num' },
          { key: 'rub', label: 'RUB', type: 'num' },
          { key: 'idr', label: 'IDR', type: 'num' },
          { key: 'paypal', label: 'PayPal', type: 'num' },
          { key: 'quy_doi_vnd', label: 'Quy đổi VND', type: 'money' },
        ],
        seed: [
          { khoan_muc: 'Tiền đầu kỳ', ma: 'OB' },
          { khoan_muc: 'Thu từ bán hàng (về ví sàn)', ma: 'IN-RE' },
          { khoan_muc: 'Thu khác / hoàn tiền / seller reward', ma: 'IN-OT' },
          { khoan_muc: 'Chi mua hàng — NCC', ma: 'OUT-CO' },
          { khoan_muc: 'Chi phí sàn & phí rút', ma: 'OUT-FEE' },
          { khoan_muc: 'Chi lương & CTV & IDOL', ma: 'OUT-SE' },
          { khoan_muc: 'Chi vận hành / marketing', ma: 'OUT-OP' },
          { khoan_muc: 'Chi tài chính, thuế', ma: 'OUT-FI' },
          { khoan_muc: 'Tiền cuối kỳ', ma: 'CB' },
        ],
      },
      {
        id: 'cf_detail',
        title: 'Chi tiết phát sinh tiền',
        hint: 'Đổ từ HubPay / sao kê ví sàn / MISA. Mỗi dòng 1 giao dịch.',
        columns: [
          { key: 'ngay', label: 'Ngày', type: 'date' },
          { key: 'loai', label: 'Thu / Chi', type: 'text' },
          { key: 'nhom', label: 'Nhóm', type: 'text' },
          { key: 'dien_giai', label: 'Diễn giải', type: 'text' },
          { key: 'vi_san', label: 'Ví / Sàn', type: 'text' },
          { key: 'loai_tien', label: 'Loại tiền', type: 'text' },
          { key: 'so_tien', label: 'Số tiền', type: 'num' },
          { key: 'ty_gia', label: 'Tỉ giá', type: 'rate' },
          { key: 'quy_doi_vnd', label: 'Quy đổi VND', type: 'money' },
          { key: 'doi_tuong', label: 'Đối tượng', type: 'text' },
          { key: 'bu', label: 'BU / Team', type: 'text' },
        ],
      },
      {
        id: 'cf_reconcile',
        title: 'Cầu nối Lợi nhuận → Tiền thật',
        hint: 'PL2 (sổ) cộng/trừ các khoản không bằng tiền → OCF (tiền thật).',
        columns: [
          { key: 'khoan_muc', label: 'Khoản mục', type: 'text' },
          { key: 'gia_tri', label: 'Giá trị', type: 'money' },
          { key: 'ghi_chu', label: 'Ghi chú', type: 'text' },
        ],
        seed: [
          { khoan_muc: 'PL2 theo sổ' },
          { khoan_muc: '(+/−) Thay đổi hàng tồn kho' },
          { khoan_muc: '(+/−) Thay đổi phải thu / tiền hold trên sàn' },
          { khoan_muc: '(+/−) Thay đổi phải trả NCC (AR)' },
          { khoan_muc: '(+/−) Trả trước cho NCC' },
          { khoan_muc: '(+) Khấu hao & dự phòng (không bằng tiền)' },
          { khoan_muc: '(+/−) Chênh lệch tỉ giá chưa thực hiện' },
          { khoan_muc: '= Dòng tiền hoạt động kinh doanh (OCF)' },
        ],
      },
      {
        id: 'cf_forecast',
        title: 'Dự báo chi trả 4–8 tuần tới',
        columns: [
          { key: 'tuan', label: 'Tuần', type: 'text' },
          { key: 'tu_ngay', label: 'Từ ngày', type: 'date' },
          { key: 'ncc', label: 'Phải trả NCC', type: 'money' },
          { key: 'ctv', label: 'CTV', type: 'money' },
          { key: 'luong', label: 'Lương', type: 'money' },
          { key: 'idol', label: 'IDOL / KOL', type: 'money' },
          { key: 'khac', label: 'Khác', type: 'money' },
          { key: 'tong_chi', label: 'Tổng chi', type: 'money' },
          { key: 'du_kien_thu', label: 'Dự kiến thu', type: 'money' },
          { key: 'so_du_cuoi', label: 'Số dư dự kiến', type: 'money' },
          { key: 'trang_thai', label: 'Trạng thái', type: 'text' },
        ],
      },
    ],
    charts: [
      { id: 'c_cf', title: 'Thu — Chi — Số dư dự kiến theo tuần', type: 'bar', table: 'cf_forecast', x: 'tuan', series: [{ key: 'du_kien_thu', label: 'Thu' }, { key: 'tong_chi', label: 'Chi' }] },
      { id: 'c_bal', title: 'Số dư tiền dự kiến', type: 'line', table: 'cf_forecast', x: 'tuan', series: [{ key: 'so_du_cuoi', label: 'Số dư cuối tuần' }] },
    ],
  },

  /* ---------------------------------------------------------- PKT4 */
  {
    code: 'PKT4',
    slug: 'pkt4',
    name: 'Báo cáo B/S (Cân đối kế toán)',
    short: 'CÂN ĐỐI KT',
    nav: 'Cân đối kế toán (B/S)',
    tier: 1,
    sla: 'Ngày 5',
    periods: ['month', 'quarter', 'year'],
    defaultPeriod: 'month',
    source: 'MISA · Balance · Bảng kê tồn kho',
    purpose: [
      'Tại thời điểm cuối kỳ, HQ có bao nhiêu tài sản, nợ bao nhiêu, vốn chủ còn bao nhiêu?',
      'Tiền đang nằm ở đâu: tiền mặt · tồn kho · phải thu · trả trước cho NCC?',
      'Cơ cấu tài chính có an toàn không (nợ/vốn chủ), có khả năng thanh toán ngắn hạn không?',
    ],
    kpis: [
      { key: 'tong_tai_san', code: 'TA', label: 'Tổng tài sản', type: 'money' },
      { key: 'no_phai_tra', code: 'TL', label: 'Nợ phải trả', type: 'money', tone: 'loss' },
      { key: 'von_chu', code: 'EQ', label: 'Vốn chủ sở hữu', type: 'money', tone: 'gain' },
      { key: 'no_tren_von', code: 'D/E', label: 'Nợ / Vốn chủ', type: 'num', tone: 'auto' },
      { key: 'current_ratio', code: 'CR', label: 'Thanh toán hiện hành', type: 'num', tone: 'auto', note: 'An toàn ≥ 1.2' },
      { key: 'quick_ratio', code: 'QR', label: 'Thanh toán nhanh', type: 'num', tone: 'auto', note: 'An toàn ≥ 1.0' },
      { key: 'tien_tren_ts', code: '%CASH', label: 'Tiền / Tổng tài sản', type: 'pct' },
      { key: 'ton_tren_ts', code: '%INV', label: 'Tồn kho / Tổng tài sản', type: 'pct', tone: 'warn' },
    ],
    tables: [
      {
        id: 'bs_asset',
        title: 'TÀI SẢN',
        columns: [
          { key: 'ma', label: 'Mã', type: 'text' },
          { key: 'khoan_muc', label: 'Khoản mục', type: 'text' },
          { key: 'dau_ky', label: 'Đầu kỳ', type: 'money' },
          { key: 'cuoi_ky', label: 'Cuối kỳ', type: 'money' },
          { key: 'bien_dong', label: 'Biến động', type: 'money' },
          { key: 'ti_trong', label: 'Tỉ trọng', type: 'pct' },
          { key: 'ghi_chu', label: 'Ghi chú', type: 'text' },
        ],
        seed: [
          { ma: 'A1', khoan_muc: 'Tiền mặt & tiền gửi VND' },
          { ma: 'A2', khoan_muc: 'Số dư ví sàn (USDT/USD/RUB/IDR)' },
          { ma: 'A3', khoan_muc: 'Tiền đang hold trên sàn / pending' },
          { ma: 'A4', khoan_muc: 'Phải thu khách hàng & sàn' },
          { ma: 'A5', khoan_muc: 'Trả trước cho NCC' },
          { ma: 'A6', khoan_muc: 'Hàng tồn kho (theo PKT5)' },
          { ma: 'A7', khoan_muc: 'Dự phòng giảm giá tồn kho (CO301)' },
          { ma: 'A8', khoan_muc: 'Tài sản cố định & công cụ (CA)' },
          { ma: 'A9', khoan_muc: 'Tài sản khác' },
          { ma: 'TA', khoan_muc: 'TỔNG TÀI SẢN' },
        ],
      },
      {
        id: 'bs_liability',
        title: 'NGUỒN VỐN',
        columns: [
          { key: 'ma', label: 'Mã', type: 'text' },
          { key: 'khoan_muc', label: 'Khoản mục', type: 'text' },
          { key: 'dau_ky', label: 'Đầu kỳ', type: 'money' },
          { key: 'cuoi_ky', label: 'Cuối kỳ', type: 'money' },
          { key: 'bien_dong', label: 'Biến động', type: 'money' },
          { key: 'ti_trong', label: 'Tỉ trọng', type: 'pct' },
          { key: 'ghi_chu', label: 'Ghi chú', type: 'text' },
        ],
        seed: [
          { ma: 'L1', khoan_muc: 'Phải trả NCC Flip (AR1)' },
          { ma: 'L2', khoan_muc: 'Phải trả sàn Flip (AR2)' },
          { ma: 'L3', khoan_muc: 'Phải trả lương / CTV / IDOL' },
          { ma: 'L4', khoan_muc: 'Vay & nợ tài chính' },
          { ma: 'L5', khoan_muc: 'Thuế & phải nộp Nhà nước' },
          { ma: 'L6', khoan_muc: 'Phải trả khác' },
          { ma: 'TL', khoan_muc: 'TỔNG NỢ PHẢI TRẢ' },
          { ma: 'E1', khoan_muc: 'Vốn góp chủ sở hữu' },
          { ma: 'E2', khoan_muc: 'Lợi nhuận giữ lại' },
          { ma: 'EQ', khoan_muc: 'TỔNG VỐN CHỦ SỞ HỮU' },
        ],
      },
      {
        id: 'bs_ratio',
        title: 'Chỉ số an toàn tài chính',
        columns: [
          { key: 'chi_so', label: 'Chỉ số', type: 'text' },
          { key: 'cong_thuc', label: 'Công thức', type: 'text' },
          { key: 'ky_nay', label: 'Kỳ này', type: 'num' },
          { key: 'ky_truoc', label: 'Kỳ trước', type: 'num' },
          { key: 'nguong', label: 'Ngưỡng an toàn', type: 'text' },
          { key: 'danh_gia', label: 'Đánh giá', type: 'text' },
        ],
        seed: [
          { chi_so: 'Thanh toán hiện hành', cong_thuc: 'TS ngắn hạn / Nợ ngắn hạn', nguong: '≥ 1.2' },
          { chi_so: 'Thanh toán nhanh', cong_thuc: '(TS ngắn hạn − Tồn kho) / Nợ ngắn hạn', nguong: '≥ 1.0' },
          { chi_so: 'Nợ / Vốn chủ', cong_thuc: 'TL / EQ', nguong: '≤ 1.5' },
          { chi_so: 'Tỉ trọng tồn kho', cong_thuc: 'Tồn kho / Tổng tài sản', nguong: '≤ 30%' },
          { chi_so: 'Vốn lưu động ròng', cong_thuc: 'TS ngắn hạn − Nợ ngắn hạn', nguong: '> 0' },
        ],
      },
    ],
    charts: [
      { id: 'c_asset', title: 'Cơ cấu tài sản cuối kỳ', type: 'pie', table: 'bs_asset', x: 'khoan_muc', series: [{ key: 'cuoi_ky', label: 'Cuối kỳ' }] },
      { id: 'c_de', title: 'Nợ phải trả và Vốn chủ', type: 'bar', table: 'bs_liability', x: 'khoan_muc', series: [{ key: 'cuoi_ky', label: 'Cuối kỳ' }] },
    ],
  },

  /* ---------------------------------------------------------- PKT5 */
  {
    code: 'PKT5',
    slug: 'pkt5',
    name: 'Báo cáo HÀNG TỒN KHO',
    short: 'TỒN KHO',
    nav: 'Tồn kho & tuổi tồn',
    tier: 2,
    sla: 'Ngày 5',
    periods: ['day', 'week', 'month'],
    defaultPeriod: 'week',
    source: 'GoX / Hub · Bảng kê kho PVH-PCU · MISA',
    purpose: [
      'Đang tồn bao nhiêu hàng, trị giá bao nhiêu tiền, ở kho nào, SPDV nào?',
      'Bao nhiêu vốn đang bị chôn trong tồn kho, hàng nào nằm lâu không bán được?',
      'Số kho của PKT có khớp số của PVH/PCU không — có thất thoát không?',
    ],
    kpis: [
      { key: 'gia_tri_ton', code: 'INV', label: 'Giá trị tồn kho', type: 'money' },
      { key: 'sl_ton', code: 'QTY', label: 'Số lượng tồn', type: 'num' },
      { key: 'von_bi_chon', code: 'TRAP', label: 'Vốn bị chôn trong tồn kho', type: 'money', tone: 'warn' },
      { key: 'ton_30', code: '>30D', label: 'Giá trị tồn trên 30 ngày', type: 'money', tone: 'warn' },
      { key: 'ton_60', code: '>60D', label: 'Giá trị tồn trên 60 ngày', type: 'money', tone: 'loss' },
      { key: 'ton_90', code: '>90D', label: 'Giá trị tồn trên 90 ngày', type: 'money', tone: 'loss' },
      { key: 'chenh_lech', code: 'DIFF', label: 'Chênh lệch PKT vs PVH/PCU', type: 'money', tone: 'auto' },
      { key: 'du_phong', code: 'CO301', label: 'Dự phòng giảm giá đề xuất', type: 'money' },
      { key: 'dio', code: 'DIO', label: 'Số ngày tồn kho bình quân', type: 'num' },
    ],
    tables: [
      {
        id: 'inv_stock',
        title: 'Chi tiết tồn kho theo lô',
        columns: [
          { key: 'kho', label: 'Kho', type: 'text' },
          { key: 'spdv', label: 'SPDV', type: 'text' },
          { key: 'sku', label: 'SKU', type: 'text' },
          { key: 'ma_lo', label: 'Mã lô / ID lô hàng', type: 'text' },
          { key: 'sl_ton', label: 'SL tồn', type: 'num' },
          { key: 'don_gia', label: 'Đơn giá vốn', type: 'num' },
          { key: 'gia_tri', label: 'Giá trị tồn (VND)', type: 'money' },
          { key: 'ngay_nhap', label: 'Ngày nhập', type: 'date' },
          { key: 'tuoi_ton', label: 'Tuổi tồn (ngày)', type: 'num' },
          { key: 'nhom_tuoi', label: 'Nhóm tuổi', type: 'text' },
          { key: 'trang_thai', label: 'Trạng thái', type: 'text' },
          { key: 'bu', label: 'BU / Team', type: 'text' },
        ],
      },
      {
        id: 'inv_aging',
        title: 'Phân tích tuổi tồn kho (Aging)',
        columns: [
          { key: 'nhom_tuoi', label: 'Nhóm tuổi', type: 'text' },
          { key: 'sl', label: 'Số lượng', type: 'num' },
          { key: 'gia_tri', label: 'Giá trị', type: 'money' },
          { key: 'ti_trong', label: 'Tỉ trọng', type: 'pct' },
          { key: 'ty_le_du_phong', label: '% dự phòng', type: 'pct' },
          { key: 'du_phong', label: 'Dự phòng đề xuất', type: 'money' },
        ],
        seed: [
          { nhom_tuoi: '0 – 7 ngày' },
          { nhom_tuoi: '8 – 30 ngày' },
          { nhom_tuoi: '31 – 60 ngày' },
          { nhom_tuoi: '61 – 90 ngày' },
          { nhom_tuoi: 'Trên 90 ngày' },
        ],
      },
      {
        id: 'inv_reconcile',
        title: 'Đối chiếu 3 bên PKT — PVH — PCU',
        columns: [
          { key: 'kho', label: 'Kho', type: 'text' },
          { key: 'spdv', label: 'SPDV', type: 'text' },
          { key: 'so_pkt', label: 'Số PKT', type: 'num' },
          { key: 'so_pvh', label: 'Số PVH', type: 'num' },
          { key: 'so_pcu', label: 'Số PCU', type: 'num' },
          { key: 'chenh_lech', label: 'Chênh lệch', type: 'num' },
          { key: 'gia_tri_chenh', label: 'Giá trị chênh', type: 'money' },
          { key: 'nguyen_nhan', label: 'Nguyên nhân', type: 'text' },
          { key: 'xu_ly', label: 'Hướng xử lý', type: 'text' },
        ],
      },
    ],
    charts: [
      { id: 'c_aging', title: 'Giá trị tồn theo tuổi', type: 'bar', table: 'inv_aging', x: 'nhom_tuoi', series: [{ key: 'gia_tri', label: 'Giá trị tồn' }] },
      { id: 'c_inv_pie', title: 'Cơ cấu tồn theo tuổi', type: 'pie', table: 'inv_aging', x: 'nhom_tuoi', series: [{ key: 'gia_tri', label: 'Giá trị' }] },
    ],
  },

  /* ---------------------------------------------------------- PKT6 */
  {
    code: 'PKT6',
    slug: 'pkt6',
    name: 'CPV theo lịch sử ví HQS',
    short: 'CPV LS ví HQS',
    nav: 'CPV theo lịch sử ví HQS',
    tier: 2,
    sla: 'Ngày 5',
    periods: ['day', 'week', 'month'],
    defaultPeriod: 'month',
    source: 'Lịch sử ví sàn HQS10000',
    /* Doanh thu THỰC NHẬN về ví (đã sau phí sàn) — chỉ lấy dòng cột Tìm = DT.
       T7 đọc live tab THVí Tiền; T4–T6 nằm trong datalake (xem /api/vi). */
    sheet: {
      ...VI_LIVE,
      mode: 'order_cpv',
      endpoint: '/api/vi',
      label: 'Lịch sử ví HQS10000 · tab THVí Tiền (T7 + T8)',
    },
    purpose: [
      'Tiền THỰC NHẬN về ví sàn (sau phí) theo từng ngày, từng sàn, từng team là bao nhiêu?',
      '% giá vốn trên doanh thu thực nhận đang ở mức nào, sàn/loại đơn nào biên mỏng?',
      'So các tháng với nhau: tháng nào thực nhận tốt, biên cải thiện hay xấu đi?',
    ],
    kpis: [
      { key: 'doanh_thu_usd', code: 'USD', label: 'Thực nhận gốc (USD)', type: 'usd' },
      { key: 'gmv', code: 'DT', label: 'Thực nhận về ví (VND)', type: 'money' },
      { key: 'cogs', code: 'CO', label: 'Giá vốn (VND)', type: 'money', tone: 'loss' },
      { key: 'loi_nhuan', code: 'GP', label: 'Lợi nhuận gộp', type: 'money', tone: 'auto' },
      { key: 'ty_le_co', code: '%CO', label: '% Giá vốn / Thực nhận', type: 'pct', tone: 'warn' },
      { key: 'bien_ln', code: '%GP', label: 'Biên lợi nhuận gộp', type: 'pct', tone: 'auto' },
      { key: 'so_don', code: 'GD', label: 'Số giao dịch DT', type: 'num' },
    ],
    tables: [
      {
        id: 'cpv_ngay',
        title: 'Thực nhận – Giá vốn theo NGÀY',
        totals: true,
        columns: [
          { key: 'ngay', label: 'Ngày', type: 'text' },
          { key: 'so_don', label: 'Số GD', type: 'num' },
          { key: 'doanh_thu_usd', label: 'Thực nhận (USD)', type: 'usd' },
          { key: 'thanh_tien', label: 'Thực nhận (VND)', type: 'money' },
          { key: 'gia_von', label: 'Giá vốn (VND)', type: 'money' },
          { key: 'loi_nhuan', label: 'Lợi nhuận', type: 'money' },
          { key: 'ty_le_co', label: '% CO/DT', type: 'pct', totalOf: ['gia_von', 'thanh_tien'] },
          { key: 'bien_ln', label: 'Biên LN', type: 'pct', totalOf: ['loi_nhuan', 'thanh_tien'] },
        ],
      },
      {
        id: 'cpv_thang',
        title: 'Thực nhận – Giá vốn theo THÁNG',
        totals: true,
        columns: [
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 'so_don', label: 'Số GD', type: 'num' },
          { key: 'doanh_thu_usd', label: 'Thực nhận (USD)', type: 'usd' },
          { key: 'thanh_tien', label: 'Thực nhận (VND)', type: 'money' },
          { key: 'gia_von', label: 'Giá vốn (VND)', type: 'money' },
          { key: 'loi_nhuan', label: 'Lợi nhuận', type: 'money' },
          { key: 'ty_le_co', label: '% CO/DT', type: 'pct', totalOf: ['gia_von', 'thanh_tien'] },
          { key: 'bien_ln', label: 'Biên LN', type: 'pct', totalOf: ['loi_nhuan', 'thanh_tien'] },
        ],
      },
      {
        id: 'cpv_san',
        title: 'Thực nhận – Giá vốn theo SÀN',
        totals: true,
        columns: [
          { key: 'san', label: 'Sàn', type: 'text' },
          { key: 'bu', label: 'BU', type: 'text' },
          { key: 'so_don', label: 'Số GD', type: 'num' },
          { key: 'doanh_thu_usd', label: 'Thực nhận (USD)', type: 'usd' },
          { key: 'thanh_tien', label: 'Thực nhận (VND)', type: 'money' },
          { key: 'gia_von', label: 'Giá vốn (VND)', type: 'money' },
          { key: 'loi_nhuan', label: 'Lợi nhuận', type: 'money' },
          { key: 'ty_le_co', label: '% CO/DT', type: 'pct', totalOf: ['gia_von', 'thanh_tien'] },
          { key: 'bien_ln', label: 'Biên LN', type: 'pct', totalOf: ['loi_nhuan', 'thanh_tien'] },
        ],
      },
      {
        id: 'kqkd_team',
        title: 'KQKD theo TEAM (từ BU trên file ví)',
        totals: true,
        columns: [
          { key: 'team', label: 'Team', type: 'text' },
          { key: 'so_don', label: 'Số GD', type: 'num' },
          { key: 'gmv', label: 'Thực nhận (VND)', type: 'money' },
          { key: 'pl1', label: 'PL1', type: 'money' },
          { key: 'pct_pl1', label: '% PL1/DT', type: 'pct', totalOf: ['pl1', 'gmv'] },
          { key: 'arpo', label: 'Bình quân / GD', type: 'money', totalOf: ['gmv', 'so_don'] },
        ],
      },
      {
        id: 'kqkd_spdv',
        title: 'Thực nhận theo LOẠI ĐƠN',
        totals: true,
        columns: [
          { key: 'spdv', label: 'Loại đơn', type: 'text' },
          { key: 'so_don', label: 'Số GD', type: 'num' },
          { key: 'gmv', label: 'Thực nhận (VND)', type: 'money' },
          { key: 'pl1', label: 'PL1', type: 'money' },
          { key: 'pct_pl1', label: '% PL1/DT', type: 'pct', totalOf: ['pl1', 'gmv'] },
        ],
      },
    ],
    charts: [
      { id: 'c_ngay', title: 'Thực nhận theo ngày = Giá vốn + Lợi nhuận (xếp chồng) & % CO/DT', type: 'bar', table: 'cpv_ngay', x: 'ngay', series: [{ key: 'gia_von', label: 'Giá vốn', stack: true }, { key: 'loi_nhuan', label: 'Lợi nhuận', stack: true }, { key: 'ty_le_co', label: '% CO/DT', kind: 'line' }] },
      { id: 'c_thang', title: 'So sánh theo THÁNG (xếp chồng) & % CO/DT', type: 'bar', table: 'cpv_thang', x: 'thang', series: [{ key: 'gia_von', label: 'Giá vốn', stack: true }, { key: 'loi_nhuan', label: 'Lợi nhuận', stack: true }, { key: 'ty_le_co', label: '% CO/DT', kind: 'line' }] },
      { id: 'c_san', title: 'Thực nhận theo Sàn (xếp chồng) & % CO/DT', type: 'bar', table: 'cpv_san', x: 'san', series: [{ key: 'gia_von', label: 'Giá vốn', stack: true }, { key: 'loi_nhuan', label: 'Lợi nhuận', stack: true }, { key: 'ty_le_co', label: '% CO/DT', kind: 'line' }] },
      { id: 'c_team', title: 'Thực nhận – PL1 theo Team', type: 'bar', table: 'kqkd_team', x: 'team', series: [{ key: 'gmv', label: 'Thực nhận' }, { key: 'pl1', label: 'PL1' }, { key: 'pct_pl1', label: '% PL1/DT', kind: 'line' }] },
      { id: 'c_spdv', title: 'Thực nhận – PL1 theo Loại đơn', type: 'bar', table: 'kqkd_spdv', x: 'spdv', series: [{ key: 'gmv', label: 'Thực nhận' }, { key: 'pl1', label: 'PL1' }, { key: 'pct_pl1', label: '% PL1/DT', kind: 'line' }] },
      { id: 'c_don_thang', title: 'Số giao dịch theo THÁNG', type: 'bar', table: 'cpv_thang', x: 'thang', series: [{ key: 'so_don', label: 'Số giao dịch DT' }] },
    ],
  },

  /* ---------------------------------------------------------- PKT8 */
  {
    code: 'PKT8',
    slug: 'pkt8',
    name: 'Báo cáo CPV BE HQS',
    short: 'CPV BE HQS',
    nav: 'CPV BE HQS (DT – Giá vốn)',
    tier: 2,
    sla: 'Ngày 5',
    periods: ['day', 'week', 'month'],
    defaultPeriod: 'month',
    source: 'Giá Vốn HQS10000 - BE · tab Data (đơn hàng)',
    /* Đọc trực tiếp file đơn hàng publish CSV; server gộp theo Ngày hoàn tất × Sàn */
    sheet: {
      url: CPV_SHEET_URL,
      urlb: CPV_SHEET_URL_B,
      gid: '0',
      mains: CPV_MAINS,
      hist: true,
      mode: 'order_cpv',
      api: CPV_API,
      label: 'Giá Vốn HQS10000 - BE · tab Data',
    },
    purpose: [
      'Doanh thu và giá vốn của khối BE HQS theo từng ngày (Ngày hoàn tất), từng Sàn, từng BU là bao nhiêu?',
      '% giá vốn / doanh thu đang ở mức nào, sàn/BU nào biên lợi nhuận mỏng hoặc âm?',
      'Đơn Hoàn Tất tăng giảm ra sao, phí sàn ăn bao nhiêu vào doanh thu?',
    ],
    kpis: [
      { key: 'doanh_thu_usd', code: 'USD', label: 'Doanh thu gốc (USD)', type: 'usd' },
      { key: 'gmv', code: 'GMV', label: 'Doanh thu (Thành tiền VND)', type: 'money' },
      { key: 'cogs', code: 'CO', label: 'Giá vốn (VND)', type: 'money', tone: 'loss' },
      { key: 'loi_nhuan', code: 'GP', label: 'Lợi nhuận gộp', type: 'money', tone: 'auto' },
      { key: 'ty_le_co', code: '%CO', label: '% Giá vốn / Doanh thu', type: 'pct', tone: 'warn' },
      { key: 'bien_ln', code: '%GP', label: 'Biên lợi nhuận gộp', type: 'pct', tone: 'auto' },
      { key: 'so_don', code: 'ORD', label: 'Số đơn Hoàn Tất', type: 'num' },
    ],
    tables: [
      {
        id: 'kqkd_team',
        title: 'Báo cáo KQKD theo TEAM',
        totals: true,
        hint: 'Team map từ BU: BU1→HQS100 · BU2→HQS200 · BU4→HQS400 · BU5→HQS500. GMV = Thành tiền · PL1 = GMV − Giá vốn · PL2A = PL1 − phí sàn · ARPO = GMV/đơn A3.',
        columns: [
          { key: 'team', label: 'Team', type: 'text' },
          { key: 'so_don', label: 'Số đơn A3', type: 'num' },
          { key: 'gmv', label: 'GMV', type: 'money' },
          { key: 'gia_von', label: 'CO', type: 'money' },
          { key: 'pl1', label: 'PL1', type: 'money' },
          { key: 'pct_pl1', label: '% PL1/GMV', type: 'pct', totalOf: ['pl1', 'gmv'] },
          { key: 'pl2a', label: 'PL2A', type: 'money' },
          { key: 'pct_pl2a', label: '% PL2A/GMV', type: 'pct', totalOf: ['pl2a', 'gmv'] },
          { key: 'arpo', label: 'ARPO', type: 'money', totalOf: ['gmv', 'so_don'] },
        ],
      },
      {
        id: 'kqkd_spdv',
        title: 'Báo cáo theo SPDV',
        totals: true,
        hint: 'SPDV phân loại từ cột Dịch vụ/Sản phẩm: GIFT CARD · CURRENCY · ITEM · TOPUP · ACCOUNT. Nhóm KHÁC = chưa nhận diện được — báo để bổ sung từ khoá.',
        columns: [
          { key: 'spdv', label: 'SPDV', type: 'text' },
          { key: 'so_don', label: 'Số đơn A3', type: 'num' },
          { key: 'gmv', label: 'GMV', type: 'money' },
          { key: 'gia_von', label: 'CO', type: 'money' },
          { key: 'pl1', label: 'PL1', type: 'money' },
          { key: 'pct_pl1', label: '% PL1/GMV', type: 'pct', totalOf: ['pl1', 'gmv'] },
          { key: 'pl2a', label: 'PL2A', type: 'money' },
          { key: 'pct_pl2a', label: '% PL2A/GMV', type: 'pct', totalOf: ['pl2a', 'gmv'] },
          { key: 'arpo', label: 'ARPO', type: 'money', totalOf: ['gmv', 'so_don'] },
        ],
      },
      {
        id: 'don_team',
        title: 'Báo cáo ĐƠN HÀNG theo Team',
        totals: true,
        hint: 'Thành công = Hoàn Tất · Thất bại/Hoàn hủy đếm theo Trạng thái trên tab Data (đơn chưa giao lấy Ngày tạo). Tỉ lệ tính trên tổng đơn ghi nhận.',
        columns: [
          { key: 'team', label: 'Team', type: 'text' },
          { key: 'so_don', label: 'Đơn thành công', type: 'num' },
          { key: 'don_fail', label: 'Đơn thất bại', type: 'num' },
          { key: 'ti_le_fail', label: 'Tỉ lệ thất bại', type: 'pct', totalOf: ['don_fail', ['so_don', 'don_fail', 'don_huy']] },
          { key: 'don_huy', label: 'Đơn hoàn hủy', type: 'num' },
          { key: 'ti_le_huy', label: 'Tỉ lệ hoàn hủy', type: 'pct', totalOf: ['don_huy', ['so_don', 'don_fail', 'don_huy']] },
        ],
      },
      {
        id: 'don_spdv',
        title: 'Báo cáo ĐƠN HÀNG theo SPDV',
        totals: true,
        columns: [
          { key: 'spdv', label: 'SPDV', type: 'text' },
          { key: 'so_don', label: 'Đơn thành công', type: 'num' },
          { key: 'don_fail', label: 'Đơn thất bại', type: 'num' },
          { key: 'ti_le_fail', label: 'Tỉ lệ thất bại', type: 'pct', totalOf: ['don_fail', ['so_don', 'don_fail', 'don_huy']] },
          { key: 'don_huy', label: 'Đơn hoàn hủy', type: 'num' },
          { key: 'ti_le_huy', label: 'Tỉ lệ hoàn hủy', type: 'pct', totalOf: ['don_huy', ['so_don', 'don_fail', 'don_huy']] },
        ],
      },
      {
        id: 'cpv_ngay',
        title: 'Doanh thu – Giá vốn theo NGÀY (Ngày hoàn tất)',
        totals: true,
        hint: 'Gộp từ đơn Hoàn Tất trên tab Data. Thành tiền = DThu thực nhận × REV Rate · Giá vốn = giá vốn USD × CO Rate.',
        columns: [
          { key: 'ngay', label: 'Ngày', type: 'text' },
          { key: 'so_don', label: 'Số đơn', type: 'num' },
          { key: 'doanh_thu_usd', label: 'Doanh thu (USD)', type: 'usd' },
          { key: 'thanh_tien', label: 'Doanh thu (VND)', type: 'money' },
          { key: 'gia_von', label: 'Giá vốn (VND)', type: 'money' },
          { key: 'loi_nhuan', label: 'Lợi nhuận', type: 'money' },
          { key: 'ty_le_co', label: '% CO/DT', type: 'pct', totalOf: ['gia_von', 'thanh_tien'] },
          { key: 'bien_ln', label: 'Biên LN', type: 'pct', totalOf: ['loi_nhuan', 'thanh_tien'] },
        ],
      },
      {
        id: 'cpv_thang',
        title: 'Doanh thu – Giá vốn theo THÁNG',
        totals: true,
        columns: [
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 'so_don', label: 'Đơn Hoàn tất', type: 'num' },
          { key: 'don_fail', label: 'Thất bại', type: 'num' },
          { key: 'don_huy', label: 'Hoàn hủy', type: 'num' },
          { key: 'doanh_thu_usd', label: 'Doanh thu (USD)', type: 'usd' },
          { key: 'thanh_tien', label: 'GMV (VND)', type: 'money' },
          { key: 'gia_von', label: 'Giá vốn (VND)', type: 'money' },
          { key: 'loi_nhuan', label: 'PL1', type: 'money' },
          { key: 'pl2a', label: 'PL2A', type: 'money' },
          { key: 'ty_le_co', label: '% CO/GMV', type: 'pct', totalOf: ['gia_von', 'thanh_tien'] },
          { key: 'pct_pl1', label: '% PL1/GMV', type: 'pct', totalOf: ['loi_nhuan', 'thanh_tien'] },
          { key: 'pct_pl2a', label: '% PL2A/GMV', type: 'pct', totalOf: ['pl2a', 'thanh_tien'] },
          { key: 'arpo', label: 'ARPO', type: 'money', totalOf: ['thanh_tien', 'so_don'] },
        ],
      },
      {
        id: 'cpv_san',
        title: 'Doanh thu – Giá vốn theo SÀN',
        totals: true,
        columns: [
          { key: 'san', label: 'Sàn', type: 'text' },
          { key: 'bu', label: 'BU', type: 'text' },
          { key: 'so_don', label: 'Số đơn', type: 'num' },
          { key: 'doanh_thu_usd', label: 'Doanh thu (USD)', type: 'usd' },
          { key: 'thanh_tien', label: 'Doanh thu (VND)', type: 'money' },
          { key: 'gia_von', label: 'Giá vốn (VND)', type: 'money' },
          { key: 'loi_nhuan', label: 'Lợi nhuận', type: 'money' },
          { key: 'ty_le_co', label: '% CO/DT', type: 'pct', totalOf: ['gia_von', 'thanh_tien'] },
          { key: 'bien_ln', label: 'Biên LN', type: 'pct', totalOf: ['loi_nhuan', 'thanh_tien'] },
        ],
      },
      {
        id: 'cpv_bu',
        title: 'Doanh thu – Giá vốn theo BU',
        hidden: true, // đã có Báo cáo KQKD theo Team (map từ BU)
        columns: [
          { key: 'bu', label: 'BU', type: 'text' },
          { key: 'so_don', label: 'Số đơn', type: 'num' },
          { key: 'thanh_tien', label: 'Doanh thu (VND)', type: 'money' },
          { key: 'gia_von', label: 'Giá vốn (VND)', type: 'money' },
          { key: 'loi_nhuan', label: 'Lợi nhuận', type: 'money' },
          { key: 'ty_le_co', label: '% CO/DT', type: 'pct', totalOf: ['gia_von', 'thanh_tien'] },
          { key: 'bien_ln', label: 'Biên LN', type: 'pct', totalOf: ['loi_nhuan', 'thanh_tien'] },
        ],
      },
      {
        id: 'nguon_module',
        title: 'Doanh thu theo MODULE nguồn dữ liệu',
        hint: 'Số GỐC của từng file theo Ngày hoàn tất. Quản lý đơn hàng: VND lấy sẵn trên file. API sàn: nguyên tệ nhân TỶ GIÁ TUẦN; cột Tỷ giá BQ là tỷ giá bình quân thực áp. Chi tiết đối soát xem PKT9.',
        totals: true,
        columns: [
          { key: 'module', label: 'Module', type: 'text' },
          { key: 'so_don', label: 'Số đơn', type: 'num' },
          { key: 'doanh_thu_usd', label: 'GMV nguyên tệ (USD)', type: 'usd' },
          { key: 'ty_gia', label: 'Tỷ giá BQ', type: 'rate', totalOf: ['thanh_tien', 'dthu_thuc'] },
          { key: 'thanh_tien', label: 'GMV quy VND', type: 'money' },
          { key: 'gia_von', label: 'Giá vốn (VND)', type: 'money' },
          { key: 'loi_nhuan', label: 'Lợi nhuận (PL1)', type: 'money' },
          { key: 'ty_le_co', label: '% CO/GMV', type: 'pct', totalOf: ['gia_von', 'thanh_tien'] },
        ],
      },
      {
        id: 'module_thang',
        title: 'Đối soát NGUYÊN TỆ theo THÁNG × MODULE',
        hint: 'Doanh thu nguyên tệ (USD) theo số GỐC của từng file — dọc là tháng, ngang là 2 module. Dùng để đối soát nhanh với file nguồn.',
        totals: true,
        columns: [
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 'usd_dh', label: 'Quản lý đơn hàng (USD)', type: 'usd' },
          { key: 'usd_api', label: 'API sàn (USD)', type: 'usd' },
          { key: 'usd_tong', label: 'Tổng (USD)', type: 'usd' },
        ],
      },
    ],
    charts: [
      { id: 'c_ngay', title: 'Doanh thu theo ngày = Giá vốn + Lợi nhuận (xếp chồng) & % CO/DT', type: 'bar', table: 'cpv_ngay', x: 'ngay', series: [{ key: 'gia_von', label: 'Giá vốn', stack: true }, { key: 'loi_nhuan', label: 'Lợi nhuận', stack: true }, { key: 'ty_le_co', label: '% CO/DT', kind: 'line' }] },
      { id: 'c_thang', title: 'So sánh theo THÁNG = Giá vốn + Lợi nhuận (xếp chồng) & % CO/DT', type: 'bar', table: 'cpv_thang', x: 'thang', series: [{ key: 'gia_von', label: 'Giá vốn', stack: true }, { key: 'loi_nhuan', label: 'Lợi nhuận', stack: true }, { key: 'ty_le_co', label: '% CO/DT', kind: 'line' }] },
      { id: 'c_kqkd_thang', title: 'GMV – PL1 – PL2A theo THÁNG', type: 'bar', table: 'cpv_thang', x: 'thang', series: [{ key: 'gmv', label: 'GMV' }, { key: 'pl1', label: 'PL1' }, { key: 'pl2a', label: 'PL2A' }, { key: 'pct_pl1', label: '% PL1/GMV', kind: 'line' }, { key: 'pct_pl2a', label: '% PL2A/GMV', kind: 'line' }] },
      { id: 'c_don_thang', title: 'Đơn hàng theo THÁNG — Hoàn tất · Thất bại · Hoàn hủy', type: 'bar', table: 'cpv_thang', x: 'thang', series: [{ key: 'so_don', label: 'Hoàn tất' }, { key: 'don_fail', label: 'Thất bại' }, { key: 'don_huy', label: 'Hoàn hủy' }, { key: 'ti_le_fail', label: 'Tỉ lệ thất bại', kind: 'line' }, { key: 'ti_le_huy', label: 'Tỉ lệ hoàn hủy', kind: 'line' }] },
      { id: 'c_team', title: 'GMV – PL1 – PL2A theo Team', type: 'bar', table: 'kqkd_team', x: 'team', series: [{ key: 'gmv', label: 'GMV' }, { key: 'pl1', label: 'PL1' }, { key: 'pl2a', label: 'PL2A' }, { key: 'pct_pl1', label: '% PL1/GMV', kind: 'line' }, { key: 'pct_pl2a', label: '% PL2A/GMV', kind: 'line' }] },
      { id: 'c_spdv', title: 'GMV – PL1 – PL2A theo SPDV', type: 'bar', table: 'kqkd_spdv', x: 'spdv', series: [{ key: 'gmv', label: 'GMV' }, { key: 'pl1', label: 'PL1' }, { key: 'pl2a', label: 'PL2A' }, { key: 'pct_pl1', label: '% PL1/GMV', kind: 'line' }, { key: 'pct_pl2a', label: '% PL2A/GMV', kind: 'line' }] },
      { id: 'c_san', title: 'Doanh thu theo Sàn = Giá vốn + Lợi nhuận (xếp chồng) & % CO/DT', type: 'bar', table: 'cpv_san', x: 'san', series: [{ key: 'gia_von', label: 'Giá vốn', stack: true }, { key: 'loi_nhuan', label: 'Lợi nhuận', stack: true }, { key: 'ty_le_co', label: '% CO/DT', kind: 'line' }] },
      { id: 'c_don_bu', title: 'Số đơn theo BU', type: 'bar', table: 'cpv_bu', x: 'bu', series: [{ key: 'so_don', label: 'Số đơn Hoàn Tất' }] },
      { id: 'c_don_spdv', title: 'Số đơn theo SPDV', type: 'bar', table: 'don_spdv', x: 'spdv', series: [{ key: 'so_don', label: 'Số đơn Hoàn Tất' }] },
    ],
  },

  /* ---------------------------------------------------------- PKT9 · Tầng 4 Đối soát */
  {
    code: 'PKT9',
    slug: 'pkt9',
    name: 'Đối soát lệch đơn (BE ↔ API sàn)',
    short: 'Đối soát đơn',
    nav: 'Đối soát lệch đơn',
    tier: 4,
    sla: 'Hằng ngày',
    periods: ['day', 'week', 'month'],
    defaultPeriod: 'month',
    source: 'Đơn hàng BE HQS ↔ file API sàn (G1/G2)',
    /* Cùng pipeline live với PKT8 — server đọc cả 2 file và trả sẵn phần đối soát */
    sheet: {
      url: CPV_SHEET_URL,
      urlb: CPV_SHEET_URL_B,
      gid: '0',
      mains: CPV_MAINS,
      hist: true,
      mode: 'order_cpv',
      api: CPV_API,
      label: 'Đối soát đơn BE ↔ API sàn',
    },
    purpose: [
      'Hai module Quản lý đơn hàng và API sàn đang ghi nhận bao nhiêu đơn, GMV mỗi bên là bao nhiêu?',
      'Những đơn nào trùng giữa 2 module, doanh thu hai bên có khớp không, lệch bao nhiêu USD?',
      'Bao nhiêu đơn chỉ có ở file API (thiếu trong Quản lý đơn hàng) đã được bổ sung vào báo cáo?',
    ],
    kpis: [
      { key: 'so_don_dh', code: 'DH', label: 'Số đơn — Quản lý đơn hàng', type: 'num' },
      { key: 'so_don_api_file', code: 'API', label: 'Số đơn — file API sàn', type: 'num' },
      { key: 'don_trung', code: 'DUP', label: 'Đơn trùng 2 module', type: 'num' },
      { key: 'lech_trung_usd', code: 'Δ USD', label: 'Chênh lệch USD (đơn trùng)', type: 'usd', tone: 'auto' },
    ],
    tables: [
      {
        id: 'nguon_module',
        title: 'Doanh thu theo MODULE nguồn dữ liệu',
        hint: 'Số GỐC của từng file theo Ngày hoàn tất — đơn trùng giữa 2 file tính ở cả hai dòng nên tổng 2 module có thể lớn hơn GMV báo cáo (đã khử trùng). Quản lý đơn hàng: VND lấy sẵn trên file. API sàn: nguyên tệ nhân TỶ GIÁ TUẦN; cột Tỷ giá BQ là tỷ giá bình quân thực áp.',
        totals: true,
        columns: [
          { key: 'module', label: 'Module', type: 'text' },
          { key: 'so_don', label: 'Số đơn', type: 'num' },
          { key: 'doanh_thu_usd', label: 'GMV nguyên tệ (USD)', type: 'usd' },
          { key: 'ty_gia', label: 'Tỷ giá BQ', type: 'rate', totalOf: ['thanh_tien', 'dthu_thuc'] },
          { key: 'thanh_tien', label: 'GMV quy VND', type: 'money' },
          { key: 'gia_von', label: 'Giá vốn (VND)', type: 'money' },
          { key: 'loi_nhuan', label: 'Lợi nhuận (PL1)', type: 'money' },
          { key: 'ty_le_co', label: '% CO/GMV', type: 'pct', totalOf: ['gia_von', 'thanh_tien'] },
        ],
      },
      {
        id: 'module_thang',
        title: 'Đối soát NGUYÊN TỆ theo THÁNG × MODULE',
        hint: 'Doanh thu nguyên tệ (USD) theo số GỐC của từng file — dọc là tháng, ngang là 2 module. Dùng để đối soát nhanh với file nguồn.',
        totals: true,
        columns: [
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 'usd_dh', label: 'Quản lý đơn hàng (USD)', type: 'usd' },
          { key: 'usd_api', label: 'API sàn (USD)', type: 'usd' },
          { key: 'usd_tong', label: 'Tổng (USD)', type: 'usd' },
        ],
      },
      {
        id: 'dup_don',
        title: 'Đơn trùng giữa 2 module',
        hint: 'Đơn có Order ID xuất hiện ở cả hai file (kể cả khác đuôi -1/-2) — đây là đơn BÙ trả thiếu hàng cho khách, doanh thu VẪN TÍNH ở cả hai module theo quy tắc PKT; bảng này để đối soát theo dõi. Cột chênh lệch = Doanh thu API − Doanh thu BE.',
        totals: true,
        columns: [
          { key: 'order_id', label: 'Order ID (API)', type: 'text' },
          { key: 'order_id_be', label: 'Order ID (BE)', type: 'text' },
          { key: 'san', label: 'Sàn', type: 'text' },
          { key: 'ngay', label: 'Ngày HT (API)', type: 'text' },
          { key: 'ngay_be', label: 'Ngày HT (BE)', type: 'text' },
          { key: 'usd_api', label: 'DThu API (USD)', type: 'usd' },
          { key: 'usd_be', label: 'DThu BE (USD)', type: 'usd' },
          { key: 'lech', label: 'Chênh lệch (USD)', type: 'usd' },
        ],
      },
    ],
    charts: [],
  },

  /* ---------------------------------------------------------- PKT10 · Tầng 4 Đối soát */
  {
    code: 'PKT10',
    slug: 'pkt10',
    name: 'Đơn hàng chưa tìm được giá vốn',
    short: 'Đơn chưa có vốn',
    nav: 'Đơn chưa tìm được giá vốn',
    tier: 4,
    sla: 'Hằng ngày',
    periods: ['day', 'week', 'month'],
    defaultPeriod: 'month',
    source: 'Giá Vốn BE (các tháng đang đọc live)',
    /* Cùng nguồn BE với PKT8, chế độ nocost: chỉ đơn Hoàn Tất có doanh thu
       mà Giá Vốn = 0. Tháng đã chốt trong datalake không soi được từng đơn. */
    sheet: {
      url: CPV_SHEET_URL,
      urlb: CPV_SHEET_URL_B,
      gid: '0',
      mains: CPV_MAINS,
      /* hist BẮT BUỘC từ 06/10: không còn nguồn live nào (xem CPV_SHEET_URL),
         nên danh sách từng đơn lấy từ no_cost_list trong bản chụp datalake —
         scripts/chup-be.mjs ghi sẵn. Thiếu cờ này là query rỗng và /api/cpv
         trả 400. */
      hist: true,
      mode: 'order_cpv',
      qs: { nocost: '1' },
      label: 'Đơn chưa bóc được giá vốn',
    },
    purpose: [
      'Đang còn bao nhiêu đơn Hoàn Tất có doanh thu nhưng CHƯA bóc được giá vốn?',
      'Số đơn thiếu vốn nằm ở sàn nào, team nào, loại SPDV nào — ai cần xử lý?',
      'GMV đang "treo" chưa có vốn là bao nhiêu — lợi nhuận báo cáo đang tạm cao bao nhiêu?',
    ],
    kpis: [
      { key: 'so_don', code: 'ORD', label: 'Tổng đơn Hoàn Tất', type: 'num' },
      { key: 'gmv', code: 'GMV', label: 'GMV TỔNG (VND)', type: 'money' },
      { key: 'nc_don', code: 'NC', label: 'Đơn chưa có giá vốn', type: 'num', tone: 'loss' },
      { key: 'nc_gmv', code: 'NC-GMV', label: 'GMV chưa bóc vốn (VND)', type: 'money', tone: 'warn' },
      { key: 'ti_le_nc', code: '%NC', label: '% đơn không CO / tổng', type: 'pct', tone: 'loss' },
      { key: 'doanh_thu_usd', code: 'USD', label: 'Doanh thu gốc (USD)', type: 'usd' },
    ],
    tables: [
      {
        id: 'nc_don',
        title: 'Danh sách đơn chưa tìm được giá vốn',
        hint: 'Đơn Hoàn Tất có doanh thu nhưng cột Giá Vốn = 0 trên file BE (các tháng đang đọc live). Bóc vốn xong trên file là đơn tự rời khỏi danh sách.',
        totals: true,
        columns: [
          { key: 'order_id', label: 'Order ID', type: 'text' },
          { key: 'ngay', label: 'Ngày hoàn tất', type: 'text' },
          { key: 'san', label: 'Sàn', type: 'text' },
          { key: 'bu', label: 'BU', type: 'text' },
          { key: 'team', label: 'Team', type: 'text' },
          { key: 'spdv', label: 'SPDV', type: 'text' },
          { key: 'doanh_thu_usd', label: 'Doanh thu (USD)', type: 'usd' },
          { key: 'thanh_tien', label: 'Doanh thu (VND)', type: 'money' },
        ],
      },
      {
        id: 'cpv_san',
        title: 'Tổng đơn vs đơn chưa có vốn theo SÀN',
        totals: true,
        columns: [
          { key: 'san', label: 'Sàn', type: 'text' },
          { key: 'bu', label: 'BU', type: 'text' },
          { key: 'so_don', label: 'Tổng đơn', type: 'num' },
          { key: 'nc_don', label: 'Chưa có vốn', type: 'num' },
          { key: 'ti_le_nc', label: '% không CO', type: 'pct', totalOf: ['nc_don', 'so_don'] },
          { key: 'thanh_tien', label: 'GMV tổng (VND)', type: 'money' },
          { key: 'nc_gmv', label: 'GMV chưa vốn (VND)', type: 'money' },
        ],
      },
      {
        id: 'kqkd_team',
        title: 'Tổng đơn vs đơn chưa có vốn theo TEAM',
        totals: true,
        columns: [
          { key: 'team', label: 'Team', type: 'text' },
          { key: 'so_don', label: 'Tổng đơn', type: 'num' },
          { key: 'nc_don', label: 'Chưa có vốn', type: 'num' },
          { key: 'ti_le_nc', label: '% không CO', type: 'pct', totalOf: ['nc_don', 'so_don'] },
          { key: 'gmv', label: 'GMV tổng (VND)', type: 'money' },
          { key: 'nc_gmv', label: 'GMV chưa vốn (VND)', type: 'money' },
        ],
      },
      {
        id: 'cpv_thang',
        title: 'Tổng đơn vs đơn chưa có vốn theo THÁNG',
        totals: true,
        columns: [
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 'so_don', label: 'Tổng đơn', type: 'num' },
          { key: 'nc_don', label: 'Chưa có vốn', type: 'num' },
          { key: 'ti_le_nc', label: '% không CO', type: 'pct', totalOf: ['nc_don', 'so_don'] },
          { key: 'thanh_tien', label: 'GMV tổng (VND)', type: 'money' },
          { key: 'nc_gmv', label: 'GMV chưa vốn (VND)', type: 'money' },
        ],
      },
    ],
    charts: [
      { id: 'c_ngay', title: 'Tổng đơn vs đơn chưa có vốn theo NGÀY & % không CO', type: 'bar', table: 'cpv_ngay', x: 'ngay', series: [{ key: 'so_don', label: 'Tổng đơn' }, { key: 'nc_don', label: 'Chưa có vốn' }, { key: 'ti_le_nc', label: '% không CO', kind: 'line' }] },
      { id: 'c_san', title: 'Tổng đơn vs đơn chưa có vốn theo SÀN & % không CO', type: 'bar', table: 'cpv_san', x: 'san', series: [{ key: 'so_don', label: 'Tổng đơn' }, { key: 'nc_don', label: 'Chưa có vốn' }, { key: 'ti_le_nc', label: '% không CO', kind: 'line' }] },
      { id: 'c_spdv', title: 'Tổng đơn vs đơn chưa có vốn theo SPDV', type: 'bar', table: 'don_spdv', x: 'spdv', series: [{ key: 'so_don', label: 'Tổng đơn' }, { key: 'nc_don', label: 'Chưa có vốn' }, { key: 'ti_le_nc', label: '% không CO', kind: 'line' }] },
    ],
  },

  /* ---------------------------------------------------------- PKT11 · Tầng 4 Đối soát */
  {
    code: 'PKT11',
    slug: 'pkt11',
    name: 'Đơn hàng tạo mới (chưa CF & CO=0)',
    short: 'Đơn tạo mới',
    nav: 'Đơn hàng tạo mới',
    tier: 4,
    sla: 'Hằng ngày',
    periods: ['day', 'week', 'month'],
    defaultPeriod: 'month',
    source: 'Tab Đơn tạo mới · Báo cáo đơn hàng V3 (T7 + T8)',
    /* Đơn đã tạo nhưng chưa hoàn tất: CHƯA CF (Chờ xử lý) + ĐANG XỬ LÝ;
       đơn CO=0 là đơn chưa có giá vốn. Tiền USD, mốc theo NGÀY TẠO đơn. */
    sheet: {
      ...TAOMOI_SHEET,
      mode: 'order_cpv',
      endpoint: '/api/taomoi',
      label: 'Đơn tạo mới V3 · T8 + T7',
    },
    purpose: [
      'Đang có bao nhiêu đơn đã tạo nhưng CHƯA hoàn tất (chưa CF / đang xử lý), giá trị chờ về là bao nhiêu USD?',
      'Bao nhiêu đơn trong số đó CHƯA có giá vốn (CO=0) — tỉ lệ trên tổng đơn tạo mới?',
      'Đơn tạo mới dồn ở sàn nào, ngày nào — chỗ nào cần xử lý gấp?',
    ],
    kpis: [
      { key: 'so_don', code: 'ORD', label: 'Tổng đơn tạo mới', type: 'num' },
      { key: 'doanh_thu_usd', code: 'USD', label: 'Giá trị chờ về (USD)', type: 'usd' },
      { key: 'nc_don', code: 'CO=0', label: 'Đơn chưa có giá vốn', type: 'num', tone: 'loss' },
      { key: 'ti_le_nc', code: '%CO=0', label: '% đơn CO=0 / tổng', type: 'pct', tone: 'warn' },
    ],
    tables: [
      {
        id: 'nc_don',
        title: 'Danh sách đơn tạo mới',
        hint: 'Toàn bộ đơn trên tab Đơn tạo mới (T7 + T8), một dòng một đơn — đơn nhiều code đã gộp doanh thu/giá vốn. Cột CO=0 đánh dấu đơn chưa có giá vốn.',
        totals: true,
        columns: [
          { key: 'order_id', label: 'Order ID', type: 'text' },
          { key: 'ngay', label: 'Ngày tạo', type: 'text' },
          { key: 'san', label: 'Sàn', type: 'text' },
          { key: 'spdv', label: 'Trạng thái', type: 'text' },
          { key: 'loai_don', label: 'Loại đơn', type: 'text' },
          { key: 'nguon_ncc', label: 'Nguồn NCC', type: 'text' },
          { key: 'co0', label: 'CO = 0', type: 'text' },
          { key: 'doanh_thu_usd', label: 'Doanh thu (USD)', type: 'usd' },
          { key: 'gia_von', label: 'Giá vốn (USD)', type: 'usd' },
        ],
      },
      {
        id: 'kqkd_spdv',
        title: 'Đơn tạo mới theo TRẠNG THÁI',
        totals: true,
        columns: [
          { key: 'spdv', label: 'Trạng thái', type: 'text' },
          { key: 'so_don', label: 'Số đơn', type: 'num' },
          { key: 'nc_don', label: 'CO = 0', type: 'num' },
          { key: 'ti_le_nc', label: '% CO=0', type: 'pct', totalOf: ['nc_don', 'so_don'] },
          { key: 'doanh_thu_usd', label: 'Doanh thu (USD)', type: 'usd' },
        ],
      },
      {
        id: 'cpv_san',
        title: 'Đơn tạo mới theo SÀN',
        totals: true,
        columns: [
          { key: 'san', label: 'Sàn', type: 'text' },
          { key: 'so_don', label: 'Số đơn', type: 'num' },
          { key: 'nc_don', label: 'CO = 0', type: 'num' },
          { key: 'ti_le_nc', label: '% CO=0', type: 'pct', totalOf: ['nc_don', 'so_don'] },
          { key: 'doanh_thu_usd', label: 'Doanh thu (USD)', type: 'usd' },
        ],
      },
      {
        id: 'cpv_ngay',
        title: 'Đơn tạo mới theo NGÀY TẠO',
        totals: true,
        columns: [
          { key: 'ngay', label: 'Ngày tạo', type: 'text' },
          { key: 'so_don', label: 'Số đơn', type: 'num' },
          { key: 'nc_don', label: 'CO = 0', type: 'num' },
          { key: 'ti_le_nc', label: '% CO=0', type: 'pct', totalOf: ['nc_don', 'so_don'] },
          { key: 'doanh_thu_usd', label: 'Doanh thu (USD)', type: 'usd' },
        ],
      },
    ],
    charts: [
      { id: 'c_ngay', title: 'Đơn tạo mới theo NGÀY & % CO=0', type: 'bar', table: 'cpv_ngay', x: 'ngay', series: [{ key: 'so_don', label: 'Tổng đơn' }, { key: 'nc_don', label: 'CO = 0' }, { key: 'ti_le_nc', label: '% CO=0', kind: 'line' }] },
      { id: 'c_san', title: 'Đơn tạo mới theo SÀN & % CO=0', type: 'bar', table: 'cpv_san', x: 'san', series: [{ key: 'so_don', label: 'Tổng đơn' }, { key: 'nc_don', label: 'CO = 0' }, { key: 'ti_le_nc', label: '% CO=0', kind: 'line' }] },
      { id: 'c_spdv', title: 'Đơn tạo mới theo TRẠNG THÁI', type: 'bar', table: 'kqkd_spdv', x: 'spdv', series: [{ key: 'so_don', label: 'Số đơn' }, { key: 'nc_don', label: 'CO = 0' }] },
    ],
  },

  /* ---------------------------------------------------------- PKT7 */
  /* --------------------------------------------------------- PKT15 */
  {
    code: 'PKT15',
    slug: 'pkt15',
    name: 'Check kho flip — tra cứu mã đơn',
    short: 'CHECK KHO FLIP',
    nav: 'Check kho flip (tra mã đơn)',
    tier: 4,
    sla: 'Hằng ngày',
    periods: ['day'],
    defaultPeriod: 'day',
    source: 'Đơn hàng BE (Quản lý đơn hàng + API sàn) · tab Đơn tạo mới',
    /* Không tự chạy nền: chỉ tra khi kế toán dán mã vào ô nhập. */
    sheet: {
      url: CPV_SHEET_URL,
      urlb: CPV_SHEET_URL_B,
      gid: '0',
      mains: CPV_MAINS,
      /* hist BẮT BUỘC: xem ghi chú ở PKT10. */
      hist: true,
      mode: 'tim_don',
      api: CPV_API,
      label: 'Đơn hàng BE · tháng đang chạy',
    },
    sheetTaoMoi: TAOMOI_SHEET,
    purpose: [
      'Mã đơn flip này có trên backend không, hay mới chỉ nằm ở danh sách Đơn tạo mới?',
      'Đơn đó thuộc tháng nào, sàn nào, trạng thái ra sao — đủ căn cứ duyệt thanh toán chưa?',
      'Đơn đã có giá vốn (đã CF) hay vẫn CO = 0?',
    ],
    kpis: [
      { key: 'tong_ma', code: 'MÃ', label: 'Số mã đã tra', type: 'num' },
      { key: 'thay_be', code: 'BE', label: 'Có trên backend', type: 'num' },
      { key: 'thay_taomoi', code: 'TM', label: 'Chỉ ở Đơn tạo mới', type: 'num', tone: 'warn' },
      { key: 'khong_thay', code: '404', label: 'Không tìm thấy', type: 'num', tone: 'loss' },
      { key: 'chua_cf', code: 'CO=0', label: 'Chưa có giá vốn', type: 'num', tone: 'warn' },
      { key: 'gmv', code: 'GMV', label: 'GMV các đơn tìm thấy', type: 'money' },
      { key: 'gia_von', code: 'CO', label: 'Giá vốn các đơn tìm thấy', type: 'money' },
    ],
    tables: [
      {
        id: 'tim_don',
        title: 'Kết quả tra cứu',
        hint: 'Một dòng một mã, giữ đúng thứ tự đã dán vào. "Có trên backend" là đơn đã lên module Quản lý đơn hàng hoặc file API sàn; "Chỉ ở Đơn tạo mới" là đơn còn nằm ở tab Đơn tạo mới, chưa CF. Chỉ tra được các tháng đang đọc trực tiếp — tháng đã chốt sổ không lưu từng mã đơn.',
        columns: [
          { key: 'ma', label: 'Mã đơn', type: 'text' },
          { key: 'ket_luan', label: 'Kết luận', type: 'text' },
          { key: 'nguon', label: 'Nguồn', type: 'text' },
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 'ngay', label: 'Ngày', type: 'text' },
          { key: 'san', label: 'Sàn', type: 'text' },
          { key: 'trang_thai', label: 'Trạng thái', type: 'text' },
          { key: 'cf', label: 'CF / Giá vốn', type: 'text' },
          { key: 'doanh_thu_usd', label: 'Doanh thu (USD)', type: 'usd' },
          { key: 'gmv', label: 'GMV (VND)', type: 'money' },
          { key: 'gia_von', label: 'Giá vốn', type: 'money' },
          { key: 'ghi_chu', label: 'Ghi chú', type: 'text' },
        ],
      },
    ],
    charts: [],
  },

  {
    code: 'PKT7',
    slug: 'pkt7',
    name: 'Báo cáo QUẢN TRỊ TÀI CHÍNH',
    short: 'QUẢN TRỊ TC',
    nav: 'Quản trị tài chính (ROI · CCC)',
    tier: 1,
    sla: 'Ngày 15',
    periods: ['month', 'quarter', 'year'],
    defaultPeriod: 'month',
    source: 'Tổng hợp PKT2 · PKT3 · PKT4 · PKT5',
    purpose: [
      'Sức khỏe tài chính tổng thể của HQ đang tốt hay xấu, xu hướng đi lên hay xuống?',
      'Đồng vốn bỏ ra đang sinh lời bao nhiêu (ROI/ROA/ROE)?',
      'Lợi nhuận nhạy thế nào khi doanh thu thay đổi (đòn bẩy hoạt động) — tăng DT 10% thì LN tăng bao nhiêu %?',
    ],
    kpis: [
      { key: 'roi', code: 'ROI', label: 'Tỉ suất sinh lời trên vốn đầu tư', type: 'pct', tone: 'auto' },
      { key: 'roa', code: 'ROA', label: 'Sinh lời trên tổng tài sản', type: 'pct', tone: 'auto' },
      { key: 'roe', code: 'ROE', label: 'Sinh lời trên vốn chủ', type: 'pct', tone: 'auto' },
      { key: 'dol', code: 'DOL', label: 'Đòn bẩy hoạt động', type: 'num', tone: 'flip' },
      { key: 'ccc', code: 'CCC', label: 'Chu kỳ chuyển đổi tiền mặt (ngày)', type: 'num', tone: 'auto' },
      { key: 'dio', code: 'DIO', label: 'Số ngày tồn kho', type: 'num' },
      { key: 'dso', code: 'DSO', label: 'Số ngày phải thu', type: 'num' },
      { key: 'dpo', code: 'DPO', label: 'Số ngày phải trả', type: 'num' },
      { key: 'diem_suc_khoe', code: 'SCORE', label: 'Điểm sức khỏe tài chính /100', type: 'num', tone: 'auto' },
    ],
    tables: [
      {
        id: 'fin_ratio',
        title: 'Bộ chỉ số quản trị tài chính',
        columns: [
          { key: 'nhom', label: 'Nhóm', type: 'text' },
          { key: 'chi_so', label: 'Chỉ số', type: 'text' },
          { key: 'cong_thuc', label: 'Công thức', type: 'text' },
          { key: 't2', label: 'T−2', type: 'num' },
          { key: 't1', label: 'T−1', type: 'num' },
          { key: 't0', label: 'Kỳ này', type: 'num' },
          { key: 'xu_huong', label: 'Xu hướng', type: 'text' },
          { key: 'nguong', label: 'Ngưỡng mục tiêu', type: 'text' },
        ],
        seed: [
          { nhom: 'Sinh lời', chi_so: 'Biên PL1', cong_thuc: 'PL1 / RE' },
          { nhom: 'Sinh lời', chi_so: 'Biên PL2', cong_thuc: 'PL2 / RE' },
          { nhom: 'Sinh lời', chi_so: 'Biên PL7', cong_thuc: 'PL7 / RE' },
          { nhom: 'Sinh lời', chi_so: 'ROA', cong_thuc: 'PL7 / Tổng tài sản BQ' },
          { nhom: 'Sinh lời', chi_so: 'ROE', cong_thuc: 'PL7 / Vốn chủ BQ' },
          { nhom: 'Hiệu quả', chi_so: 'Vòng quay tồn kho', cong_thuc: 'COGS / Tồn kho BQ' },
          { nhom: 'Hiệu quả', chi_so: 'DIO', cong_thuc: '365 / Vòng quay tồn kho' },
          { nhom: 'Hiệu quả', chi_so: 'DSO', cong_thuc: 'Phải thu BQ / RE × 365' },
          { nhom: 'Hiệu quả', chi_so: 'DPO', cong_thuc: 'AR BQ / COGS × 365' },
          { nhom: 'Hiệu quả', chi_so: 'CCC', cong_thuc: 'DIO + DSO − DPO' },
          { nhom: 'Thanh khoản', chi_so: 'Thanh toán hiện hành', cong_thuc: 'TSNH / Nợ NH' },
          { nhom: 'Thanh khoản', chi_so: 'Số ngày tiền đủ chi', cong_thuc: 'Tiền / Chi bình quân ngày' },
          { nhom: 'Đòn bẩy', chi_so: 'Nợ / Vốn chủ', cong_thuc: 'TL / EQ' },
          { nhom: 'Đòn bẩy', chi_so: 'DOL', cong_thuc: '%Δ PL2 / %Δ RE' },
          { nhom: 'Cấu trúc CP', chi_so: 'COGS / RE', cong_thuc: 'COGS / RE' },
          { nhom: 'Cấu trúc CP', chi_so: 'Chi phí BO / RE', cong_thuc: 'OV / RE' },
        ],
      },
      {
        id: 'fin_trend',
        title: 'Xu hướng 12 tháng',
        columns: [
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 're', label: 'RE', type: 'money' },
          { key: 'pl2', label: 'PL2', type: 'money' },
          { key: 'pl7', label: 'PL7', type: 'money' },
          { key: 'bien_pl2', label: '% PL2/RE', type: 'pct' },
          { key: 'roa', label: 'ROA', type: 'pct' },
          { key: 'roe', label: 'ROE', type: 'pct' },
          { key: 'ccc', label: 'CCC (ngày)', type: 'num' },
        ],
      },
      {
        id: 'sensitivity',
        title: 'Phân tích độ nhạy — doanh thu thay đổi thì lợi nhuận đi đâu',
        columns: [
          { key: 'kich_ban', label: 'Kịch bản', type: 'text' },
          { key: 'delta_re', label: 'Δ Doanh thu', type: 'pct' },
          { key: 're', label: 'RE', type: 'money' },
          { key: 'pl2', label: 'PL2', type: 'money' },
          { key: 'pl7', label: 'PL7', type: 'money' },
          { key: 'delta_pl2', label: 'Δ PL2', type: 'pct' },
          { key: 'dol', label: 'DOL', type: 'num' },
        ],
        seed: [
          { kich_ban: 'Xấu nhất', delta_re: -20 },
          { kich_ban: 'Thận trọng', delta_re: -10 },
          { kich_ban: 'Cơ sở', delta_re: 0 },
          { kich_ban: 'Tích cực', delta_re: 10 },
          { kich_ban: 'Tốt nhất', delta_re: 20 },
        ],
      },
    ],
    charts: [
      { id: 'c_trend', title: 'RE — PL2 — PL7 theo tháng', type: 'line', table: 'fin_trend', x: 'thang', series: [{ key: 're', label: 'RE' }, { key: 'pl2', label: 'PL2' }, { key: 'pl7', label: 'PL7' }] },
      { id: 'c_sens', title: 'Độ nhạy lợi nhuận theo doanh thu', type: 'bar', table: 'sensitivity', x: 'kich_ban', series: [{ key: 'pl2', label: 'PL2' }, { key: 'pl7', label: 'PL7' }] },
    ],
  },

  /* ---------------------- Tầng 3: Kinh doanh theo Team ---------------------- */
  /* --------------------------------------------------------- PKT31 */
  {
    code: 'PKT31',
    slug: 'sop-lien-phong-ban',
    name: 'SOP Liên phòng ban',
    short: 'SOP LPB',
    nav: 'SOP Liên phòng ban',
    tier: 3,
    sla: 'Ver 1.0',
    periods: ['month'],
    defaultPeriod: 'month',
    source: 'Repo sop-pkt · data-lienphong.js (bản chép trong lib/sop)',
    /* Trang tài liệu — không đọc Google Sheet, không lọc thời gian */
    sheet: { mode: 'sop', kind: 'lp' },
    purpose: [
      'PKT phối hợp với PKD, PCU, các BU và NCC theo những quy trình nào?',
      'Mỗi bên phải giao gì cho PKT, hạn chót khi nào?',
      'Khoản chi nào thuộc nhóm nào, đi qua luồng duyệt nào?',
    ],
    kpis: [],
    tables: [],
    charts: [],
  },

  /* --------------------------------------------------------- PKT14 */
  {
    code: 'PKT14',
    slug: 'pkt14',
    name: 'Báo cáo CPV Charging',
    short: 'CPV CHARGING',
    nav: 'CPV Charging',
    tier: 3,
    sla: 'Ngày 15',
    /* Chỉ có số theo tháng nên không cho chọn ngày / tuần */
    periods: ['month'],
    defaultPeriod: 'month',
    source: 'FINANCIAL REPORT_CHARGING — tab TOA',
    sheet: {
      ...CHARGING_SHEET,
      mode: 'charging',
      label: 'Charging · Kết quả kinh doanh theo tháng',
    },
    purpose: [
      'Doanh thu, giá vốn và lãi lỗ của dự án Charging từng tháng đang thế nào?',
      'Biên lãi mỏng tới mức nào, và tháng nào giá vốn ăn sâu nhất vào doanh thu?',
      'Chi phí ngoài giá vốn (OP, OV) đang chiếm bao nhiêu phần doanh thu?',
    ],
    kpis: [
      { key: 're', code: 'RE', label: 'Doanh thu', type: 'money' },
      { key: 'co', code: 'CO', label: 'Giá vốn (COGS)', type: 'money', tone: 'loss' },
      { key: 'pl1', code: 'PL1', label: 'Lãi gộp (RE − CO)', type: 'money', tone: 'auto' },
      { key: 'tong_chi', code: 'CHI', label: 'Tổng chi', type: 'money', tone: 'loss' },
      { key: 'pl2', code: 'PL2', label: 'PL2', type: 'money', tone: 'auto' },
      { key: 'pl7', code: 'PL7', label: 'Lãi/Lỗ (PL7)', type: 'money', tone: 'auto' },
      { key: 'ty_le_co', code: '%CO', label: '% Giá vốn / Doanh thu', type: 'pct', tone: 'warn' },
      { key: 'bien_pl7', code: '%PL7', label: 'Biên lãi/lỗ (PL7/RE)', type: 'pct', tone: 'auto' },
    ],
    tables: [
      {
        id: 'ch_thang',
        title: 'Kết quả kinh doanh theo THÁNG — số thật',
        totals: true,
        hint: 'Đọc thẳng từ các dòng RE · COGS · PL2 · PL7 của tab TOA. Giá vốn chiếm khoảng 92% doanh thu nên biên rất mỏng — một điểm phần trăm giá vốn đổi chiều là lãi đổi theo. Các tháng chưa tới đã bị loại khỏi bảng này.',
        columns: [
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 're', label: 'RE — Doanh thu', type: 'money' },
          { key: 'co', label: 'CO — Giá vốn', type: 'money' },
          { key: 'pl1', label: 'PL1 = RE − CO', type: 'money' },
          { key: 'pl2', label: 'PL2', type: 'money' },
          { key: 'pl7', label: 'PL7 — Lãi/Lỗ', type: 'money' },
          { key: 'ty_le_co', label: '% CO/RE', type: 'pct', totalOf: ['co', 're'] },
          { key: 'bien_pl7', label: 'Biên PL7/RE', type: 'pct', totalOf: ['pl7', 're'] },
        ],
      },
      {
        id: 'ch_chi_phi',
        title: 'Chi phí theo KHỐI',
        totals: true,
        hint: 'COGS = giá vốn · SE = bán hàng · ME = marketing · OP = vận hành · OV = chi phí chung phân bổ · FI = tài chính · CA = vốn · OT = khác.',
        columns: [
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 'co', label: 'COGS', type: 'money' },
          { key: 'se', label: 'SE', type: 'money' },
          { key: 'me', label: 'ME', type: 'money' },
          { key: 'op', label: 'OP', type: 'money' },
          { key: 'ov', label: 'OV', type: 'money' },
          { key: 'tong_chi', label: 'Tổng chi', type: 'money' },
        ],
      },
      {
        id: 'ch_chua_toi',
        title: 'Tháng CHƯA TỚI — chi phí ghi trước, không tính vào tổng',
        hint: 'Các tháng chưa phát sinh doanh thu nhưng file đã ghi sẵn khoản phân bổ OP nên lãi/lỗ âm. Đây là chi phí ghi trước theo kế hoạch, không phải lỗ đã xảy ra — tuyệt đối không cộng vào số thực hiện của dự án hay của tập đoàn.',
        columns: [
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 're', label: 'RE', type: 'money' },
          { key: 'co', label: 'CO', type: 'money' },
          { key: 'op', label: 'OP ghi trước', type: 'money' },
          { key: 'pl7', label: 'PL7', type: 'money' },
        ],
      },
    ],
    charts: [
      {
        /* Cột chồng theo quy ước dự án: Doanh thu = Giá vốn + Lãi gộp,
           nên chiều cao cột chính là doanh thu. Đường là biên PL7. */
        id: 'c_ch_trend',
        title: 'Doanh thu = Giá vốn + Lãi gộp (cột chồng) · Lãi/Lỗ (đường)',
        type: 'bar',
        table: 'ch_thang',
        x: 'thang',
        series: [
          { key: 'co', label: 'Giá vốn (COGS)', stack: true, color: '#D96F00' },
          { key: 'pl1', label: 'Lãi gộp (RE − CO)', stack: true, color: '#189BD8' },
          { key: 'bien_pl7', label: '% Lãi/Lỗ trên doanh thu', kind: 'line', color: '#00A651' },
        ],
        tip: [
          { key: 're', label: 'Doanh thu (RE)' },
          { key: 'pl7', label: 'Lãi/Lỗ (PL7) — số tiền' },
          { key: 'tong_chi', label: 'Tổng chi' },
        ],
      },
      {
        id: 'c_ch_pct',
        title: '% Tỉ trọng chi phí trên doanh thu và biên lãi/lỗ',
        type: 'bar',
        table: 'ch_thang',
        x: 'thang',
        pct: true,
        series: [
          { key: 'ty_le_co', label: '% COGS/RE', color: '#D96F00' },
          { key: 'ty_le_op', label: '% OP/RE', color: '#1B75BB' },
          { key: 'ty_le_ov', label: '% OV/RE', color: '#189BD8' },
          { key: 'bien_pl7', label: '% PL7/RE (Contribution Margin)', kind: 'line', color: '#00A651' },
        ],
        tip: [
          { key: 're', label: 'Doanh thu (RE)' },
          { key: 'pl7', label: 'Lãi/Lỗ (PL7) — số tiền' },
        ],
      },
    ],
  },

  /* --------------------------------------------------------- PKT13 */
  {
    code: 'PKT13',
    slug: 'pkt13',
    name: 'Báo cáo CPV A10GG',
    short: 'CPV A10GG',
    nav: 'CPV A10GG',
    tier: 3,
    sla: 'Ngày 15',
    /* Chỉ có số theo tháng nên không cho chọn ngày / tuần */
    periods: ['month'],
    defaultPeriod: 'month',
    source: 'FINANCIAL REPORT_A10GG — tab Phân bổ',
    sheet: {
      ...A10GG_SHEET,
      mode: 'a10gg',
      label: 'A10GG · Kết quả kinh doanh theo tháng',
    },
    purpose: [
      'Doanh thu, giá vốn và lãi lỗ của A10GG từng tháng đang thế nào?',
      'Chi phí của A10GG đang nằm ở khối nào — giá vốn, bán hàng, marketing hay vận hành?',
      'Tháng nào đã ghi chi phí nhưng tiền bán hàng chưa về?',
    ],
    kpis: [
      { key: 're', code: 'RE', label: 'Doanh thu', type: 'money' },
      { key: 'co', code: 'CO', label: 'Giá vốn (COGS)', type: 'money', tone: 'loss' },
      { key: 'pl1', code: 'PL1', label: 'Lãi gộp (RE − CO)', type: 'money', tone: 'auto' },
      { key: 'tong_chi', code: 'CHI', label: 'Tổng chi', type: 'money', tone: 'loss' },
      { key: 'pl7', code: 'PL7', label: 'Lãi/Lỗ (PL7)', type: 'money', tone: 'auto' },
      { key: 'ty_le_co', code: '%CO', label: '% Giá vốn / Doanh thu', type: 'pct', tone: 'warn' },
      { key: 'bien_pl1', code: '%PL1', label: 'Biên lãi gộp (PL1/RE)', type: 'pct', tone: 'auto' },
      { key: 'bien_pl7', code: '%PL7', label: 'Biên lãi/lỗ (PL7/RE)', type: 'pct', tone: 'auto' },
    ],
    tables: [
      {
        id: 'a10_thang',
        title: 'Kết quả kinh doanh theo THÁNG — số thật',
        totals: true,
        hint: 'Đọc thẳng từ các dòng RE · COGS · TỔNG CHI · LÃI/LỖ (PL7) của tab Phân bổ. A10GG tiền về chậm khoảng 45 ngày nên tháng vừa qua thường đã có chi phí mà doanh thu còn 0 — đó là độ trễ thu tiền, không phải ngừng bán. Các tháng dự trù đã bị loại khỏi bảng này.',
        columns: [
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 're', label: 'RE — Doanh thu', type: 'money' },
          { key: 'co', label: 'CO — Giá vốn', type: 'money' },
          { key: 'pl1', label: 'PL1 = RE − CO', type: 'money' },
          { key: 'tong_chi', label: 'Tổng chi', type: 'money' },
          { key: 'pl7', label: 'PL7 — Lãi/Lỗ', type: 'money' },
          { key: 'ty_le_co', label: '% CO/RE', type: 'pct', totalOf: ['co', 're'] },
          { key: 'bien_pl1', label: 'Biên PL1/RE', type: 'pct', totalOf: ['pl1', 're'] },
        ],
      },
      {
        id: 'a10_chi_phi',
        title: 'Chi phí theo KHỐI',
        totals: true,
        hint: 'SE = chi phí bán hàng · ME = marketing · OP = vận hành · OV = chi phí chung phân bổ. Cộng lại cùng COGS ra Tổng chi.',
        columns: [
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 'co', label: 'COGS — Giá vốn', type: 'money' },
          { key: 'se', label: 'SE — Bán hàng', type: 'money' },
          { key: 'me', label: 'ME — Marketing', type: 'money' },
          { key: 'op', label: 'OP — Vận hành', type: 'money' },
          { key: 'ov', label: 'OV — Chi phí chung', type: 'money' },
          { key: 'tong_chi', label: 'Tổng chi', type: 'money' },
        ],
      },
      {
        id: 'a10_du_tru',
        title: 'Tháng DỰ TRÙ — không tính vào tổng',
        hint: 'Các tháng chưa tới đang để số dự trù trên file. Liệt kê ở đây để tham khảo kế hoạch, tuyệt đối không cộng vào số thực hiện của team hay của tập đoàn.',
        columns: [
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 're', label: 'RE dự trù', type: 'money' },
          { key: 'co', label: 'CO dự trù', type: 'money' },
          { key: 'tong_chi', label: 'Tổng chi dự trù', type: 'money' },
          { key: 'pl7', label: 'PL7 dự trù', type: 'money' },
        ],
      },
    ],
    charts: [
      {
        /* Cột chồng theo đúng quy ước sẵn có của dự án (PKT20 · PKT12 ·
           PKT21): Doanh thu = Giá vốn + Lãi gộp, nên CHIỀU CAO CỘT chính
           là doanh thu. Không chồng thẳng RE lên CO vì giá vốn đã nằm
           trong doanh thu — chồng kiểu đó cột sẽ cao thành RE + CO, một
           con số không có nghĩa.
           Đường là % lãi/lỗ trên doanh thu (trục phải, tự co giãn nên
           hiện được cả phần âm); số tiền lãi/lỗ nằm trong hộp chú giải
           khi rê chuột. */
        id: 'c_a10_trend',
        title: 'Doanh thu = Giá vốn + Lãi gộp (cột chồng) · Lãi/Lỗ (đường)',
        type: 'bar',
        table: 'a10_thang',
        x: 'thang',
        series: [
          { key: 'co', label: 'Giá vốn (COGS)', stack: true, color: '#D96F00' },
          { key: 'pl1', label: 'Lãi gộp (RE − CO)', stack: true, color: '#189BD8' },
          { key: 'bien_pl7', label: '% Lãi/Lỗ trên doanh thu', kind: 'line', color: '#00A651' },
        ],
        tip: [
          { key: 're', label: 'Doanh thu (RE)' },
          { key: 'pl7', label: 'Lãi/Lỗ (PL7) — số tiền' },
          { key: 'tong_chi', label: 'Tổng chi' },
        ],
      },
      {
        /* Bản TOA: cột chồng các khối chi phí, đường doanh thu đè lên —
           nhìn ra ngay tháng nào chi vượt thu. */
        id: 'c_a10_toa',
        title: 'TOA — Cơ cấu chi phí theo tháng, so với doanh thu',
        type: 'bar',
        table: 'a10_thang',
        x: 'thang',
        /* Ép màu từng khối: để mặc định thì 'co' rơi vào màu dự phòng
           TRÙNG với đường doanh thu, còn ở biểu đồ % thì ty_le_ov trùng
           ty_le_co. Giữ cùng một màu cho cùng một khối ở cả hai biểu đồ
           để đọc đối chiếu được. */
        series: [
          { key: 'co', label: 'COGS — Giá vốn', stack: true, color: '#D96F00' },
          { key: 'se', label: 'SE — Bán hàng', stack: true, color: '#7E9C00' },
          { key: 'me', label: 'ME — Marketing', stack: true, color: '#00A99D' },
          { key: 'op', label: 'OP — Vận hành', stack: true, color: '#1B75BB' },
          { key: 'ov', label: 'OV — Chi phí chung', stack: true, color: '#189BD8' },
          { key: 're', label: 'RE — Doanh thu', kind: 'line', num: true, color: '#00A651' },
        ],
      },
      {
        /* Bản %TOA: mỗi khối chi phí một cột riêng (KHÔNG chồng) vì tổng
           tỉ trọng có tháng vượt 190% — chồng lên sẽ bị cắt ngọn ở 100%
           và làm sai hình. Đường PL7/RE nằm trục phải, tự co giãn nên
           hiện được cả phần âm. */
        id: 'c_a10_pct',
        title: '% TOA — Tỉ trọng chi phí trên doanh thu và biên lãi/lỗ',
        type: 'bar',
        table: 'a10_thang',
        x: 'thang',
        pct: true,
        series: [
          { key: 'ty_le_co', label: '% COGS/RE', color: '#D96F00' },
          { key: 'ty_le_se', label: '% SE/RE', color: '#7E9C00' },
          { key: 'ty_le_me', label: '% ME/RE', color: '#00A99D' },
          { key: 'ty_le_op', label: '% OP/RE', color: '#1B75BB' },
          { key: 'ty_le_ov', label: '% OV/RE', color: '#189BD8' },
          { key: 'bien_pl7', label: '% PL7/RE (Contribution Margin)', kind: 'line', color: '#00A651' },
        ],
        tip: [
          { key: 're', label: 'Doanh thu (RE)' },
          { key: 'pl7', label: 'Lãi/Lỗ (PL7) — số tiền' },
        ],
      },
    ],
  },

  /* --------------------------------------------------------- PKT12 */
  {
    code: 'PKT12',
    slug: 'pkt12',
    name: 'Báo cáo CPV Ritokey (C300)',
    short: 'CPV RITOKEY',
    nav: 'CPV Ritokey (C300)',
    tier: 3,
    sla: 'Ngày 5',
    periods: ['day', 'week', 'month'],
    defaultPeriod: 'month',
    source: 'Báo cáo kinh doanh Ritokey 2026',
    /* T1–T7 lấy bản chốt tháng trong datalake; tháng đang chạy đọc trực
       tiếp tab giao dịch đã công bố. */
    sheet: {
      url: RITOKEY_SHEET_URL,
      mode: 'ritokey',
      label: 'Ritokey C300 · 2026',
      /* gid tab Daily.Report của bản công bố */
      qs: { gids: '851205159' },
    },
    purpose: [
      'Doanh số, doanh thu, giá vốn và lãi gộp của team Ritokey (C300) từng tháng đang thế nào?',
      'Nhóm hàng nào là chủ lực — Giftcard, Tiện ích hay Steam — và biên lãi mỗi nhóm ra sao?',
      'Tháng đang chạy bán được bao nhiêu theo từng ngày?',
    ],
    kpis: [
      { key: 're', code: 'RE', label: 'Doanh thu', type: 'money' },
      { key: 'co', code: 'CO', label: 'Giá vốn', type: 'money', tone: 'loss' },
      { key: 'pl1', code: 'PL1', label: 'Lãi gộp (PL1)', type: 'money', tone: 'auto' },
      { key: 'ty_le_co', code: '%CO', label: '% Giá vốn / Doanh thu', type: 'pct', tone: 'warn' },
      { key: 'bien_pl1', code: '%PL1', label: 'Biên lãi gộp (PL1/RE)', type: 'pct', tone: 'auto' },
      { key: 'so_don', code: 'ORD', label: 'Số đơn', type: 'num' },
      { key: 'ar', code: 'AR', label: 'Phải trả CTV', type: 'money', tone: 'warn' },
      { key: 'gmv', code: 'GMV', label: 'Doanh số (gồm cả hoàn hủy)', type: 'money' },
    ],
    tables: [
      {
        id: 'cpv_thang',
        title: 'Kết quả theo THÁNG',
        totals: true,
        hint: 'Cộng lên từ dữ liệu NGÀY của sheet Daily.Report — ngày nào đọc trực tiếp được thì lấy số mới nhất, còn lại giữ bản chốt. GMV của Ritokey bao gồm cả đơn hoàn hủy nên mọi tỉ lệ đều tính trên Doanh thu (RE).',
        columns: [
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 're', label: 'Doanh thu', type: 'money' },
          { key: 'co', label: 'Giá vốn', type: 'money' },
          { key: 'pl1', label: 'PL1', type: 'money' },
          { key: 'ty_le_co', label: '% CO/RE', type: 'pct', totalOf: ['co', 're'] },
          { key: 'bien_pl1', label: 'Biên PL1/RE', type: 'pct', totalOf: ['pl1', 're'] },
          { key: 'so_don', label: 'Số đơn', type: 'num' },
          { key: 'gmv', label: 'GMV (gồm hoàn hủy)', type: 'money' },
          { key: 'nguon', label: 'Nguồn', type: 'text' },
        ],
      },
      {
        id: 'cpv_nhom',
        title: 'Cấu phần DOANH THU theo nhóm hàng (Giftcard · Tiện ích · Steam)',
        totals: true,
        hint: 'Bóc theo tháng từ Daily.Report — Ritokey từ T7 gần như chỉ còn Giftcard.',
        columns: [
          { key: 'thang', label: 'Tháng', type: 'text' },
          { key: 're_giftcard', label: 'DT Giftcard', type: 'money' },
          { key: 're_tien_ich', label: 'DT Tiện ích', type: 'money' },
          { key: 're_steam', label: 'DT Steam', type: 'money' },
          { key: 'gmv_giftcard', label: 'GMV Giftcard', type: 'money' },
          { key: 'gmv_tien_ich', label: 'GMV Tiện ích', type: 'money' },
          { key: 'gmv_steam', label: 'GMV Steam', type: 'money' },
          { key: 'don_giftcard', label: 'Đơn Giftcard', type: 'num' },
          { key: 'don_tien_ich', label: 'Đơn Tiện ích', type: 'num' },
          { key: 'don_steam', label: 'Đơn Steam', type: 'num' },
        ],
      },
      {
        id: 'cpv_ngay',
        title: 'Chi tiết theo NGÀY',
        totals: true,
        hint: 'Từ sheet Daily.Report — đủ từ 01/01. Cột Nguồn cho biết ngày đó là bản chốt hay vừa đọc trực tiếp.',
        columns: [
          { key: 'ngay', label: 'Ngày', type: 'text' },
          { key: 're', label: 'Doanh thu', type: 'money' },
          { key: 'co', label: 'Giá vốn', type: 'money' },
          { key: 'pl1', label: 'PL1', type: 'money' },
          { key: 'ty_le_co', label: '% CO/RE', type: 'pct', totalOf: ['co', 're'] },
          { key: 'so_don', label: 'Số đơn', type: 'num' },
          { key: 'gmv', label: 'GMV (gồm hoàn hủy)', type: 'money' },
          { key: 'nguon', label: 'Nguồn', type: 'text' },
        ],
      },
    ],
    charts: [
      /* Ba biểu đồ dùng chung bảng cpv_auto: chọn một tháng / một tuần thì
         vẽ theo từng ngày, xem cả năm thì vẽ theo từng tháng. */
      { id: 'c_thang', title: 'Doanh thu = Giá vốn + PL1 (xếp chồng)', autoTitle: true, type: 'bar', table: 'cpv_auto', x: 'nhan', series: [{ key: 'co', label: 'Giá vốn', stack: true }, { key: 'pl1', label: 'PL1', stack: true }, { key: 'ty_le_co', label: '% CO/RE', kind: 'line' }], tip: [{ key: 're', label: 'Doanh thu' }, { key: 'gmv', label: 'GMV (gồm hoàn hủy)' }, { key: 'so_don', label: 'Số đơn', type: 'num' }] },
      { id: 'c_nhom', title: 'Doanh thu theo nhóm hàng', autoTitle: true, type: 'bar', table: 'cpv_auto', x: 'nhan', series: [{ key: 're_giftcard', label: 'Giftcard', stack: true }, { key: 're_tien_ich', label: 'Tiện ích', stack: true }, { key: 're_steam', label: 'Steam', stack: true }], tip: [{ key: 're', label: 'Doanh thu' }, { key: 'gmv', label: 'GMV (gồm hoàn hủy)' }, { key: 'so_don', label: 'Số đơn', type: 'num' }] },
      { id: 'c_don', title: 'Doanh thu (cột) & số đơn (đường)', autoTitle: true, type: 'bar', table: 'cpv_auto', x: 'nhan', series: [{ key: 're', label: 'Doanh thu' }, { key: 'so_don', label: 'Số đơn', kind: 'line', num: true, color: '#D96F00' }], tip: [{ key: 'gmv', label: 'GMV (gồm hoàn hủy)' }, { key: 'pl1', label: 'PL1' }] },
    ],
  },
  ...CPV_TEAM_REPORTS,
  ...CPV_SAN_REPORTS,
];

export const PERIOD_LABEL = {
  day: 'Ngày',
  week: 'Tuần',
  month: 'Tháng',
  quarter: 'Quý',
  year: 'Năm',
};

/* Phân tầng báo cáo theo người dùng & nhịp xem */
export const TIERS = [
  { id: 1, label: 'Tầng 1 · Điều hành', who: 'CEO · Tháng' },
  { id: 2, label: 'Tầng 2 · Kiểm soát', who: 'Leader · Tuần' },
  { id: 3, label: 'Tầng 3 · Kinh doanh', who: 'Team · BU' },
  { id: 4, label: 'Tầng 4 · Đối soát', who: 'PKT · Ngày' },
  /* Danh sách 24 sàn dài — để cuối cùng cho đỡ chiếm chỗ các tầng chính */
  { id: 5, label: 'Tầng 3B · Kinh doanh theo SÀN', who: 'Lead sàn · Ngày' },
];

export function reportsByTier(tierId) {
  return REPORTS.filter((r) => r.tier === tierId);
}

export function getReport(slug) {
  return REPORTS.find((r) => r.slug === slug);
}
