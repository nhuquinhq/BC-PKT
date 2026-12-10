/* ============================================================
   DỰNG TIN "CPV THEO LSGD" từ lưới đã lấy qua /api/sheet.

   Tách khỏi route để dựng được tin mẫu bằng GitHub Actions mà KHÔNG
   gửi gì ra Telegram — chị Quinh yêu cầu xem mẫu trước khi bắn vào
   nhóm. Route gửi tin sẽ gọi đúng hàm này nên tin mẫu và tin thật
   không thể khác nhau.

   Dùng: node scripts/tin-lsgd.mjs <luoi.json> [dd/mm] [HH:MM]
   <luoi.json> là phản hồi của /api/sheet?raw=1 (có khoá "grid").
   ============================================================ */

import { readFileSync, writeFileSync } from 'node:fs';
import { parseLsgd } from '../lib/lsgdParse.mjs';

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
      `DISPUTE (không ghi nhận doanh thu): ${so(dis?.ngay || 0)} đơn` +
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
    L.push(`🏪 <b>Doanh thu theo tài khoản</b> (USD · nhóm REV) — <i>hôm nay · lũy kế tháng</i>:`);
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
    /* CHỐT CHÉO: cộng danh sách sàn phải bằng số REV của nhóm (mục B). Với
       nguồn đã gộp sẵn thì đây là đẳng thức DUY NHẤT dựng được giữa hai mục
       khác nhau của file — không có từng đơn thì không kiểm được gì thêm.
       Lệch thì nói ra, vì lúc đó một trong hai mục đang sai. */
    const sumNgay = ds.reduce((a, s) => a + (s.ngay || 0), 0);
    const sumThang = ds.reduce((a, s) => a + (s.total || 0), 0);
    const revNgay = k.tien.rev.usd?.ngay || 0;
    const revThang = k.tien.rev.usd?.total || 0;
    L.push(`<b>Σ ${usd0(sumNgay)} · Lũy kế ${usd0(sumThang)}</b> — ${ds.length} tài khoản`);
    const lech = (a, b) => (b ? Math.abs(a - b) / b : a ? 1 : 0);
    if (lech(sumNgay, revNgay) > 0.005 || lech(sumThang, revThang) > 0.005) {
      L.push(
        `⚠️ <b>Σ sàn không khớp số nhóm REV</b> (nhóm: ${usd0(revNgay)} · Lũy kế ${usd0(revThang)}) — ` +
          'hai mục của file đang lệch nhau.'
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

export function dungBieuDo(k, { ngay } = {}) {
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
          label: ${JSON.stringify(`Doanh thu hôm nay ${nhanNgay}`)},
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
        text: ${JSON.stringify(`Doanh thu hôm nay ${nhanNgay} theo tài khoản, so trung bình ngày tháng ${thang}`)},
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
  /* Mục D đang để trống cột Total (10/12/2026) nên số đơn lũy kế từng sàn
     không có số thật mà lấy. Tin vẫn in khi nào file điền cột đó. Không suy
     ra từ TB/ngày: file làm tròn TB/ngày về số nguyên, nhân lên là số tự đoán. */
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
}
