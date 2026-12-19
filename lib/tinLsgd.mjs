/* ============================================================
   DỰNG TIN "CPV THEO LSGD": chữ + biểu đồ.

   Nằm ở lib để route bắn bot (app/api/bot/lsgd) và kịch bản soi
   (scripts/tin-lsgd.mjs) gọi CÙNG MỘT hàm — tin mẫu xem trước và tin
   bắn thật không thể khác nhau.
   ============================================================ */

import { parseLsgd } from './lsgdParse.mjs';
import { parseSpdv } from './spdvParse.mjs';

const so = (x, le = 0) => new Intl.NumberFormat('vi-VN', { minimumFractionDigits: le, maximumFractionDigits: le }).format(x);
const usd = (x) => `$${so(x, 2)}`;
/* Danh sách dài thì bỏ xu cho dễ đọc — sai số làm tròn không ảnh hưởng xếp hạng. */
const usd0 = (x) => `$${so(x, 0)}`;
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

/* chotNgay = báo cáo một ngày ĐÃ XONG (khung 0h bắn số của hôm qua). Khi
   đó bỏ dòng "hôm nay mới tới HH:MM" và gọi đúng tên là chốt ngày — để
   nguyên chữ "hôm nay" lúc 0h05 là tin tự mâu thuẫn với chính nó. */
/* Gọi nhóm đơn không ghi nhận doanh thu ĐÚNG TÊN FILE ĐANG DÙNG. File
   đang đổi DISPUTE thành CANCEL; lấy tên từ chính dòng đọc được thì tin
   tự theo, không phải sửa lại chỗ này lần nữa. */
const tenHuy = (k) => String(k.don.dispute?.nhom || 'CANCEL').toUpperCase();

export function dungTin(grid, { ngay, gio, chotNgay = false, gridSpdv = null }) {
  const k = parseLsgd(grid, { ngay });
  /* Tab SPDV là tab RIÊNG của cùng file. Đọc hỏng thì BỎ hai khối đó chứ
     không làm hỏng cả tin — doanh thu vẫn là phần chính. */
  let sp = null;
  let loiSpdv = '';
  if (gridSpdv?.length) {
    try {
      sp = parseSpdv(gridSpdv, { ngay });
    } catch (e) {
      loiSpdv = e.message;
    }
  }
  const L = [];
  const thang = ngay.slice(3);
  const tenNgay = chotNgay ? `Chốt ngày ${ngay.slice(0, 5)}` : `Hôm nay ${ngay.slice(0, 5)}`;
  /* Chỗ nào đang viết "hôm nay" giữa câu thì khung 0h phải đọc ra "ngày 10/12". */
  const tuNgay = chotNgay ? `ngày ${ngay.slice(0, 5)}` : 'hôm nay';
  /* Mốc đầu/cuối danh sách sàn, để cắt bớt khi tin quá dài. */
  let iSan = -1;
  let iSanHet = -1;

  L.push(
    chotNgay
      ? `🤖 <b>Báo cáo CPV theo LSGD — chốt ngày ${ngay.slice(0, 5)}</b> (bắn ${gio})`
      : `🤖 <b>Báo cáo CPV theo LSGD</b> — ${gio} ${ngay}`
  );
  L.push('<i>Nguồn: Báo cáo giao dịch sàn · doanh thu SAU phí sàn &amp; phí rút</i>');

  if (!k.co_cot_ngay) {
    L.push('');
    L.push(`⚠️ <b>Không thấy cột ngày ${ngay.slice(0, 5)} trong báo cáo</b> — chỉ bắn được số lũy kế tháng.`);
  }

  /* File có ít ngày hơn thực tế = truy vấn nguồn đang bị cắt bớt. Gặp đúng
     ngày 15/12: TỔNG ĐƠN đứng tròn trĩnh 10.000 và file chỉ còn 9 ngày
     trong khi tháng đã qua 15 — mất 31% doanh thu mà không dòng nào kêu.
     Chừa một ngày xê dịch cho lúc giao ngày. */
  const ngayTrongThang = Number(String(ngay).slice(0, 2)) || 0;
  if (ngayTrongThang && k.so_ngay && k.so_ngay < ngayTrongThang - 1) {
    L.push('');
    L.push(
      `⚠️ <b>File chỉ có ${so(k.so_ngay)} ngày số liệu</b>, trong khi tháng đã qua ${so(ngayTrongThang)} ngày — ` +
        'nhiều khả năng truy vấn nguồn bị cắt bớt. <b>Số lũy kế bên dưới đang THIẾU.</b>'
    );
  }

  /* ----- Hôm nay ----- */
  if (k.co_cot_ngay) {
    const r = k.don.rev;
    const tUsd = k.tien.rev.usd;
    const tVnd = k.tien.rev.vnd;
    L.push('');
    L.push(`📅 <b>${tenNgay}</b> — nhóm REV (đơn ghi nhận doanh thu)`);
    L.push(`Doanh thu: <b>${usd(tUsd?.ngay || 0)}</b> · <b>${vnd(tVnd?.ngay || 0)}</b>`);
    L.push(
      `Số đơn: <b>${so(r?.ngay || 0)}</b>` +
        (k.tien.arpu.usd?.ngay ? ` · ARPU <b>${usd(k.tien.arpu.usd.ngay)}</b>/đơn` : '')
    );
    if (!chotNgay) L.push(`⏳ <i>hôm nay mới tới ${gio}</i>`);
    /* So với TB/ngày của chính tháng — tab này không có tháng trước. Gộp
       tiền và đơn vào MỘT dòng: tin đã dài, mà hai dòng không nói thêm gì. */
    L.push(
      `↔️ TB ngày tháng ${thang} (${k.so_ngay} ngày): ${usd(tUsd?.tb_ngay || 0)}${pct(tUsd?.ngay || 0, tUsd?.tb_ngay || 0)}` +
        ` · ${so(r?.tb_ngay || 0)} đơn${pct(r?.ngay || 0, r?.tb_ngay || 0)}`
    );

    /* Chất lượng giao dịch trong ngày — đây là thứ bản "theo BE" không nói được. */
    const dis = k.don.dispute;
    const err = k.don.error;
    const tongNgay = k.don.tong?.ngay || 0;
    const pcTong = (x) => (tongNgay ? ` (${so((x / tongNgay) * 100, 1)}%)` : '');
    L.push('');
    L.push(`🧾 <b>Chất lượng ${tuNgay}</b>: tổng <b>${so(tongNgay)}</b> đơn`);
    L.push(
      `${tenHuy(k)} ${so(dis?.ngay || 0)} đơn${pcTong(dis?.ngay || 0)} · ${usd(k.tien.dispute.usd?.ngay || 0)}` +
        ` — ERROR ${so(err?.ngay || 0)} đơn${pcTong(err?.ngay || 0)} · ${usd(k.tien.error.usd?.ngay || 0)}`
    );
  }

  /* ----- Lũy kế tháng ----- */
  L.push('');
  const tongThang = k.don.tong?.total || 0;
  const pcThang = (x) => (tongThang ? ` (${so((x / tongThang) * 100, 1)}%)` : '');
  L.push(`📈 <b>Lũy kế tháng ${thang}</b> (${k.so_ngay} ngày) — tổng <b>${so(tongThang)}</b> đơn`);
  L.push(
    `REV: <b>${so(k.don.rev?.total || 0)}</b> đơn · <b>${usd(k.tien.rev.usd?.total || 0)}</b> · <b>${vnd(k.tien.rev.vnd?.total || 0)}</b>` +
      (k.tien.arpu.usd?.total ? ` · ARPU ${usd(k.tien.arpu.usd.total)}/đơn` : '')
  );
  L.push(
    `${tenHuy(k)} ${so(k.don.dispute?.total || 0)} đơn${pcThang(k.don.dispute?.total || 0)} · ${usd(k.tien.dispute.usd?.total || 0)}` +
      ` — ERROR ${so(k.don.error?.total || 0)} đơn · ${usd(k.tien.error.usd?.total || 0)}`
  );

  /* ----- Theo TEAM (có từ 15/12, khi file thêm cột "Mã trạng thái / Team") ----- */
  /* File có cột Team mà không đọc ra dòng nào thì PHẢI NÓI RA. Đêm 19/12
     đúng lúc bắn thì file đang tính lại, khối team biến mất khỏi tin mà
     không dòng nào kêu — người đọc tưởng bot quên sắp xếp, còn tôi đi tìm
     lỗi trong code suốt một lúc. Vắng số thì nói là vắng. */
  if (k.co_cot_team && !k.team_tien?.length) {
    L.push('');
    L.push(
      '⚠️ <b>Không đọc được dòng team nào</b> — file có cột Team nhưng lúc bắn chưa có số, ' +
        'nhiều khả năng đang tính lại. <i>Khối theo team tạm vắng, các số khác vẫn đúng.</i>'
    );
  }
  if (k.team_tien?.length) {
    const donNgay = new Map((k.team_don || []).map((t) => [t.team, t.ngay]));
    const donThang = new Map((k.team_don || []).map((t) => [t.team, t.total]));
    /* Xếp theo REV LŨY KẾ THÁNG giảm dần (chị Quinh chốt 20/12), không
       theo hôm nay: thứ hạng team là chuyện của cả tháng, xếp theo ngày
       thì hôm nào cũng đảo, nhìn không ra ai đang dẫn. Khối theo tài
       khoản bên dưới vẫn xếp theo hôm nay nên ghi rõ ở tiêu đề cho khỏi
       tưởng hai khối cùng một lối xếp. */
    const ds = [...k.team_tien]
      .filter((t) => (t.ngay || 0) > 0 || (t.total || 0) > 0)
      .sort((a, b) => (b.total || 0) - (a.total || 0) || (b.ngay || 0) - (a.ngay || 0));
    if (ds.length) {
      L.push('');
      L.push(`👥 <b>Theo team</b> (USD · nhóm REV) — <i>${tuNgay} · lũy kế tháng, xếp theo lũy kế</i>:`);
      const arpuNgay = new Map((k.team_arpu || []).map((t) => [t.team, t.ngay]));
      const arpuThang = new Map((k.team_arpu || []).map((t) => [t.team, t.total]));
      /* ARPU ưu tiên số của file; file không có thì tự chia tiền cho đơn,
         và nói rõ là mình tự tính bằng dấu ~. */
      const arpu = (tien, don, cuaFile) => {
        if (cuaFile) return usd(cuaFile);
        return don ? `~${usd(tien / don)}` : '';
      };
      const rong = Math.max(...ds.map((t) => t.team.length));
      ds.forEach((t, i) => {
        const dn = donNgay.get(t.team);
        const dt = donThang.get(t.team);
        const aN = arpu(t.ngay || 0, dn || 0, arpuNgay.get(t.team));
        const aT = arpu(t.total || 0, dt || 0, arpuThang.get(t.team));
        L.push(
          `${String(i + 1).padStart(2)}. <code>${t.team.padEnd(rong)}</code> ` +
            `${usd0(t.ngay || 0)}${dn ? ` · ${so(dn)} đơn` : ''}${aN ? ` · ARPU ${aN}` : ''}` +
            `\n     Lũy kế ${usd0(t.total || 0)}${dt ? ` · ${so(dt)} đơn` : ''}${aT ? ` · ARPU ${aT}` : ''}`
        );
      });
      /* CHỐT CHÉO: cộng các team phải bằng dòng "Cả nhóm" của nhóm REV.
         Lệch tức file có team nằm ngoài danh sách, hoặc một team bị tính
         hai lần. Không in dòng Σ cho đỡ dài, chỉ kêu khi lệch. */
      const lechT = (a, b) => (b ? Math.abs(a - b) / b : a ? 1 : 0);
      const sT = (lay) => ds.reduce((a, t) => a + (lay(t) || 0), 0);
      const revT = k.tien.rev.usd || {};
      const revD = k.don.rev || {};
      const sDonNgay = ds.reduce((a, t) => a + (donNgay.get(t.team) || 0), 0);
      const sDonThang = ds.reduce((a, t) => a + (donThang.get(t.team) || 0), 0);
      /* Nói rõ lệch ở MỐC NÀO. Bản đầu luôn in cặp số lũy kế, kể cả khi
         lệch nằm ở hôm nay — người đọc nhìn hai số gần bằng nhau rồi tưởng
         bot kêu oan. */
      const lech = [];
      if (lechT(sT((t) => t.ngay), revT.ngay || 0) > 0.005) {
        lech.push(`${tuNgay} team ${usd0(sT((t) => t.ngay))} · cả nhóm ${usd0(revT.ngay || 0)}`);
      }
      if (lechT(sT((t) => t.total), revT.total || 0) > 0.005) {
        lech.push(`lũy kế team ${usd0(sT((t) => t.total))} · cả nhóm ${usd0(revT.total || 0)}`);
      }
      if (lech.length) {
        L.push(`⚠️ <i>Có doanh thu chưa gán team — ${lech.join(' · ')}.</i>`);
      }
      if (sDonThang && lechT(sDonThang, revD.total || 0) > 0.005) {
        L.push(
          `⚠️ <i>Có đơn chưa gán team — lũy kế team ${so(sDonThang)} đơn · cả nhóm ${so(revD.total || 0)} đơn.</i>`
        );
      }
    }
  }

  /* ----- SPDV: MỖI LOẠI MỘT DÒNG, kèm tỉ trọng (chị Quinh đổi 20/12) ----- */
  /* Bản đầu gộp hết vào một dòng thì rối, không đọc ra loại nào đang gánh.
     Tỉ trọng lấy mẫu số là dòng TỔNG của chính tab SPDV — số của file, để
     cộng lại đúng 100% chứ không lệch vì mình tự cộng thiếu dòng nào.
     Tab này chỉ có TIỀN theo ngày, số đơn chỉ có ở mức lũy kế. */
  if (sp?.spdv?.dong?.length) {
    const tongNgaySp = sp.spdv.tong?.ngay ?? sp.spdv.dong.reduce((a, d) => a + (d.ngay || 0), 0);
    const tongThangSp = sp.spdv.tong?.total ?? sp.spdv.dong.reduce((a, d) => a + (d.total || 0), 0);
    const ty = (x, mau) => (mau ? ` (${so((x / mau) * 100, 1)}%)` : '');
    const ds = [...sp.spdv.dong]
      .filter((d) => (d.ngay || 0) > 0 || (d.total || 0) > 0)
      .sort((a, b) => (b.total || 0) - (a.total || 0) || (b.ngay || 0) - (a.ngay || 0));
    L.push('');
    L.push(`🧩 <b>SPDV</b> — <i>${tuNgay} · lũy kế tháng, xếp theo lũy kế</i>:`);
    const rongSp = Math.max(...ds.map((d) => d.ten.length));
    ds.forEach((d, i) => {
      L.push(
        `${String(i + 1).padStart(2)}. <code>${d.ten.padEnd(rongSp)}</code> ` +
          `${usd0(d.ngay || 0)}${ty(d.ngay || 0, tongNgaySp)}` +
          ` · Lũy kế ${usd0(d.total || 0)}${ty(d.total || 0, tongThangSp)}` +
          `${d.don ? ` · ${so(d.don)} đơn` : ''}`
      );
    });
    L.push(`<b>Σ ${usd0(tongNgaySp)} · Lũy kế ${usd0(tongThangSp)}</b>`);
  }

  /* ----- Phân loại Game: top theo hôm nay ----- */
  if (sp?.game?.dong?.length) {
    const ds = [...sp.game.dong]
      .filter((d) => (d.ngay || 0) > 0)
      .sort((a, b) => (b.ngay || 0) - (a.ngay || 0));
    if (ds.length) {
      const top = ds.slice(0, 5);
      L.push('');
      L.push(`🎮 <b>Top game ${tuNgay}</b> (${so(ds.length)} game có doanh thu):`);
      top.forEach((d, i) => {
        L.push(`${i + 1}. ${d.ten} — ${usd0(d.ngay || 0)} · Lũy kế ${usd0(d.total || 0)} (${so(d.don || 0)} đơn)`);
      });
    }
  }

  /* CHỐT CHÉO GIỮA HAI TAB: tổng của tab SPDV phải bằng REV của tab LSGD.
     Hai tab cùng một file nên lệch là một trong hai đang sai. */
  if (sp?.spdv?.tong) {
    const a = sp.spdv.tong.total || 0;
    const b = k.tien.rev.usd?.total || 0;
    if (b && Math.abs(a - b) / b > 0.005) {
      L.push('');
      L.push(
        `⚠️ <b>Hai tab lệch nhau</b>: tab SPDV ${usd0(a)} · tab giao dịch ${usd0(b)} — ` +
          'một trong hai đang tính thiếu.'
      );
    }
  }
  if (loiSpdv) {
    L.push('');
    L.push(`⚠️ <b>Không đọc được tab SPDV</b>: <code>${loiSpdv.slice(0, 200)}</code>`);
  }

  /* ----- Doanh thu TẤT CẢ tài khoản: hôm nay + lũy kế, cùng một dòng ----- */
  if (k.san_tien.length) {
    const donNgay = new Map(k.san_don.map((s) => [s.san, s.ngay]));
    const donThang = new Map(k.san_don.map((s) => [s.san, s.total]));
    /* Xếp giảm dần theo HÔM NAY; sàn hôm nay chưa có đồng nào thì xuống dưới,
       xếp theo lũy kế — vẫn hiện để thấy sàn nào đang đứng im. */
    const ds = [...k.san_tien]
      .filter((s) => (s.ngay || 0) > 0 || (s.total || 0) > 0)
      .sort((a, b) => (b.ngay || 0) - (a.ngay || 0) || (b.total || 0) - (a.total || 0));
    L.push('');
    L.push(`🏪 <b>Doanh thu theo tài khoản</b> (USD · nhóm REV) — <i>${tuNgay} · lũy kế tháng</i>:`);
    iSan = L.length;
    const rong = Math.max(...ds.map((s) => s.san.length));
    ds.forEach((s, i) => {
      const dn = donNgay.get(s.san);
      const dt = donThang.get(s.san);
      L.push(
        `${String(i + 1).padStart(2)}. <code>${s.san.padEnd(rong)}</code> ` +
          `${usd0(s.ngay || 0)}${dn ? ` (${so(dn)} đơn)` : ''}` +
          ` · Lũy kế ${usd0(s.total || 0)}${dt ? ` (${so(dt)} đơn)` : ''}`
      );
    });
    iSanHet = L.length;
    /* CHỐT CHÉO: cộng danh sách sàn phải bằng số REV của nhóm (mục B). Với
       nguồn đã gộp sẵn thì đây là đẳng thức DUY NHẤT dựng được giữa hai mục
       khác nhau của file — không có từng đơn thì không kiểm được gì thêm.
       Lệch thì nói ra, vì lúc đó một trong hai mục đang sai. */
    const sumNgay = ds.reduce((a, s) => a + (s.ngay || 0), 0);
    const sumThang = ds.reduce((a, s) => a + (s.total || 0), 0);
    const revNgay = k.tien.rev.usd?.ngay || 0;
    const revThang = k.tien.rev.usd?.total || 0;
    /* Số đơn chỉ cộng được khi mục D có cột Total — trước 11/12 cột đó bỏ
       trống. Trống thì bỏ qua phần đơn chứ không báo lệch. */
    const sumDonNgay = ds.reduce((a, s) => a + (donNgay.get(s.san) || 0), 0);
    const sumDonThang = ds.reduce((a, s) => a + (donThang.get(s.san) || 0), 0);
    const revDonNgay = k.don.rev?.ngay || 0;
    const revDonThang = k.don.rev?.total || 0;
    const coDon = sumDonThang > 0;
    L.push(
      `<b>Σ ${usd0(sumNgay)}${sumDonNgay ? ` (${so(sumDonNgay)} đơn)` : ''}` +
        ` · Lũy kế ${usd0(sumThang)}${coDon ? ` (${so(sumDonThang)} đơn)` : ''}</b>` +
        ` — ${ds.length} tài khoản`
    );
    const lech = (a, b) => (b ? Math.abs(a - b) / b : a ? 1 : 0);
    if (lech(sumNgay, revNgay) > 0.005 || lech(sumThang, revThang) > 0.005) {
      L.push(
        `⚠️ <b>Σ tiền các sàn không khớp nhóm REV</b> (nhóm: ${usd0(revNgay)} · Lũy kế ${usd0(revThang)}) — ` +
          'mục doanh thu theo tài khoản và mục doanh thu theo nhóm đang lệch nhau.'
      );
    }
    /* Tách riêng cảnh báo tiền và cảnh báo đơn: lệch tiền là mục C sai,
       lệch đơn là mục D sai — nói gộp thì không biết phải mở mục nào. */
    if (coDon && (lech(sumDonNgay, revDonNgay) > 0.005 || lech(sumDonThang, revDonThang) > 0.005)) {
      L.push(
        `⚠️ <b>Σ đơn các sàn không khớp nhóm REV</b> (nhóm: ${so(revDonNgay)} đơn · Lũy kế ${so(revDonThang)} đơn) — ` +
          'mục số đơn theo tài khoản và mục số đơn theo nhóm đang lệch nhau.'
      );
    }
  }

  /* ----- Chốt số của chính file ----- */
  /* File tự có dòng KIỂM TRA "Tổng − Σ nhóm − Chưa map (phải = 0)". Đây là
     chốt DUY NHẤT có được với nguồn đã gộp sẵn: không có từng đơn thì không
     dựng được đẳng thức nào khác. Lệch thì phải nói ra, đừng bắn im. */
  const kt = k.don.kiem_tra;
  if (kt) {
    const lech = Math.abs(kt.total || 0) + Math.abs(kt.ngay || 0);
    if (lech > 0) {
      L.push('');
      L.push(`⚠️ <b>Dòng KIỂM TRA của file không bằng 0</b> (tháng ${so(kt.total || 0)} · ${tuNgay} ${so(kt.ngay || 0)}) — số trong file chưa khớp, đọc tin này với mức dè dặt.`);
    }
  }
  const chuaMap = k.don.chua_map;
  if (chuaMap && (chuaMap.total || 0) > 0) {
    L.push(`⚠️ <b>${so(chuaMap.total)} đơn có trạng thái ngoài quy hoạch</b> (CHƯA MAP) — chưa được xếp vào nhóm nào.`);
  }

  L.push('🔗 bc-pkt.vercel.app/bao-cao/pkt8');

  /* Telegram chặn tin quá 4096 ký tự — quá hạn là nó TỪ CHỐI CẢ TIN, bot
     không gửi được gì. Tin giờ có team, SPDV, game và từng sàn nên phải tự
     biết cắt: bỏ dần các sàn cuối danh sách (sàn nhỏ nhất) và nói rõ đã ẩn
     bao nhiêu. */
  /* Telegram đếm độ dài SAU khi phân tích thẻ HTML: <b>, <i>, <code> không
     tính vào 4.096 ký tự. Bản đầu đo cả thẻ nên tin dài 3.695 ký tự chữ mà
     máy tưởng đã quá hạn, cắt oan 7 sàn. Đo đúng phần chữ. */
  const doDai = (t) => t.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').length;
  const GIOI_HAN = 4000;
  let text = L.join('\n');
  if (doDai(text) > GIOI_HAN && iSan >= 0 && iSanHet > iSan + 1) {
    let bo = 0;
    let thu = L;
    while (doDai(text) > GIOI_HAN && iSanHet - bo > iSan + 1) {
      bo++;
      thu = [...L];
      thu.splice(iSanHet - bo, bo, `<i>… ẩn ${bo} sàn nhỏ nhất cho vừa một tin</i>`);
      text = thu.join('\n');
    }
    L.length = 0;
    L.push(...thu);
  }
  return { text, kq: k, kq_spdv: sp };
}

/* ---------------------------------------------------------------------------
   Biểu đồ doanh thu theo tài khoản: cột = HÔM NAY, vạch = TRUNG BÌNH NGÀY
   của chính sàn đó trong tháng. Cột vượt vạch là hôm nay trên đà, hụt vạch
   là dưới đà.

   Bản đầu vẽ cột xếp tầng hôm nay chồng lên lũy kế: đúng về hình học nhưng
   một ngày trên mười nên phần hôm nay mỏng dính, nhìn không ra gì — mà hôm
   nay mới là cái cần xem. Hai đại lượng lệch nhau cả chục lần thì không
   nhét chung một cột được, cũng KHÔNG vẽ hai trục (cùng đơn vị USD mà hai
   thước đo thì mắt đọc ra tỉ lệ sai). Đưa lũy kế về trung bình ngày là cùng
   đơn vị USD/ngày với hôm nay, một trục, so thẳng được. Lũy kế từng đồng đã
   có đủ trong danh sách chữ ở trên.

   Trung bình ngày lấy thẳng cột TB/ngày của file, không tự chia.

   Xếp theo trung bình ngày giảm dần chứ không theo doanh thu hôm nay: sàn
   to mà hôm nay đứng im thì vẫn phải thấy cột rỗng cạnh vạch cao, xếp theo
   hôm nay là đẩy đúng những sàn đó xuống cuối, giấu mất tin xấu.

   Chỉ vẽ 10 sàn đầu rồi gộp phần còn lại vào "Khác": 23 cột trên ảnh xem
   bằng điện thoại thì chữ bé tới mức không đọc được.
--------------------------------------------------------------------------- */
const TOP_BIEU_DO = 10;

export function dungBieuDo(k, { ngay, chotNgay = false } = {}) {
  const ds = [...(k.san_tien || [])]
    .filter((s) => (s.ngay || 0) > 0 || (s.total || 0) > 0)
    .sort((a, b) => (b.tb_ngay || 0) - (a.tb_ngay || 0) || (b.total || 0) - (a.total || 0));
  if (!ds.length) return null;

  const dau = ds.slice(0, TOP_BIEU_DO);
  const con = ds.slice(TOP_BIEU_DO);
  const nhan = dau.map((s) => s.san);
  const nay = dau.map((s) => Math.round(s.ngay || 0));
  const tb = dau.map((s) => Math.round(s.tb_ngay || 0));
  if (con.length) {
    nhan.push(`Khác (${con.length} sàn)`);
    nay.push(Math.round(con.reduce((a, s) => a + (s.ngay || 0), 0)));
    tb.push(Math.round(con.reduce((a, s) => a + (s.tb_ngay || 0), 0)));
  }

  const nhanNgay = String(ngay ?? '').slice(0, 5);
  const thang = nhanNgay.slice(3);
  const cotCaoNhat = Math.max(...nay, 1);
  const tuNgay = chotNgay ? `ngày ${nhanNgay}` : `hôm nay ${nhanNgay}`;
  /* Cấu hình ở dạng JS (không phải JSON) để nhúng được hàm: nhãn tiền chỉ
     hiện trên 5 cột đầu, đúng lối của bot CPV theo BE.
     Vạch trung bình vẽ bằng điểm hình gạch, showLine:false để KHÔNG nối
     thành đường — nối các sàn rời nhau lại thành một đường là vẽ ra một
     xu hướng không có thật. (borderWidth:0 không tắt được đường, phải
     showLine.)

     Nhãn tiền nằm TRONG cột khi cột đủ cao, chỉ ra ngoài khi cột thấp:
     để ngoài hết thì cột nào có hôm nay xấp xỉ trung bình là nhãn đè lên
     vạch, đọc không ra. */
  return `{
    type: 'bar',
    data: {
      labels: ${JSON.stringify(nhan)},
      datasets: [
        {
          label: ${JSON.stringify(`Doanh thu ${tuNgay}`)},
          data: ${JSON.stringify(nay)},
          backgroundColor: '#189BD8',
          datalabels: {
            display: (c) => c.dataIndex < 5,
            anchor: 'end',
            align: (c) => (c.dataset.data[c.dataIndex] >= ${Math.round(cotCaoNhat * 0.12)} ? 'start' : 'top'),
            color: (c) => (c.dataset.data[c.dataIndex] >= ${Math.round(cotCaoNhat * 0.12)} ? '#ffffff' : '#333333'),
            font: { weight: 'bold', size: 12 },
            formatter: (v) => '$' + String(v).replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.'),
          },
        },
        {
          type: 'line',
          label: ${JSON.stringify(`Trung bình ngày tháng ${thang} của sàn đó`)},
          data: ${JSON.stringify(tb)},
          showLine: false, fill: false,
          borderColor: '#333333', backgroundColor: '#333333',
          pointStyle: 'line', pointRadius: 18,
          pointBorderColor: '#333333', pointBorderWidth: 3,
          datalabels: { display: false },
        },
      ],
    },
    options: {
      layout: { padding: { top: 28 } },
      title: {
        display: true,
        text: ${JSON.stringify(`Doanh thu ${tuNgay} theo tài khoản, so trung bình ngày tháng ${thang}`)},
        fontSize: 16,
      },
      legend: { display: true, position: 'bottom', labels: { usePointStyle: true } },
      scales: {
        xAxes: [{
          scaleLabel: {
            display: true,
            fontSize: 11,
            labelString: 'USD sau phí sàn & phí rút · nhóm REV · 10 sàn có trung bình ngày cao nhất, còn lại gộp "Khác"',
          },
        }],
        yAxes: [{ ticks: { beginAtZero: true } }],
      },
    },
  }`;
}

/* Link ảnh QuickChart: ưu tiên link ngắn, lỗi thì dùng URL dài. Giống bot
   CPV theo BE để sau này một chỗ sửa là cả hai bot theo. */
export async function linkAnh(cfg, { w = 900, h = 460 } = {}) {
  const chart = typeof cfg === 'string' ? cfg : JSON.stringify(cfg);
  let url = `https://quickchart.io/chart?w=${w}&h=${h}&format=png&bkg=white&c=${encodeURIComponent(chart)}`;
  try {
    const qc = await fetch('https://quickchart.io/chart/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chart, width: w, height: h, format: 'png', backgroundColor: 'white' }),
    });
    const j = await qc.json();
    if (j?.success && j.url) url = j.url;
  } catch {}
  return url;
}

