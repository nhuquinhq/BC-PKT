/* ============================================================
   Thử nhanh bộ đọc LSGD trên lưới tự dựng (không gọi mạng).

   Hai chuyện đã xảy ra thật, đều làm bot đọc sai mà VẪN RA SỐ nên nhìn
   qua không biết — nên chốt lại thành phép thử:

   1. Tên nhóm đổi DISPUTE → CANCEL (11/12). Khớp cứng một tên thì bot trả
      0 đơn mà không báo gì: dòng KIỂM TRA của file vẫn bằng 0 vì file tự
      cộng nhóm của chính nó.
   2. Hai mục đầu đảo chỗ nhau (15/12): doanh thu lên trước, số đơn xuống
      sau. Tìm mục theo chữ cái đầu là đọc tiền thành đơn, đơn thành tiền.

   Chạy: node scripts/thu-lsgd.mjs
   ============================================================ */

import { parseLsgd } from '../lib/lsgdParse.mjs';
import { dungTin } from '../lib/tinLsgd.mjs';

const mucDon = (tenNhom) => [
  ['A. SỐ ĐƠN THEO NHÓM MẸ'],
  ['', 'TỔNG ĐƠN', '', '', '1.000', '100', '80', '90'],
  ['', 'REV', '', '', '800', '80', '60', '70'],
  ['', tenNhom, '', '', '180', '18', '18', '18'],
  ['', 'ERROR', '', '', '20', '2', '2', '2'],
  ['', 'CHƯA MAP', '', '', '0', '0', '0', '0'],
  ['', 'KIỂM TRA', '', '', '0', '0', '0', '0'],
];

const mucTien = (tenNhom) => [
  ['B. DOANH THU THEO NHÓM MẸ'],
  ['', 'REV', '', 'Doanh thu USD', '10.000', '1.000', '900', '1.100'],
  ['', tenNhom, '', 'Doanh thu USD', '2.000', '200', '150', '250'],
  ['', 'ERROR', '', 'Doanh thu USD', '100', '10', '5', '15'],
  ['', 'ARPU', '', 'ARPU USD', '12,5', '12,5', '15', '15,71'],
  ['', 'REV', '', 'Doanh thu VND', '250.000.000', '25.000.000', '22.500.000', '27.500.000'],
  ['', tenNhom, '', 'Doanh thu VND', '50.000.000', '5.000.000', '3.750.000', '6.250.000'],
  ['', 'ERROR', '', 'Doanh thu VND', '2.500.000', '250.000', '125.000', '375.000'],
];

/* dao = true thì đặt mục doanh thu TRƯỚC mục số đơn, đúng như file đang
   có từ 15/12. Chữ cái đầu để nguyên A/B cho giống file thật: file vẫn
   đánh A, B theo thứ tự mới, nên nếu bộ đọc còn bám chữ cái là lộ ra. */
const luoi = (tenNhom, dao = false) => {
  const don = mucDon(tenNhom);
  const tien = mucTien(tenNhom);
  if (dao) {
    don[0] = ['B. SỐ ĐƠN THEO NHÓM MẸ'];
    tien[0] = ['A. DOANH THU THEO NHÓM MẸ'];
  }
  return [
    ['BÁO CÁO GIAO DỊCH SÀN'],
    [],
    ['Nhóm', 'Mã trạng thái', 'Trạng thái/Tài khoản', 'KPI', 'Total', 'TB/ngày', '09/12', '10/12'],
    ...(dao ? [...tien, ...don] : [...don, ...tien]),
    ['C. DOANH THU THEO TÀI KHOẢN × NGÀY — NHÓM REV'],
    ['', 'Tài khoản', '', '', '', '', '', ''],
    ['', 'BV3', '', '', '6.000', '600', '500', '700'],
    ['', 'EL1', '', '', '4.000', '400', '400', '400'],
    ['D. SỐ ĐƠN THEO TÀI KHOẢN × NGÀY — NHÓM REV'],
    ['', 'BV3', '', '', '500', '50', '40', '45'],
    ['', 'EL1', '', '', '300', '30', '20', '25'],
  ];
};

/* Số đã cắm trong lưới thử, phải ra đúng dù tên nhóm hay thứ tự mục đổi. */
/* Lấy theo cột 10/12 của lưới thử: REV 70 đơn / $1.100, nhóm huỷ 18 đơn
   ngày · 180 đơn tháng · $250 ngày. */
const DUNG = { donNgay: 18, donThang: 180, tienNgay: 250, revDonNgay: 70, revTienNgay: 1100 };

let hong = 0;
const thu = (ten, dao) => {
  const g = luoi(ten, dao);
  const nhan = `tên "${ten}"${dao ? ' · mục ĐẢO CHỖ' : ''}`;
  let k;
  try {
    k = parseLsgd(g, { ngay: '10/12/2026' });
  } catch (e) {
    console.error(`✗ ${nhan}: ${e.message}`);
    hong++;
    return;
  }
  const co = {
    donNgay: k.don.dispute?.ngay,
    donThang: k.don.dispute?.total,
    tienNgay: k.tien.dispute.usd?.ngay,
    revDonNgay: k.don.rev?.ngay,
    revTienNgay: k.tien.rev.usd?.ngay,
  };
  const sai = Object.entries(DUNG).filter(([x, v]) => co[x] !== v);
  const { text } = dungTin(g, { ngay: '10/12/2026', gio: '12:00' });
  const dong = text.split('\n').find((l) => l.includes('không ghi nhận doanh thu')) || '(KHÔNG CÓ DÒNG NÀO)';
  console.log(`${nhan} → REV ${co.revDonNgay} đơn / $${co.revTienNgay} · ${dong.replace(/<\/?[bi]>/g, '')}`);
  if (sai.length) {
    console.error(`   ✗ sai: ${sai.map(([x, v]) => `${x} mong ${v} nhận ${co[x]}`).join(' · ')}`);
    hong++;
  }
  /* Đảo chỗ mà đọc nhầm thì hai chốt Σ phải kêu — kiểm luôn cái lưới an toàn. */
  if (!sai.length && /không khớp/.test(text)) {
    console.error('   ✗ số đúng mà vẫn kêu lệch Σ');
    hong++;
  }
};

for (const ten of ['DISPUTE', 'CANCEL', 'Cancel']) thu(ten, false);
thu('CANCEL', true);

/* Thiếu hẳn một mục thì phải NÉM LỖI chứ không dựng tin bằng mục rỗng. */
try {
  const g = luoi('CANCEL').filter((r) => !/^C\./.test(String(r[0] ?? '')));
  parseLsgd(g, { ngay: '10/12/2026' });
  console.error('✗ thiếu mục doanh thu theo tài khoản mà vẫn đọc trót lọt');
  hong++;
} catch (e) {
  console.log(`thiếu mục → ném lỗi đúng: ${e.message.slice(0, 70)}…`);
}

if (hong) {
  console.error(`\nHỎNG ${hong} trường hợp`);
  process.exit(1);
}
console.log('\nĐạt: đổi tên nhóm hay đảo chỗ mục thì bộ đọc vẫn ra đúng số.');
