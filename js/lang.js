(function () {
  /* ============================ CHỈ CẦN SỬA Ở ĐÂY ============================
     PAGE_LANG : ngôn ngữ gốc bạn viết trong HTML (hiện tại là tiếng Việt)
     LANGS     : danh sách ngôn ngữ trong menu sổ xuống.
                 code = mã của Google (vi, en, zh-CN, ja, ko, fr...)
                 name = tên hiện khi rê chuột
                 flag = tên lá cờ trong bảng FLAGS bên dưới (bỏ trống thì hiện chữ)
     Muốn thêm ngôn ngữ mới: thêm 1 dòng vào LANGS (và 1 lá cờ vào FLAGS nếu muốn).
     =========================================================================== */
  var PAGE_LANG = "vi";
  var LANGS = [
    { code: "vi", name: "Tiếng Việt", flag: "vi", label: "VI" },
    { code: "en", name: "English",    flag: "us", label: "EN" }
  ];
  var WAIT_MS = 2500;   // trang mới chờ tối đa bấy nhiêu ms cho Google dịch xong rồi mới mở màn (không thấy chữ Việt nháy lên)
  /* ========================================================================== */

  /* ---------- Biểu tượng ---------- */
  // Nút tròn luôn hiện biểu tượng 文A (icon "translate" của Material Design)
  var ICON_TRANSLATE =
    '<svg class="lang-ico" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">' +
    '<path d="M12.87 15.07l-2.54-2.51.03-.03c1.74-1.94 2.98-4.17 3.71-6.53H17V4h-7V2H8v2H1v1.99h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z"/></svg>';

  // Cờ vẽ bằng SVG (emoji cờ không hiện trên Windows nên không dùng)
  function flagVN() {
    var pts = [], R = 6, r = R * 0.382, cx = 15, cy = 10.6;
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R;
      pts.push((cx + rad * Math.cos(a)).toFixed(2) + "," + (cy + rad * Math.sin(a)).toFixed(2));
    }
    return '<svg viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
           '<rect width="30" height="20" fill="#da251d"/><polygon points="' + pts.join(" ") + '" fill="#ffff00"/></svg>';
  }
  function flagUS() {
    var h = 20 / 13, s = "";
    for (var i = 0; i < 13; i++) s += '<rect y="' + (i * h).toFixed(3) + '" width="30" height="' + (h + .02).toFixed(3) + '" fill="' + (i % 2 ? "#ffffff" : "#b22234") + '"/>';
    s += '<rect width="12" height="' + (7 * h).toFixed(3) + '" fill="#3c3b6e"/>';
    for (var row = 0; row < 4; row++) for (var c = 0; c < 4; c++) {
      var x = 1.8 + c * 2.7 + (row % 2 ? 1.35 : 0), y = 1.7 + row * 2.4;
      if (x < 11.2) s += '<circle cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" r=".62" fill="#fff"/>';
    }
    return '<svg viewBox="0 0 30 20" preserveAspectRatio="xMinYMid slice" aria-hidden="true">' + s + "</svg>";
  }
  var FLAGS = { vi: flagVN(), us: flagUS() };   // thêm cờ khác: FLAGS.jp = '<svg ...>'

  /* ---------- Nhớ ngôn ngữ giữa các trang ----------
     Lưu ở 3 nơi để chạy được cả khi mở bằng Live Server, GitHub Pages hoặc file:// */
  function readCookie(name) {
    var m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return m ? decodeURIComponent(m[1]) : "";
  }
  function isKnown(code) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].code === code) return true;
    return false;
  }
  function getSaved() {
    var v = "";
    try { v = localStorage.getItem("lang") || ""; } catch (e) {}
    if (!isKnown(v)) v = readCookie("lang");
    if (!isKnown(v) && /^huylang:/.test(window.name)) v = window.name.slice(8);
    return isKnown(v) ? v : PAGE_LANG;
  }
  function save(code) {
    try { localStorage.setItem("lang", code); } catch (e) {}
    document.cookie = "lang=" + code + "; path=/; max-age=31536000";
    if (!window.name || /^huylang:/.test(window.name)) window.name = "huylang:" + code;
  }

  /* ---------- Cookie của Google Dịch ----------
     Đặt sẵn cookie này TRƯỚC khi tải Google Dịch thì trang mới tự được dịch ngay khi mở */
  function clearGoogleCookie() {
    var past = "expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    var host = location.hostname;
    document.cookie = "googtrans=; " + past;
    document.cookie = "googtrans=; " + past + "; domain=" + host;
    document.cookie = "googtrans=; " + past + "; domain=." + host;
  }
  function setGoogleCookie(code) {
    if (code === PAGE_LANG) clearGoogleCookie();
    else document.cookie = "googtrans=/" + PAGE_LANG + "/" + code + "; path=/";
  }
  function isTranslated() {
    var c = document.documentElement.className;
    return c.indexOf("translated-ltr") !== -1 || c.indexOf("translated-rtl") !== -1;
  }

  /* ---------- Báo cho hiệu ứng chuyển trang biết khi nào dịch xong ----------
     (page.js gọi window.waitLang để giữ tấm màn cho tới khi chữ đã được dịch) */
  var saved = getSaved();
  var ready = (saved === PAGE_LANG), waiters = [];
  function markReady() {
    if (ready) return;
    ready = true;
    waiters.splice(0).forEach(function (f) { f(); });
  }
  window.waitLang = function (cb) { if (ready) cb(); else waiters.push(cb); };
  if (!ready) setTimeout(markReady, WAIT_MS);

  /* ---------- 1. Tải Google Dịch (vùng chứa ẩn) ---------- */
  setGoogleCookie(saved);

  var holder = document.createElement("div");
  holder.id = "google_translate_element";
  document.body.appendChild(holder);

  window.googleTranslateElementInit = function () {
    new google.translate.TranslateElement({
      pageLanguage: PAGE_LANG,
      includedLanguages: LANGS.map(function (l) { return l.code; }).join(","),
      autoDisplay: false
    }, "google_translate_element");
  };
  var s = document.createElement("script");
  s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
  s.async = true;
  document.head.appendChild(s);

  /* ---------- 2. Dựng nút tròn 文A + menu cờ ---------- */
  var box;

  function langInner(l) {
    return FLAGS[l.flag] ? '<span class="lang-flag">' + FLAGS[l.flag] + "</span>" : l.label;
  }

  function buildButton() {
    box = document.getElementById("lang");
    if (!box) {
      var bar = document.querySelector(".topbar");
      if (!bar) return;
      box = document.createElement("div");
      box.className = "lang";
      box.id = "lang";
      box.innerHTML =
        '<button class="lang-btn" type="button" aria-expanded="false" aria-label="Language" title="Language / Ngôn ngữ">' + ICON_TRANSLATE + "</button>" +
        '<ul class="lang-list">' +
        LANGS.map(function (l) {
          return '<li><button type="button" data-lang="' + l.code + '" aria-label="' + l.name + '" title="' + l.name + '">' + langInner(l) + "</button></li>";
        }).join("") + "</ul>";
      bar.appendChild(box);
    }
    box.setAttribute("translate", "no");
    box.classList.add("notranslate");
    box.style.setProperty("--n", LANGS.length);

    box.querySelector(".lang-btn").addEventListener("click", function (e) {
      e.stopPropagation();
      openMenu(!box.classList.contains("open"));
    });
    box.querySelectorAll("[data-lang]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        choose(b.getAttribute("data-lang"));
        openMenu(false);
      });
    });
    document.addEventListener("click", function (e) {
      if (!box.contains(e.target)) openMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") openMenu(false);
    });
  }

  function openMenu(open) {
    box.classList.toggle("open", open);
    box.querySelector(".lang-btn").setAttribute("aria-expanded", open ? "true" : "false");
  }

  function showActive(code) {
    box.setAttribute("data-current", code);
    box.querySelectorAll("[data-lang]").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-lang") === code);
    });
  }

  /* ---------- 3. Ra lệnh cho Google Dịch ----------
     Thử lại nhiều lần cho tới khi trang thật sự đã được dịch
     (lần đầu Google chưa sẵn sàng thì lệnh bị bỏ qua, đó là lý do trước đây trang mới hay "quên") */
  var timer;
  function applyToGoogle(code) {
    clearInterval(timer);
    var tries = 0;
    timer = setInterval(function () {
      tries++;
      var combo = document.querySelector(".goog-te-combo");
      if (combo && isTranslated() && combo.value === code) {      // đã dịch đúng ngôn ngữ -> xong
        clearInterval(timer); markReady(); return;
      }
      if (combo && tries % 4 === 1) {                             // 1 giây gửi lệnh 1 lần, không dồn dập
        combo.value = code;
        combo.dispatchEvent(new Event("change"));
      }
      if (tries > 80) {                                           // ~20 giây thì bỏ cuộc
        clearInterval(timer); markReady();
        console.error("Google Dịch chưa tải được: kiểm tra mạng, hoặc trang đang mở bằng file://");
      }
    }, 250);
  }

  function choose(code) {
    showActive(code);
    save(code);
    setGoogleCookie(code);
    if (code === PAGE_LANG) {
      // Về tiếng Việt: tải lại trang để lấy bản gốc
      clearInterval(timer);
      if (isTranslated()) location.reload();
    } else {
      applyToGoogle(code);
    }
  }

  /* ---------- 4. Khởi động ---------- */
  function init() {
    buildButton();
    if (!box) { markReady(); return; }
    showActive(saved);
    if (saved !== PAGE_LANG) applyToGoogle(saved);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
