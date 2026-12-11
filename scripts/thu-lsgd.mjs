/* ============================================================
   Thử nhanh bộ đọc LSGD trên lưới tự dựng (không gọi mạng).

   Có vì tên nhóm trong file đang đổi DISPUTE → CANCEL. Khớp cứng một
   tên thì đúng hôm file đổi là bot trả 0 đơn mà KHÔNG báo gì: dòng
   KIỂM TRA của file vẫn bằng 0 (file tự cộng nhóm của chính nó) nên
   không có chốt nào bắt được. Chạy: node scripts/thu-lsgd.mjs
   ============================================================ */

import { parseLsgd } from '../lib/lsgdParse.mjs';
import { dungTin } from '../lib/tinLsgd.mjs';

const luoi = (tenNhom) => [
  ['BÁO CÁO GIAO DỊCH SÀN'],
  [],
  ['Nhóm', 'Mã trạng thái', 'Trạng thái/Tài khoản', 'KPI', 'Total', 'TB/ngày', '09/12', '10/12'],
  ['A. SỐ ĐƠN THEO NHÓM MẸ'],
  ['', 'TỔNG ĐƠN', '', '', '1.000', '100', '80', '90'],
  ['', 'REV', '', '', '800', '80', '60', '70'],
  ['', tenNhom, '', '', '180', '18', '18', '18'],
  ['', 'ERROR', '', '', '20', '2', '2', '2'],
  ['', 'CHƯA MAP', '', '', '0', '0', '0', '0'],
  ['', 'KIỂM TRA', '', '', '0', '0', '0', '0'],
  ['B. DOANH THU THEO NHÓM MẸ'],
  ['', 'REV', '', 'Doanh thu USD', '10.000', '1.000', '900', '1.100'],
  ['', tenNhom, '', 'Doanh thu USD', '2.000', '200', '150', '250'],
  ['', 'ERROR', '', 'Doanh thu USD', '100', '10', '5', '15'],
  ['', 'ARPU', '', 'ARPU USD', '12,5', '12,5', '15', '15,71'],
  ['', 'REV', '', 'Doanh thu VND', '250.000.000', '25.000.000', '22.500.000', '27.500.000'],
  ['', tenNhom, '', 'Doanh thu VND', '50.000.000', '5.000.000', '3.750.000', '6.250.000'],
  ['', 'ERROR', '', 'Doanh thu VND', '2.500.000', '250.000', '125.000', '375.000'],
  ['C. DOANH THU THEO TÀI KHOẢN — NHÓM REV'],
  ['', 'Tài khoản', '', '', '', '', '', ''],
  ['', 'BV3', '', '', '6.000', '600', '500', '700'],
  ['', 'EL1', '', '', '4.000', '400', '400', '400'],
  ['D. SỐ ĐƠN THEO TÀI KHOẢN — NHÓM REV'],
  ['', 'BV3', '', '', '500', '50', '40', '45'],
  ['', 'EL1', '', '', '300', '30', '20', '25'],
];

let hong = 0;
for (const ten of ['DISPUTE', 'CANCEL', 'Cancel']) {
  const k = parseLsgd(luoi(ten), { ngay: '10/12/2026' });
  const { text } = dungTin(luoi(ten), { ngay: '10/12/2026', gio: '12:00' });
  const dong = text.split('\n').find((l) => l.includes('không ghi nhận doanh thu')) || '(KHÔNG CÓ DÒNG NÀO)';
  console.log(
    `file ghi "${ten}" → đọc được ${k.don.dispute ? 'CÓ' : 'KHÔNG'}` +
      ` · ngày ${k.don.dispute?.ngay ?? '-'} đơn · tháng ${k.don.dispute?.total ?? '-'} đơn` +
      ` · tiền USD ngày ${k.tien.dispute.usd?.ngay ?? '-'}`
  );
  console.log('   tin: ' + dong.replace(/<\/?[bi]>/g, ''));
  /* 18 đơn ngày · 180 đơn tháng · 250 USD ngày là số đã cắm trong lưới thử. */
  if (k.don.dispute?.ngay !== 18 || k.don.dispute?.total !== 180 || k.tien.dispute.usd?.ngay !== 250) {
    console.error(`   ✗ sai số với tên "${ten}"`);
    hong++;
  }
}

if (hong) {
  console.error(`\nHỎNG ${hong} trường hợp`);
  process.exit(1);
}
console.log('\nĐạt: đổi tên nhóm kiểu nào bộ đọc cũng thấy.');
