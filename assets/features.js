/* MoveCondo Features (m14):
 * - Amenity filter support & Saved searches (localStorage)
 * - Side-by-side comparison on /saved/ (no sign-up)
 * - Other rooms in same project + similar rooms on room pages
 * - Quick-question chips & book-a-viewing prefilled LINE oaMessage on room & sale pages
 * - Bedroom filter interaction on project pages
 * - Price per sqm display on room & sale detail pages
 * Rules: real data only, no owner personal data, no room codes in UI/LINE text, no visible LINE ID.
 */
(function(){
  'use strict';
  if (window.__mcFeaturesInit) return;
  window.__mcFeaturesInit = true;

  var BASE = (typeof SITE_BASE !== 'undefined' && SITE_BASE) ? SITE_BASE : '/';
  var LINE_OA_MSG = 'https://line.me/R/oaMessage/%40576yhgtz/?';
  var SAVED_SEARCH_KEY = 'mc-saved-searches-v1';
  var EXCLUDED_IDS = { 'MC-080': 1, 'MC-372': 1 };

  function isEn(){
    var d = document.documentElement;
    return d.lang === 'en' || d.classList.contains('mc-en');
  }
  function T(th, en){ return isEn() ? en : th; }
  function esc(s){
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function fmtNum(n){ return Number(n || 0).toLocaleString('en-US'); }
  function getListings(){ return (typeof LISTINGS !== 'undefined' && Array.isArray(LISTINGS)) ? LISTINGS : []; }
  function isAvailable(l){
    if (!l || l.status !== 'AVAILABLE' || EXCLUDED_IDS[l.id]) return false;
    if (typeof soonFrom === 'function' && soonFrom(l)) return false;
    return true;
  }
  function roomUrlAbs(id){
    return 'https://banditkmc23-ai.github.io/movecondo/rooms/' + String(id).toLowerCase() + '/';
  }
  function roomHrefRel(id){
    return BASE + 'rooms/' + String(id).toLowerCase() + '/';
  }
  function roomImgRel(id, file){
    return BASE + 'images/rooms/' + String(id).toLowerCase() + '/' + (file || '1.webp');
  }
  function projectSlugOf(name){
    if (typeof PROJECT_SLUGS !== 'undefined' && PROJECT_SLUGS && PROJECT_SLUGS[name]) return PROJECT_SLUGS[name];
    return String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
  function oaHref(msg){
    return LINE_OA_MSG + encodeURIComponent(msg);
  }
  function bedKeyOf(l){
    var t = String((l && (l.type || l.beds)) || '');
    if (/สตูดิโอ|studio/i.test(t)) return 'studio';
    var m = /^(\d)/.exec(t);
    if (m) return +m[1] >= 3 ? '3' : m[1];
    if (/townhome|ทาวน์โฮม|บ้านเดี่ยว/i.test((l && l.project) || '')) return '3';
    return '';
  }
  function typeEnOf(t){
    var s = String(t || '');
    if (/สตูดิโอ|studio/i.test(s)) return 'Studio';
    var m = /^(\d+)/.exec(s);
    if (m) return m[1] + ' Bed' + (+m[1] > 1 ? 's' : '');
    return s;
  }
  function floorText(l, en){
    var f = (l && (l.floor || l.floorRange)) ? String(l.floor || l.floorRange).trim() : '';
    if (!f) return '';
    if (/^ชั้น/i.test(f)) return en ? f.replace(/^ชั้น\s*/, 'Floor ') : f;
    return en ? ('Floor ' + f) : ('ชั้น ' + f);
  }
  function showToast(th, en){
    var el = document.querySelector('.dg-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'dg-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = T(th, en);
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(function(){ el.classList.remove('show'); }, 2200);
  }

  /* =========================================================================
   * Prefilled LINE oaMessage helpers (NO room codes, NO owner info, NO LINE ID)
   * ========================================================================= */
  function buildRentLineMsg(info, kind){
    var en = isEn();
    var bits = [];
    if (info.layout) bits.push(en ? typeEnOf(info.layout) : info.layout);
    if (info.size) bits.push(info.size + (en ? ' sq.m.' : ' ตร.ม.'));
    if (info.floor) bits.push(info.floor);
    if (info.price) bits.push(en ? ('฿' + fmtNum(info.price) + '/mo') : (fmtNum(info.price) + ' บาท/เดือน'));
    var spec = info.project + (bits.length ? ' (' + bits.join(' · ') + ')' : '');
    var url = info.url || (location.origin + location.pathname);
    var head;
    if (en) {
      if (kind === 'view') head = "Hi, I'd like to book a viewing for " + spec + '. When are you available?';
      else if (kind === 'avail') head = 'Hi, is ' + spec + ' still available?';
      else if (kind === 'terms') head = 'Hi, could you share the deposit and lease terms for ' + spec + '?';
      else head = 'Hi, could you share more details about ' + spec + '?';
    } else {
      if (kind === 'view') head = 'สวัสดีครับ สนใจนัดดูห้องคอนโด ' + spec + ' สะดวกนัดดูช่วงไหนครับ';
      else if (kind === 'avail') head = 'สวัสดีครับ ห้องคอนโด ' + spec + ' ยังว่างอยู่ไหมครับ';
      else if (kind === 'terms') head = 'สวัสดีครับ สอบถามเงื่อนไขเงินมัดจำและสัญญาเช่าของ ' + spec + ' ครับ';
      else head = 'สวัสดีครับ ขอข้อมูลเพิ่มเติมของห้อง ' + spec + ' ครับ';
    }
    return head + '\n' + url;
  }

  function buildSaleLineMsg(info, kind){
    var en = isEn();
    var bits = [];
    if (info.layout) bits.push(info.layout);
    if (info.size) bits.push(info.size + (en ? ' sq.m.' : ' ตร.ม.'));
    if (info.floor) bits.push(info.floor);
    if (info.priceText) bits.push(info.priceText);
    var spec = info.project + (bits.length ? ' (' + bits.join(' · ') + ')' : '');
    var url = info.url || (location.origin + location.pathname);
    var head;
    if (en) {
      if (kind === 'view') head = "Hi, I'd like to schedule a viewing for " + spec + ' (for sale).';
      else if (kind === 'avail') head = 'Hi, is ' + spec + ' (for sale) still available?';
      else head = 'Hi, could you share the transfer fees and purchase terms for ' + spec + '?';
    } else {
      if (kind === 'view') head = 'สวัสดีครับ สนใจนัดดูห้องประกาศขาย ' + spec + ' สะดวกช่วงไหนครับ';
      else if (kind === 'avail') head = 'สวัสดีครับ ห้องประกาศขาย ' + spec + ' ยังว่าง/ยังขายอยู่ไหมครับ';
      else head = 'สวัสดีครับ สอบถามค่าใช้จ่ายวันโอนและเงื่อนไขของ ' + spec + ' ครับ';
    }
    return head + '\n' + url;
  }

  /* =========================================================================
   * Feature 3, 5, 7 on Room detail pages (/rooms/<slug>/)
   * ========================================================================= */
  function initRoomPage(){
    var m = /\/rooms\/(mc-\d+)\/?$/i.exec(location.pathname);
    if (!m) return;
    var roomId = m[1].toUpperCase();
    var listings = getListings();
    var room = listings.find(function(x){ return x.id === roomId; }) || null;
    var h1 = document.querySelector('main h1');
    var projectName = room ? room.project : (h1 ? h1.textContent.trim() : '');
    var en = isEn();

    var price = room ? Number(room.price || 0) : 0;
    var size = room ? Number(room.size || 0) : 0;
    var layout = room ? (room.type || room.beds || '') : '';
    var floor = room ? floorText(room, en) : '';
    if (!price) {
      var pEl = document.querySelector('.room-price');
      if (pEl) {
        var pm = pEl.textContent.replace(/,/g, '').match(/(\d{4,7})/);
        if (pm) price = parseInt(pm[1], 10);
      }
    }
    if (!size) {
      var kEl = document.querySelector('.room-kicker');
      if (kEl) {
        var sm = kEl.textContent.match(/(\d+(?:\.\d+)?)\s*(?:ตร\.ม\.|sq\.m\.)/i);
        if (sm) size = parseFloat(sm[1]);
      }
    }

    // Feature 7: Price per sqm
    if (price > 0 && size > 0) {
      var psm = Math.round(price / size);
      var psmText = '฿' + fmtNum(psm) + (en ? '/sq.m.' : '/ตร.ม.');
      [document.querySelector('.room-price'), document.querySelector('.book-card .price')].forEach(function(el){
        if (el && !el.querySelector('.mc-psm')) {
          var sp = document.createElement('span');
          sp.className = 'mc-psm';
          sp.setAttribute('data-i18n-skip', '');
          sp.textContent = psmText;
          el.appendChild(sp);
        }
      });
    }

    // Keep price per square metre available on mobile, where the heading price is hidden.
    if (price > 0 && size > 0 && document.body.classList.contains('room-page') &&
        !document.body.classList.contains('room-rented') && document.querySelector('.room-bar') &&
        document.querySelector('.room-intro > .room-price')) {
      var factRows = document.querySelectorAll('#details .room-facts > div');
      for (var fi = 0; fi < factRows.length; fi++) {
        var fact = factRows[fi];
        var factLabel = fact.querySelector(':scope > span');
        var factValue = fact.querySelector(':scope > b');
        if (factLabel && factValue && /^(ขนาด|Size)$/.test(factLabel.textContent.trim())) {
          if (!factValue.querySelector('.mc-mobile-psm')) {
            var mobilePsm = document.createElement('span');
            mobilePsm.className = 'mc-mobile-psm';
            mobilePsm.setAttribute('data-i18n-skip', '');
            mobilePsm.textContent = ' · ฿' + fmtNum(Math.round(price / size)) + (en ? '/sq.m.' : '/ตร.ม.');
            factValue.appendChild(mobilePsm);
          }
          break;
        }
      }
    }

    // Feature 5: Quick-question & Book-a-viewing LINE oaMessage buttons
    var bookCard = document.querySelector('.book-card');
    if (bookCard && !bookCard.querySelector('.mc-qq') && projectName) {
      var info = {
        project: projectName,
        layout: layout,
        size: size || null,
        floor: floor,
        price: price || null,
        url: roomUrlAbs(roomId)
      };
      var mainLine = bookCard.querySelector('a.btn-line');
      if (mainLine && !mainLine.hasAttribute('data-mc-room-line')) mainLine.href = oaHref(buildRentLineMsg(info, 'avail'));
      var qq = document.createElement('div');
      qq.className = 'mc-qq';
      qq.setAttribute('data-i18n-skip', '');
      var chips = [
        { k: 'avail', th: 'ยังว่างอยู่ไหม?', en: 'Still available?' },
        { k: 'terms', th: 'เงื่อนไขมัดจำ/สัญญา', en: 'Deposit & lease terms' },
        { k: 'more',  th: 'ขอข้อมูลเพิ่มเติม', en: 'More details' }
      ];
      qq.innerHTML =
        '<a class="mc-qq-book" href="' + esc(oaHref(buildRentLineMsg(info, 'view'))) + '" target="_blank" rel="noopener noreferrer">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>' +
          '<span>' + esc(T('นัดดูห้องผ่าน LINE', 'Book a viewing on LINE')) + '</span>' +
        '</a>' +
        '<div class="mc-qq-label">' + esc(T('ถามด่วนผ่าน LINE', 'Quick questions via LINE')) + '</div>' +
        '<div class="mc-qq-chips">' +
          chips.map(function(c){
            return '<a class="mc-qq-chip" href="' + esc(oaHref(buildRentLineMsg(info, c.k))) + '" target="_blank" rel="noopener noreferrer">' + esc(T(c.th, c.en)) + '</a>';
          }).join('') +
        '</div>';
      var afterEl = bookCard.querySelector('.dg-r-acts') || mainLine;
      if (afterEl && afterEl.parentNode === bookCard) {
        afterEl.insertAdjacentElement('afterend', qq);
      } else {
        bookCard.appendChild(qq);
      }
    }

    // Feature 3: Other rooms in same project + Similar rooms nearby
    if (!listings.length) return;
    var avail = listings.filter(function(x){ return isAvailable(x) && x.id !== roomId; });
    if (!avail.length) return;

    var sameProject = projectName
      ? avail.filter(function(x){ return x.project === projectName; })
          .sort(function(a, b){ return (a.price || 0) - (b.price || 0); })
      : [];

    var curArea = room ? room.area : '';
    if (!curArea) {
      var crumbArea = document.querySelector('nav.crumbs a[href*="/areas/"]');
      if (crumbArea) curArea = crumbArea.textContent.replace(/^ย่าน/, '').trim();
    }
    var curBed = room ? bedKeyOf(room) : '';
    var curTransit = room ? (room.transit || '') : '';

    var others = avail.filter(function(x){ return x.project !== projectName; }).map(function(x){
      var sc = 0;
      if (curArea && x.area === curArea) sc += 4;
      if (curBed && bedKeyOf(x) === curBed) sc += 3;
      if (curTransit && x.transit === curTransit) sc += 2;
      if (price > 0 && x.price > 0) {
        var diffRatio = Math.abs(x.price - price) / price;
        if (diffRatio <= 0.25) sc += 3;
        else if (diffRatio <= 0.40) sc += 1;
      }
      return { r: x, sc: sc, pd: price > 0 ? Math.abs((x.price || 0) - price) : (x.price || 0) };
    });
    others.sort(function(a, b){ return b.sc - a.sc || a.pd - b.pd; });
    var similar = others.slice(0, 6).map(function(x){ return x.r; });

    function miniCardHTML(l){
      var href = roomHrefRel(l.id);
      var img = roomImgRel(l.id, '1.webp');
      var psmVal = (l.price && l.size) ? Math.round(l.price / l.size) : 0;
      var metaBits = [];
      if (l.area) metaBits.push(l.area);
      if (l.type || l.beds) metaBits.push(en ? typeEnOf(l.type || l.beds) : (l.type || l.beds));
      if (l.size) metaBits.push(l.size + (en ? ' sq.m.' : ' ตร.ม.'));
      if (l.walk != null && l.transit) metaBits.push((en ? (l.walk + ' min to ') : (l.walk + ' นาทีถึง ')) + l.transit);
      return '<article class="card mc-rel-card">' +
        '<a class="cover" href="' + esc(href) + '" data-listing="' + esc(l.id) + '">' +
          '<img class="cover-photo" src="' + esc(img) + '" alt="' + esc(l.project) + '" width="800" height="450" loading="lazy" decoding="async">' +
          '<span class="badge-vacant">' + esc(T('ว่าง', 'Available')) + '</span>' +
        '</a>' +
        '<a class="card-body" href="' + esc(href) + '">' +
          '<h3>' + esc(l.project) + '</h3>' +
          '<div class="price">' + esc(en ? ('฿' + fmtNum(l.price) + '/mo') : (fmtNum(l.price) + ' บาท/เดือน')) +
            (psmVal ? ' <span class="mc-psm mc-psm-card">฿' + fmtNum(psmVal) + (en ? '/sq.m.' : '/ตร.ม.') + '</span>' : '') +
          '</div>' +
          '<div class="meta">' + esc(metaBits.join(' · ')) + '</div>' +
        '</a>' +
      '</article>';
    }

    var wrap = document.createElement('div');
    wrap.className = 'mc-rel-wrap';
    wrap.setAttribute('data-i18n-skip', '');

    if (sameProject.length) {
      var pSlug = projectSlugOf(projectName);
      var projLink = pSlug ? (BASE + 'condo/' + pSlug + '/') : '';
      var secSame = document.createElement('section');
      secSame.className = 'section mc-rel-sec';
      secSame.id = 'same-project-rooms';
      secSame.innerHTML =
        '<div class="section-head"><div>' +
          '<div class="eyebrow">' + esc(T('ในโครงการเดียวกัน', 'Same project')) + '</div>' +
          '<h2>' + esc(T('ห้องว่างอื่นใน ' + projectName, 'Other available rooms in ' + projectName)) + '</h2>' +
        '</div>' +
        (projLink && sameProject.length > 6
          ? '<a class="mc-rel-all" href="' + esc(projLink) + '">' + esc(T('ดูทั้งหมด ' + (sameProject.length + (room && isAvailable(room) ? 1 : 0)) + ' ห้อง →', 'See all rooms →')) + '</a>'
          : '') +
        '</div>' +
        '<div class="grid">' + sameProject.slice(0, 6).map(miniCardHTML).join('') + '</div>';
      wrap.appendChild(secSame);
    }

    if (similar.length) {
      var secSim = document.createElement('section');
      secSim.className = 'section mc-rel-sec';
      secSim.id = 'similar-rooms';
      secSim.innerHTML =
        '<div class="section-head"><div>' +
          '<div class="eyebrow">' + esc(T('ห้องที่คล้ายกัน', 'Similar rooms')) + '</div>' +
          '<h2>' + esc(T(curArea ? ('ห้องที่คล้ายกันในย่าน' + curArea) : 'ห้องที่คล้ายกัน', 'Similar available rooms nearby')) + '</h2>' +
        '</div></div>' +
        '<div class="grid">' + similar.map(miniCardHTML).join('') + '</div>';
      wrap.appendChild(secSim);
    }

    var oldRel = null;
    var secs = document.querySelectorAll('main > section.section');
    for (var i = secs.length - 1; i >= 0; i--) {
      var h2 = secs[i].querySelector('h2');
      if (h2 && /ห้องอื่นในย่าน|Other rooms in/i.test(h2.textContent)) { oldRel = secs[i]; break; }
    }
    if (oldRel) {
      oldRel.replaceWith(wrap);
    } else {
      var mainEl = document.querySelector('main');
      if (mainEl) mainEl.appendChild(wrap);
    }
  }

  /* =========================================================================
   * Feature 5 & 7 fallback on Sale detail pages (/buy/<slug>/)
   * ========================================================================= */
  function initSalePage(){
    if (!/\/buy\/[^/]+\/?$/.test(location.pathname)) return;
    var bookCard = document.querySelector('.book-card');
    if (!bookCard) return;
    var h1 = document.querySelector('main h1');
    var project = h1 ? h1.textContent.trim() : '';
    var priceEl = document.querySelector('.room-price');
    var priceText = priceEl ? priceEl.textContent.trim().split('\n')[0] : '';
    var kicker = document.querySelector('.room-kicker');
    var kTxt = kicker ? kicker.textContent : '';
    var sm = kTxt.match(/(\d+(?:\.\d+)?)\s*(?:ตร\.ม\.|sq\.m\.)/i);
    var size = sm ? parseFloat(sm[1]) : 0;
    var pm = priceText.replace(/,/g, '').match(/(\d{6,9})/);
    var priceNum = pm ? parseInt(pm[1], 10) : 0;

    if (priceNum > 0 && size > 0 && !document.querySelector('.room-price .mc-psm')) {
      var psmText = '฿' + fmtNum(Math.round(priceNum / size)) + (isEn() ? '/sq.m.' : '/ตร.ม.');
      [document.querySelector('.room-price'), bookCard.querySelector('.price')].forEach(function(el){
        if (el && !el.querySelector('.mc-psm')) {
          var s = document.createElement('span');
          s.className = 'mc-psm';
          s.textContent = psmText;
          el.appendChild(s);
        }
      });
    }

    if (!bookCard.querySelector('.mc-qq') && project) {
      var info = { project: project, size: size || null, priceText: priceText, url: location.origin + location.pathname };
      var qq = document.createElement('div');
      qq.className = 'mc-qq';
      qq.setAttribute('data-i18n-skip', '');
      var chips = [
        { k: 'avail', th: 'ยังขายอยู่ไหม?', en: 'Still available?' },
        { k: 'terms', th: 'สอบถามค่าโอน/เงื่อนไข', en: 'Transfer fees & terms' }
      ];
      qq.innerHTML =
        '<a class="mc-qq-book" href="' + esc(oaHref(buildSaleLineMsg(info, 'view'))) + '" target="_blank" rel="noopener noreferrer">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>' +
          '<span>' + esc(T('นัดดูห้องผ่าน LINE', 'Book a viewing on LINE')) + '</span>' +
        '</a>' +
        '<div class="mc-qq-chips">' +
          chips.map(function(c){
            return '<a class="mc-qq-chip" href="' + esc(oaHref(buildSaleLineMsg(info, c.k))) + '" target="_blank" rel="noopener noreferrer">' + esc(T(c.th, c.en)) + '</a>';
          }).join('') +
        '</div>';
      bookCard.appendChild(qq);
    }
  }

  /* =========================================================================
   * Feature 6: Bedroom filter on project pages (/condo/<slug>/)
   * ========================================================================= */
  function initProjectBedroomFilter(){
    var bar = document.querySelector('.mc-bed-bar');
    if (!bar) return;
    var sec = bar.closest('section') || document;
    var cards = Array.prototype.slice.call(sec.querySelectorAll('article.card[data-bed-key]'));
    var countEl = sec.querySelector('.mc-bed-showing');
    bar.addEventListener('click', function(e){
      var btn = e.target.closest('[data-bed-filter]');
      if (!btn) return;
      var val = btn.getAttribute('data-bed-filter');
      bar.querySelectorAll('[data-bed-filter]').forEach(function(b){
        var on = b === btn;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var shown = 0;
      cards.forEach(function(c){
        var match = (val === 'all') || (c.getAttribute('data-bed-key') === val);
        c.hidden = !match;
        if (match) shown++;
      });
      if (countEl) {
        countEl.textContent = isEn()
          ? ('Showing ' + shown + ' room' + (shown === 1 ? '' : 's'))
          : ('แสดง ' + shown + ' ห้อง');
      }
    });
  }

  /* =========================================================================
   * Feature 9: Saved Searches in localStorage
   * ========================================================================= */
  function loadSavedSearches(){
    try {
      var a = JSON.parse(localStorage.getItem(SAVED_SEARCH_KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function saveSavedSearches(arr){
    try { localStorage.setItem(SAVED_SEARCH_KEY, JSON.stringify(arr.slice(0, 20))); } catch (e) {}
  }
  function describeSearch(s){
    var th = [], en = [];
    if (s.project) { th.push(s.project); en.push(s.project); }
    if (s.searcharea) { th.push('ย่าน' + s.searcharea); en.push(s.searcharea); }
    if (s.q) { th.push('“' + s.q + '”'); en.push('“' + s.q + '”'); }
    if (s.st && s.st.length) { th.push(s.st.join(', ')); en.push(s.st.join(', ')); }
    var typeMap = {
      studio: ['สตูดิโอ', 'Studio'],
      '1': ['1 ห้องนอน', '1 Bed'],
      '2': ['2 ห้องนอน', '2 Beds'],
      '3': ['3+ ห้องนอน', '3+ Beds']
    };
    if (s.type && s.type.length) {
      s.type.forEach(function(k){ if (typeMap[k]) { th.push(typeMap[k][0]); en.push(typeMap[k][1]); } });
    }
    if (s.pmin || s.pmax) {
      if (s.pmin && s.pmax) { th.push(fmtNum(s.pmin) + '–' + fmtNum(s.pmax) + ' บ.'); en.push('฿' + fmtNum(s.pmin) + '–' + fmtNum(s.pmax)); }
      else if (s.pmin) { th.push('≥ ' + fmtNum(s.pmin) + ' บ.'); en.push('≥ ฿' + fmtNum(s.pmin)); }
      else { th.push('≤ ' + fmtNum(s.pmax) + ' บ.'); en.push('≤ ฿' + fmtNum(s.pmax)); }
    }
    if (s.smin || s.smax) {
      if (s.smin && s.smax) { th.push(s.smin + '–' + s.smax + ' ตร.ม.'); en.push(s.smin + '–' + s.smax + ' sq.m.'); }
      else if (s.smin) { th.push('≥ ' + s.smin + ' ตร.ม.'); en.push('≥ ' + s.smin + ' sq.m.'); }
      else { th.push('≤ ' + s.smax + ' ตร.ม.'); en.push('≤ ' + s.smax + ' sq.m.'); }
    }
    if (s.am && s.am.length && window.MoveCondoSearch && window.MoveCondoSearch.AMENITY_OPTS) {
      var opts = window.MoveCondoSearch.AMENITY_OPTS;
      s.am.forEach(function(k){
        var o = opts.find(function(x){ return x[0] === k; });
        if (o) { th.push(o[1]); en.push(o[2]); }
      });
    }
    if (!th.length) return { th: 'ห้องว่างทั้งหมด', en: 'All available rooms' };
    return { th: th.join(' · '), en: en.join(' · ') };
  }

  function bindSavedSearchEvents(){
    document.addEventListener('click', function(e){
      var btn = e.target.closest('[data-save-search]');
      if (btn) {
        e.preventDefault();
        var api = window.MoveCondoSearch;
        if (!api) return;
        var st = api.getState();
        var qs = api.searchQS(st);
        var list = loadSavedSearches();
        var idx = list.findIndex(function(x){ return x.qs === qs; });
        if (idx >= 0) {
          list.splice(idx, 1);
          saveSavedSearches(list);
          btn.classList.remove('on');
          btn.setAttribute('aria-pressed', 'false');
          showToast('ลบออกจากการค้นหาที่บันทึกแล้ว', 'Removed saved search');
        } else {
          var lbl = describeSearch(st);
          list.unshift({
            qs: qs,
            labelTh: lbl.th,
            labelEn: lbl.en,
            savedAt: new Date().toISOString().slice(0, 10)
          });
          saveSavedSearches(list);
          btn.classList.add('on');
          btn.setAttribute('aria-pressed', 'true');
          showToast('บันทึกการค้นหาแล้ว ดูได้ในหน้าบันทึกไว้', 'Search saved — view in Saved');
        }
        syncSaveSearchUI();
        return;
      }
      var del = e.target.closest('[data-del-saved-search]');
      if (del) {
        e.preventDefault();
        var qsDel = del.getAttribute('data-del-saved-search');
        var list2 = loadSavedSearches().filter(function(x){ return x.qs !== qsDel; });
        saveSavedSearches(list2);
        renderSavedSearchesTab();
        syncSaveSearchUI();
        showToast('ลบการค้นหาที่บันทึกแล้ว', 'Saved search deleted');
      }
    });
  }

  function syncSaveSearchUI(){
    var btn = document.querySelector('[data-save-search]');
    var api = window.MoveCondoSearch;
    if (btn && api) {
      var qs = api.searchQS(api.getState());
      var list = loadSavedSearches();
      var isSaved = list.some(function(x){ return x.qs === qs; });
      btn.classList.toggle('on', isSaved);
      btn.setAttribute('aria-pressed', isSaved ? 'true' : 'false');
      var lbl = btn.querySelector('.mc-sv-lbl');
      if (lbl) lbl.textContent = isSaved ? T('บันทึกการค้นหาแล้ว', 'Search saved') : T('บันทึกการค้นหา', 'Save search');
    }
    var cnt = document.querySelector('[data-dg-cnt="searches"]');
    if (cnt) {
      var n = loadSavedSearches().length;
      cnt.textContent = n ? String(n) : '';
      cnt.hidden = !n;
    }
  }

  window.MoveCondoSavedSearches = {
    load: loadSavedSearches,
    isSavedQS: function(qs){ return loadSavedSearches().some(function(x){ return x.qs === qs; }); },
    sync: syncSaveSearchUI
  };

  /* =========================================================================
   * Feature 2 & 9 on /saved/: Side-by-side Comparison + Saved Searches Tab
   * ========================================================================= */
  var cmpSelected = [];

  function initSavedPageFeatures(){
    var tabsWrap = document.querySelector('.dg-stabs');
    var savedList = document.getElementById('dgSavedList');
    var likedList = document.getElementById('dgLikedList');
    if (!tabsWrap || !savedList || !likedList) return;

    if (!tabsWrap.querySelector('[data-tab="searches"]')) {
      var tabBtn = document.createElement('button');
      tabBtn.type = 'button';
      tabBtn.className = 'dg-stab';
      tabBtn.setAttribute('data-tab', 'searches');
      tabBtn.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
        '<span class="t-th">การค้นหาที่บันทึก</span><span class="t-en">Saved searches</span> ' +
        '<b class="dg-cnt" data-dg-cnt="searches" hidden></b>';
      tabsWrap.appendChild(tabBtn);
    }

    var searchListEl = document.getElementById('dgSearchesList');
    if (!searchListEl) {
      searchListEl = document.createElement('div');
      searchListEl.className = 'mc-sv-search-list';
      searchListEl.id = 'dgSearchesList';
      searchListEl.hidden = true;
      likedList.insertAdjacentElement('afterend', searchListEl);
    }

    document.addEventListener('click', function(e){
      var tb = e.target.closest('.dg-stab[data-tab]');
      if (!tb) return;
      var which = tb.getAttribute('data-tab');
      var isSearch = which === 'searches';
      searchListEl.hidden = !isSearch;
      if (isSearch) {
        savedList.hidden = true;
        likedList.hidden = true;
        var sb = document.getElementById('dgShareBox');
        if (sb) sb.hidden = true;
        var cb = document.getElementById('mcCmpBar');
        if (cb) cb.hidden = true;
        renderSavedSearchesTab();
      } else {
        setTimeout(decorateSavedCardsForCompare, 30);
      }
    });

    if (!document.getElementById('mcCmpBar')) {
      var bar = document.createElement('div');
      bar.className = 'mc-cmp-bar';
      bar.id = 'mcCmpBar';
      bar.hidden = true;
      bar.setAttribute('data-i18n-skip', '');
      savedList.parentNode.insertBefore(bar, savedList);
    }

    if (!document.getElementById('dgSavedToolbar')) {
      var shareBox = document.getElementById('dgShareBox');
      var compareBar = document.getElementById('mcCmpBar');
      if (shareBox && compareBar) {
        var toolbar = document.createElement('div');
        toolbar.id = 'dgSavedToolbar';
        toolbar.className = 'dg-saved-toolbar';
        toolbar.setAttribute('role', 'group');
        toolbar.setAttribute('aria-label', T('จัดการรายการห้อง', 'Manage your rooms'));
        shareBox.parentNode.insertBefore(toolbar, shareBox);
        toolbar.appendChild(shareBox);
        toolbar.appendChild(compareBar);
      }
    }

    var obs = new MutationObserver(function(){ decorateSavedCardsForCompare(); });
    obs.observe(savedList, { childList: true });
    obs.observe(likedList, { childList: true });

    document.addEventListener('click', function(e){
      var tog = e.target.closest('[data-cmp-toggle]');
      if (tog) {
        e.preventDefault();
        var id = tog.getAttribute('data-cmp-toggle');
        var i = cmpSelected.indexOf(id);
        if (i >= 0) {
          cmpSelected.splice(i, 1);
        } else {
          if (cmpSelected.length >= 4) {
            showToast('เปรียบเทียบได้สูงสุด 4 ห้องพร้อมกัน', 'You can compare up to 4 rooms at once');
            return;
          }
          cmpSelected.push(id);
        }
        syncCompareUI();
        return;
      }
      if (e.target.closest('[data-cmp-open]')) {
        e.preventDefault();
        var ids = cmpSelected.slice();
        if (ids.length < 2) ids = getVisibleSavedIds().slice(0, 4);
        if (ids.length < 2) {
          showToast('เลือกอย่างน้อย 2 ห้องเพื่อเปรียบเทียบ', 'Select at least 2 rooms to compare');
          return;
        }
        openCompareModal(ids);
        return;
      }
      if (e.target.closest('[data-cmp-clear]')) {
        e.preventDefault();
        cmpSelected = [];
        syncCompareUI();
        return;
      }
      if (e.target.closest('[data-cmp-close]') || (e.target.id === 'mcCmpModal')) {
        e.preventDefault();
        closeCompareModal();
      }
    });

    document.addEventListener('keydown', function(e){
      if (e.key === 'Escape') closeCompareModal();
    });

    renderSavedSearchesTab();
    setTimeout(decorateSavedCardsForCompare, 60);
    setTimeout(decorateSavedCardsForCompare, 350);
  }

  function getVisibleSavedIds(){
    var activeTab = document.querySelector('.dg-stab.on');
    var which = activeTab ? activeTab.getAttribute('data-tab') : 'saved';
    if (which === 'searches') return [];
    var list = document.getElementById(which === 'liked' ? 'dgLikedList' : 'dgSavedList');
    if (!list) return [];
    var out = [];
    list.querySelectorAll('.dg-si a[href*="/rooms/"]').forEach(function(a){
      var m = /\/rooms\/(mc-\d+)/i.exec(a.getAttribute('href') || '');
      if (m) {
        var id = m[1].toUpperCase();
        if (out.indexOf(id) < 0) out.push(id);
      }
    });
    return out;
  }

  function decorateSavedCardsForCompare(){
    ['dgSavedList', 'dgLikedList'].forEach(function(listId){
      var list = document.getElementById(listId);
      if (!list) return;
      list.querySelectorAll('.dg-si').forEach(function(item){
        var acts = item.querySelector('.dg-si-acts');
        var a = item.querySelector('a[href*="/rooms/"]');
        if (!acts || !a || acts.querySelector('[data-cmp-toggle]')) return;
        var m = /\/rooms\/(mc-\d+)/i.exec(a.getAttribute('href') || '');
        if (!m) return;
        var id = m[1].toUpperCase();
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dg-sv-btn mc-cmp-btn';
        btn.setAttribute('data-cmp-toggle', id);
        btn.setAttribute('data-i18n-skip', '');
        btn.setAttribute('aria-pressed', cmpSelected.indexOf(id) >= 0 ? 'true' : 'false');
        btn.innerHTML =
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>' +
          '<span>' + esc(T('เปรียบเทียบ', 'Compare')) + '</span>';
        acts.appendChild(btn);
      });
    });
    syncCompareUI();
  }

  function syncCompareUI(){
    var visibleIds = getVisibleSavedIds();
    var listings = getListings();
    cmpSelected = cmpSelected.filter(function(id){ return listings.some(function(x){ return x.id === id; }); });
    document.querySelectorAll('[data-cmp-toggle]').forEach(function(btn){
      var id = btn.getAttribute('data-cmp-toggle');
      var on = cmpSelected.indexOf(id) >= 0;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var sp = btn.querySelector('span');
      if (sp) sp.textContent = on ? T('เลือกเปรียบเทียบแล้ว', 'Selected') : T('เปรียบเทียบ', 'Compare');
    });
    var bar = document.getElementById('mcCmpBar');
    if (!bar) return;
    var activeTab = document.querySelector('.dg-stab.on');
    if ((activeTab && activeTab.getAttribute('data-tab') === 'searches') || visibleIds.length < 2) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    var selN = cmpSelected.length;
    var quickN = Math.min(4, visibleIds.length);
    bar.innerHTML =
      '<div class="mc-cmp-bar-txt">' +
        '<b>' + esc(T('เปรียบเทียบห้องแบบเทียบเคียง', 'Compare rooms side by side')) + '</b>' +
        '<span>' + esc(selN >= 2
          ? T('เลือกไว้ ' + selN + ' ห้อง (สูงสุด 4 ห้อง)', selN + ' rooms selected (max 4)')
          : T('เลือกห้องที่ต้องการ หรือเทียบ ' + quickN + ' ห้องแรกทันที ไม่ต้องสมัครสมาชิก', 'Pick rooms or compare your top ' + quickN + ' instantly — no sign-up')) +
        '</span>' +
      '</div>' +
      '<div class="mc-cmp-bar-acts">' +
        (selN > 0 ? '<button type="button" class="dg-sv-btn" data-cmp-clear>' + esc(T('ล้างที่เลือก', 'Clear')) + '</button>' : '') +
        '<button type="button" class="btn btn-sm btn-primary" data-cmp-open aria-label="' + esc(T('เปรียบเทียบ ' + (selN >= 2 ? selN : quickN) + ' ห้อง', 'Compare ' + (selN >= 2 ? selN : quickN) + ' rooms')) + '" title="' + esc(selN >= 2 ? T('เปรียบเทียบห้องที่เลือก', 'Compare selected rooms') : T('เลือกห้องที่ต้องการ หรือเทียบห้องแรก ๆ ทันที', 'Pick rooms or compare the first rooms instantly')) + '">' +
          esc(T('เปรียบเทียบ (' + (selN >= 2 ? selN : quickN) + ')', 'Compare (' + (selN >= 2 ? selN : quickN) + ')')) +
        '</button>' +
      '</div>';
  }

  function openCompareModal(ids){
    var listings = getListings();
    var rooms = ids.map(function(id){ return listings.find(function(x){ return x.id === id; }); }).filter(Boolean);
    if (rooms.length < 2) return;
    var en = isEn();

    var modal = document.getElementById('mcCmpModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'mcCmpModal';
      modal.className = 'mc-cmp-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('data-i18n-skip', '');
      document.body.appendChild(modal);
    }

    function moveInCost(r){
      if (!r.price) return '—';
      var depM = 2;
      if (r.deposit) {
        var dm = String(r.deposit).match(/(\d+)/);
        if (dm) depM = parseInt(dm[1], 10);
      }
      var total = r.price * (depM + 1);
      return '฿' + fmtNum(total) + ' (' + depM + '+1)';
    }

    var rows = [
      { label: T('ค่าเช่า/เดือน', 'Monthly rent'), fn: function(r){ return '<b>' + esc(en ? ('฿' + fmtNum(r.price) + '/mo') : (fmtNum(r.price) + ' บาท/เดือน')) + '</b>'; } },
      { label: T('ราคาต่อ ตร.ม.', 'Price / sq.m.'), fn: function(r){ return (r.price && r.size) ? ('฿' + fmtNum(Math.round(r.price / r.size)) + (en ? '/sq.m.' : '/ตร.ม.')) : '—'; } },
      { label: T('ย่าน', 'Area'), fn: function(r){ return esc(r.area || '—'); } },
      { label: T('รถไฟฟ้าและระยะเดิน', 'Transit & walk'), fn: function(r){ return r.transit ? esc(r.transit + (r.walk != null ? (en ? (' · ' + r.walk + ' min') : (' · ' + r.walk + ' นาที')) : '')) : '—'; } },
      { label: T('แบบห้อง', 'Layout'), fn: function(r){ return esc(en ? typeEnOf(r.type || r.beds) : (r.type || r.beds || '—')); } },
      { label: T('ขนาด', 'Size'), fn: function(r){ return r.size ? esc(r.size + (en ? ' sq.m.' : ' ตร.ม.')) : '—'; } },
      { label: T('ชั้น', 'Floor'), fn: function(r){ return esc(floorText(r, en) || '—'); } },
      { label: T('ค่าเข้าอยู่ (มัดจำ+ล่วงหน้า)', 'Move-in cost'), fn: function(r){ return esc(moveInCost(r)); } },
      { label: T('สิ่งอำนวยความสะดวก', 'Amenities'), fn: function(r){
          var am = (r.amenities || []).filter(Boolean);
          if (!am.length) return '—';
          return '<div class="mc-cmp-tags">' + am.slice(0, 6).map(function(a){ return '<span>' + esc(a) + '</span>'; }).join('') + '</div>';
        } },
      { label: T('ตรวจล่าสุด', 'Last verified'), fn: function(r){ return esc(r.lastVerified || '—'); } },
      { label: T('ติดต่อ', 'Contact'), fn: function(r){
          var info = { project: r.project, layout: r.type || r.beds || '', size: r.size || null, floor: floorText(r, en), price: r.price || null, url: roomUrlAbs(r.id) };
          return '<a class="dg-line-sm" href="' + esc(oaHref(buildRentLineMsg(info, 'view'))) + '" target="_blank" rel="noopener noreferrer">' + esc(T('นัดดูห้องทาง LINE', 'Book via LINE')) + '</a>';
        } }
    ];

    var headCols = rooms.map(function(r){
      return '<th>' +
        '<a class="mc-cmp-head" href="' + esc(roomHrefRel(r.id)) + '">' +
          '<img src="' + esc(roomImgRel(r.id, '1.webp')) + '" alt="' + esc(r.project) + '" width="320" height="180" loading="lazy" decoding="async">' +
          '<b>' + esc(r.project) + '</b>' +
        '</a>' +
      '</th>';
    }).join('');

    var bodyRows = rows.map(function(row){
      return '<tr><th scope="row">' + esc(row.label) + '</th>' +
        rooms.map(function(r){ return '<td>' + row.fn(r) + '</td>'; }).join('') +
      '</tr>';
    }).join('');

    modal.innerHTML =
      '<div class="mc-cmp-panel">' +
        '<div class="mc-cmp-top">' +
          '<h2>' + esc(T('เปรียบเทียบห้อง (' + rooms.length + ' ห้อง)', 'Compare rooms (' + rooms.length + ')')) + '</h2>' +
          '<button type="button" class="mc-cmp-x" data-cmp-close aria-label="' + esc(T('ปิด', 'Close')) + '">×</button>' +
        '</div>' +
        '<div class="mc-cmp-scroll">' +
          '<table class="mc-cmp-table">' +
            '<thead><tr><th></th>' + headCols + '</tr></thead>' +
            '<tbody>' + bodyRows + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>';
    modal.hidden = false;
    document.body.classList.add('mc-cmp-open');
  }

  function closeCompareModal(){
    var modal = document.getElementById('mcCmpModal');
    if (modal) modal.hidden = true;
    document.body.classList.remove('mc-cmp-open');
  }

  function renderSavedSearchesTab(){
    var box = document.getElementById('dgSearchesList');
    if (!box) return;
    var list = loadSavedSearches();
    var api = window.MoveCondoSearch;
    syncSaveSearchUI();
    if (!list.length) {
      box.innerHTML =
        '<div class="dg-empty">' +
          '<p>' + esc(T('ยังไม่มีการค้นหาที่บันทึกไว้ กด “บันทึกการค้นหา” ในหน้าค้นหาเพื่อเก็บเงื่อนไขไว้กลับมาดูภายหลัง', 'No saved searches yet. Tap "Save search" on the search page to revisit your filters anytime.')) + '</p>' +
          '<a class="btn btn-md btn-primary" href="../#/search">' + esc(T('ไปหน้าค้นหาห้อง', 'Go to search')) + '</a>' +
        '</div>';
      return;
    }
    box.innerHTML = list.map(function(item){
      var countStr = '';
      if (api) {
        try {
          var st = api.readSearchState(new URLSearchParams(item.qs || ''));
          var n = api.searchFilter(st).length;
          countStr = T('พบ ' + n + ' ห้องตอนนี้', n + ' rooms now');
        } catch (e) {}
      }
      var href = '../#/search' + (item.qs ? ('?' + item.qs) : '');
      var title = isEn() ? (item.labelEn || item.labelTh) : (item.labelTh || item.labelEn);
      return '<article class="mc-sv-search-card" data-i18n-skip>' +
        '<div class="mc-sv-search-info">' +
          '<h3>' + esc(title) + '</h3>' +
          '<p>' + esc([countStr, item.savedAt ? T('บันทึกเมื่อ ' + item.savedAt, 'Saved ' + item.savedAt) : ''].filter(Boolean).join(' · ')) + '</p>' +
        '</div>' +
        '<div class="mc-sv-search-acts">' +
          '<a class="btn btn-sm btn-primary" href="' + esc(href) + '">' + esc(T('เปิดดูห้อง', 'Open search')) + '</a>' +
          '<button type="button" class="dg-sv-btn" data-del-saved-search="' + esc(item.qs) + '">' + esc(T('ลบ', 'Delete')) + '</button>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function boot(){
    initRoomPage();
    initSalePage();
    initProjectBedroomFilter();
    bindSavedSearchEvents();
    initSavedPageFeatures();
    syncSaveSearchUI();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
