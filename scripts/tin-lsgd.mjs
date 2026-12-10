/* ============================================================
   DỰNG TIN "CPV THEO LSGD" từ lưới đã lấy qua /api/sheet.

   Tách khỏi route để dựng được tin mẫu bằng GitHub Actions mà KHÔNG
   gửi gì ra Telegram — chị Quinh yêu cầu xem mẫu trước khi bắn vào
   nhóm. Route gửi tin sẽ gọi đúng hàm này nên tin mẫu và tin thật
   không thể khác nhau.

   Dùng: node scripts/tin-lsgd.mjs <luoi.json> [dd/mm] [HH:MM]
   <luoi.json> là phản hồi của /api/sheet?raw=1 (có khoá "grid").
   ============================================================ */

import { readFileSync } from 'node:fs';
import { parseLsgd } from '../lib/lsgdParse.mjs';

const so = (x, le = 0) => new Intl.NumberFormat('vi-VN', { minimumFractionDigits: le, maximumFractionDigits: le }).format(x);
const usd = (x) => `$${so(x, 2)}`;
/* Tiền VND rút gọn như bot cũ: tỷ / tr cho dễ đọc trên điện thoại. */
const vnd = (x) => {
  const a = Math.abs(x);
  if (a >= 1e9) return `${so(x / 1e9, 2)} tỷ`;
  if (a >= 1e6) return `${so(x / 1e6, 1)} tr`;
  return `${so(x)} đ`;
};
const pct = (moi, cu) => {
  if (!cu) return '';
  const p = ((moi - cu) / cu) * 100;
  if (!isFinite(p)) return '';
  return ` ${p >= 0 ? '🟢 ▲' : '🔴 ▼'}${so(Math.abs(p), 1)}%`;
};

export function dungTin(grid, { ngay, gio }) {
  const k = parseLsgd(grid, { ngay });
  const L = [];
  const thang = ngay.slice(3);

  L.push(`🤖 <b>Báo cáo CPV theo LSGD</b> — ${gio} ${ngay}`);
  L.push('<i>Nguồn: Báo cáo giao dịch sàn · doanh thu SAU phí sàn &amp; phí rút</i>');

  if (!k.co_cot_ngay) {
    L.push('');
    L.push(`⚠️ <b>Không thấy cột ngày ${ngay.slice(0, 5)} trong báo cáo</b> — chỉ bắn được số lũy kế tháng.`);
  }

  /* ----- Hôm nay ----- */
  if (k.co_cot_ngay) {
    const r = k.don.rev;
    const tUsd = k.tien.rev.usd;
    const tVnd = k.tien.rev.vnd;
    L.push('');
    L.push(`📅 <b>Hôm nay ${ngay.slice(0, 5)}</b> — nhóm REV (đơn ghi nhận doanh thu):`);
    L.push(`Doanh thu: <b>${usd(tUsd?.ngay || 0)}</b> · <b>${vnd(tVnd?.ngay || 0)}</b>`);
    L.push(`Số đơn: <b>${so(r?.ngay || 0)} đơn</b>`);
    if (k.tien.arpu.usd?.ngay) L.push(`ARPU: <b>${usd(k.tien.arpu.usd.ngay)}</b>/đơn`);
    L.push(`⏳ <i>hôm nay mới tới ${gio}</i>`);

    /* So với TB/ngày của chính tháng — tab này không có tháng trước. */
    L.push('');
    L.push(`↔️ <b>So trung bình ngày tháng ${thang}</b> (${k.so_ngay} ngày):`);
    L.push(`Doanh thu: ${usd(tUsd?.tb_ngay || 0)}${pct(tUsd?.ngay || 0, tUsd?.tb_ngay || 0)}`);
    L.push(`Số đơn: ${so(r?.tb_ngay || 0)} đơn${pct(r?.ngay || 0, r?.tb_ngay || 0)}`);

    /* Chất lượng giao dịch trong ngày — đây là thứ bản "theo BE" không nói được. */
    const dis = k.don.dispute;
    const err = k.don.error;
    const tongNgay = k.don.tong?.ngay || 0;
    L.push('');
    L.push('🧾 <b>Chất lượng giao dịch hôm nay:</b>');
    L.push(`Tổng đơn: <b>${so(tongNgay)}</b>`);
    L.push(
      `DISPUTE (không ghi nhận DT): ${so(dis?.ngay || 0)} đơn` +
        (tongNgay ? ` · ${so(((dis?.ngay || 0) / tongNgay) * 100, 1)}%` : '') +
        ` · ${usd(k.tien.dispute.usd?.ngay || 0)}`
    );
    L.push(
      `ERROR (chờ xử lý / lỗi): ${so(err?.ngay || 0)} đơn` +
        (tongNgay ? ` · ${so(((err?.ngay || 0) / tongNgay) * 100, 1)}%` : '') +
        ` · ${usd(k.tien.error.usd?.ngay || 0)}`
    );
    /* ERROR dồn vào một ngày là dấu hiệu đáng gọi tên: ngày 10/12 có 12 đơn
       lỗi trong khi cả tháng mới 39, và 1.052 USD trên tổng 1.306 USD. */
    const errThang = err?.total || 0;
    const errTienNgay = k.tien.error.usd?.ngay || 0;
    const errTienThang = k.tien.error.usd?.total || 0;
    if (errTienThang > 0 && errTienNgay / errTienThang >= 0.5 && errTienNgay > 100) {
      L.push(
        `⚠️ <i>Riêng hôm nay chiếm ${so((errTienNgay / errTienThang) * 100, 0)}% tiền ERROR của cả tháng ` +
          `(${so(err?.ngay || 0)}/${so(errThang)} đơn) — nên soi lại.</i>`
      );
    }
  }

  /* ----- Lũy kế tháng ----- */
  L.push('');
  L.push(`📈 <b>Lũy kế tháng ${thang}</b> (${k.so_ngay} ngày):`);
  L.push(`Tổng đơn: <b>${so(k.don.tong?.total || 0)}</b>`);
  L.push(`REV: <b>${so(k.don.rev?.total || 0)} đơn</b> · <b>${usd(k.tien.rev.usd?.total || 0)}</b> · <b>${vnd(k.tien.rev.vnd?.total || 0)}</b>`);
  if (k.tien.arpu.usd?.total) L.push(`ARPU: ${usd(k.tien.arpu.usd.total)}/đơn`);
  const tongThang = k.don.tong?.total || 0;
  L.push(
    `DISPUTE: ${so(k.don.dispute?.total || 0)} đơn` +
      (tongThang ? ` · ${so(((k.don.dispute?.total || 0) / tongThang) * 100, 1)}%` : '') +
      ` · ${usd(k.tien.dispute.usd?.total || 0)}`
  );
  L.push(`ERROR: ${so(k.don.error?.total || 0)} đơn · ${usd(k.tien.error.usd?.total || 0)}`);

  /* ----- Top tài khoản hôm nay ----- */
  if (k.co_cot_ngay && k.san_tien.length) {
    const donTheoSan = new Map(k.san_don.map((s) => [s.san, s.ngay]));
    const top = k.san_tien
      .filter((s) => (s.ngay || 0) > 0)
      .sort((a, b) => (b.ngay || 0) - (a.ngay || 0))
      .slice(0, 5);
    if (top.length) {
      L.push('');
      L.push(`🏆 <b>Top ${top.length} tài khoản hôm nay</b> (REV, USD):`);
      top.forEach((s, i) => {
        const d = donTheoSan.get(s.san);
        L.push(`${i + 1}. ${s.san}: ${usd(s.ngay)}${d ? ` · ${so(d)} đơn` : ''}`);
      });
    }
  }

  /* ----- Chốt số của chính file ----- */
  /* File tự có dòng KIỂM TRA "Tổng − Σ nhóm − Chưa map (phải = 0)". Đây là
     chốt DUY NHẤT có được với nguồn đã gộp sẵn: không có từng đơn thì không
     dựng được đẳng thức nào khác. Lệch thì phải nói ra, đừng bắn im. */
  const kt = k.don.kiem_tra;
  const ktTien = (() => {
    const b = k.tien.rev.usd;
    return b ? null : null;
  })();
  if (kt) {
    const lech = Math.abs(kt.total || 0) + Math.abs(kt.ngay || 0);
    if (lech > 0) {
      L.push('');
      L.push(`⚠️ <b>Dòng KIỂM TRA của file không bằng 0</b> (tháng ${so(kt.total || 0)} · hôm nay ${so(kt.ngay || 0)}) — số trong file chưa khớp, đọc tin này với mức dè dặt.`);
    }
  }
  const chuaMap = k.don.chua_map;
  if (chuaMap && (chuaMap.total || 0) > 0) {
    L.push(`⚠️ <b>${so(chuaMap.total)} đơn có trạng thái ngoài quy hoạch</b> (CHƯA MAP) — chưa được xếp vào nhóm nào.`);
  }

  L.push('🔗 bc-pkt.vercel.app/bao-cao/pkt8');
  return { text: L.join('\n'), kq: k };
}

/* ---- chạy tay để xem tin mẫu ---- */
if (process.argv[1] && process.argv[1].endsWith('tin-lsgd.mjs')) {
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
  const { text, kq } = dungTin(j.grid || [], { ngay, gio });
  console.log(text.replace(/<\/?[bi]>/g, ''));
  console.error(`\n[soi] mục: ${kq.ten_muc.join(' | ')}`);
  console.error(`[soi] cột ngày: ${kq.ngay_cot} · số ngày: ${kq.so_ngay} · ${kq.san_tien.length} tài khoản ở mục C, ${kq.san_don.length} ở mục D`);
}
