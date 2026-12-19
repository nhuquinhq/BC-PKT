/* ============================================================
   BÓC BÁO CÁO GIAO DỊCH SÀN (LSGD) — nguồn cho bot "CPV theo LSGD".

   Nguồn này KHÁC HẲN bảng đơn hàng: nó đã gộp sẵn thành MA TRẬN
   chỉ tiêu × ngày, không phải danh sách từng đơn. Soi ngày 10/12:

     dòng 4 là tiêu đề:
       [1] Nhóm · [2] Mã trạng thái · [3] Trạng thái/Tài khoản ·
       [4] KPI · [5] Total · [6] TB/ngày · [7..37] 01/12 … 31/12
     cột 0 chứa tên MỤC (A/B/C/D), các dòng còn lại là chỉ tiêu.

     A. SỐ ĐƠN THEO NHÓM MẸ      TỔNG ĐƠN · REV · DISPUTE · ERROR ·
                                 CHƯA MAP · KIỂM TRA
     B. DOANH THU THEO NHÓM MẸ   khối USD rồi khối VND, kèm ARPU
     C. DT (USD) THEO TÀI KHOẢN  25 sàn, nhóm REV
     D. SỐ ĐƠN THEO TÀI KHOẢN    nhóm REV

   KHÔNG BÁM SỐ DÒNG. Google chèn/xoá dòng là lệch hết, mà lệch dòng
   ở ma trận thì không có đẳng thức nào vỡ ra để biết — khớp theo TÊN
   MỤC + TÊN NHÓM + KPI.

   Vì sao KHÔNG so cùng kỳ tháng trước: tab này chỉ có các cột của
   THÁNG ĐANG CHẠY (01/12…31/12), không có dữ liệu tháng trước. Bot
   so với TB/ngày của chính tháng — là con số file tự tính.
   ============================================================ */

export const chuan = (s) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();

export function viNum(raw) {
  let s = String(raw ?? '').trim().replace(/\s/g, '').replace(/%$/, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

/* Dòng tiêu đề = dòng có ô 'Nhóm' và ô 'Total' (hoặc 'TỔNG'). */
export function timTieuDe(grid) {
  for (let i = 0; i < Math.min(grid.length, 25); i++) {
    const h = (grid[i] || []).map(chuan);
    if (h.includes('nhom') && (h.includes('total') || h.includes('tong'))) return i;
  }
  return -1;
}

/* Nhóm đơn KHÔNG ghi nhận doanh thu. Tên trong file đang chuyển từ
   DISPUTE sang CANCEL nên nhận cả hai; thêm tên mới thì bỏ vào đây. */
const NHOM_HUY = ['dispute', 'cancel'];

export function parseLsgd(grid, { ngay } = {}) {
  const headIdx = timTieuDe(grid);
  if (headIdx < 0) throw new Error('Không tìm thấy dòng tiêu đề báo cáo LSGD (cần ô "Nhóm" và "Total").');
  const cols = (grid[headIdx] || []).map((c) => String(c ?? '').trim());
  const iTotal = cols.findIndex((c) => /^(total|tổng)$/i.test(c));
  const iTb = cols.findIndex((c) => chuan(c).startsWith('tb/ngay'));
  /* Cột của ngày cần lấy. Tiêu đề cột là 'dd/mm' còn bên gọi thường có ngày
     đầy đủ 'dd/mm/yyyy' — cắt về 'dd/mm' trước khi so, không thì không bao
     giờ khớp và tin mất sạch phần "hôm nay" mà chỉ hiện cảnh báo nhẹ.
     Đã dính đúng lỗi này ở lượt dựng tin mẫu đầu tiên. Nhận cả 'd/m'. */
  const ngayNgan = String(ngay ?? '').slice(0, 5);
  const iNgay = ngayNgan
    ? cols.findIndex((c) => {
        const m = c.match(/^(\d{1,2})\/(\d{1,2})$/);
        if (!m) return false;
        return `${m[1].padStart(2, '0')}/${m[2].padStart(2, '0')}` === ngayNgan;
      })
    : -1;

  /* Đi từng dòng, nhớ MỤC đang ở (ô cột 0) để biết dòng thuộc A/B/C/D. */
  const oDong = (r, i) => (i >= 0 && i < r.length ? String(r[i] ?? '').trim() : '');
  const muc = [];
  for (let k = headIdx + 1; k < grid.length; k++) {
    const r = grid[k] || [];
    const ten = oDong(r, 0);
    if (ten) {
      muc.push({ ten, chuan: chuan(ten), dong: [] });
      continue;
    }
    if (!muc.length) continue;
    const nhom = oDong(r, 1);
    const kpi = oDong(r, 4);
    const tt = oDong(r, 3) || oDong(r, 2);
    if (!nhom && !kpi && !tt) continue;
    muc[muc.length - 1].dong.push({
      nhom,
      nhomChuan: chuan(nhom),
      /* Cột 2 từ 15/12 là "Mã trạng thái / Team": mục nhóm mẹ ghi tên team
         (HQS100…) hoặc "Cả nhóm" cho dòng tổng; mục chi tiết vẫn ghi mã
         trạng thái con như cũ. */
      team: oDong(r, 2),
      kpi,
      kpiChuan: chuan(kpi),
      trang_thai: tt,
      total: viNum(oDong(r, iTotal)),
      tb_ngay: viNum(oDong(r, iTb)),
      ngay: iNgay >= 0 ? viNum(oDong(r, iNgay)) : null,
      total_tho: oDong(r, iTotal),
    });
  }

  /* Lấy một dòng trong mục theo tên nhóm, lọc thêm theo KPI nếu cần —
     mục B có HAI khối cùng tên nhóm (USD và VND) nên bắt buộc lọc KPI. */
  /* Dòng tổng của một nhóm là dòng ghi "Cả nhóm" ở cột team; file cũ chưa
     có cột đó thì ô rỗng, cũng tính là dòng tổng. Phải lọc TƯỜNG MINH chứ
     đừng lấy dòng đầu tiên: hôm nào team được xếp lên trước là số tổng
     lặng lẽ biến thành số của một team. */
  const laCaNhom = (d) => {
    const t = chuan(d.team || '');
    return !t || t === 'ca nhom' || t.startsWith('tong');
  };

  const lay = (m, nhom, loc) => {
    if (!m) return null;
    /* Nhận NHIỀU tên cho cùng một nhóm. Cần vì nhóm "DISPUTE" đang được
       đổi tên thành "CANCEL": khớp cứng một tên thì đúng hôm file đổi là
       bot trả về 0 đơn mà KHÔNG báo gì — dòng KIỂM TRA của file vẫn bằng
       0 (file tự cộng nhóm của chính nó) nên không có chốt nào bắt được.
       Số 0 lặng lẽ là thứ tệ nhất trong cả cái báo cáo này. */
    const ten = (Array.isArray(nhom) ? nhom : [nhom]).map(chuan);
    const tatCa = m.dong.filter((d) => ten.includes(d.nhomChuan));
    const ds = tatCa.filter(laCaNhom).length ? tatCa.filter(laCaNhom) : tatCa;
    if (!ds.length) return null;
    if (!loc) return ds[0];
    return ds.find(loc) || null;
  };

  /* Tìm mục theo TÊN, không theo chữ cái đầu. Ngày 15/12 chị Quinh đảo chỗ
     hai mục đầu (doanh thu lên trước, số đơn xuống sau); khớp theo chữ cái
     là lập tức đọc tiền thành đơn và đơn thành tiền — mà VẪN RA SỐ nên nhìn
     qua không biết sai. Hai chốt Σ bắt được, nhưng đúng ra là đừng bao giờ
     phụ thuộc vào thứ tự mục.

     Mỗi mục phải khớp ĐỦ các mảnh tên, vì trong file có nhiều mục gần
     giống nhau: 'theo nhóm mẹ' phân biệt với 'theo tài khoản', còn 'nhóm
     rev' phân biệt với 'nhóm cancel' và với mấy mục tổng toàn kỳ. */
  const timTheoTen = (...manh) => muc.find((m) => manh.every((x) => m.chuan.includes(x)));
  const A = timTheoTen('so don', 'theo nhom me');
  const B = timTheoTen('doanh thu', 'theo nhom me');
  const C = timTheoTen('doanh thu', 'theo tai khoan', 'nhom rev');
  const D = timTheoTen('so don', 'theo tai khoan', 'nhom rev');

  /* Thiếu mục nào thì KÊU TO ngay, đừng dựng tin bằng mục rỗng: số 0 đi ra
     trông y như một ngày ế hàng. */
  const thieu = [
    [A, 'SỐ ĐƠN THEO NHÓM MẸ'],
    [B, 'DOANH THU THEO NHÓM MẸ'],
    [C, 'DOANH THU THEO TÀI KHOẢN — NHÓM REV'],
    [D, 'SỐ ĐƠN THEO TÀI KHOẢN — NHÓM REV'],
  ].filter(([m]) => !m).map(([, ten]) => ten);
  if (thieu.length) {
    throw new Error(
      `Không tìm thấy mục trong báo cáo LSGD: ${thieu.join(' · ')}. ` +
        `File đang có các mục: ${muc.map((m) => m.ten.slice(0, 40)).join(' | ') || '(không có mục nào)'}`
    );
  }

  const coUsd = (d) => d.kpiChuan.includes('usd') || !d.kpiChuan.includes('vnd');
  const coVnd = (d) => d.kpiChuan.includes('vnd');

  const don = {
    tong: lay(A, 'tổng đơn'),
    rev: lay(A, 'rev'),
    dispute: lay(A, NHOM_HUY),
    error: lay(A, 'error'),
    chua_map: lay(A, 'chưa map'),
    kiem_tra: lay(A, 'kiểm tra'),
  };
  /* Khối USD và VND của mục B phân biệt bằng KPI; hụt thì lùi về thứ tự
     xuất hiện (USD trước, VND sau) và kiểm lại bằng ĐỘ LỚN — VND gấp
     khoảng 25.000 lần USD, lẫn hai khối là thấy ngay. */
  const bNhom = (nhom) => {
    const ten = (Array.isArray(nhom) ? nhom : [nhom]).map(chuan);
    const tatCa = B ? B.dong.filter((d) => ten.includes(d.nhomChuan)) : [];
    const ds = tatCa.filter(laCaNhom).length ? tatCa.filter(laCaNhom) : tatCa;
    let usd = ds.find((d) => d.kpiChuan.includes('usd'));
    let vnd = ds.find(coVnd);
    if (!usd || !vnd) {
      usd = usd || ds[0] || null;
      vnd = vnd || ds[1] || null;
    }
    return { usd, vnd };
  };
  const tien = {
    rev: bNhom('rev'),
    dispute: bNhom(NHOM_HUY),
    error: bNhom('error'),
    arpu: bNhom('arpu'),
  };

  /* Danh sách theo TEAM trong một mục nhóm mẹ. */
  const theoTeam = (m, nhom, locKpi) => {
    const ten = (Array.isArray(nhom) ? nhom : [nhom]).map(chuan);
    return (m ? m.dong : [])
      .filter((d) => ten.includes(d.nhomChuan) && !laCaNhom(d) && (!locKpi || locKpi(d)))
      .map((d) => ({ team: d.team, total: d.total, tb_ngay: d.tb_ngay, ngay: d.ngay }));
  };

  /* Mục C và D có dòng tiêu đề con ('Tài khoản') — bỏ nó ra. */
  const danhSach = (m) =>
    (m ? m.dong : [])
      .filter((d) => d.nhomChuan && d.nhomChuan !== 'tai khoan')
      .map((d) => ({ san: d.nhom, total: d.total, tb_ngay: d.tb_ngay, ngay: d.ngay }));

  return {
    headIdx,
    ngay_cot: iNgay >= 0 ? cols[iNgay] : null,
    co_cot_ngay: iNgay >= 0,
    /* Số ngày đã có số = Total / TB/ngày của dòng TỔNG ĐƠN. File tự tính
       TB/ngày nên đây là cách rẻ nhất để biết tháng đã chạy mấy ngày. */
    so_ngay: don.tong && don.tong.tb_ngay > 0 ? Math.round(don.tong.total / don.tong.tb_ngay) : 0,
    don,
    tien,
    san_tien: danhSach(C),
    san_don: danhSach(D),
    /* Theo team (có từ 15/12). Bỏ dòng "Cả nhóm" vì đó là tổng, không
       phải một team. */
    /* File có cột Team hay không — để bộ dựng tin phân biệt "file chưa có
       cột team" với "có cột mà lúc bắn không đọc ra dòng nào". */
    co_cot_team: cols.some((c) => chuan(c).includes('team')),
    team_tien: theoTeam(B, 'rev', coUsd),
    /* ARPU lấy THẲNG dòng ARPU của file, không tự chia tiền cho đơn: file
       tự tính thì tin và file luôn nói cùng một con số. Lệch nhau mới là
       chuyện phải soi, nên bộ dựng tin có đối chiếu lại. */
    team_arpu: theoTeam(B, 'arpu', coUsd),
    team_don: theoTeam(A, 'rev'),
    team_cancel_don: theoTeam(A, NHOM_HUY),
    team_error_don: theoTeam(A, 'error'),
    ten_muc: muc.map((m) => m.ten),
  };
}
