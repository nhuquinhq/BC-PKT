/* ============================================================
   Chạy tay để XEM TIN MẪU mà không gửi gì ra Telegram.

   Bộ dựng tin nằm ở lib/tinLsgd.mjs — route bắn bot gọi đúng hàm đó,
   nên tin xem ở đây với tin bắn thật là một.

   Dùng: node scripts/tin-lsgd.mjs <luoi.json> [dd/mm/yyyy] [HH:MM]
   <luoi.json> là phản hồi của /api/sheet?raw=1 (có khoá "grid").
   ANH=<đường dẫn> thì tải luôn ảnh biểu đồ về xem.
   ============================================================ */

import { readFileSync, writeFileSync } from 'node:fs';
import { dungTin, dungBieuDo, linkAnh } from '../lib/tinLsgd.mjs';

const [, , duong, ngayCL, gioCL] = process.argv;
if (!duong) {
  console.error('Dùng: node scripts/tin-lsgd.mjs <luoi.json> [dd/mm/yyyy] [HH:MM]');
  process.exit(2);
}
const j = JSON.parse(readFileSync(duong, 'utf8'));
if (j.error) {
  console.error('Lưới có lỗi:', j.error);
  process.exit(1);
}
const gioVn = new Date(Date.now() + 7 * 3600 * 1000);
const ngay =
  ngayCL ||
  `${String(gioVn.getUTCDate()).padStart(2, '0')}/${String(gioVn.getUTCMonth() + 1).padStart(2, '0')}/${gioVn.getUTCFullYear()}`;
const gio = gioCL || `${String(gioVn.getUTCHours()).padStart(2, '0')}:${String(gioVn.getUTCMinutes()).padStart(2, '0')}`;
/* Tham số thứ 4 (hoặc biến LUOI_SPDV) là lưới tab SPDV & Game. */
const duongSpdv = process.env.LUOI_SPDV || process.argv[5];
let gridSpdv = null;
if (duongSpdv) {
  const js = JSON.parse(readFileSync(duongSpdv, 'utf8'));
  if (js.error) console.error('Lưới SPDV có lỗi:', js.error);
  else gridSpdv = js.grid || null;
}
const { text, kq } = dungTin(j.grid || [], { ngay, gio, gridSpdv });
console.log(text.replace(/<\/?[bi]>/g, ''));
console.error(`\n[soi] mục: ${kq.ten_muc.join(' | ')}`);
console.error(`[soi] cột ngày: ${kq.ngay_cot} · số ngày: ${kq.so_ngay} · ${kq.san_tien.length} tài khoản ở mục C, ${kq.san_don.length} ở mục D`);
/* Mục D đang để trống cột Total (10/12/2026) nên số đơn lũy kế từng sàn
   không có số thật mà lấy. Tin vẫn in khi nào file điền cột đó. Không suy
   ra từ TB/ngày: file làm tròn TB/ngày về số nguyên, nhân lên là số tự đoán. */
console.error(
  `[soi] team: tiền ${kq.team_tien?.length ?? 'KHÔNG CÓ'} dòng · đơn ${kq.team_don?.length ?? '-'} · arpu ${kq.team_arpu?.length ?? '-'}` +
    ` · mẫu ${JSON.stringify((kq.team_tien || []).slice(0, 2))}`
);
const dTot = kq.san_don.filter((s) => s.total > 0).length;
console.error(
  `[soi] mục D: ${dTot}/${kq.san_don.length} sàn có số ở cột Total` +
    (dTot ? '' : ' — cột Total của mục D đang để trống, tin bỏ số đơn lũy kế từng sàn')
);

/* ANH=<đường dẫn> thì tải luôn ảnh về để xem trước khi bắn. */
const duongAnh = process.env.ANH;
if (duongAnh) {
  const cfg = dungBieuDo(kq, { ngay });
  if (!cfg) {
    console.error('[soi] không có số sàn nào để vẽ');
  } else {
    const url = await linkAnh(cfg);
    console.error(`[soi] link ảnh: ${url}`);
    const r = await fetch(url);
    if (!r.ok) {
      console.error(`[soi] tải ảnh lỗi: HTTP ${r.status}`);
      process.exit(1);
    }
    writeFileSync(duongAnh, Buffer.from(await r.arrayBuffer()));
    console.error(`[soi] ảnh: ${duongAnh}`);
  }
}
