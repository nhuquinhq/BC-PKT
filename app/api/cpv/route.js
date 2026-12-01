/* ============================================================
   API tổng hợp Doanh thu – Giá vốn cho PKT8 (đa nguồn):
   - Nguồn chính: file "Giá Vốn HQS10000 - BE" tab Data (mọi sàn).
   - Nguồn phụ (tuỳ chọn, url2/gid2): file "Báo cáo đơn hàng tự động"
     lấy trực tiếp từ sàn (hiện chỉ có G1, G2) — cùng layout cột với
     file BE nhưng tiền tệ toàn bộ là USD (Doanh thu / Phí sàn /
     DThu thực nhận / Giá vốn cột X); không có Thành tiền VND, BU.
     File BE ưu tiên: đơn API trùng Order ID sẽ bị loại.
   Server đọc, lọc, gộp theo (Ngày hoàn tất × Sàn × SPDV) rồi trả
   bản compact cho trình duyệt.
   ============================================================ */

import Papa from 'papaparse';
import { teamOf, SAN_BU_MAP } from '@/lib/cpvDims';
/* Bộ luật bóc bảng đơn hàng nằm ở lib/beParse.mjs — dùng chung với
   scripts/chup-be.mjs để ảnh chụp và web không bao giờ lệch nhau.
   .mjs vì package.json không đặt type:module (xem đầu file đó). */
import { norm, viNum, parseDate, findCol, statusClass, parseOrders, aggregate } from '@/lib/beParse.mjs';
import { nhoDoc, nhoDocFile } from '@/lib/boNho';
import { boTyGia, TY_GIA_CAP_NHAT } from '@/lib/tyGia';
/* "Datalake" tháng đã chốt sổ: dữ liệu đã gộp sẵn (Ngày × Sàn × SPDV) đóng gói
   tĩnh theo app — không phải đọc lại Google Sheet các tháng cũ ở mỗi lượt xem.
   Sinh file bằng chính API này (xem README trong lib/data nếu cần làm lại). */
import histT1 from '@/lib/data/cpv-2026-01.json';
import histT2 from '@/lib/data/cpv-2026-02.json';
import histT3 from '@/lib/data/cpv-2026-03.json';
import histT4 from '@/lib/data/cpv-2026-04.json';
import histT5 from '@/lib/data/cpv-2026-05.json';
import histT6 from '@/lib/data/cpv-2026-06.json';
import histT7 from '@/lib/data/cpv-2026-07.json';
/* T8 chốt ngày 07/09 từ file xlsx chị Quinh tải về (tab "Tháng 8" của BÁO CÁO
   DOANH THU Quản lý đơn hàng BE), ghép với file API sàn T8 đọc live. Phải chốt
   bằng file tải tay vì bản công bố của file BE T8 đã hỏng hẳn — đo cùng ngày
   0/5 lượt qua đường công bố, gviz cũng hỏng. Chị hẹn 17/09 xem lại, có thay
   đổi thì chạy lại đúng đường này. */
import histT8 from '@/lib/data/cpv-2026-08.json';
/* T9 chốt ngày 06/10 từ file xlsx chị Quinh tải về (tab "Tháng 9" của BÁO CÁO
   DOANH THU Quản lý đơn hàng BE), ghép với file API sàn T9. Tab này chỉ có MỘT
   dòng tiêu đề, khuôn 25 cột — khác bản live T9 là 49 cột, nên đã quét 60 dòng
   đầu để chắc không bỏ sót dòng tiêu đề thứ hai như hồi T8. */
import histT9 from '@/lib/data/cpv-2026-09.json';
/* T10 — tháng ĐANG CHẠY, chụp định kỳ bằng .github/workflows/chup-be.yml.
   Phải chụp vì Google không cho Vercel đọc file BE T10: đo ngày 06/10 qua
   Vercel thì bản công bố 0/2 lượt và export 0/2 lượt, lượt nào cũng HTTP 400
   sau 240s; từ GitHub thì export ra 1/3 lượt trong 100s. Tháng nào đọc live
   được thì bản chụp của tháng đó bị bỏ qua ở dưới, không cộng dồn hai lần. */
import histT10 from '@/lib/data/cpv-2026-10.json';

const HIST = [histT1, histT2, histT3, histT4, histT5, histT6, histT7, histT8, histT9, histT10];

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/* Đánh dấu PHIÊN BẢN CÁCH TÍNH, ghép vào khoá bộ nhớ đệm.
   Vì sao cần: bản gộp được nhớ trên KV tới 6 tiếng, khoá cũ chỉ gồm URL và
   gid nên sửa công thức xong deploy lên thì trang vẫn trả bản tính theo công
   thức CŨ cho tới khi hết hạn nhớ — đã dính đúng vụ này khi sửa quy đổi VND.
   ĐỔI CHUỖI NÀY mỗi khi sửa cách tính tiền, đừng chỉ sửa công thức. */
const PHIEN_BAN_TINH = 'v3-tygia-doc-song';

function toCsvUrl(sheetUrl, gid) {
  try {
    const u = new URL(sheetUrl);
    if (!u.hostname.includes('docs.google.com')) return null;
    const pub = u.pathname.match(/\/spreadsheets\/d\/e\/([^/]+)/);
    /* single=true là BẮT BUỘC: thiếu nó Google hiểu là xuất CẢ WORKBOOK chứ
       không phải một tab, nên với file nhiều tab lớn thì trả HTTP 500 hoặc
       treo quá 90s. Đã đo được đúng lỗi này ở file BE T8 và file ví T8. */
    if (pub) return `https://docs.google.com/spreadsheets/d/e/${pub[1]}/pub?gid=${gid || u.searchParams.get('gid') || '0'}&single=true&output=csv`;
    const m = u.pathname.match(/\/spreadsheets\/d\/([^/]+)/);
    if (m) return `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv&gid=${gid || '0'}`;
    return null;
  } catch {
    return sheetUrl; // URL CSV trực tiếp (mock/test)
  }
}

/* Google xuất CSV file lớn theo kiểu ĐƯỢC ĂN CẢ NGÃ VỀ KHÔNG, và may rủi
   theo từng lượt chứ không phải hỏng hẳn.

   Đo file BE T8 ngày 26/08, 5 lượt liên tiếp: 0,70s · HTTP 500 · HTTP 500 ·
   0,71s · 11,5s — tức 3/5 lượt được, và lượt nào được thì trả đủ 8,2 MB rất
   nhanh. Trước đó ngày 17/08 đo 0/5 nên tôi từng kết luận file hỏng hẳn;
   thực ra là hên xui theo lượt.

   Vì vậy: THỬ NHIỀU LƯỢT, hạn chờ ngắn ở lượt đầu rồi nới dần. Với tỉ lệ
   ~60% mỗi lượt thì 4 lượt trượt hết chỉ còn ~2,5%. Và KHÔNG bỏ cuộc khi
   hết giờ — hết giờ cũng chỉ là một lượt trượt như HTTP 500.

   Hạn chờ nới lên từ [25,25,40,60] ngày 15/09: đo QUA VERCEL thì lượt đọc
   được của file BE T9 mất 38,7s, tức hạn 25s cắt ngay cả lượt THÀNH CÔNG —
   trang báo lỗi trong khi Google vẫn đang trả dữ liệu bình thường. Ba lượt
   60+90+60 = 210s, còn dưới maxDuration 300s kể cả thời gian bóc 9 MB CSV. */
const HAN_CHO = [60000, 90000, 60000];
/* Có nhớ theo từng file: PKT8, PKT20, các trang team và trang sàn đều đọc
   đúng những file này, chưa kể PKT10/PKT15 cần dữ liệu từng đơn. Nhớ ở đây
   thì cả nhóm dùng chung một lượt tải — xem lib/boNho.js. */
/* vet: mảng thu thập tình trạng đọc từng file, để GET nói được số đang hiện
   lấy từ bản nhớ bao lâu rồi. Không có nó thì Google hỏng cả buổi mà trang
   vẫn hiện số cũ y như số mới — đúng vụ bot bắn 18h và 23h ra cùng một số. */
/* urlb: đường đọc DỰ PHÒNG của cùng tab đó — cùng một tab mà Google xuất được
   đường này lại hụt đường kia, nên khai hai đường thì đỡ hỏng theo xác suất.
   NHƯNG phải đo QUA VERCEL rồi mới xếp thứ tự: đo ngày 15/09 thì /export của
   file BE T9 chạy 5/5 từ GitHub mà qua Vercel lại 0/3, lượt nào cũng HTTP 400
   sau 240s. Số đo từ GitHub không nói được gì về Vercel. */
async function loadGrid(url, gid, luot = HAN_CHO.length, vet = null, moi = false, urlb = '') {
  const csvUrl = toCsvUrl(url, gid) || url;
  const csvUrlB = urlb ? toCsvUrl(urlb, gid) || urlb : '';
  const duong = csvUrlB && csvUrlB !== csvUrl ? [csvUrl, csvUrlB] : [csvUrl];
  /* Khoá nhớ bám đường CHÍNH, không bám đường thực sự đọc được — không thì
     mỗi lần đổi đường là một khoá khác, cả nhóm trang hết dùng chung bản nhớ. */
  const kq = await nhoDocFile(`cpv-file|${csvUrl}`, async () => {
    const daTruot = [];
    /* Đường CHÍNH đi trước và đi nhiều lượt, đường dự phòng chỉ ở lượt CUỐI.
       Bản đầu tôi xen kẽ hai đường đều nhau, nhưng đo ngày 15/09 thì đường
       dự phòng qua Vercel trả HTTP 400 sau 240s — xen kẽ hoá ra là đem một
       nửa số lượt ném vào đường chết, còn đường sống chỉ được một lượt. */
    for (let i = 0; i < Math.max(luot, duong.length); i++) {
      if (i) await new Promise((ok) => setTimeout(ok, 1500));
      const han = HAN_CHO[Math.min(i, HAN_CHO.length - 1)];
      const cuoi = i === Math.max(luot, duong.length) - 1;
      const u = cuoi && duong[1] ? duong[1] : duong[0];
      try {
        const res = await fetch(u, { redirect: 'follow', cache: 'no-store', signal: AbortSignal.timeout(han) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        /* HTTP 401 kèm trang HTML = file chưa mở quyền "ai có link". Với MỘT
           đường thì thử lại vô ích, nhưng còn đường khác thì vẫn phải thử nốt
           — hai đường có quyền khác nhau. */
        if (text.trim().startsWith('<')) {
          throw Object.assign(
            new Error('Google trả về trang HTML thay vì CSV — file chưa mở quyền xem cho người có link, hoặc sai GID.'),
            { batDau: duong.length === 1 }
          );
        }
        return text;
      } catch (e) {
        if (e.batDau) throw e;
        const ten = duong.length > 1 ? `${u.includes('/pub?') ? 'công bố' : 'export'}: ` : '';
        daTruot.push(ten + (e.name === 'TimeoutError' ? `quá ${han / 1000}s` : e.message));
      }
    }
    throw new Error(`Google không xuất được file sau ${daTruot.length} lượt (${daTruot.join(' · ')})`);
  }, { moi });
  if (vet) vet.push({ url: csvUrl, tuoi_giay: Math.round((kq.tuoi || 0) / 1000), loi: kq.loi || null });
  return Papa.parse(kq.val, { header: false, skipEmptyLines: false }).data;
}

/* Đọc toàn bộ nguồn LIVE (file BE các tháng đang chạy + file API sàn) rồi
   chuẩn hoá thành danh sách từng đơn. Tách riêng khỏi GET để bọc được bộ
   nhớ đệm — xem lib/boNho.js. */
async function docLive({ urls, gids, urlbs = [], url2s, gid2s, san2, moi = false }) {
  /* Đọc bảng tỷ giá MỘT lần cho cả lượt, dùng chung cho mọi dòng đơn. */
  const tg = await boTyGia();
  let mainRows = [];
  let mainMeta = {};
  const mainErrors = [];
  const vetFile = [];
  const loaded = await Promise.all(
    urls.map((u, i) =>
      loadGrid(u, gids[i] || '0', 3, vetFile, moi, urlbs[i] || '')
        .then((grid) => ({ grid }))
        .catch((e) => ({ err: e }))
    )
  );
  let mainOkCount = 0;
  let quyDoiVnd = 0; /* số đơn phải tự quy đổi USD → VND vì file thiếu cột */
  let ngoaiBangTyGia = 0; /* đơn có ngày nằm trước mốc đầu của bảng tỷ giá */
  /* Xem khối chặn ô tiền lẫn đơn vị ở dưới. */
  const NGUONG_USD_MOI_DON = 5000;
  const donNgoNghi = [];
  let usdNgoNghi = 0;
  for (let i = 0; i < loaded.length; i++) {
    try {
      if (loaded[i].err) throw loaded[i].err;
      const p = parseOrders(loaded[i].grid);
      if (!mainOkCount) mainMeta = p.meta;
      mainOkCount += 1;
      /* Nguồn thô không có cột Thành tiền: quy đổi bằng bảng tỷ giá tuần đọc
         thẳng từ file HQS - BẢNG TỶ GIÁ HÀNG TUẦN — cùng cách file BE cũ đặt
         công thức và
         cùng cách khối đơn API bên dưới đang làm:
           Thành tiền = DThu THỰC NHẬN × REV   (không phải doanh thu gộp)
           Giá vốn    = Giá vốn (USD)  × CO    (giá vốn đi tỷ giá riêng)
         Lấy nhầm doanh thu gộp thì tỷ giá suy ngược ra vống lên đúng bằng
         phần phí sàn — đã dính, bot báo 26.073 thay vì 25.282. */
      if (!p.meta.co_thanh_tien) {
        const loaiBo = new Set();
        for (const r of p.rows) {
          if (r.sc !== 'ok') continue;
          const re = tg.re(r.sortKey);
          if (!re) { ngoaiBangTyGia += 1; continue; }
          /* CHẶN Ô TIỀN LẪN ĐƠN VỊ. Nguồn "Báo cáo đơn hàng V3" nhiều lần có ô
             ghi VND trong cột USD, và chỉ ở ĐƯỜNG QUY ĐỔI này một ô như vậy
             mới nổ: nhân thêm tỷ giá là ra số vô nghĩa.
               T10  cột Giá vốn   27 dòng ghi VND
               T11  cột Doanh thu  3 dòng (14412 · 12300 · 1396) → GMV ngày
                    02/11 phồng từ ~165 tr lên 861 tr
               T12  cột Doanh thu  2 dòng, cùng sàn KL1: 2.335.651 và 141.808
                    → nếu để nguyên, GMV ngày 01/12 thành ~59 NGHÌN TỶ đồng
             Ngưỡng 5.000 USD/đơn: đơn thật to nhất đo được trong tháng 10 và
             11 là 1.760 USD (EL1), nên 5.000 là rất rộng — nó không cắt đơn
             thật, chỉ cắt ô nhập sai đơn vị.
             KHÔNG bỏ âm thầm: dòng bị loại được ghi lại và trả ra meta để bot
             và trang nêu tên đơn, vì bỏ im lặng thì một đơn lớn thật sẽ biến
             mất mà không ai biết. */
          if (r.dthu_thuc > NGUONG_USD_MOI_DON || r.doanh_thu_usd > NGUONG_USD_MOI_DON) {
            if (donNgoNghi.length < 50) {
              donNgoNghi.push({
                order_id: r.id,
                san: r.san,
                ngay: r.ngay,
                doanh_thu_usd: r.doanh_thu_usd,
                dthu_thuc: r.dthu_thuc,
              });
            }
            usdNgoNghi += r.dthu_thuc;
            /* LOẠI HẲN DÒNG, không chỉ đánh dấu. Bản đầu tôi đặt sc='other'
               tưởng là bỏ được, nhưng aggregate() chỉ bỏ 'fail' và 'huy' —
               'other' rơi vào nhánh thường và VẪN được cộng, nên chốt không
               ăn gì: đo lại thấy tháng 12 vẫn 13.431,9 USD/đơn. */
            loaiBo.add(r);
            continue;
          }
          r.ty_gia_tuan = re;
          r.thanh_tien = r.dthu_thuc * re;
          r.gia_von = r.gia_von * tg.co(r.sortKey);
          r.phi_san_vnd = r.phi_san * re;
          r.loi_nhuan = r.thanh_tien - r.gia_von;
          quyDoiVnd += 1;
        }
        if (loaiBo.size) p.rows = p.rows.filter((r) => !loaiBo.has(r));
      }
      mainRows = mainRows.concat(p.rows);
    } catch (e) {
      mainErrors.push(`file ${i + 1}: ${e.message}`);
    }
  }
  /* KHÔNG đọc được file nào thì vẫn CHẠY TIẾP với danh sách rỗng, để GET còn
     nối được các tháng đã chốt trong datalake. Trước đây chỗ này ném lỗi, nên
     một file Google hụt là xoá trắng cả trang — kể cả 7 tháng nằm sẵn trong
     repo, đọc không tốn gì. Người xem thấy màn hình toàn dấu gạch trong khi
     máy đang có đủ số lịch sử. Lỗi vẫn đi ra meta.main_error để hiện cảnh báo
     vàng; GET tự quyết chặn hay không tuỳ có datalake hay không. */
  /* KHÔNG khai file live nào là một LỰA CHỌN, không phải lỗi: tháng đã chốt
     nằm hết trong datalake, tháng đang chạy thì Google không cho Vercel đọc
     (xem .github/workflows/chup-be.yml). Báo lỗi lúc đó là hiện cảnh báo vàng
     cho một trang hoàn toàn bình thường. */
  if (!mainOkCount && urls.length) mainErrors.unshift('KHÔNG đọc được file tháng đang chạy');

  /* File API từ sàn (chỉ G1/G2): file BE ƯU TIÊN vì đã đối soát;
     API chỉ BỔ SUNG những đơn file BE còn thiếu (so theo Order ID, kể cả
     bỏ đuôi -1/-2), giới hạn trong khoảng ngày của file BE. */
  let apiRows = [];
  let apiAllRows = []; /* mọi đơn Hoàn Tất của file API — dùng cho bảng đối soát module */
  let apiMeta = null;
  let dedup = 0;
  let outOfRange = 0;
  const dupList = [];
  if (url2s.length) {
    const stripSuffix = (id) => id.replace(/-\d+$/, '');
    const mainIds = new Set();
    const mainById = new Map(); /* để trả danh sách đơn trùng kèm số phía BE */
    for (const r of mainRows) {
      if (!r.id) continue;
      mainIds.add(r.id);
      mainIds.add(stripSuffix(r.id));
      if (!mainById.has(r.id)) mainById.set(r.id, r);
      const s = stripSuffix(r.id);
      if (!mainById.has(s)) mainById.set(s, r);
    }
    const minKey = mainRows.reduce((m, r) => (m && m < r.sortKey ? m : r.sortKey), '');
    const maxKey = mainRows.reduce((m, r) => (m > r.sortKey ? m : r.sortKey), '');

    const apiErrors = [];
    const apiGrids = await Promise.all(
      url2s.map((u, i) =>
        loadGrid(u, gid2s[i] || '0', 2, vetFile, moi)
          .then((grid) => ({ grid }))
          .catch((e) => ({ err: e }))
      )
    );
    for (let gi = 0; gi < apiGrids.length; gi++) {
      try {
        if (apiGrids[gi].err) throw apiGrids[gi].err;
        const p2 = parseOrders(apiGrids[gi].grid, { defaultSan: san2 });
        if (!apiMeta) apiMeta = p2.meta;
        apiAllRows = apiAllRows.concat(p2.rows.filter((r) => r.sc === 'ok'));

        for (const r of p2.rows) {
          if (minKey && (r.sortKey < minKey || r.sortKey > maxKey)) { outOfRange++; continue; }
          /* Đơn trùng Order ID với BE = đơn BÙ trả thiếu hàng cho khách:
             VẪN TÍNH doanh thu (không loại), chỉ ghi vào bảng đối soát. */
          if (r.id && (mainIds.has(r.id) || mainIds.has(stripSuffix(r.id)))) {
            dedup++;
            const m = mainById.get(r.id) || mainById.get(stripSuffix(r.id));
            if (dupList.length < 1000) {
              dupList.push({
                order_id: r.id,
                san: r.san,
                ngay: r.ngay,
                usd_api: r.doanh_thu_usd,
                order_id_be: m?.id || '',
                ngay_be: m?.ngay || '',
                usd_be: m?.doanh_thu_usd || 0,
                lech: r.doanh_thu_usd - (m?.doanh_thu_usd || 0),
              });
            }
          }
          apiRows.push(r);
        }
      } catch (e) {
        apiErrors.push(`file API ${gi + 1}: ${e.message}`);
      }
    }
    if (apiErrors.length) apiMeta = { ...(apiMeta || {}), error: apiErrors.join(' · ') };
  }

  /* Quy đổi VND cho đơn API (file sàn toàn USD: doanh thu, phí, giá vốn cột X):
     nhân với TỶ GIÁ TUẦN — đọc từ cột "Tỷ giá tuần" của file BE, theo ngày
     hoàn tất của đơn. Thiếu tỷ giá tuần mới rơi về tỷ giá suy từ doanh thu
     (Σ Thành tiền / Σ DThu thực nhận). */
  const twByDate = new Map();
  let twSum = 0;
  let twCnt = 0;
  const rateByDate = new Map();
  let sumTt = 0;
  let sumNet = 0;
  for (const r of mainRows) {
    if (r.sc !== 'ok') continue;
    if (r.ty_gia_tuan > 0) {
      if (!twByDate.has(r.sortKey)) twByDate.set(r.sortKey, r.ty_gia_tuan);
      twSum += r.ty_gia_tuan;
      twCnt += 1;
    }
    if (r.dthu_thuc <= 0 || r.thanh_tien <= 0) continue;
    const cur = rateByDate.get(r.sortKey) || { tt: 0, net: 0 };
    cur.tt += r.thanh_tien;
    cur.net += r.dthu_thuc;
    rateByDate.set(r.sortKey, cur);
    sumTt += r.thanh_tien;
    sumNet += r.dthu_thuc;
  }
  const overallTw = twCnt > 0 ? twSum / twCnt : 0;
  const overallRate = sumNet > 0 ? sumTt / sumNet : 0;

  /* Đối soát module: tổng SỐ GỐC của file API theo Ngày hoàn tất (cột Q) —
     tính TRƯỚC khi khử trùng, gộp theo ngày để trình duyệt lọc thời gian.
     Quy VND cùng công thức: nhân tỷ giá tuần. (Tính trước vòng quy đổi
     bên dưới vì các đơn bổ sung dùng chung object và sẽ bị đổi sang VND.) */
  const apiFileByDate = new Map();
  for (const r of apiAllRows) {
    const d0 = rateByDate.get(r.sortKey);
    const rate = twByDate.get(r.sortKey) || overallTw || (d0 && d0.net > 0 ? d0.tt / d0.net : overallRate);
    const a = apiFileByDate.get(r.sortKey) || { ngay: r.ngay, sortKey: r.sortKey, so_don: 0, doanh_thu_usd: 0, dthu_thuc: 0, thanh_tien: 0, gia_von: 0, loi_nhuan: 0 };
    a.so_don += 1;
    a.doanh_thu_usd += r.doanh_thu_usd;
    a.dthu_thuc += r.dthu_thuc;
    a.thanh_tien += r.dthu_thuc * rate;
    a.gia_von += r.gia_von * rate;
    a.loi_nhuan += (r.dthu_thuc - r.gia_von) * rate;
    apiFileByDate.set(r.sortKey, a);
  }
  const api_file = [...apiFileByDate.values()].sort((x, y) => (x.sortKey < y.sortKey ? -1 : 1));

  let apiNoCost = 0;
  for (const r of apiRows) {
    if (r.sc !== 'ok') continue;
    if (!r.gia_von) apiNoCost++; /* đơn Thủ công chưa điền giá vốn cột X */
    if (r.thanh_tien === 0) {
      const d = rateByDate.get(r.sortKey);
      const rate = twByDate.get(r.sortKey) || overallTw || (d && d.net > 0 ? d.tt / d.net : overallRate);
      r.thanh_tien = r.dthu_thuc * rate;
      r.gia_von = r.gia_von * rate;
      r.phi_san_vnd = r.phi_san * rate;
      r.loi_nhuan = r.thanh_tien - r.gia_von;
    }
  }

  /* Gắn BU cho dòng thiếu: học từ file BE theo sàn → map thủ công → tiền tố.
     nguon: module gốc của đơn — dh (Quản lý đơn hàng) / api (file API sàn). */
  const sanBu = new Map();
  for (const r of mainRows) if (r.bu && !sanBu.has(r.san)) sanBu.set(r.san, r.bu);
  let all = [...mainRows.map((r) => ({ ...r, nguon: 'dh' })), ...apiRows.map((r) => ({ ...r, nguon: 'api' }))].map((r) => ({
    ...r,
    bu: r.bu || sanBu.get(r.san) || SAN_BU_MAP[r.san] || (r.san.match(/^[A-Za-z]+/)?.[0] || r.san).toUpperCase(),
  }));

  /* Đánh dấu đơn CHƯA TÌM ĐƯỢC GIÁ VỐN (PKT10): đơn BE Hoàn Tất có doanh thu
     mà Giá Vốn = 0 — đếm song song với tổng để tính tỉ lệ đơn không CO / tổng. */
  all = all.map((r) => ({
    ...r,
    nc: r.nguon === 'dh' && r.sc === 'ok' && r.thanh_tien > 0 && !r.gia_von ? 1 : 0,
  }));

  return { all, api_file, dupList, mainMeta, apiMeta, dedup, outOfRange, apiNoCost, mainErrors, sanBu, vetFile, quyDoiVnd, ngoaiBangTyGia, donNgoNghi, usdNgoNghi, tyGiaMeta: { so_tuan: tg.soTuan, moi_nhat: tg.moiNhat, doc_tu_file: tg.tuFile } };
}

/* Bản GỌN để cất vào bộ nhớ đệm: đã gộp theo Ngày × Sàn × SPDV nên nhẹ hơn
   danh sách từng đơn vài chục lần, mà mọi bảng của trang đều chỉ cần bản này.
   Danh sách từng đơn (raw / nocost) vẫn phải đọc đủ nên không đi đường này. */
function goiGon(kq) {
  const dem = (loc) => kq.all.reduce((n, r) => n + (loc(r) ? 1 : 0), 0);
  return {
    detail: aggregate(kq.all),
    api_file: kq.api_file,
    dup_list: kq.dupList,
    san_bu: [...kq.sanBu.entries()],
    meta: {
      ...kq.mainMeta,
      rows_used: dem((r) => r.sc === 'ok'),
      don_fail: dem((r) => r.sc === 'fail'),
      don_huy: dem((r) => r.sc === 'huy'),
      main_used: dem((r) => r.nguon === 'dh' && r.sc === 'ok'),
      api_used: dem((r) => r.nguon === 'api' && r.sc === 'ok'),
      api_no_cost: kq.apiNoCost,
      api_error: kq.apiMeta?.error || null,
      main_error: kq.mainErrors.length ? kq.mainErrors.join(' · ') : null,
      dedup_removed: kq.dedup,
      api_out_of_range: kq.outOfRange,
      /* Tuổi bản nhớ của file GIÀ NHẤT trong lượt đọc này. Google xuất hụt
         thì lib/boNho.js trả bản cũ tới 6 tiếng — không ghi ra đây thì số cũ
         trông y hệt số mới. */
      nguon_cu_giay: kq.vetFile?.length ? Math.max(...kq.vetFile.map((v) => v.tuoi_giay || 0)) : 0,
      nguon_loi: kq.vetFile?.map((v) => v.loi).filter(Boolean).join(' · ') || null,
      /* Số VND là quy đổi từ USD bằng bảng tỷ giá tuần chứ không đọc thẳng
         từ file — nói ra để đối chiếu lệch với sổ kế toán còn biết đường tra. */
      quy_doi_vnd: kq.quyDoiVnd || 0,
      ty_gia_cap_nhat: kq.quyDoiVnd ? TY_GIA_CAP_NHAT : null,
      ty_gia: kq.tyGiaMeta || null,
      ngoai_bang_ty_gia: kq.ngoaiBangTyGia || 0,
      /* Đơn bị loại vì ô tiền lẫn đơn vị — xem khối chặn trong docLive. Trả ra
         để bot và trang nêu tên đơn chứ không bỏ âm thầm. */
      don_ngo_nghi: kq.donNgoNghi || [],
      usd_ngo_nghi: kq.usdNgoNghi || 0,
    },
  };
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  /* Nguồn chính có thể gồm NHIỀU file cùng form (mỗi tháng một file):
     truyền lặp ?url=...&gid=...&url=...&gid=... — file đầu là file chủ đạo. */
  const urls = searchParams.getAll('url');
  const gids = searchParams.getAll('gid');
  /* Đường đọc DỰ PHÒNG của từng file nguồn chính, ghép theo thứ tự với url.
     Rỗng nghĩa là file đó chỉ có một đường. */
  const urlbs = searchParams.getAll('urlb');
  /* File API sàn cũng có thể nhiều file theo tháng: lặp url2/gid2 */
  const url2s = searchParams.getAll('url2');
  const gid2s = searchParams.getAll('gid2');
  const san2 = searchParams.get('san2') || ''; // sàn mặc định cho file API nếu thiếu cột Sàn
  /* nocost=1 (PKT10): chỉ giữ đơn Hoàn Tất CHƯA TÌM ĐƯỢC GIÁ VỐN (có doanh thu, giá vốn = 0) */
  const nocost = searchParams.get('nocost') === '1';
  const raw = searchParams.get('raw') === '1';
  /* moi=1: bỏ qua bản đang nhớ, đọc lại Google cho bằng được. Trình duyệt
     dùng tham số này để lấy số mới sau khi đã hiện bản cũ. */
  const moi = searchParams.get('moi') === '1';
  /* hist=1: nối thêm các tháng đã chốt từ datalake tĩnh. Khai báo SỚM vì
     nhánh raw/nocost ở dưới cũng cần — PKT10 lấy danh sách đơn chưa có giá
     vốn từ datalake khi tháng đó không đọc live. */
  const useHist = searchParams.get('hist') === '1';
  /* Không có file live vẫn chạy được nếu bật hist: tháng đã chốt nằm trong
     datalake, tháng đang chạy có bản chụp định kỳ. /api/vi đã làm vậy từ
     trước cho PKT6. */
  if (!urls.length && searchParams.get('hist') !== '1') {
    return Response.json({ error: 'Thiếu url' }, { status: 400 });
  }

  const thamSo = { urls, gids, urlbs, url2s, gid2s, san2, moi };
  const khoa = `cpv|${PHIEN_BAN_TINH}|${urls.join(',')}|${gids.join(',')}|${urlbs.join(',')}|${url2s.join(',')}|${gid2s.join(',')}|${san2}`;

  let goi = null;
  let noCostList = null;
  let boNho = null;

  if (raw || nocost) {
    /* PKT10 và PKT15 cần dữ liệu TỪNG ĐƠN nên phải đọc đủ, không dùng bản gộp.
       Từng file CSV vẫn có bộ nhớ riêng nên thường cũng không phải tải lại. */
    let kq;
    try {
      kq = await docLive(thamSo);
    } catch (e) {
      return Response.json({ error: e.message }, { status: 502 });
    }
    /* raw = danh sách TỪNG ĐƠN, chỉ có từ file live. Không khai file nào thì
       phải NÓI RA, đừng trả mảng rỗng: PKT15 tra mã đơn sẽ kết luận "đơn không
       có trên BE" trong khi thật ra là không đọc được nguồn — im lặng kiểu đó
       còn tệ hơn báo lỗi. /api/timdon bắt lỗi theo từng nguồn nên tab Đơn tạo
       mới vẫn tra được. Datalake không giúp được ở đây: ảnh chụp chỉ lưu dòng
       đã GỘP theo ngày × sàn × SPDV, không có mã đơn. */
    if (raw && !urls.length) {
      return Response.json(
        {
          error:
            'Không có nguồn live cho tháng đang chạy nên không tra được theo mã đơn. ' +
            'Cần link XUẤT BẢN của file BE tháng này đọc được qua Vercel — xem ghi chú ở lib/reports.js (CPV_SHEET_URL).',
        },
        { status: 503 }
      );
    }
    if (raw) {
      const teamF = searchParams.get('team') || '';
      const sanF = searchParams.get('san') || '';
      let raws = kq.all;
      if (sanF) raws = raws.filter((r) => r.san === sanF);
      if (teamF) raws = raws.filter((r) => teamOf(r.bu) === teamF);
      return Response.json({
        raw: raws.slice(0, 60000).map((r) => ({
          ngay: r.ngay,
          sortKey: r.sortKey,
          id: r.id,
          san: r.san,
          bu: r.bu,
          spdv: r.spdv,
          nguon: r.nguon,
          sc: r.sc,
          doanh_thu_usd: r.doanh_thu_usd,
          thanh_tien: r.thanh_tien,
          gia_von: r.gia_von,
          loi_nhuan: r.loi_nhuan,
        })),
        meta: { tong: raws.length, gioi_han: 60000 },
      });
    }
    /* Trần 20.000 chứ không 3.000. Đo 21/10 khi chốt lại T4–T9 vào datalake:
       riêng tháng 6 đã 3.390 đơn chưa bóc được giá vốn (17,4% số đơn, treo
       637.568.846 đ), cộng cả T4–T10 là khoảng 6.100 — trần 3.000 cắt mất
       hơn một nửa mà PKT10 dựng KPI từ chính danh sách này, tức số trên
       trang sẽ nhỏ hơn thực tế và không có gì báo. Chỉ PKT10 phải tải danh
       sách này (nhánh nocost), các trang khác không. */
    noCostList = kq.all
      .filter((r) => r.nc)
      .slice(0, 20000)
      .map((r) => ({
        order_id: r.id,
        san: r.san,
        bu: r.bu,
        spdv: r.spdv,
        ngay: r.ngay,
        sortKey: r.sortKey,
        doanh_thu_usd: r.doanh_thu_usd,
        thanh_tien: r.thanh_tien,
      }));
    /* Nối danh sách đơn chưa có giá vốn từ datalake cho những tháng KHÔNG đọc
       live. Không có đoạn này thì PKT10 trắng trang kể từ lúc bỏ nguồn live —
       mà tháng đang chạy thì Google không cho Vercel đọc, nên bản chụp định kỳ
       (scripts/chup-be.mjs) là nguồn duy nhất. */
    if (useHist) {
      const thangLiveNc = new Set(kq.all.filter((r) => r.nguon === 'dh').map((r) => r.sortKey.slice(0, 6)));
      const thuNc = HIST.flatMap((h) => h.no_cost_list || []).filter(
        (r) => !thangLiveNc.has(String(r.sortKey || '').slice(0, 6))
      );
      noCostList = thuNc
        .concat(noCostList)
        .sort((x, y) => (x.sortKey < y.sortKey ? -1 : x.sortKey > y.sortKey ? 1 : 0))
        .slice(0, 20000);
    }
    goi = goiGon(kq);
  } else {
    let kq;
    try {
      kq = await nhoDoc(khoa, async () => goiGon(await docLive(thamSo)), { moi });
    } catch (e) {
      return Response.json({ error: e.message }, { status: 502 });
    }
    goi = kq.val;
    if (kq.tuoi > 0) {
      boNho = { tuoi_giay: Math.round(kq.tuoi / 1000), dang_lam_moi: !!kq.dangLamMoi };
      if (kq.loi) boNho.loi_doc_moi = kq.loi;
    }
  }

  let detail = goi.detail;
  let histOk = 0;
  let histFail = 0;
  let histHuy = 0;
  /* ===== MỘT THÁNG CHỈ ĐƯỢC LẤY TỪ MỘT NGUỒN =====
     Tháng nào FILE ĐƠN HÀNG đọc live được thì bỏ bản datalake của tháng đó;
     ngược lại thì lấy datalake và bỏ dòng live của tháng đó.

     Vì sao cần: ngày 06/10, sau khi chốt BE T9 vào lib/data/cpv-2026-09.json
     mà CPV_SHEET_URL vẫn trỏ vào chính file BE T9, tháng 9 bị đếm HAI LẦN —
     28.050.688.989 đ thay vì 18.801.126.597 đ. /api/vi có chốt này từ trước,
     /api/cpv thì không.

     CHỈ TÍNH THEO DÒNG nguon 'dh' (file đơn hàng), KHÔNG tính file API sàn.
     Bản đầu của tôi gộp cả hai và tạo ra một lỗ tệ hơn cái nó vá: file BE
     live đọc hụt → mainRows rỗng → minKey rỗng → đoạn lọc theo khoảng ngày
     ở docLive không chặn gì, nên MỌI dòng file API sàn được giữ; chốt thấy
     tháng đó "đã có live" rồi xoá cả tháng trong datalake, tháng 9 tụt từ
     21.823 đơn còn 228 đơn của riêng file API.

     Và tháng lấy từ datalake thì bỏ luôn dòng API sàn của tháng đó: ảnh chụp
     chốt sổ đã gộp sẵn phần API (cpv-2026-09.json = 21.595 đơn BE + 228 đơn
     API), giữ lại là cộng phần API hai lần. */
  const thangMain = new Set(
    goi.detail.filter((r) => (r.nguon || 'dh') === 'dh').map((r) => r.sortKey.slice(0, 6))
  );
  if (useHist) {
    const truocLoc = detail.length;
    detail = detail.filter((r) => (r.nguon || 'dh') === 'dh' || thangMain.has(r.sortKey.slice(0, 6)));
    goi.meta = { ...(goi.meta || {}), api_bo_vi_co_datalake: truocLoc - detail.length };
    /* Snapshot không lưu BU (file gốc ẩn cột) — gán lại bằng map Sàn→BU
       học từ tháng đang live, cùng chuỗi dự phòng như dòng thường. */
    const sanBu = new Map(goi.san_bu || []);
    const histRows = HIST.flatMap((h) => h.detail)
      .filter((r) => !thangMain.has(r.sortKey.slice(0, 6)))
      .map((r) => ({
        ...r,
        bu: r.bu || sanBu.get(r.san) || SAN_BU_MAP[r.san] || (r.san.match(/^[A-Za-z]+/)?.[0] || r.san).toUpperCase(),
      }));
    if (histRows.length) {
      detail = histRows
        .concat(detail)
        .sort((x, y) => (x.sortKey < y.sortKey ? -1 : x.sortKey > y.sortKey ? 1 : x.san.localeCompare(y.san)));
    }
    for (const h of HIST) {
      if (thangMain.has(h.detail?.[0]?.sortKey?.slice(0, 6) || '')) continue;
      histOk += h.counts?.ok || 0;
      histFail += h.counts?.fail || 0;
      histHuy += h.counts?.huy || 0;
    }
  }
  /* Không đọc được tháng đang chạy VÀ cũng không có tháng nào trong datalake
     thì mới thật sự không có gì để hiện — lúc đó mới báo lỗi. Còn nếu có
     datalake thì trả số lịch sử kèm main_error, trang hiện cảnh báo vàng
     nhưng vẫn xem được các tháng đã chốt. */
  if (!detail.length) {
    const loi = goi.meta?.main_error || 'Không đọc được dữ liệu đơn hàng';
    return Response.json({ error: loi }, { status: 502 });
  }

  const dates = detail.map((x) => x.ngay);

  /* Đối soát các tháng đã chốt: api_file + danh sách trùng lấy từ datalake */
  const ngoaiLive = (r) => {
    /* sortKey dạng YYYYMMDD; hụt thì dựng lại từ ngay dd/mm/yyyy. */
    const d = String(r?.ngay || '');
    const thang = String(r?.sortKey || '').slice(0, 6) || (d.length >= 10 ? `${d.slice(6, 10)}${d.slice(3, 5)}` : '');
    return !thang || !thangMain.has(thang);
  };
  const apiFileOut = useHist
    ? HIST.flatMap((h) => h.api_file || []).filter(ngoaiLive).concat(goi.api_file)
    : goi.api_file;
  const dupOut = useHist
    ? HIST.flatMap((h) => h.dup_list || []).filter(ngoaiLive).concat(goi.dup_list)
    : goi.dup_list;

  return Response.json({
    detail,
    api_file: apiFileOut,
    dup_list: dupOut,
    no_cost_list: noCostList || undefined,
    meta: {
      ...goi.meta,
      rows_used: goi.meta.rows_used + histOk,
      don_fail: goi.meta.don_fail + histFail,
      don_huy: goi.meta.don_huy + histHuy,
      main_used: goi.meta.main_used + histOk,
      main_files: urls.length,
      bo_nho: boNho,
      from: dates[0] || '',
      to: dates[dates.length - 1] || '',
    },
  });
}
