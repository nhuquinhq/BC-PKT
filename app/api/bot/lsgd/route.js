/* ============================================================
   BOT bắn "CPV theo LSGD" vào TOPIC Telegram t.me/c/3918036673/1016.

   Bốn mốc giờ VN: 12:30 · 18:30 · 23:30 bắn số TRONG NGÀY đang chạy,
   còn 6:30 SÁNG bắn TỔNG KẾT NGÀY HÔM TRƯỚC (bỏ dòng "mới tới"). Để tới 6h vì
   số của một ngày còn chạy sau nửa đêm — đơn huỷ và hoàn tiền về dần.
   Ba khung đầu trùng khung bot CPV theo BE nên hai con bắn cùng lúc;
   riêng 0h chỉ con này bắn. Mỗi khung một lần, cửa sổ rộng nguyên giờ,
   khóa chống bắn trùng đặt ở Upstash KV.

   ĐỒNG HỒ (sau 16/12, khi bot CPV theo BE đã tắt):
   - Vercel Cron gọi THẲNG route này, 6:00 sáng và 23:30 giờ VN
     (vercel.json: 0 23 * * * và 30 16 * * * giờ UTC).
   - Đồng hồ ngoài repo gõ mỗi giờ phút 52 nhưng chỉ biết địa chỉ
     /api/bot/cpv; route đó vẫn kéo route này ở nhánh ?auto=1 nên nhịp :52
     vẫn tới. Chuyển được đồng hồ ngoài sang gọi thẳng /api/bot/lsgd?auto=1
     thì bỏ được chuyến kéo đó.
   - Khung 6h (tổng kết ngày) có Vercel Cron riêng vì đây là tin quan
     trọng nhất: cửa sổ rộng nguyên giờ nên gói Hobby nổ đâu trong giờ
     cũng trúng. Khung 12h nhường lại chỗ, trông vào nhịp :52.
   Lịch GitHub trong .github/workflows/bot-lsgd.yml chỉ còn là lớp đỡ:
   GitHub bỏ gần hết chuyến — 7 ngày đầu tháng 12 đặt 672 chuyến, thực
   nhận 18, nên đêm 10/12 khung 0h không nổ. ĐỪNG tin một mình nó.

   KHÓA KV ĐỂ RIÊNG (pkt:lsgd:...) chứ không dùng chung với bot CPV theo
   BE: dùng chung thì con nào bắn trước là con kia bị coi như đã bắn và
   im luôn cả ngày.

   Nguồn là bảng ĐÃ GỘP SẴN theo nhóm × ngày, không có từng đơn, doanh
   thu SAU phí sàn & phí rút — không so được với GMV của bot kia.

   Tham số:
   - ?auto=1      chế độ lịch: chỉ bắn trong khung, mỗi khung một lần
   - ?chot=1      bắn CHỐT NGÀY HÔM TRƯỚC (khung 0h tự bật)
   - ?tay=1       bắn ngay, bỏ qua khung giờ (dùng khi gọi tay)
   - ?preview=1   dựng tin nhưng KHÔNG gửi, trả về để xem
   - ?trangthai=1 tra hôm nay khung nào đã bắn, không gửi gì

   Env trên Vercel: TELEGRAM_BOT_TOKEN (bắt buộc), CRON_SECRET (tuỳ chọn).
   Chỗ nhận lấy từ BOT_LSGD_SHEET; đổi nhóm/topic thì đặt
   TELEGRAM_CHAT_ID_LSGD / TELEGRAM_THREAD_LSGD để đè.
   ============================================================ */

import { BOT_LSGD_SHEET } from '@/lib/reports';
import { GET as docLuoi } from '@/app/api/sheet/route';
import { dungTin, dungBieuDo, linkAnh } from '@/lib/tinLsgd.mjs';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/* Giờ VN (UTC+7) */
function vnNow() {
  const d = new Date(Date.now() + 7 * 3600 * 1000);
  return {
    ngay: `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`,
    gio: `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`,
  };
}

/* Bốn khung. 12h · 18h · 23h30 bắn số TRONG NGÀY đang chạy; 6h sáng bắn
   TỔNG KẾT NGÀY HÔM TRƯỚC — ngày đã xong hẳn nên bỏ dòng "mới tới HH:MM". */
/* KHÔNG đọc trong NỬA ĐẦU mỗi giờ: chị Quinh chốt các mốc 12:30 · 18:30
   · 23:30 và 6:30 sáng (26/12). Nguồn CPV bơm số MỖI GIỜ MỘT LẦN
   vào đầu giờ, và bản dở dang sống khá lâu: ngày 15/12 lúc 13:05 file còn
   cụt (tròn 10.000 đơn, 9 ngày), tới 13:16 mới đủ. Đọc trúng lúc đó là
   bắn ra số thiếu — đã dính ba lần: 15/12, 19/12 (mất khối team) và 25/12
   (tin tổng kết chỉ có 17 ngày).

   Chặn ở phía bot chứ không ở đồng hồ, vì hai đồng hồ chắc nhất lại là
   hai cái không chọn được phút: Vercel Cron gói Hobby nổ bừa trong giờ,
   còn đồng hồ ngoài repo thì không nằm trong tay mình. Cửa sổ kéo từ
   phút 30 tới hết giờ, nên nhịp nào trong nửa sau cũng bắn được — đồng
   hồ ngoài gõ :52, lịch GitHub gõ :31 :41 :51. */
const PHUT_SOM = 30;

/* Bốn khung giờ VN. 12h · 18h · 23h30 bắn số TRONG NGÀY đang chạy; 6h
   sáng bắn TỔNG KẾT NGÀY HÔM TRƯỚC — ngày đã xong hẳn nên bỏ dòng "mới
   tới HH:MM". Để tới 6h chứ không phải 0h vì số của một ngày còn chạy
   sau nửa đêm: đo ngày 14/12 thấy tỉ lệ đơn huỷ của một ngày tăng từ
   7,7% sau một ngày lên 16–17% sau ba ngày. */
const KHUNG = [
  { key: '06h', a: 6 * 60 + PHUT_SOM, b: 6 * 60 + 59, chot: true },
  { key: '12h', a: 12 * 60 + PHUT_SOM, b: 12 * 60 + 59 },
  { key: '18h', a: 18 * 60 + PHUT_SOM, b: 18 * 60 + 59 },
  { key: '23h30', a: 23 * 60 + PHUT_SOM, b: 23 * 60 + 59 },
];

/* Lùi một ngày theo lịch VN. Tự trừ 1 vào chuỗi dd/mm/yyyy là sai ở mùng
   1, nên tính bằng mốc thời gian. */
function ngayHomTruoc(ngay) {
  const [d, m, y] = ngay.split('/').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d) - 86400000);
  return `${String(t.getUTCDate()).padStart(2, '0')}/${String(t.getUTCMonth() + 1).padStart(2, '0')}/${t.getUTCFullYear()}`;
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const preview = searchParams.get('preview') === '1';
  const now = vnNow();

  const secret = process.env.CRON_SECRET;
  if (secret && !preview) {
    const auth = request.headers.get('authorization') || '';
    if (auth !== `Bearer ${secret}` && searchParams.get('key') !== secret) {
      return Response.json({ error: 'Sai khoá' }, { status: 401 });
    }
  }

  const kvU = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
  const kvT = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
  const kv = async (lenh) => {
    if (!kvU || !kvT) return null;
    const r = await fetch(kvU, {
      method: 'POST',
      headers: { Authorization: `Bearer ${kvT}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(lenh),
      cache: 'no-store',
    });
    return (await r.json()).result;
  };
  /* Ghi vết từng chuyến gọi để ?trangthai=1 nói được bot đã làm gì: không
     ai gọi · ngoài khung · đọc nguồn lỗi · Telegram từ chối · đã gửi. */
  const ghiVet = async (txt) => {
    try {
      await kv(['SET', `pkt:lsgd:${now.ngay}:vet:${now.gio.slice(0, 2)}`, `${now.gio} · ${txt}`, 'EX', 172800]);
    } catch { /* mất dấu vết thì thôi, không được chặn việc gửi */ }
  };

  if (searchParams.get('trangthai') === '1') {
    if (!kvU || !kvT) return Response.json({ error: 'Chưa nối KV nên không tra được' }, { status: 500 });
    const ngayTra = searchParams.get('date') || now.ngay;
    const da = {};
    for (const k of KHUNG) {
      try {
        da[k.key] = (await kv(['GET', `pkt:lsgd:${ngayTra}:${k.key}`])) ? 'đã bắn' : 'chưa bắn';
      } catch (e) {
        da[k.key] = `lỗi đọc KV: ${e.message}`;
      }
    }
    let vet = 'không đọc được';
    try {
      const keys = Array.from({ length: 24 }, (_, h) => `pkt:lsgd:${ngayTra}:vet:${String(h).padStart(2, '0')}`);
      vet = ((await kv(['MGET', ...keys])) || []).filter(Boolean);
      if (!vet.length) vet = 'chưa có chuyến gọi nào được ghi nhận';
    } catch (e) {
      vet = `lỗi đọc KV: ${e.message}`;
    }
    return Response.json({ ngay: ngayTra, gio_hien_tai: now.gio, khung: da, dien_bien: vet });
  }

  /* Khóa khung giờ: giành bằng khóa TẠM 10 phút, chốt cả ngày chỉ sau khi
     GỬI XONG — server chết giữa chừng thì khóa tạm hết hạn, chuyến ping
     sau tự bắn lại, không mất khung. */
  let khoa = null;
  /* Ngày được báo cáo: mặc định là hôm nay; khung 0h thì là hôm qua.
     ?chot=1 ép chế độ chốt ngày khi gọi tay. */
  let ngayBC = now.ngay;
  let chotNgay = searchParams.get('chot') === '1';
  if (searchParams.get('auto') === '1') {
    const phut = Number(now.gio.slice(0, 2)) * 60 + Number(now.gio.slice(3, 5));
    const slot = KHUNG.find((s) => phut >= s.a && phut <= s.b);
    if (!slot) {
      await ghiVet('có gọi nhưng ngoài khung giờ bắn');
      return Response.json({ sent: false, skip: `ngoài khung giờ bắn (hiện ${now.gio} VN)` });
    }
    if (kvU && kvT) {
      try {
        const giu = await kv(['SET', `pkt:lsgd:${now.ngay}:${slot.key}`, '1', 'NX', 'EX', 600]);
        if (giu === null) {
          await ghiVet(`khung ${slot.key} đã có chuyến khác giữ lượt`);
          return Response.json({ sent: false, skip: `khung ${slot.key} hôm nay đã gửi rồi (hoặc đang gửi)` });
        }
        khoa = `pkt:lsgd:${now.ngay}:${slot.key}`;
      } catch { /* KV lỗi thì vẫn gửi — thà trùng còn hơn sót */ }
    } else if (phut - slot.a > 20) {
      return Response.json({ sent: false, skip: 'chưa nối KV — chỉ gửi lần gọi đầu khung' });
    }
    if (slot.chot) chotNgay = true;
  }
  if (chotNgay) ngayBC = ngayHomTruoc(now.ngay);

  const cfg = BOT_LSGD_SHEET;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID_LSGD || cfg.chat_id;
  const thread = Number(process.env.TELEGRAM_THREAD_LSGD || cfg.thread_id) || undefined;

  const sendTg = async (method, payload) => {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, message_thread_id: thread, ...payload }),
    });
    return res.json();
  };
  const thoat = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  /* Hỏng thì BÁO VÀO NHÓM chứ không im lặng trả lỗi cho máy đọc. Im lặng
     là lỗi đã trả giá ở job chụp: hỏng ba tuần không ai thấy. Báo xong thì
     chốt khoá cả ngày để khỏi mỗi chuyến đồng hồ lại kêu một lần. */
  const baoHong = async (viec, chiTiet) => {
    if (!token || !chatId || preview) return false;
    const t =
      `⚠️ <b>Bot CPV theo LSGD: ${thoat(viec)}</b>\n` +
      `<code>${thoat(chiTiet).slice(0, 600)}</code>\n\n` +
      '<i>Đây là báo hỏng, không phải báo cáo — chưa có số nào được bắn.</i>';
    let ok = false;
    try {
      ok = (await sendTg('sendMessage', { text: t, parse_mode: 'HTML', disable_web_page_preview: true })).ok === true;
    } catch { /* Telegram cũng hỏng thì chịu */ }
    if (ok && khoa) await kv(['SET', khoa, '1', 'EX', 86400]).catch(() => {});
    return ok;
  };

  /* ---------- Đọc nguồn ---------- */
  const qs = new URLSearchParams();
  qs.append('url', cfg.url);
  qs.append('gid', cfg.gid);
  qs.append('raw', '1');
  let grid = [];
  try {
    const res = await docLuoi(new Request(`https://bc-pkt.vercel.app/api/sheet?${qs}`));
    const j = await res.json();
    if (j.error) throw new Error(j.error);
    grid = j.grid || [];
  } catch (e) {
    await ghiVet(`ĐỌC NGUỒN LỖI: ${e.message}`);
    const daBao = await baoHong('không đọc được nguồn', e.message);
    return Response.json({ error: `Không đọc được nguồn LSGD: ${e.message}`, da_bao_nhom: daBao }, { status: 502 });
  }
  if (!grid.length) {
    await ghiVet('nguồn trả lưới rỗng');
    const daBao = await baoHong('nguồn trả lưới rỗng', 'Google trả về 0 dòng.');
    return Response.json({ error: 'Nguồn LSGD trả lưới rỗng', da_bao_nhom: daBao }, { status: 502 });
  }

  /* Tab SPDV & Game. Hỏng tab này thì BỎ hai khối đó chứ không bỏ cả tin:
     doanh thu mới là phần chính, và tin vẫn nói ra là không đọc được. */
  let gridSpdv = null;
  if (cfg.url_spdv) {
    try {
      const q2 = new URLSearchParams();
      q2.append('url', cfg.url_spdv);
      q2.append('gid', cfg.gid_spdv || '0');
      q2.append('raw', '1');
      const r2 = await docLuoi(new Request(`https://bc-pkt.vercel.app/api/sheet?${q2}`));
      const j2 = await r2.json();
      if (!j2.error) gridSpdv = j2.grid || null;
    } catch { /* tin vẫn chạy, khối SPDV tự vắng */ }
  }

  /* ---------- Dựng tin ---------- */
  let text;
  let kq;
  try {
    ({ text, kq } = dungTin(grid, { ngay: ngayBC, gio: now.gio, chotNgay, gridSpdv }));
  } catch (e) {
    /* Hay gặp nhất: file đổi tên mục hoặc bỏ mục. Lỗi ném ra có kèm tên
       mục đang thiếu và danh sách mục hiện có, nên gửi NGUYÊN VĂN vào
       nhóm là người đọc biết phải mở file sửa chỗ nào. */
    await ghiVet(`DỰNG TIN LỖI: ${e.message}`);
    const daBao = await baoHong('không dựng được tin', e.message);
    return Response.json({ error: `Dựng tin lỗi: ${e.message}`, da_bao_nhom: daBao }, { status: 500 });
  }

  /* Thiếu cột của ngày cần báo thì tin tự nói ra (dungTin có dòng cảnh
     báo) và KHÔNG vẽ biểu đồ — cột hôm nay rỗng hết thì vẽ ra một ảnh
     toàn cột 0 cạnh vạch trung bình, nhìn như cả ngày không bán được gì.
     Hay gặp nhất là khung 0h mùng 1: bảng đã sang tháng mới nên không
     còn cột ngày cuối tháng trước. */
  const thieuCotNgay = !kq.co_cot_ngay;
  const anhCfg = thieuCotNgay ? null : dungBieuDo(kq, { ngay: ngayBC, chotNgay });
  const anhUrl = anhCfg ? await linkAnh(anhCfg) : null;

  if (!token || !chatId || preview) {
    return Response.json({
      sent: false,
      reason: preview ? 'preview' : 'Chưa cấu hình TELEGRAM_BOT_TOKEN trên Vercel',
      chat_id: chatId,
      thread_id: thread,
      ngay_bao_cao: ngayBC,
      chot_ngay: chotNgay,
      thieu_cot_ngay: thieuCotNgay,
      message: text,
      chart_url: anhUrl,
    });
  }

  /* Tin này dài hơn 1024 ký tự (danh sách đủ các sàn) nên gần như luôn đi
     đường chữ trước — ảnh gửi riêng ngay sau. Vẫn giữ nhánh ảnh-kèm-caption
     cho hôm nào danh sách ngắn. */
  try {
    let daGuiAnh = false;
    if (anhUrl && text.length <= 1000) {
      const r = await sendTg('sendPhoto', { photo: anhUrl, caption: text, parse_mode: 'HTML' });
      if (r.ok) {
        await ghiVet('ĐÃ GỬI (ảnh kèm tin)');
        if (khoa) await kv(['SET', khoa, '1', 'EX', 86400]).catch(() => {});
        return Response.json({ sent: true, anh: true });
      }
    }
    const r2 = await sendTg('sendMessage', { text, parse_mode: 'HTML', disable_web_page_preview: true });
    if (!r2.ok) throw new Error(r2.description || 'Telegram từ chối');
    if (anhUrl) {
      const r3 = await sendTg('sendPhoto', {
        photo: anhUrl,
        caption: `📊 Doanh thu ${chotNgay ? 'ngày' : 'hôm nay'} ${ngayBC.slice(0, 5)} theo tài khoản, so trung bình ngày`,
      });
      daGuiAnh = r3.ok === true;
    }
    if (khoa) await kv(['SET', khoa, '1', 'EX', 86400]).catch(() => {});
    await ghiVet(daGuiAnh ? 'ĐÃ GỬI (tin + ảnh)' : 'ĐÃ GỬI (chỉ tin, ảnh hỏng)');
    return Response.json({ sent: true, anh: daGuiAnh });
  } catch (e) {
    await ghiVet(`GỬI TELEGRAM LỖI: ${e.message}`);
    return Response.json({ error: `Gửi Telegram lỗi: ${e.message}`, message: text }, { status: 502 });
  }
}
