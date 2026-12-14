/* ============================================================
   Đo NHỊP CẬP NHẬT của nguồn LSGD.

   Hai câu cần trả lời:
   1. Nguồn bơm số mới bao lâu một lần?
   2. Ngày đã qua có còn chạy số nữa không? — nếu còn thì tin "chốt ngày"
      bắn lúc 0h đang chốt trên số CHƯA ĐỦ.

   Cách đo: lấy lưới nhiều lần, mỗi lần in ra một "vân tay" gồm số đơn và
   tiền của NHIỀU NGÀY (hôm nay và vài ngày đã qua). Ngày đã qua mà vân
   tay đổi là nguồn vẫn đang điền ngược về quá khứ.

   Dùng: node scripts/soi-nhip.mjs <luoi.json> [số ngày lùi, mặc định 3]
   ============================================================ */

import { readFileSync } from 'node:fs';
import { parseLsgd, timTieuDe } from '../lib/lsgdParse.mjs';

const [, , duong, soNgayCL] = process.argv;
if (!duong) {
  console.error('Dùng: node scripts/soi-nhip.mjs <luoi.json> [số ngày lùi]');
  process.exit(2);
}
const soNgayLui = Number(soNgayCL || 3);
const grid = JSON.parse(readFileSync(duong, 'utf8')).grid || [];

const gioVn = new Date(Date.now() + 7 * 3600 * 1000);
const hai = (n) => String(n).padStart(2, '0');
const nhan = `${hai(gioVn.getUTCHours())}:${hai(gioVn.getUTCMinutes())}:${hai(gioVn.getUTCSeconds())}`;

/* Lần đầu thì in luôn mấy dòng trên đầu file — báo cáo kiểu này hay có ô
   "cập nhật lúc ..." nằm trên dòng tiêu đề. */
if (process.env.IN_DAU === '1') {
  const head = timTieuDe(grid);
  console.log(`[đầu file] dòng tiêu đề ở hàng ${head}; ${grid.length} hàng × ${(grid[head] || []).length} cột`);
  for (let i = 0; i < Math.min(head + 1, grid.length); i++) {
    const o = (grid[i] || []).map((c) => String(c ?? '').trim()).filter(Boolean);
    if (o.length) console.log(`[đầu file] hàng ${i}: ${o.slice(0, 8).join(' | ')}`);
  }
}

const hom = (lui) => {
  const d = new Date(gioVn.getTime() - lui * 86400000);
  return `${hai(d.getUTCDate())}/${hai(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
};

const phan = [];
for (let lui = 0; lui <= soNgayLui; lui++) {
  const ngay = hom(lui);
  let k;
  try {
    k = parseLsgd(grid, { ngay });
  } catch (e) {
    phan.push(`${ngay.slice(0, 5)}=LỖI`);
    continue;
  }
  if (!k.co_cot_ngay) {
    phan.push(`${ngay.slice(0, 5)}=không có cột`);
    continue;
  }
  const don = k.don.rev?.ngay || 0;
  const tien = k.tien.rev.usd?.ngay || 0;
  const tong = k.don.tong?.ngay || 0;
  phan.push(`${ngay.slice(0, 5)}: ${don}đ/${tong}tổng/$${tien.toFixed(2)}`);
}

/* Tổng cả tháng cũng in: ngày đã qua đứng yên mà tổng tháng nhảy thì số
   mới đang rơi vào ngày hôm nay. */
const kThang = parseLsgd(grid, {});
phan.push(`THÁNG: ${kThang.don.rev?.total || 0}đ/$${(kThang.tien.rev.usd?.total || 0).toFixed(2)}`);

console.log(`${nhan} | ${phan.join(' | ')}`);
