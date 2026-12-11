/* ============================================================
   ĐỒNG HỒ GỌI BOT — Google Apps Script

   Dán cả file này vào một dự án Apps Script bên tài khoản PKT, rồi chạy
   batDongHo() MỘT lần. Từ đó cứ 10 phút nó gọi cả hai bot một lượt.

   Vì sao cần: lịch GitHub Actions đặt 4 chuyến/giờ nhưng GitHub bỏ gần
   hết — đo 7 ngày đầu tháng 12/2026: đặt 672 chuyến, thực nhận 18, tức
   ~2,6 chuyến/ngày rơi vào giờ ngẫu nhiên. Vercel Cron gói Hobby thì chỉ
   được 2 cron, đã dành cả hai cho bot CPV. Đồng hồ này mới là cái phủ đủ
   các khung giờ.

   GỌI DÀY KHÔNG LÀM BẮN TRÙNG: server tự quyết. Mỗi bot chỉ bắn trong
   khung giờ của nó (bot CPV: 12h · 18h · 23h30; bot LSGD: thêm 0h bắn
   chốt ngày hôm trước), mỗi khung một lần, khoá chống trùng đặt ở Upstash
   KV. Chuyến gọi ngoài khung chỉ tốn một nhịp mạng rồi thôi.

   Chạy song song với đồng hồ cũ cũng KHÔNG sao, vẫn vì khoá đó — nên nếu
   không chắc đồng hồ cũ còn sống, cứ cài cái này, không phải gỡ cái cũ.

   Có đặt CRON_SECRET trên Vercel thì vào Project Settings → Script
   properties, thêm khoá tên CRON_SECRET với đúng giá trị đó. Chưa đặt
   thì bỏ qua.
   ============================================================ */

var GOC = 'https://bc-pkt.vercel.app';
var BOT = ['cpv', 'lsgd']; /* bỏ bớt tên ở đây là tắt bot đó */
var MOI_PHUT = 10;

/* Hàm mà đồng hồ gọi. Gọi hai bot CÙNG LÚC bằng fetchAll: gọi lần lượt
   thì con đầu đọc file chậm là con sau trễ theo, có khi trôi mất khung. */
function goiBot() {
  var khoa = PropertiesService.getScriptProperties().getProperty('CRON_SECRET') || '';
  var duoi = khoa ? '&key=' + encodeURIComponent(khoa) : '';
  var yeuCau = BOT.map(function (b) {
    return {
      url: GOC + '/api/bot/' + b + '?auto=1' + duoi,
      method: 'get',
      muteHttpExceptions: true, /* 4xx/5xx trả về để GHI LẠI, không ném lỗi */
      followRedirects: true,
    };
  });

  var kq;
  try {
    kq = UrlFetchApp.fetchAll(yeuCau);
  } catch (e) {
    /* Mạng hỏng cả cụm. Ghi lại rồi thôi — chuyến 10 phút sau tự gọi lại. */
    Logger.log('LỖI GỌI: ' + e);
    return;
  }

  for (var i = 0; i < kq.length; i++) {
    var ma = kq[i].getResponseCode();
    var than = String(kq[i].getContentText()).slice(0, 300);
    Logger.log(BOT[i] + ': HTTP ' + ma + ' · ' + than);
    /* 200 mà "sent":false là bình thường: đang ngoài khung giờ bắn. */
  }
}

/* Chạy MỘT lần để cài đồng hồ. Gọi lại cũng không sao: xoá cái cũ của
   chính hàm này trước rồi mới cài, nên không bao giờ nhân đôi. */
function batDongHo() {
  var da = ScriptApp.getProjectTriggers();
  var xoa = 0;
  for (var i = 0; i < da.length; i++) {
    if (da[i].getHandlerFunction() === 'goiBot') {
      ScriptApp.deleteTrigger(da[i]);
      xoa++;
    }
  }
  ScriptApp.newTrigger('goiBot').timeBased().everyMinutes(MOI_PHUT).create();
  Logger.log('Đã cài đồng hồ ' + MOI_PHUT + ' phút/chuyến (xoá ' + xoa + ' cái cũ của goiBot).');
}

/* Xem trong dự án này đang có những đồng hồ nào — để biết đồng hồ cũ
   còn sống hay đã tắt. */
function xemDongHo() {
  var da = ScriptApp.getProjectTriggers();
  if (!da.length) {
    Logger.log('KHÔNG có đồng hồ nào trong dự án này.');
    return;
  }
  for (var i = 0; i < da.length; i++) {
    Logger.log(i + 1 + '. hàm ' + da[i].getHandlerFunction() + ' · loại ' + da[i].getEventType());
  }
}

/* Gỡ đồng hồ của hàm goiBot. */
function tatDongHo() {
  var da = ScriptApp.getProjectTriggers();
  var xoa = 0;
  for (var i = 0; i < da.length; i++) {
    if (da[i].getHandlerFunction() === 'goiBot') {
      ScriptApp.deleteTrigger(da[i]);
      xoa++;
    }
  }
  Logger.log('Đã gỡ ' + xoa + ' đồng hồ của goiBot.');
}

/* Gọi thử NGAY, không chờ đồng hồ. Ngoài khung giờ thì server trả
   "sent":false kèm lý do — như vậy là đúng, không phải hỏng. */
function thuNgay() {
  goiBot();
}

/* Tra xem hôm nay giờ nào có đồng hồ gọi tới và khung nào đã bắn —
   đọc vết server tự ghi, không gửi gì cả. */
function traTrangThai() {
  var khoa = PropertiesService.getScriptProperties().getProperty('CRON_SECRET') || '';
  var duoi = khoa ? '&key=' + encodeURIComponent(khoa) : '';
  for (var i = 0; i < BOT.length; i++) {
    var r = UrlFetchApp.fetch(GOC + '/api/bot/' + BOT[i] + '?trangthai=1' + duoi, {
      muteHttpExceptions: true,
    });
    Logger.log(BOT[i] + ': ' + r.getContentText());
  }
}
