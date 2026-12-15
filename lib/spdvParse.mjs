/* ============================================================
   ĐỌC TAB "BÁO CÁO DOANH THU REV THEO SPDV & GAME" (gid 777005).

   Khuôn khác hẳn tab LSGD: không có cột Nhóm/KPI, mỗi mục là một bảng
   phẳng

     SPDV | TỔNG | Số đơn REV | ARPU lũy kế tháng | TB/ngày | 01/12 | 02/12…

   và tab này CHỈ có nhóm REV, doanh thu sau phí sàn phí rút (USD).

   Lưu ý quan trọng: các cột ngày chỉ có TIỀN, không có số đơn. Nên số đơn
   chỉ có ở mức lũy kế tháng — đừng bịa số đơn trong ngày ra từ đây.

   Dò cột theo TÊN trong dòng tiêu đề con của từng mục, không theo vị trí:
   cùng một bài học đã trả giá ở tab LSGD hôm 15/12 khi hai mục đổi chỗ.
   ============================================================ */

import { chuan, viNum } from './lsgdParse.mjs';

/* Dòng tiêu đề con của một mục: ô đầu là SPDV / Game, và có ô TỔNG. */
const laTieuDe = (r) => {
  const c1 = chuan(r?.[1]);
  if (!c1) return false;
  if (!['spdv', 'game'].includes(c1)) return false;
  return (r || []).some((c) => chuan(c) === 'tong');
};

export function parseSpdv(grid, { ngay } = {}) {
  const ngayNgan = String(ngay ?? '').slice(0, 5);
  const o = (r, i) => (i >= 0 && i < (r?.length ?? 0) ? String(r[i] ?? '').trim() : '');

  const muc = [];
  let hienTai = null;
  for (let k = 0; k < grid.length; k++) {
    const r = grid[k] || [];
    const ten0 = o(r, 0);
    if (ten0) {
      hienTai = { ten: ten0, chuan: chuan(ten0), cot: null, dong: [] };
      muc.push(hienTai);
      continue;
    }
    if (!hienTai) continue;

    if (!hienTai.cot && laTieuDe(r)) {
      const c = r.map((x) => chuan(x));
      const tim = (...manh) => c.findIndex((x) => manh.some((m) => x === m || x.startsWith(m)));
      hienTai.cot = {
        ten: 1,
        total: tim('tong'),
        don: tim('so don'),
        arpu: tim('arpu'),
        tb: tim('tb/ngay', 'tb ngay'),
        /* Cột ngày: tiêu đề ghi 'dd/mm', bên gọi thường đưa 'dd/mm/yyyy'. */
        ngay: ngayNgan
          ? c.findIndex((x) => {
              const m = String(x).match(/^(\d{1,2})\/(\d{1,2})$/);
              return m ? `${m[1].padStart(2, '0')}/${m[2].padStart(2, '0')}` === ngayNgan : false;
            })
          : -1,
      };
      hienTai.loai = chuan(o(r, 1)); /* 'spdv' hay 'game' */
      continue;
    }

    const ten = o(r, 1);
    if (!ten || !hienTai.cot) continue;
    const ct = hienTai.cot;
    hienTai.dong.push({
      ten,
      chuan: chuan(ten),
      total: viNum(o(r, ct.total)),
      don: ct.don >= 0 ? viNum(o(r, ct.don)) : 0,
      arpu: ct.arpu >= 0 ? viNum(o(r, ct.arpu)) : 0,
      tb_ngay: ct.tb >= 0 ? viNum(o(r, ct.tb)) : 0,
      ngay: ct.ngay >= 0 ? viNum(o(r, ct.ngay)) : null,
    });
  }

  /* Mục nào là SPDV, mục nào là Game — nhận bằng dòng tiêu đề con, không
     bằng chữ cái A/B. */
  const lay = (loai) => {
    const m = muc.find((x) => x.loai === loai);
    if (!m) return { tong: null, dong: [], co_cot_ngay: false };
    const tong = m.dong.find((d) => d.chuan === 'tong') || null;
    return {
      ten_muc: m.ten,
      co_cot_ngay: m.cot?.ngay >= 0,
      tong,
      dong: m.dong.filter((d) => d.chuan !== 'tong'),
    };
  };

  const spdv = lay('spdv');
  const game = lay('game');
  if (!spdv.tong && !game.tong) {
    throw new Error(
      `Tab SPDV không có mục nào đọc được. Các mục thấy trong file: ${
        muc.map((m) => m.ten.slice(0, 40)).join(' | ') || '(không có)'
      }`
    );
  }
  return { spdv, game, ten_muc: muc.map((m) => m.ten) };
}
