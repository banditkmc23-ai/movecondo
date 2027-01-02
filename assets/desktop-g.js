/* MoveCondo — Desktop Editorial Style G (PC >= 1024px) + Saved/Guides support */
(function(){
  var isDesktop = window.matchMedia && window.matchMedia('(min-width: 1024px)').matches;

  var BASE = (typeof SITE_BASE !== 'undefined') ? SITE_BASE : '/';
  var LINE = (typeof LINE_HREF !== 'undefined') ? LINE_HREF : 'https://line.me/R/ti/p/%40576yhgtz';
  var EXCLUDED_IDS = { 'MC-080': 1, 'MC-372': 1 };
  var KEY = { saved: 'mc_g_saved', liked: 'mc_g_liked' };

  // Site font stack lives in styles.css (system fonts, Noto Sans Thai fallback).

  var SVG = {
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6.5 3.5h11v17l-5.5-3.8-5.5 3.8z"/></svg>',
    line: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 4C6.9 4 3 7.2 3 11.1c0 3.5 3.1 6.4 7.3 7 .3.1.7.2.8.5.1.3 0 .7 0 .9l-.1.8c0 .2-.2.9.8.5s5.2-3 7.1-5.2c1.3-1.4 1.9-2.9 1.9-4.5C21 7.2 17.1 4 12 4z"/></svg>',
    sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 12v7h16v-7M12 15V3M7 8l5-5 5 5"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'
  };

  var AREA_EN = {
    'ทองหล่อ':'Thonglor','เอกมัย':'Ekkamai','อ่อนนุช':'On Nut','พระโขนง':'Phra Khanong',
    'พร้อมพงษ์':'Phrom Phong','อโศก':'Asoke','พระราม 9':'Rama 9','บางจาก':'Bang Chak','นานา':'Nana'
  };

  function getListings(){ return (typeof LISTINGS !== 'undefined' && Array.isArray(LISTINGS)) ? LISTINGS : []; }
  function findRoom(id){ return getListings().find(function(x){ return x.id === id; }) || null; }
  function rHref(id){ return BASE + 'rooms/' + String(id).toLowerCase() + '/'; }
  function rImg(id, file){ return BASE + 'images/rooms/' + String(id).toLowerCase() + '/' + (file || '1.webp'); }
  function thumbUrl(u){
    return u; // m4: full-size images on mobile (owner request)
  }
  function fmtPrice(n){ return Number(n || 0).toLocaleString('th-TH'); }

  function load(t){
    try {
      var v = JSON.parse(localStorage.getItem(KEY[t]) || '[]');
      return Array.isArray(v) ? v.filter(function(id){ return !EXCLUDED_IDS[id]; }) : [];
    } catch(e){ return []; }
  }
  function store(t, arr){ try { localStorage.setItem(KEY[t], JSON.stringify(arr)); } catch(e){} }
  function toggle(t, id){
    var a = load(t);
    var i = a.indexOf(id);
    if (i >= 0) a.splice(i, 1); else a.push(id);
    store(t, a);
    return i < 0;
  }

  var toastEl;
  function toast(th, en){
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'dg-toast'; document.body.appendChild(toastEl); }
    toastEl.innerHTML = '<span class="t-th">' + th + '</span><span class="t-en">' + en + '</span>';
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function(){ toastEl.classList.remove('show'); }, 1800);
  }

  function badgeHTML(l){
    if (l.status === 'RESERVED') return '<span class="dg-badge reserved"><span class="t-th">จองแล้ว</span><span class="t-en">Reserved</span></span>';
    if (typeof soonFrom === 'function' && soonFrom(l)) {
      var d = (typeof thDateShort === 'function') ? thDateShort(soonFrom(l)) : soonFrom(l);
      return '<span class="dg-badge soon"><span class="t-th">เข้าอยู่ได้ ' + d + '</span><span class="t-en">Available ' + soonFrom(l) + '</span></span>';
    }
    return '<span class="dg-badge"><span class="t-th">ว่าง</span><span class="t-en">Available</span></span>';
  }

  function checkedHTML(l){
    if (l.status !== 'AVAILABLE' || !l.lastVerified) return '';
    var d = (typeof thDateShort === 'function') ? thDateShort(l.lastVerified) : l.lastVerified;
    return '<span class="dg-chk"><span class="t-th">ตรวจล่าสุด ' + d + '</span><span class="t-en">Checked ' + l.lastVerified + '</span></span>';
  }

  function subHTML(l){
    var partsTh = [l.area, l.type || l.beds, l.sizeLabel || (l.size ? l.size + ' ตร.ม.' : '')].filter(Boolean);
    if (l.floor) partsTh.push('ชั้น ' + l.floor);
    if (l.walk && l.transit) partsTh.push('เดินประมาณ ' + l.walk + ' นาทีถึง ' + l.transit);
    var areaEn = AREA_EN[l.area] || l.area || '';
    var bedsEn = (l.type || l.beds || '').replace('ห้องนอน','BR').replace('สตูดิโอ','Studio');
    var sizeEn = l.size ? (l.size + ' sq.m.') : '';
    var partsEn = [areaEn, bedsEn, sizeEn].filter(Boolean);
    if (l.floor) partsEn.push('Fl. ' + l.floor);
    return '<span class="t-th">' + partsTh.join(' · ') + '</span><span class="t-en">' + partsEn.join(' · ') + '</span>';
  }

  function syncButtons(){
    ['saved', 'liked'].forEach(function(t){
      var attr = t === 'saved' ? 'data-dg-save' : 'data-dg-like';
      var list = load(t);
      document.querySelectorAll('[' + attr + ']').forEach(function(b){
        var on = list.indexOf(b.getAttribute(attr)) >= 0;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      document.querySelectorAll('[data-dg-cnt="' + t + '"]').forEach(function(c){
        c.textContent = list.length;
        c.hidden = list.length === 0;
      });
    });
  }

  function placeMobileMap(){
    if (isDesktop) return;
    var fab = document.querySelector('.mc-fab');
    var hint = document.querySelector('.dg-hint');
    if (fab && hint && !hint.querySelector('.dg-map-inline')) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dg-map-inline';
      b.innerHTML = fab.innerHTML;
      b.addEventListener('click', function(){ fab.click(); });
      hint.appendChild(b);
    }
    var results = document.querySelector('#view-home .search-toolbar, #view-home .results-head, #listings');
    var searchHead = document.querySelector('#view-home.on .results-toolbar, #view-home.on .search-tools, #view-home.on .section-head') || document.querySelector('#view-home.on h2');
    if (fab && location.hash.indexOf('#/search') === 0 && searchHead && !searchHead.querySelector('.dg-map-inline')) {
      var b2 = document.createElement('button');
      b2.type = 'button';
      b2.className = 'dg-map-inline';
      b2.innerHTML = fab.innerHTML;
      b2.addEventListener('click', function(){ fab.click(); });
      searchHead.appendChild(b2);
    }
    if (hint && !hint.querySelector('.dg-guides-link')) {
      var g = document.createElement('a');
      g.className = 'dg-guides-link';
      g.href = BASE + 'guides/';
      g.innerHTML = '<span class="t-th">บทความ</span><span class="t-en">Guides</span>';
      hint.appendChild(g);
    }
  }

  function enhanceHeader(){
    var nav = document.querySelector('header.app nav.main');
    if (nav && !nav.querySelector('[data-nav="saved"]')) {
      var aSaved = document.createElement('a');
      aSaved.href = BASE + 'saved/';
      aSaved.setAttribute('data-nav', 'saved');
      if (location.pathname.indexOf('/saved/') >= 0) aSaved.classList.add('on');
      aSaved.innerHTML = '<span class="t-th">บันทึกไว้</span><span class="t-en">Saved</span>';
      var aGuides = document.createElement('a');
      aGuides.href = BASE + 'guides/';
      aGuides.setAttribute('data-nav', 'guides');
      if (location.pathname.indexOf('/guides/') >= 0) aGuides.classList.add('on');
      aGuides.innerHTML = '<span class="t-th">บทความ</span><span class="t-en">Guides</span>';
      var partner = nav.querySelector('[data-nav="partner"]');
      nav.insertBefore(aSaved, partner || null);
      nav.insertBefore(aGuides, partner || null);
    }
    var cta = document.querySelector('header.app .header-cta');
    if (cta && document.getElementById('view-home')) {
      document.body.classList.add('mc-home-header');
      cta.querySelectorAll('.dg-saved-btn').forEach(function(el){ el.remove(); });
    } else if (cta && !cta.querySelector('.dg-saved-btn')) {
      var link = document.createElement('a');
      link.className = 'dg-saved-btn' + (location.pathname.indexOf('/saved/') >= 0 ? ' on' : '');
      link.href = BASE + 'saved/';
      link.setAttribute('aria-label', 'ห้องที่บันทึกไว้');
      link.innerHTML = SVG.book + '<span><span class="t-th">บันทึกไว้</span><span class="t-en">Saved</span></span><b class="dg-cnt" data-dg-cnt="saved" hidden></b>';
      var lineBtn = cta.querySelector('.btn-line-text, .btn-line');
      cta.insertBefore(link, lineBtn || null);
    }
  }

  function pickFeedRooms(){
    var avail = getListings().filter(function(l){
      return l.status === 'AVAILABLE' && !EXCLUDED_IDS[l.id] && !(typeof soonFrom === 'function' && soonFrom(l));
    });
    avail.sort(function(a, b){ return String(b.lastVerified || '').localeCompare(String(a.lastVerified || '')); });
    var picked = [];
    var seen = {};
    function pushId(id){
      var r = avail.find(function(x){ return x.id === id; });
      if (r && !seen[r.id]) { picked.push(r); seen[r.id] = 1; }
    }
    pushId('MC-429'); // Noble Form Thonglor featured first
    // Ensure area diversity across Sukhumvit
    var wantAreas = ['เอกมัย','อ่อนนุช','อโศก','พระโขนง','พร้อมพงษ์','ทองหล่อ','พระราม 9'];
    wantAreas.forEach(function(ar){
      var r = avail.find(function(x){ return x.area === ar && !seen[x.id]; });
      if (r) { picked.push(r); seen[r.id] = 1; }
    });
    for (var i = 0; i < avail.length && picked.length < 12; i++) {
      if (!seen[avail[i].id]) { picked.push(avail[i]); seen[avail[i].id] = 1; }
    }
    return { picked: picked, totalAvail: avail.length };
  }

  function roomLineHref(l){
    if (!l) return LINE;
    var parts = [l.project];
    var fl = l.floorRange || l.floor || '';
    if (fl) parts.push('ชั้น ' + String(fl).replace(/^ชั้น\s*/, ''));
    if (l.type || l.beds) parts.push(l.type || l.beds);
    if (l.size) parts.push(l.size + ' ตร.ม.');
    if (l.price) parts.push(fmtPrice(l.price) + ' บาท/เดือน');
    var msg = 'สนใจเช่าคอนโด ' + parts.join(' · ') + ' ขอสอบถามห้องว่างและนัดชมห้องครับ';
    return 'https://line.me/R/oaMessage/%40576yhgtz/?' + encodeURIComponent(msg);
  }
  function desktopPhotoLineHTML(l){ return ''; }

  function feedSlideHTML(l, idx, total){
    var fullUrl = rImg(l.id);
    var imgUrl = fullUrl;
    var useDeferred = !isDesktop && idx >= 4;
    var imgAttr = (useDeferred ? ('data-src="' + imgUrl + '"') : ('src="' + imgUrl + '"')) + (imgUrl !== fullUrl ? (' data-full="' + fullUrl + '" onerror="if(this.dataset.full&&this.src!==this.dataset.full){this.src=this.dataset.full;}"') : '');
    var eagerCut = isDesktop ? 4 : 2;
    var photoActions = isDesktop ?
      '<div class="dg-photo-acts">' +
      '<button type="button" class="dg-act like" data-dg-like="' + l.id + '" aria-pressed="false"><i>' + SVG.heart + '</i><span><span class="t-th">ถูกใจ</span><span class="t-en">Like</span></span></button>' +
      '<button type="button" class="dg-act save" data-dg-save="' + l.id + '" aria-pressed="false"><i>' + SVG.book + '</i><span class="lbl-off"><span class="t-th">บันทึก</span><span class="t-en">Save</span></span><span class="lbl-on"><span class="t-th">บันทึกแล้ว</span><span class="t-en">Saved</span></span></button>' +
      desktopPhotoLineHTML(l) +
      '</div>' : '';
    return '<article class="dg-slide' + (isDesktop ? ' dg-photo-card' : '') + '" data-dg-id="' + l.id + '" data-dg-idx="' + idx + '">' +
      '<a class="dg-ph" href="' + rHref(l.id) + '">' +
        '<img ' + imgAttr + ' alt="' + l.project + '" loading="' + (idx < eagerCut ? 'eager' : 'lazy') + '" decoding="async">' +
        '<span class="dg-dots">1 / ' + ((typeof PHOTOS !== 'undefined' && PHOTOS[l.id]) ? PHOTOS[l.id].length : 1) + '</span>' +
      '</a>' +
      photoActions +
      '<div class="dg-meta">' +
        '<div class="dg-row">' + badgeHTML(l) + checkedHTML(l) + '</div>' +
        '<h2><a href="' + rHref(l.id) + '">' + l.project + '</a></h2>' +
        '<div class="dg-price">' + fmtPrice(l.price) + ' <small><span class="t-th">บาท/เดือน</span><span class="t-en">THB/month</span></small></div>' +
        '<div class="dg-sub">' + subHTML(l) + '</div>' +
        (isDesktop ? '' :
          '<div class="dg-acts">' +
            (isDesktop ? '' :
              '<button type="button" class="dg-act like" data-dg-like="' + l.id + '" aria-pressed="false"><i>' + SVG.heart + '</i><span><span class="t-th">ถูกใจ</span><span class="t-en">Like</span></span></button>' +
              '<button type="button" class="dg-act save" data-dg-save="' + l.id + '" aria-pressed="false"><i>' + SVG.book + '</i><span class="lbl-off"><span class="t-th">บันทึก</span><span class="t-en">Save</span></span><span class="lbl-on"><span class="t-th">บันทึกแล้ว</span><span class="t-en">Saved</span></span></button>') +
            '' +
          '</div>' ) +
      '</div>' +
    '</article>';
  }

  function ensureNeedsModal(){
    if (document.getElementById('dgNeedsSheet')) return;
    var el = document.createElement('div');
    el.id = 'dgNeedsSheet';
    el.className = 'dg-sheet';
    el.hidden = true;
    el.innerHTML = '<div class="dg-sheet-bg" data-dg-close-needs></div>' +
      '<div class="dg-sheet-box" role="dialog" aria-modal="true" aria-labelledby="dgNeedsTitle">' +
        '<div class="dg-sheet-h"><h2 id="dgNeedsTitle"><span class="t-th">บอกความต้องการ</span><span class="t-en">Tell us what you need</span></h2><button type="button" class="dg-x" data-dg-close-needs aria-label="ปิด">×</button></div>' +
        '<p><span class="t-th">เลือกงบ สถานี และจำนวนห้องนอน เพื่อคัดห้องว่างที่ตรงใจทันที</span><span class="t-en">Choose budget, station and bedrooms to shortlist available rooms right away.</span></p>' +
        '<form class="dg-fields" id="dgNeedsForm">' +
          '<div class="dg-fld"><label><span class="t-th">งบต่อเดือน</span><span class="t-en">Monthly budget</span></label><select name="budget">' +
            '<option value="">ทุกช่วงราคา / Any</option>' +
            '<option value="0-20000">ไม่เกิน 20,000 บาท</option>' +
            '<option value="20000-40000">20,000 – 40,000 บาท</option>' +
            '<option value="40000-60000" selected>40,000 – 60,000 บาท</option>' +
            '<option value="60000-">มากกว่า 60,000 บาท</option>' +
          '</select></div>' +
          '<div class="dg-fld"><label><span class="t-th">สถานี</span><span class="t-en">Station</span></label><select name="st">' +
            '<option value="">ทุกสถานี / Any</option>' +
            '<option value="BTS ทองหล่อ" selected>BTS ทองหล่อ</option>' +
            '<option value="BTS อ่อนนุช">BTS อ่อนนุช</option>' +
            '<option value="BTS พระโขนง">BTS พระโขนง</option>' +
            '<option value="BTS เอกมัย">BTS เอกมัย</option>' +
            '<option value="BTS พร้อมพงษ์">BTS พร้อมพงษ์</option>' +
            '<option value="BTS อโศก">BTS อโศก</option>' +
            '<option value="MRT พระราม 9">MRT พระราม 9</option>' +
          '</select></div>' +
          '<div class="dg-fld"><label><span class="t-th">ห้องนอน</span><span class="t-en">Bedrooms</span></label><select name="type">' +
            '<option value="">ทุกแบบ / Any</option>' +
            '<option value="studio">สตูดิโอ / Studio</option>' +
            '<option value="1" selected>1 ห้องนอน / 1 BR</option>' +
            '<option value="2">2 ห้องนอน / 2 BR</option>' +
            '<option value="3">3+ ห้องนอน / 3+ BR</option>' +
          '</select></div>' +
          '<div class="dg-fld"><label><span class="t-th">คำค้นหา (ถ้ามี)</span><span class="t-en">Keyword (optional)</span></label><input type="text" name="q" placeholder="เช่น Noble, Thonglor, เอกมัย"></div>' +
          '<div class="dg-sheet-acts">' +
            '<button class="dg-submit" type="submit"><span class="t-th">ดูห้องที่ตรงใจ</span><span class="t-en">Show matches</span></button>' +
            '<a class="dg-match-link" href="' + BASE + '#/match" data-dg-close-needs><span class="t-th">หรือใช้แบบสอบถามจับคู่ละเอียด →</span><span class="t-en">Or open detailed match quiz →</span></a>' +
          '</div>' +
        '</form>' +
      '</div>';
    document.body.appendChild(el);
    el.querySelector('#dgNeedsForm').addEventListener('submit', function(e){
      e.preventDefault();
      var fd = new FormData(this);
      var p = new URLSearchParams();
      var q = String(fd.get('q') || '').trim();
      if (q) p.set('q', q);
      var st = String(fd.get('st') || '').trim();
      if (st) p.set('st', st);
      var tp = String(fd.get('type') || '').trim();
      if (tp) p.set('type', tp);
      var b = String(fd.get('budget') || '');
      if (b) {
        var parts = b.split('-');
        if (parts[0] && Number(parts[0]) > 0) p.set('pmin', parts[0]);
        if (parts[1]) p.set('pmax', parts[1]);
      }
      el.hidden = true;
      location.href = BASE + '#/search?' + p.toString();
    });
  }

  function blogTeaserHTML(){
    var guides = [
      { th:'ทองหล่อ', en:'Thonglor', slug:'thonglor', img: BASE + 'images/guides/thonglor.webp' },
      { th:'เอกมัย', en:'Ekkamai', slug:'ekkamai', img: BASE + 'images/guides/ekkamai.webp' },
      { th:'อ่อนนุช', en:'On Nut', slug:'on-nut', img: BASE + 'images/guides/on-nut.webp' },
      { th:'พระโขนง', en:'Phra Khanong', slug:'phra-khanong', img: BASE + 'images/guides/phra-khanong.webp' }
    ];
    var arts = [
      { slug:'before-signing-condo-lease',  catTh:'คู่มือเช่า', catEn:'Renting guide', th:'เช็กอะไรบ้างก่อนเซ็นสัญญาเช่าคอนโด', en:'What to check before signing a condo lease', img: BASE + 'images/rooms/mc-429/4.webp' },
      { slug:'condo-outright-down-payment-booking-sale',  catTh:'คู่มือซื้อ', catEn:'Buying guide', th:'ซื้อขาด ขายดาวน์ ขายใบจอง ต่างกันอย่างไร', en:'Outright resale, down-payment & reservation sales explained', img: BASE + 'images/sale/noble-state-39-1-bed/1.webp' },
      { slug:'moving-into-bangkok-condo-foreigners',  catTh:'คู่มือย้ายเข้า', catEn:'Moving guide', th:'เตรียมตัวย้ายเข้าคอนโดในกรุงเทพฯ สำหรับชาวต่างชาติ', en:'Moving into a Bangkok condo: a checklist for newcomers', img: BASE + 'images/rooms/mc-155/1.webp' },
      { slug:'deposit-advance-rent-one-year-contract',  catTh:'คู่มือเช่า', catEn:'Renting guide', th:'เงินประกัน ค่าเช่าล่วงหน้า และสัญญา 1 ปี หมายถึงอะไร', en:'Deposit, advance rent and a 1-year contract explained', img: BASE + 'images/rooms/mc-442/1.webp' }
    ];
    return '<section class="dg-blog" id="dg-blog"><div class="dg-wrap">' +
      '<div class="dg-sec-h"><div><h2><span class="t-th">บทความและคู่มือใช้ชีวิต</span><span class="t-en">Guides &amp; neighbourhood life</span></h2>' +
      '<p><span class="t-th">เคล็ดลับการเช่าและซื้อ พร้อมคู่มือร้านอาหาร ห้าง ฟิตเนส และสปาใกล้แต่ละสถานี</span><span class="t-en">Renting and buying tips, plus guides to food, malls, fitness and spas near each station.</span></p></div>' +
      '<a class="dg-more" href="' + BASE + 'guides/"><span class="t-th">ดูทั้งหมด</span><span class="t-en">All guides</span></a></div>' +
      '<div class="dg-guides">' + guides.map(function(g){
        if (!isDesktop) {
          return '<a class="dg-guide dg-guide-chip" href="' + BASE + 'guides/' + g.slug + '/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/></svg><h3><span class="t-th">ใช้ชีวิตย่าน' + g.th + '</span><span class="t-en">Living in ' + g.en + '</span></h3></a>';
        }
        return '<a class="dg-guide" href="' + BASE + 'guides/' + g.slug + '/"><img src="' + thumbUrl(g.img) + '" alt="" loading="lazy" decoding="async"><div class="g">' +
          '<div class="k"><span class="t-th">คู่มือใช้ชีวิตย่าน</span><span class="t-en">Neighbourhood guide</span></div>' +
          '<h3><span class="t-th">ใช้ชีวิตย่าน' + g.th + '</span><span class="t-en">Living in ' + g.en + '</span></h3>' +
          '<span><span class="t-th">ร้านอาหาร · ห้าง · ฟิตเนส · สปา</span><span class="t-en">Food · malls · fitness · spa</span></span></div></a>';
      }).join('') + '</div>' +
      '<div class="dg-arts">' + arts.map(function(a){
        return '<a class="dg-art" href="' + BASE + 'guides/' + a.slug + '/"><img src="' + thumbUrl(a.img) + '" alt="" loading="lazy" decoding="async"><div>' +
          '<div class="k"><span class="t-th">' + a.catTh + '</span><span class="t-en">' + a.catEn + '</span></div>' +
          '<h3><span class="t-th">' + a.th + '</span><span class="t-en">' + a.en + '</span></h3></div></a>';
      }).join('') + '</div>' +
    '</div></section>';
  }

  var STATION_ORDER = [
    { key:'BTS อ่อนนุช', th:'อ่อนนุช', en:'On Nut', slug:'bts-on-nut' },
    { key:'BTS พระโขนง', th:'พระโขนง', en:'Phra Khanong', slug:'bts-phra-khanong' },
    { key:'BTS เอกมัย', th:'เอกมัย', en:'Ekkamai', slug:'bts-ekkamai' },
    { key:'BTS ทองหล่อ', th:'ทองหล่อ', en:'Thonglor', slug:'bts-thong-lo' },
    { key:'BTS พร้อมพงษ์', th:'พร้อมพงษ์', en:'Phrom Phong', slug:'bts-phrom-phong' },
    { key:'BTS อโศก', th:'อโศก', en:'Asoke', slug:'bts-asok' },
    { key:'MRT พระราม 9', th:'พระราม 9', en:'Rama 9', slug:'mrt-phra-ram-9' }
  ];
  var stationFilter = '';

  function availableRooms(){
    return getListings().filter(function(l){
      return l.status === 'AVAILABLE' && !EXCLUDED_IDS[l.id] && !(typeof soonFrom === 'function' && soonFrom(l));
    });
  }
  function stationCounts(){
    var c = {};
    availableRooms().forEach(function(l){
      var k = l.transit || '';
      if (!k) return;
      c[k] = (c[k] || 0) + 1;
    });
    return c;
  }
  function stationBarHTML(){
    var counts = stationCounts();
    var pin = '<svg class="dg-stpin" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
    var chips = STATION_ORDER.map(function(st){
      var n = counts[st.key] || 0;
      var selected = stationFilter === st.key;
      return '<button type="button" class="dg-stchip' + (selected ? ' on' : '') + '" data-dg-station="' + st.key + '" data-slug="' + st.slug + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
        pin + '<span class="t-th">' + (st.slug === 'mrt-phra-ram-9' ? 'MRT ' : '') + st.th + '</span><span class="t-en">' + (st.slug === 'mrt-phra-ram-9' ? 'MRT ' : '') + st.en + '</span> <b>' + n + '</b></button>';
    }).join('');
    return '<div class="dg-stline" id="dgStationBar" role="group" aria-label="BTS / MRT">' + chips + '</div>';
  }
  var feedRooms = [], feedRendered = 0, FEED_BATCH = 8, _suppressMO = false;
  function releaseTrackImages(track){
    if (!track) return;
    track.querySelectorAll('.dg-ph img').forEach(function(im){
      if (im.getAttribute('src')) {
        im.removeAttribute('src');
      }
    });
  }
  function updateFeedWindow(track, force){
    if (!track || isDesktop) return;
    var _fr = track.getBoundingClientRect(), _vh = window.innerHeight || 844;
    if (_fr.bottom < -1.5 * _vh || _fr.top > 2.5 * _vh) {
      track.querySelectorAll('.dg-ph img[src]').forEach(function(im){ if (!im.getAttribute('data-src')) im.setAttribute('data-src', im.getAttribute('src')); im.removeAttribute('src'); });
      track.__dgLastCur = -1;
      track.__dgFar = true;
      return;
    }
    if (track.__dgFar) { track.__dgFar = false; force = true; }
    var slides = track.querySelectorAll('.dg-slide');
    if (!slides.length) return;
    var step = track.__dgStep || ((slides[0].offsetWidth || 330) + 12);
    track.__dgStep = step;
    var cur = Math.max(0, Math.round(track.scrollLeft / step));
    var needMore = feedRendered < feedRooms.length && cur >= feedRendered - 3;
    if (!force && !needMore && track.__dgLastCur === cur) return;
    track.__dgLastCur = cur;
    if (needMore) {
      var end = Math.min(feedRooms.length, feedRendered + FEED_BATCH);
      var chunk = '';
      for (var j = feedRendered; j < end; j++) chunk += feedSlideHTML(feedRooms[j], j, feedRooms.length);
      feedRendered = end;
      _suppressMO = true;
      track.insertAdjacentHTML('beforeend', chunk);
      _suppressMO = false;
      syncButtons();
      slides = track.querySelectorAll('.dg-slide');
    }
    for (var i = 0; i < slides.length; i++) {
      var im = slides[i].querySelector('.dg-ph img');
      if (!im) continue;
      if (Math.abs(i - cur) <= 1) {
        if (!im.getAttribute('src') && im.getAttribute('data-src')) im.setAttribute('src', im.getAttribute('data-src'));
      } else {
        var s = im.getAttribute('src');
        if (s) {
          if (!im.getAttribute('data-src')) im.setAttribute('data-src', s);
          im.removeAttribute('src');
        }
      }
    }
  }
  function bindFeedTrack(track){
    if (!track || track.__dgWinBound) return;
    track.__dgWinBound = true;
    if (isDesktop) return;
    var raf = 0;
    track.addEventListener('scroll', function(){
      if (raf) return;
      raf = requestAnimationFrame(function(){ raf = 0; updateFeedWindow(track); });
    }, { passive: true });
    if (!track.__dgVBound) { track.__dgVBound = true; window.addEventListener('scroll', function(){ if (raf) return; raf = requestAnimationFrame(function(){ raf = 0; updateFeedWindow(track); }); }, { passive: true }); }
  }
  function applyStationFilter(key){
    var track = document.getElementById('dgTrack');
    if (!track) return;
    stationFilter = key || '';
    var rooms;
    if (!stationFilter) {
      rooms = pickFeedRooms().picked;
    } else {
      rooms = availableRooms().filter(function(l){ return l.transit === stationFilter; });
      rooms.sort(function(a, b){ return String(b.lastVerified || '').localeCompare(String(a.lastVerified || '')); });
    }
    feedRooms = rooms;
    var initCount = isDesktop ? rooms.length : Math.min(rooms.length, FEED_BATCH);
    feedRendered = initCount;
    track.__dgLastCur = -1;
    track.__dgStep = 0;
    _suppressMO = true;
    releaseTrackImages(track);
    track.innerHTML = rooms.slice(0, initCount).map(function(l, i){ return feedSlideHTML(l, i, rooms.length); }).join('');
    _suppressMO = false;
    track.scrollLeft = 0;
    bindFeedTrack(track);
    updateFeedWindow(track, true);
    document.querySelectorAll('.dg-stchip').forEach(function(b){
      var selected = b.getAttribute('data-dg-station') === stationFilter;
      b.classList.toggle('on', selected);
      b.setAttribute('aria-pressed', selected ? 'true' : 'false');
      var stationBar = b.closest('#dgStationBar');
      if (selected && stationBar) {
        var br = stationBar.getBoundingClientRect(), cr = b.getBoundingClientRect();
        if (cr.left < br.left || cr.right > br.right) {
          stationBar.scrollLeft += cr.left < br.left ? cr.left - br.left : cr.right - br.right;
        }
      }
    });
    var hint = document.querySelector('.dg-feed .dg-hint b');
    if (hint) {
      var total = availableRooms().length;
      hint.innerHTML = '<span class="t-th">' + rooms.length + ' จาก ' + total + ' ห้องว่าง</span><span class="t-en">' + rooms.length + ' of ' + total + ' available rooms</span>';
    }
    syncButtons();
  }

  function ensureStationBar(){
    if (isDesktop || document.getElementById('mcStationPills')) return;
    var feed = document.querySelector('#view-home .dg-feed');
    if (!feed || feed.querySelector('#dgStationBar')) return;
    var wrap = feed.querySelector('.dg-track-wrap');
    if (!wrap) return;
    var box = document.createElement('div');
    box.innerHTML = stationBarHTML();
    var bar = box.firstChild;
    wrap.parentNode.insertBefore(bar, wrap);
  }

  function enhanceHome(){
    var vh = document.getElementById('view-home');
    if (!vh || !vh.classList.contains('on')) return;
    var isSearch = location.hash.indexOf('#/search') === 0;
    if (isSearch) {
      var old = vh.querySelector('.dg-feed'); if (old) old.remove();
      var oldB = vh.querySelector('.dg-blog'); if (oldB) oldB.remove();
      return;
    }
    if (!vh.querySelector('.dg-feed')) {
      var data = pickFeedRooms();
      var sec = document.createElement('section');
      sec.className = 'dg-feed';
      sec.id = 'dg-feed';
      sec.innerHTML =
        '<div class="dg-intro dg-wrap"><span class="dg-kicker"><span class="t-th">คัดห้องตามแนว BTS สุขุมวิท</span><span class="t-en">The MoveCondo edit · rooms along BTS Sukhumvit</span></span></div>' +
        '<div class="dg-top dg-wrap">' +
          '<button type="button" class="dg-need-btn" data-dg-open-needs>' + SVG.sliders + '<span><span class="t-th">บอกความต้องการ</span><span class="t-en">Tell us what you need</span></span></button>' +
          '<a class="dg-fpill" href="#/search?q=' + encodeURIComponent('ทองหล่อ') + '"><span class="t-th">ทองหล่อ</span><span class="t-en">Thonglor</span></a>' +
          '<a class="dg-fpill" href="#/search?q=' + encodeURIComponent('อ่อนนุช') + '"><span class="t-th">อ่อนนุช</span><span class="t-en">On Nut</span></a>' +
          '<a class="dg-fpill" href="#/search?q=' + encodeURIComponent('เอกมัย') + '"><span class="t-th">เอกมัย</span><span class="t-en">Ekkamai</span></a>' +
          '<a class="dg-fpill" href="#/search?type=1"><span class="t-th">1 ห้องนอน</span><span class="t-en">1 bedroom</span></a>' +
          '<a class="dg-fpill" href="#/search?type=2"><span class="t-th">2 ห้องนอน</span><span class="t-en">2 bedrooms</span></a>' +
          '<a class="dg-fpill" href="' + BASE + 'buy/"><span class="t-th">คอนโดและบ้านขาย</span><span class="t-en">For sale</span></a>' +
          '<form class="dg-qsearch" role="search">' + SVG.search + '<input type="search" name="q" placeholder="ค้นหาคอนโด ย่าน หรือ BTS..." aria-label="ค้นหาคอนโด"><button type="submit"><span class="t-th">ค้นหา</span><span class="t-en">Search</span></button></form>' +
        '</div>' +
        '<div class="dg-track-wrap">' +
          '<button type="button" class="dg-arrow prev" aria-label="ก่อนหน้า">' + SVG.left + '</button>' +
          '<div class="dg-track" id="dgTrack">' + data.picked.map(function(l, i){ return feedSlideHTML(l, i, data.picked.length); }).join('') + '</div>' +
          '<button type="button" class="dg-arrow next" aria-label="ถัดไป">' + SVG.right + '</button>' +
        '</div>' +
        '<div class="dg-hint dg-wrap"><span><span class="t-th">← ปัดซ้ายขวาหรือกดลูกศรเพื่อดูห้องถัดไป →</span><span class="t-en">← Swipe or click arrows for the next room →</span></span><b><span class="t-th">' + data.picked.length + ' จาก ' + data.totalAvail + ' ห้องว่าง</span><span class="t-en">' + data.picked.length + ' of ' + data.totalAvail + ' available rooms</span></b></div>';
      vh.insertBefore(sec, vh.firstChild);

      sec.querySelector('.dg-qsearch').addEventListener('submit', function(e){
        e.preventDefault();
        var q = (this.querySelector('input').value || '').trim();
        if (q) location.hash = '#/search?q=' + encodeURIComponent(q);
      });
      var tr = sec.querySelector('#dgTrack');
      feedRooms = data.picked;
      feedRendered = data.picked.length;
      bindFeedTrack(tr);
      updateFeedWindow(tr);
      sec.querySelector('.dg-arrow.prev').addEventListener('click', function(){ tr.scrollBy({ left: -430, behavior: 'smooth' }); });
      sec.querySelector('.dg-arrow.next').addEventListener('click', function(){ tr.scrollBy({ left: 430, behavior: 'smooth' }); });
    }
    enhanceHeroSliders();
    ensureStationBar();
    if (!vh.querySelector('.dg-blog')) {
      var wrap = document.createElement('div');
      wrap.innerHTML = blogTeaserHTML();
      var contact = vh.querySelector('.contact-cta, #contact');
      vh.insertBefore(wrap.firstChild, contact || null);
    }
  }

  function enhanceCards(root){
    (root || document).querySelectorAll('article.card').forEach(function(card){
      if (card.classList.contains('mcc') || card.querySelector('.dg-mini')) return;
      var sl = card.querySelector('[data-listing]');
      var id = sl ? sl.getAttribute('data-listing') : null;
      if (!id) {
        var a = card.querySelector('a[href*="/rooms/mc-"]');
        var m = a && /\/rooms\/(mc-\d+)/i.exec(a.getAttribute('href'));
        if (m) id = m[1].toUpperCase();
      }
      if (!id || EXCLUDED_IDS[id]) return;
      var host = card.querySelector('.card-slider, .cover') || card;
      var mini = document.createElement('span');
      mini.className = 'dg-mini';
      mini.innerHTML =
        '<button type="button" class="m like" data-dg-like="' + id + '" aria-pressed="false" aria-label="ถูกใจ">' + SVG.heart + '</button>' +
        '<button type="button" class="m save" data-dg-save="' + id + '" aria-pressed="false" aria-label="บันทึก">' + SVG.book + '</button>' +
        (isDesktop ? desktopPhotoLineHTML(findRoom(id)) : '');
      host.appendChild(mini);
    });
    enhanceMobileGridCards(root);
  }


  function mobileCardEnglish(){
    return document.documentElement.classList.contains('mc-en') || !!(window.MC_I18N && window.MC_I18N.lang === 'en');
  }
  var mccMetaQueue = [], mccMetaFrame = 0, mccMeasure = null, mccObserver = null;
  function mobileCardTokens(parts){
    var tokens = [];
    parts.forEach(function(part, i){
      var chunks = part.match(/ชั้น\s*\S+|Fl\.\s*\S+|\d[\d.,]*\s*(?:ตร\.ม\.|sq\.m\.|ห้องนอน|bedrooms?|BR|นาที|minutes?|mins?|min|m\b)|\([^)]*\)|\S+/gi) || [part];
      var cursor = 0;
      chunks.forEach(function(w, j){
        var at = part.indexOf(w, cursor);
        var space = i > 0 || j > 0;
        if (j > 0) space = at > cursor;
        if (at >= 0) cursor = at + w.length;
        tokens.push({ text: w.replace(/\s+/g, '\u00a0'), space: space,
          sep: j === chunks.length - 1 && i < parts.length - 1 });
      });
    });
    return tokens;
  }
  var mccCompactMeta = false;
  function mobileCardTokenText(t){
    return t.text + (t.sep && !t.endLine ? (mccCompactMeta ? '\u202f·\u202f' : '\u00a0·') : '');
  }
  function mobileCardRenderMeta(el, parts, layout){
    var frag = document.createDocumentFragment();
    function append(target, tokens){
      tokens.forEach(function(t, i){
        if (t.space && (!layout || i > 0) && !(mccCompactMeta && i > 0 && tokens[i - 1].sep)) target.appendChild(document.createTextNode(' '));
        var text = mobileCardTokenText(t);
        if (t.text.length > 28 && t.text.charAt(0) !== '(') target.appendChild(document.createTextNode(text));
        else {
          var sp = document.createElement('span');
          sp.className = 'mcc-nw';
          sp.textContent = text;
          target.appendChild(sp);
        }
      });
    }
    if (layout) {
      layout.forEach(function(line){
        var div = document.createElement('span');
        div.className = 'mcc-line';
        append(div, line);
        frag.appendChild(div);
      });
    } else append(frag, mobileCardTokens(parts));
    el.textContent = '';
    el.appendChild(frag);
  }
  function mobileCardSecondary(part){
    return /นาที|BTS|MRT|shuttle|ใกล้|^เดิน|\bmin\b|\bminutes?\b|\bwalk|\bnear\b/i.test(part);
  }
  function mobileCardLayout(parts, width, ctx){
    var lines = [[]], x = 0, space = ctx.measureText(' ').width;
    mobileCardTokens(parts).forEach(function(t){
      var w = ctx.measureText(mobileCardTokenText(t)).width;
      var prevLine = lines[lines.length - 1];
      var gap = t.space && x > 0 ? space : 0;
      if (mccCompactMeta && prevLine.length && prevLine[prevLine.length - 1].sep) gap = 0;
      if (x > 0 && x + gap + w > width) {
        var line = lines[lines.length - 1];
        if (line.length) line[line.length - 1].endLine = true;
        lines.push([]);
        x = w;
      } else x += gap + w;
      lines[lines.length - 1].push(t);
      if (x > width && w > width) {
        // Very long unbroken text: let the browser wrap it within the available width.
        lines.push([]);
        x = 0;
      }
    });
    if (lines.length > 1 && !lines[lines.length - 1].length) lines.pop();
    return lines;
  }
  function mobileCardMetaLines(parts, width, ctx){
    return mobileCardLayout(parts, width, ctx).length;
  }
  function mobileCardFindOrder(parts, width, ctx){
    if (parts.length > 5) return null;
    var best = null, bestScore = Infinity;
    function visit(chosen, rest){
      if (rest.length) {
        for (var i = 0; i < rest.length; i++) {
          var next = rest.slice();
          var item = next.splice(i, 1)[0];
          chosen.push(item);
          visit(chosen, next);
          chosen.pop();
        }
        return;
      }
      // Prefer keeping the neighbourhood on the first line.
      var layout = mobileCardLayout(chosen, width, ctx);
      if (layout.length > 2) return;
      var score = chosen.indexOf(parts[0]);
      chosen.forEach(function(v, i){ score += Math.abs(parts.indexOf(v) - i) * .1; });
      if (score < bestScore) { bestScore = score; best = chosen.slice(); }
    }
    visit([], parts.slice());
    return best;
  }
  function fitMobileCardMeta(){
    mccMetaFrame = 0;
    var queue = mccMetaQueue;
    mccMetaQueue = [];
    if (isDesktop || !window.matchMedia('(max-width: 1023px)').matches) return;
    if (!mccMeasure) mccMeasure = document.createElement('canvas').getContext('2d');
    // Read layout first, then write, to avoid repeated layout passes.
    var sizes = [];
    queue.forEach(function(el){
      if (!el.isConnected || !el.__mccParts) return;
      var width = el.clientWidth;
      if (!width) {
        if (mccObserver) mccObserver.observe(el);
        return;
      }
      sizes.push({ el: el, width: width });
    });
    var font = '';
    if (sizes.length) {
      var cs = getComputedStyle(sizes[0].el);
      font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    }
    if (!mccMeasure) return;
    mccMeasure.font = font;
    sizes.forEach(function(item){
      var el = item.el, parts = el.__mccParts.slice();
      var width = Math.max(1, item.width - 2);
      // Remove secondary travel information before touching core room details.
      while (mobileCardMetaLines(parts, width, mccMeasure) > 2) {
        var drop = -1;
        for (var i = parts.length - 1; i >= 0; i--) {
          if (mobileCardSecondary(parts[i])) { drop = i; break; }
        }
        if (drop < 0) break;
        parts.splice(drop, 1);
      }
      if (mobileCardMetaLines(parts, width, mccMeasure) > 2) {
        parts = mobileCardFindOrder(parts, width, mccMeasure) || parts;
      }
      mccCompactMeta = false;
      if (mobileCardMetaLines(parts, width, mccMeasure) > 2) {
        mccCompactMeta = true;
        if (mobileCardMetaLines(parts, width, mccMeasure) > 2) {
          var compactOrder = mobileCardFindOrder(parts, width, mccMeasure);
          if (compactOrder) parts = compactOrder;
          else mccCompactMeta = false;
        }
      }
      var layout = mobileCardLayout(parts, width, mccMeasure);
      var compact = mccCompactMeta;
      var key = (compact ? 'c:' : '') + layout.map(function(line){
        return line.map(mobileCardTokenText).join(' ');
      }).join('\n');
      if (el.__mccShown !== key) {
        mccCompactMeta = compact;
        mobileCardRenderMeta(el, parts, layout);
        el.__mccShown = key;
      }
      mccCompactMeta = false;
      el.classList.toggle('mcc-meta-full', layout.length > 2);
    });
  }
  function queueMobileCardMeta(el){
    if (mccMetaQueue.indexOf(el) < 0) mccMetaQueue.push(el);
    if (!mccMetaFrame) mccMetaFrame = requestAnimationFrame(fitMobileCardMeta);
  }
  if (!isDesktop && typeof IntersectionObserver !== 'undefined') {
    mccObserver = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if (entry.isIntersecting) {
          mccObserver.unobserve(entry.target);
          queueMobileCardMeta(entry.target);
        }
      });
    });
  }
  function refitMobileCardMeta(){
    document.querySelectorAll('article.mcc .dg-sub, article.mcc .card-body .meta').forEach(function(el){
      if (el.__mccParts) queueMobileCardMeta(el);
    });
  }
  if (!isDesktop) {
    var mccLastWidth = window.innerWidth;
    window.addEventListener('resize', function(){
      if (window.innerWidth === mccLastWidth) return;
      mccLastWidth = window.innerWidth;
      refitMobileCardMeta();
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refitMobileCardMeta);
    if (document.fonts && document.fonts.addEventListener) {
      document.fonts.addEventListener('loadingdone', refitMobileCardMeta);
    }
  }
  function mobileCardMeta(el, text){
    var en = mobileCardEnglish();
    if (!text) return;
    if (en && window.MC_I18N) text = window.MC_I18N.t(text);
    var parts = String(text).split(/\s*·\s*/).map(function(x){ return x.trim(); }).filter(Boolean);
    el.setAttribute('data-i18n-skip', '');
    el.__mccParts = parts;
    el.__mccShown = parts.join(' · ');
    mobileCardRenderMeta(el, parts);
    queueMobileCardMeta(el);
  }
  function mobileCardThaiDate(iso){
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    if (!m || typeof TH_MON_SHORT === 'undefined') return String(iso || '');
    return Number(m[3]) + ' ' + TH_MON_SHORT[Number(m[2]) - 1];
  }
  function mobileCardEnglishDate(iso){
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    if (!m) return String(iso || '');
    var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return Number(m[3]) + ' ' + months[Number(m[2])-1];
  }
  function mobileCardEnglishChecked(el, iso){
    el.innerHTML = '<svg class="mcc-clock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span class="mcc-sr">Checked</span> ' + mobileCardEnglishDate(iso);
  }
  function mobileCardPrice(card){
    var en = mobileCardEnglish();
    card.querySelectorAll('.card-body .price').forEach(function(price){
      var nodes = [], tw = document.createTreeWalker(price, NodeFilter.SHOW_TEXT), n;
      while ((n = tw.nextNode())) nodes.push(n);
      nodes.forEach(function(node){
        var v = node.nodeValue || '';
        var m = /^(.*?)\s*(บาท\s*\/\s*เดือน|THB\s*\/\s*month|฿\s*\/\s*month)\s*$/i.exec(v);
        if (!m) return;
        var small = document.createElement('small');
        small.className = 'mcc-unit';
        small.setAttribute('data-i18n-skip', '');
        small.textContent = en ? '/month' : '/เดือน';
        node.nodeValue = m[1];
        node.parentNode.insertBefore(small, node.nextSibling);
      });
    });
  }
  function mobileCardLabels(scope){
    var en = mobileCardEnglish();
    scope.querySelectorAll('.dg-act.like,.dg-act.save,.dg-act.line').forEach(function(b){
      if (b.classList.contains('like')) b.setAttribute('aria-label', en ? 'Like' : 'ถูกใจ');
      else if (b.classList.contains('save')) b.setAttribute('aria-label', en ? 'Save' : 'บันทึก');
      else b.setAttribute('aria-label', en ? 'Contact on LINE' : 'ติดต่อทาง LINE');
    });
  }
  function enhanceMobileGridCards(root){
    if (isDesktop || !window.matchMedia('(max-width: 1023px)').matches) return;
    var scope = root || document, en = mobileCardEnglish();
    scope.querySelectorAll('.dg-keep-grid > .dg-slide:not(.mc-pc-card)').forEach(function(card){
      var ph = card.querySelector(':scope > .dg-ph');
      var meta = card.querySelector(':scope > .dg-meta');
      if (!ph || !meta) return;
      card.classList.add('mc-pc-card');
      card.parentElement.classList.add('mc-pc-grid');
      var acts = document.createElement('span');
      acts.className = 'dg-mini';
      var id = card.getAttribute('data-dg-id');
      if (!EXCLUDED_IDS[id]) {
        acts.innerHTML =
          '<button type="button" class="m like" data-dg-like="' + id + '" aria-pressed="false" aria-label="ถูกใจ">' + SVG.heart + '</button>' +
          '<button type="button" class="m save" data-dg-save="' + id + '" aria-pressed="false" aria-label="บันทึก">' + SVG.book + '</button>' +
          desktopPhotoLineHTML(findRoom(id));
      }
      ph.appendChild(acts);
      meta.querySelectorAll('.dg-acts').forEach(function(e){ e.remove(); });
      card.querySelectorAll('[data-dg-like]').forEach(function(e){ e.setAttribute('aria-label', en ? 'Like' : 'ถูกใจ'); });
      card.querySelectorAll('[data-dg-save]').forEach(function(e){ e.setAttribute('aria-label', en ? 'Save' : 'บันทึก'); });
    });

    scope.querySelectorAll('article.card').forEach(function(card){
      if (card.classList.contains('mc-pc-card')) return;
      var host = card.querySelector(':scope > .card-slider, :scope > .cover');
      var body = card.querySelector(':scope > .card-body');
      if (!host || !body || !findRoom(host.getAttribute('data-listing'))) return;
      card.classList.add('mc-pc-card');
      if (card.parentElement) card.parentElement.classList.add('mc-pc-grid');
      var mini = card.querySelector('.dg-mini');
      if (mini && !mini.querySelector('.dg-photo-line')) mini.insertAdjacentHTML('beforeend', desktopPhotoLineHTML(findRoom(host.getAttribute('data-listing'))));
    });
  }
  document.addEventListener('click', function(e){
    if (isDesktop || !window.matchMedia('(max-width: 1023px)').matches || e.defaultPrevented) return;
    var t = e.target;
    if (!t || !t.closest) return;
    var card = t.closest('article.mc-pc-card');
    if (!card || t.closest('a,button,input,select,textarea,label,[role="button"]')) return;
    if (window.getSelection && String(window.getSelection()).length) return;
    var link = card.querySelector(':scope > .card-body, .dg-meta h2 a');
    if (link) link.click();
  });

  function enhanceRoomPage(){
    var m = /\/rooms\/(mc-\d+)/i.exec(location.pathname);
    if (!m) return;
    var id = m[1].toUpperCase();
    var stage = document.querySelector('.gallery-hero #galleryStage') || document.getElementById('galleryStage');
    if (stage) {
      if (!stage.querySelector('.dg-room-photo-acts')) {
        var roomActs = document.createElement('span');
        roomActs.className = 'dg-mini dg-room-photo-acts';
        var roomEn = mobileCardEnglish();
        roomActs.innerHTML =
          '<button type="button" class="m like" data-dg-like="' + id + '" aria-pressed="false" aria-label="' + (roomEn ? 'Like' : 'ถูกใจ') + '">' + SVG.heart + '</button>' +
          '<button type="button" class="m save" data-dg-save="' + id + '" aria-pressed="false" aria-label="' + (roomEn ? 'Save' : 'บันทึก') + '">' + SVG.book + '</button>';
        stage.appendChild(roomActs);
      }
    }
    var mainCol = document.querySelector('.detail-grid > div:first-child');
    if (mainCol && !mainCol.querySelector('.dg-nearby-guide')) {
      var room = findRoom(m[1].toUpperCase()) || {};
      var areaGuides = [{"th": "ทองหล่อ", "en": "Thonglor", "slug": "thonglor", "st": "bts-thong-lo", "img": "images/guides/thonglor.webp"}, {"th": "เอกมัย", "en": "Ekkamai", "slug": "ekkamai", "st": "bts-ekkamai", "img": "images/guides/ekkamai.webp"}, {"th": "อ่อนนุช", "en": "On Nut", "slug": "on-nut", "st": "bts-on-nut", "img": "images/guides/on-nut.webp"}, {"th": "พระโขนง", "en": "Phra Khanong", "slug": "phra-khanong", "st": "bts-phra-khanong", "img": "images/guides/phra-khanong.webp"}, {"th": "พร้อมพงษ์", "en": "Phrom Phong", "slug": "phrom-phong", "st": "bts-phrom-phong", "img": "images/guides/phrom-phong.webp"}, {"th": "อโศก", "en": "Asoke", "slug": "asoke", "st": "bts-asok", "img": "images/guides/asoke.webp"}, {"th": "พระราม 9", "en": "Rama 9", "slug": "rama-9", "st": "mrt-phra-ram-9", "img": "images/guides/rama-9.webp"}];
      var nearby = null, k;
      for (k = 0; k < areaGuides.length && !nearby; k++) {
        var stInfo = STATION_ORDER.filter(function(st){ return st.slug === areaGuides[k].st; })[0];
        if (stInfo && room.transit === stInfo.key) nearby = areaGuides[k];
      }
      for (k = 0; k < areaGuides.length && !nearby; k++) {
        if (room.area === areaGuides[k].th) nearby = areaGuides[k];
      }
      var guideHref = BASE + 'guides/' + (nearby ? nearby.slug + '/' : '');
      var guideImg = nearby ? nearby.img : areaGuides[0].img;
      var sec = document.createElement('section');
      sec.className = 'dg-nearby-guide';
      sec.innerHTML = '<h2><span class="t-th">ใช้ชีวิตแถวนี้</span><span class="t-en">Living nearby</span></h2>' +
        '<a class="dg-art" href="' + guideHref + '"><img src="' + thumbUrl(BASE + guideImg) + '" alt="" loading="lazy" decoding="async"><div>' +
          '<div class="k"><span class="t-th">คู่มือใช้ชีวิตย่าน</span><span class="t-en">Neighbourhood guide</span></div>' +
          (nearby ?
            '<h3><span class="t-th">ใช้ชีวิตย่าน' + nearby.th + ': ร้านอาหาร ห้าง ฟิตเนส และสปา</span><span class="t-en">Living in ' + nearby.en + ': food, malls, fitness and spa</span></h3>' :
            '<h3><span class="t-th">บทความและคู่มือใช้ชีวิต</span><span class="t-en">Guides &amp; neighbourhood life</span></h3>') +
        '</div></a>';
      mainCol.appendChild(sec);
    }
  }

  // Saved page renderer
  function currentSavedTab(){
    var b = document.querySelector('.dg-stab.on');
    return b ? b.dataset.tab : 'saved';
  }
  function shareText(tab){
    var ids = load(tab).map(findRoom).filter(Boolean);
    var lines = [tab === 'saved' ? 'ห้องที่บันทึกไว้จาก MoveCondo' : 'ห้องที่ถูกใจจาก MoveCondo'];
    ids.forEach(function(r, i){
      var url = new URL(rHref(r.id), location.origin).href;
      lines.push((i + 1) + '. ' + r.project + ' · ' + fmtPrice(r.price) + ' บาท/เดือน · ' + r.area + ' · ' + (r.type || r.beds) + ' ' + url);
    });
    return lines.join('\n');
  }
  function renderSavedPage(){
    var sl = document.getElementById('dgSavedList');
    var ll = document.getElementById('dgLikedList');
    if (!sl || !ll) return;
    ['saved', 'liked'].forEach(function(t){
      var box = t === 'saved' ? sl : ll;
      var rooms = load(t).map(findRoom).filter(Boolean);
      if (!rooms.length) {
        box.innerHTML = '<div class="dg-empty"><p><span class="t-th">' +
          (t === 'saved' ? 'ยังไม่มีห้องที่บันทึกไว้ กด “บันทึก” ที่ห้องระหว่างปัดดูได้เลย' : 'ยังไม่มีห้องที่ถูกใจ กด “ถูกใจ” ที่ห้องที่ชอบได้เลย') +
          '</span><span class="t-en">' +
          (t === 'saved' ? 'No saved rooms yet. Tap Save on a room while swiping.' : 'No liked rooms yet. Tap Like on a room you like.') +
          '</span></p><a class="dg-submit" href="' + BASE + '"><span class="t-th">กลับไปปัดดูห้อง</span><span class="t-en">Start swiping</span></a></div>';
      } else {
        box.innerHTML = rooms.map(function(r){
          var rm = '<button type="button" class="dg-rm" data-dg-remove="' + t + '" data-id="' + r.id + '"><span class="t-th">' + (t === 'saved' ? 'เอาออก' : 'เลิกถูกใจ') + '</span><span class="t-en">' + (t === 'saved' ? 'Remove' : 'Unlike') + '</span></button>';
          var sv = t === 'liked' ? '<button type="button" class="dg-sv-btn" data-dg-save="' + r.id + '" aria-pressed="false"><span class="lbl-off"><span class="t-th">บันทึก</span><span class="t-en">Save</span></span><span class="lbl-on"><span class="t-th">บันทึกแล้ว</span><span class="t-en">Saved</span></span></button>' : '';
          return '<article class="dg-si">' +
            '<a class="dg-si-img" href="' + rHref(r.id) + '"><img src="' + thumbUrl(rImg(r.id)) + '" alt="' + r.project + '" loading="lazy" decoding="async">' + badgeHTML(r) + '</a>' +
            '<div class="dg-si-b">' +
              '<h3><a href="' + rHref(r.id) + '">' + r.project + '</a></h3>' +
              '<div class="dg-price">' + fmtPrice(r.price) + ' <small><span class="t-th">บาท/เดือน</span><span class="t-en">THB/month</span></small></div>' +
              '<div class="dg-sub">' + subHTML(r) + '</div>' + checkedHTML(r) +
              '<div class="dg-si-acts">' + sv + rm + '</div>' +
            '</div></article>';
        }).join('');
      }
    });
    var tab = currentSavedTab();
    var sb = document.getElementById('dgShareBox');
    if (sb) sb.hidden = load(tab).length === 0;
    var aLine = document.getElementById('dgShareLine');
    if (aLine) aLine.href = 'https://line.me/R/msg/text/?' + encodeURIComponent(shareText(tab));

    var more = document.getElementById('dgKeepSwiping');
    if (more && !more.children.length) {
      var picks = pickFeedRooms().picked.slice(0, 4);
      more.innerHTML = picks.map(function(l, i){ return feedSlideHTML(l, i, picks.length); }).join('');
    }
  }

  // Guides page live Thonglor rooms renderer
  function renderGuidesRooms(){
    var box = document.getElementById('dgGuideRooms');
    if (!box) return;
    var rooms = getListings().filter(function(l){
      return l.status === 'AVAILABLE' && l.area === 'ทองหล่อ' && !EXCLUDED_IDS[l.id] && !(typeof soonFrom === 'function' && soonFrom(l));
    });
    rooms.sort(function(a, b){ return String(b.lastVerified || '').localeCompare(String(a.lastVerified || '')); });
    var cntEl = document.getElementById('dgThonglorCount');
    if (cntEl) cntEl.textContent = rooms.length;
    var top4 = rooms.slice(0, 4);
    box.innerHTML = top4.map(function(l, i){ return feedSlideHTML(l, i, top4.length); }).join('');
  }

  // Hero photo slider — desktop only
  var HERO_ROOMS = [
    { id:'MC-429', file:'6.webp', pos:'60% 45%' },
    { id:'MC-430', file:'1.webp', pos:'60% 50%' },
    { id:'MC-066', file:'1.webp', pos:'50% 55%' },
    { id:'MC-281', file:'2.webp', pos:'65% 50%' },
    { id:'MC-286', file:'1.webp', pos:'55% 50%' },
    { id:'MC-399', file:'1.webp', pos:'55% 55%' }
  ];
  var HERO_THONGLOR = [
    { id:'MC-429', file:'6.webp', pos:'60% 45%' },
    { id:'MC-433', file:'1.webp', pos:'55% 50%' },
    { id:'MC-094', file:'1.webp', pos:'55% 50%' },
    { id:'MC-429', file:'4.webp', pos:'60% 50%' }
  ];
  var HERO_SALE = [
    { slug:'rhythm-ekkamai-2-bed', file:2, pos:'50% 50%' },
    { slug:'le-luk-condominium-2-bed', file:2, pos:'60% 50%' },
    { slug:'house-soi-soonvijai-2-bed', file:1, pos:'50% 50%' },
    { slug:'blocs-77-1-bed', file:1, pos:'55% 50%' },
    { slug:'noble-state-39-1-bed', file:1, pos:'50% 50%' }
  ];

  function heroEsc(v){
    return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function heroLang(th, en){
    return '<span class="t-th">' + heroEsc(th) + '</span><span class="t-en">' + heroEsc(en) + '</span>';
  }
  function heroRentalSlides(list){
    var out = [{
      src: BASE + 'images/hero-skyline.webp',
      project: 'วิวเมืองกรุงเทพฯ · แนวรถไฟฟ้า BTS สุขุมวิท',
      area: 'สุขุมวิท',
      href: '#listings',
      pos: '50% 45%'
    }];
    return out.concat((list || []).map(function(p){
      var l = findRoom(p.id);
      if (!l || l.status !== 'AVAILABLE' || EXCLUDED_IDS[l.id]) return null;
      if (typeof soonFrom === 'function' && soonFrom(l)) return null;
      if (/^\d{4}-\d{2}-\d{2}$/.test(l.available || '') && typeof todayISO === 'function' && l.available > todayISO()) return null;
      return { src:rImg(l.id,p.file), project:l.project, area:l.area, href:rHref(l.id), pos:p.pos };
    }).filter(Boolean));
  }
  function heroSaleSlides(){
    var sales = (typeof SALE_LISTINGS !== 'undefined' && Array.isArray(SALE_LISTINGS)) ? SALE_LISTINGS : [];
    return HERO_SALE.map(function(p){
      var s = sales.find(function(x){ return x.slug === p.slug; });
      if (!s || !s.photos || !s.photos[p.file - 1]) return null;
      if (s.rentRoomSlug && EXCLUDED_IDS[String(s.rentRoomSlug).toUpperCase()]) return null;
      return { src:BASE + s.photos[p.file - 1], project:s.project, area:s.area, href:BASE + 'buy/' + s.slug + '/', pos:p.pos };
    }).filter(Boolean);
  }

  function buildHeroSlider(hero, slides){
    var media = document.createElement('div');
    media.className = 'dghs-media';
    media.setAttribute('aria-hidden','true');
    slides.forEach(function(s,i){
      var im = document.createElement('img');
      im.alt = '';
      im.decoding = 'async';
      im.width = 1080; im.height = 810;
      im.style.objectPosition = s.pos || '50% 50%';
      if (i === 0) {
        im.className = 'is-active';
        im.loading = 'eager';
        im.setAttribute('fetchpriority','high');
        im.src = s.src;
      } else {
        im.loading = 'lazy';
        im.setAttribute('data-src',s.src);
      }
      media.appendChild(im);
    });
    var fade = document.createElement('div');
    fade.className = 'dghs-fade';
    fade.setAttribute('aria-hidden','true');
    hero.insertBefore(media, hero.firstChild);
    hero.insertBefore(fade, media.nextSibling);
    hero.setAttribute('role','region');
    hero.setAttribute('aria-roledescription','carousel');
    hero.setAttribute('aria-label','รูปภาพห้อง MoveCondo / MoveCondo photos');

    var bar = document.createElement('div');
    bar.className = 'dghs-bar';
    var captions = slides.map(function(s,i){
      var enLabel = heroEsc(s.project) + ' · ';
      return '<a class="dghs-caption" href="' + heroEsc(s.href) + '" data-hero-caption="' + i + '"' + (i ? ' hidden aria-hidden="true"' : '') + '>' +
        '<span>' + enLabel + heroLang(s.area, AREA_EN[s.area] || s.area) + '</span>' + SVG.right + '</a>';
    }).join('');
    var dots = slides.map(function(s,i){
      return '<button type="button" class="dghs-dot' + (i === 0 ? ' is-active' : '') + '" data-hero-dot="' + i + '" aria-label="รูปที่ ' + (i+1) + ' / Photo ' + (i+1) + '" aria-current="' + (i === 0 ? 'true' : 'false') + '"><span></span></button>';
    }).join('');
    bar.innerHTML = '<div class="dghs-captions">' + captions + '</div>' +
      (slides.length > 1 ?
      '<div class="dghs-controls">' +
        '<button type="button" class="dghs-btn dghs-prev" aria-label="รูปก่อนหน้า / Previous photo">' + SVG.left + '</button>' +
        '<div class="dghs-dots">' + dots + '</div>' +
        '<button type="button" class="dghs-btn dghs-next" aria-label="รูปถัดไป / Next photo">' + SVG.right + '</button>' +
        '<button type="button" class="dghs-btn dghs-pause" aria-label="หยุดเลื่อนอัตโนมัติ / Pause slideshow" aria-pressed="false"></button>' +
      '</div>' : '');
    hero.appendChild(bar);
    if (slides.length < 2) return;

    var imgs = Array.prototype.slice.call(media.querySelectorAll('img'));
    var dotEls = bar.querySelectorAll('.dghs-dot');
    var capEls = bar.querySelectorAll('.dghs-caption');
    var pauseBtn = bar.querySelector('.dghs-pause');
    var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var desktop = window.matchMedia('(min-width: 1024px)');
    var current = 0, request = 0, timer = null, cleanupTimer = null;
    var hovered = false, focused = false, userPaused = false, inView = true;

    function loadImage(i){
      var im = imgs[i];
      if (!im.getAttribute('src')) im.src = im.getAttribute('data-src');
      if (im.complete) return Promise.resolve(im.naturalWidth > 0);
      return new Promise(function(resolve){
        im.addEventListener('load',function(){ resolve(true); },{once:true});
        im.addEventListener('error',function(){ resolve(false); },{once:true});
      });
    }
    function paused(){
      var modal = document.getElementById('dgNeedsSheet');
      return !inView || hovered || focused || userPaused || motion.matches ||
        document.hidden || (modal && !modal.hidden);
    }
    if (typeof IntersectionObserver !== 'undefined') {
      var io = new IntersectionObserver(function(entries){
        if (!hero.isConnected) { io.disconnect(); return; }
        var vis = entries.some(function(e){ return e.isIntersecting; });
        if (vis !== inView) {
          inView = vis;
          if (inView) schedule(); else { clearTimeout(timer); timer = null; }
        }
      }, { threshold: 0.05 });
      io.observe(hero);
    }
    function schedule(){
      clearTimeout(timer);
      timer = null;
      if (!hero.isConnected) return;
      if (motion.matches || userPaused) return;
      timer = setTimeout(function(){
        if (!hero.isConnected) return;
        if (!paused()) go(current + 1, 1);
        else schedule();
      },5000);
    }
    function paintPause(){
      var stopped = userPaused || motion.matches;
      pauseBtn.hidden = motion.matches;
      pauseBtn.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
      pauseBtn.setAttribute('aria-label', stopped ? 'เล่นสไลด์อัตโนมัติ / Play slideshow' : 'หยุดเลื่อนอัตโนมัติ / Pause slideshow');
      pauseBtn.innerHTML = stopped ?
        '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>' :
        '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zm6.5 0H17v14h-3.5z"/></svg>';
    }
    function go(index, direction){
      var next = (index + slides.length) % slides.length;
      var token = ++request;
      schedule();
      if (next === current) return;
      var attempts = 0;
      function attempt(n){
        loadImage(n).then(function(ok){
          if (token !== request || !hero.isConnected) return;
          if (!ok) {
            attempts++;
            var following = (n + (direction || 1) + slides.length) % slides.length;
            if (attempts < slides.length && following !== current) attempt(following);
            return;
          }
          var prev = current;
          imgs.forEach(function(im){ im.classList.remove('is-leaving'); });
          imgs[n].style.transform = '';
          imgs[n].classList.toggle('from-prev', (direction || 1) < 0);
          imgs[prev].classList.remove('is-active');
          imgs[prev].classList.add('is-leaving');
          imgs[n].classList.add('is-active');
          current = n;
          hero.setAttribute('data-hero-index', String(n));
          dotEls.forEach(function(d,i){
            d.classList.toggle('is-active',i === n);
            d.setAttribute('aria-current',i === n ? 'true' : 'false');
          });
          capEls.forEach(function(c,i){
            c.hidden = i !== n;
            if (i === n) c.removeAttribute('aria-hidden'); else c.setAttribute('aria-hidden','true');
          });
          if (!isDesktop) {
            clearTimeout(cleanupTimer);
            cleanupTimer = setTimeout(function(){
              imgs.forEach(function(im, idx){
                if (idx !== current && im.getAttribute('src')) {
                  im.classList.remove('is-leaving');
                  im.removeAttribute('src');
                }
              });
            }, 900);
          }
          schedule();
        });
      }
      attempt(next);
    }
    hero.setAttribute('data-hero-index','0');
    bar.querySelector('.dghs-prev').addEventListener('click',function(){ go(current-1,-1); });
    bar.querySelector('.dghs-next').addEventListener('click',function(){ go(current+1,1); });
    dotEls.forEach(function(d,i){ d.addEventListener('click',function(){ go(i,i >= current ? 1 : -1); }); });
    pauseBtn.addEventListener('click',function(){ userPaused = !userPaused; paintPause(); schedule(); });
    hero.addEventListener('mouseenter',function(){ hovered = true; });
    hero.addEventListener('mouseleave',function(){ hovered = false; schedule(); });
    hero.addEventListener('focusin',function(e){
      focused = !!(e.target && (e.target.matches('input,select,textarea') || e.target.matches(':focus-visible')));
    });
    hero.addEventListener('focusout',function(e){
      if (!e.relatedTarget || !hero.contains(e.relatedTarget)) {
        focused = false;
        schedule();
      }
    });
    document.addEventListener('visibilitychange',function onvis(){
      if (!hero.isConnected) { document.removeEventListener('visibilitychange',onvis); return; }
      schedule();
    });
    function onMotion(){
      if (!hero.isConnected) {
        if (motion.removeEventListener) motion.removeEventListener('change',onMotion);
        return;
      }
      paintPause(); schedule();
    }
    if (motion.addEventListener) motion.addEventListener('change',onMotion);
    paintPause();
    schedule();

    var sx = 0, sy = 0, swiping = false;
    hero.addEventListener('touchstart', function(e){
      if (!e.touches || e.touches.length !== 1) return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; swiping = true;
    }, {passive:true});
    hero.addEventListener('touchend', function(e){
      if (!swiping) return;
      swiping = false;
      var t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      var dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      if (dx < 0) go(current + 1, 1); else go(current - 1, -1);
    }, {passive:true});
  }

  // Mobile hero headline (<1024px). Edit this one object to change the text.
  var MOBILE_HERO_HEADLINE = {
    th1: 'ค้นหาคอนโดที่ใช่ ในแบบที่คุณต้องการ',
    th2: 'ห้องว่างพร้อมเข้าอยู่ ย่านอ่อนนุช–อโศก และพระราม 9 · ทักไลน์ได้ทันที',
    en1: 'Find the right condo, your way',
    en2: 'Ready-to-move condos · On Nut–Asoke & Rama 9 · Chat on LINE'
  };

  function enhanceHeroSliders(){
    var feed = document.querySelector('#view-home .dg-feed');
    if (feed && !feed.querySelector('.dghs') && !feed.hasAttribute('data-hero-init')) {
      feed.setAttribute('data-hero-init','1');
      var slides = heroRentalSlides([{ id:'MC-096', file:'3.webp', pos:'50% 62%' }].concat(HERO_ROOMS));
      // Homepage starts with the sunset view; retain the existing skyline later in the slideshow.
      if (slides.length > 1) slides.push(slides.shift());
      if (slides.length) {
        var hero = document.createElement('section');
        hero.className = 'dghs dghs-home';
        var content = document.createElement('div');
        content.className = 'dghs-content dg-wrap';
        var intro = feed.querySelector('.dg-intro');
        var top = feed.querySelector('.dg-top');
        if (intro) content.appendChild(intro);
        var buy = typeof isBuyIntent === 'function' && isBuyIntent();
        var title = document.createElement('h2');
        title.className = 'dghs-title';
        title.innerHTML = (buy ? heroLang('ขายคอนโดและบ้าน ใกล้ BTS / MRT','Condos & houses for sale near BTS / MRT') : heroLang('คอนโดให้เช่า ใกล้ BTS / MRT','Condos for rent near BTS / MRT')) +
          '<em>' + (buy ? heroLang('ขายขาด ขายดาวน์ ขายใบจอง','Resale, down-payment and reservation sales') : heroLang('ห้องว่างจริง พร้อมเข้าอยู่','Verified available, ready to move in')) + '</em>';
        if (!isDesktop && !buy) {
          var mh = MOBILE_HERO_HEADLINE;
          title.innerHTML = heroLang(mh.th1, mh.en1) + '<em>' + heroLang(mh.th2, mh.en2) + '</em>';
        }
        content.appendChild(title);
        if (top) content.appendChild(top);
        if (!isDesktop) {
          var qform = content.querySelector('.dg-qsearch');
          var needsBtn = content.querySelector('.dg-need-btn');
          if (qform && needsBtn) {
            var qi = qform.querySelector('input');
            var oldSubmit = qform.querySelector('button[type="submit"]');
            var leftIcon = qform.querySelector(':scope > svg');
            var searchBtn = document.createElement('button');
            searchBtn.type = 'submit';
            searchBtn.className = 'dg-search-go';
            searchBtn.setAttribute('aria-label', 'ค้นหา / Search');
            searchBtn.title = 'ค้นหา / Search';
            if (leftIcon) {
              qform.insertBefore(searchBtn, leftIcon);
              searchBtn.appendChild(leftIcon);
            } else {
              qform.insertBefore(searchBtn, qform.firstChild);
            }
            var filterBtn = document.createElement('button');
            filterBtn.type = 'button';
            filterBtn.className = 'dg-search-filter';
            filterBtn.setAttribute('data-dg-open-needs', '');
            filterBtn.setAttribute('aria-haspopup', 'dialog');
            filterBtn.setAttribute('aria-controls', 'dgNeedsSheet');
            filterBtn.setAttribute('aria-label', document.documentElement.classList.contains('mc-en') ? 'Tell us what you need' : 'บอกความต้องการ');
            filterBtn.title = 'บอกความต้องการ / Tell us what you need';
            filterBtn.setAttribute('data-tip', document.documentElement.classList.contains('mc-en') ? 'Tell us what you need' : 'บอกความต้องการ');
            var icon = needsBtn.querySelector('svg');
            if (icon) filterBtn.appendChild(icon.cloneNode(true));
            if (oldSubmit) oldSubmit.replaceWith(filterBtn);
            else qform.appendChild(filterBtn);
            needsBtn.remove();
            if (qi) qi.setAttribute('enterkeyhint', 'search');
          }
          var tabs = document.querySelector('#view-home .hero .intent-tabs');
          if (tabs && !content.querySelector('.dg-intent')) {
            var clone = tabs.cloneNode(true);
            clone.classList.add('dg-intent');
            clone.removeAttribute('id');
            content.appendChild(clone);
          }
        }
        hero.appendChild(content);
        feed.insertBefore(hero,feed.firstChild);
        buildHeroSlider(hero,slides);
      }
    }

    var rel = location.pathname.indexOf(BASE) === 0 ? location.pathname.slice(BASE.length) : location.pathname.replace(/^\//,'');
    if (rel === 'buy/' || rel === 'buy' || rel === 'buy/index.html') {
      wrapHeroHeader(document.querySelector('#main > header.page-intro'), 'dghs-sale', heroSaleSlides());
    } else if (rel === 'guides/' || rel === 'guides' || rel === 'guides/index.html') {
      wrapHeroHeader(document.querySelector('.dg-bhero'), 'dghs-blog', heroRentalSlides(HERO_THONGLOR));
    }
  }

  function wrapHeroHeader(hero, cls, slides){
    if (!hero || !slides.length || hero.classList.contains('dghs')) return;
    hero.classList.add('dghs',cls);
    var content;
    if (cls === 'dghs-blog') {
      var original = hero.querySelector(':scope > img');
      if (original) original.classList.add('dghs-original');
      content = hero.querySelector(':scope > .t');
    } else {
      content = document.createElement('div');
      while (hero.firstChild) content.appendChild(hero.firstChild);
      hero.appendChild(content);
    }
    content.classList.add('dghs-content');
    buildHeroSlider(hero,slides);
  }

  function runAll(){
    enhanceHeader();
    ensureNeedsModal();
    enhanceHome();
    enhanceHeroSliders();
    enhanceRoomPage();
    renderSavedPage();
    renderGuidesRooms();
    enhanceCards(document);
    placeMobileMap();
    syncButtons();
  }

  // Keep photo actions separate from the room link and carousel controls.
  ['click','dblclick','auxclick'].forEach(function(type){
    document.addEventListener(type,function(e){
      var b=e.target.closest && e.target.closest('.dg-photo-acts');
      if(!b)return;
      if(e.target.closest('.dg-photo-line'))return;
      e.preventDefault();
      if(type!=='click')e.stopPropagation();
    },true);
  });
  ['click','dblclick','auxclick'].forEach(function(type){
    document.addEventListener(type,function(e){
      if(e.target.closest && e.target.closest('.dg-photo-line'))e.stopPropagation();
    });
  });

  // Click delegation
  document.addEventListener('click', function(e){
    var b;
    if ((b = e.target.closest('[data-dg-like]'))) {
      e.preventDefault(); e.stopPropagation();
      var on = toggle('liked', b.getAttribute('data-dg-like'));
      syncButtons(); renderSavedPage();
      toast(on ? 'ถูกใจห้องนี้แล้ว' : 'เลิกถูกใจแล้ว', on ? 'Liked' : 'Like removed');
      return;
    }
    if ((b = e.target.closest('[data-dg-save]'))) {
      e.preventDefault(); e.stopPropagation();
      var on2 = toggle('saved', b.getAttribute('data-dg-save'));
      syncButtons(); renderSavedPage();
      toast(on2 ? 'บันทึกแล้ว · ดูได้ที่ “บันทึกไว้”' : 'เอาออกจากที่บันทึกไว้แล้ว', on2 ? 'Saved · see Saved rooms' : 'Removed from saved');
      return;
    }
    if ((b = e.target.closest('[data-dg-remove]'))) {
      e.preventDefault();
      toggle(b.getAttribute('data-dg-remove'), b.getAttribute('data-id'));
      syncButtons(); renderSavedPage();
      return;
    }
    if ((b = e.target.closest('.dg-stab'))) {
      document.querySelectorAll('.dg-stab').forEach(function(x){ x.classList.toggle('on', x === b); });
      var sl = document.getElementById('dgSavedList');
      var ll = document.getElementById('dgLikedList');
      if (sl) sl.hidden = b.dataset.tab !== 'saved';
      if (ll) ll.hidden = b.dataset.tab !== 'liked';
      renderSavedPage(); syncButtons();
      return;
    }
    if ((b = e.target.closest('[data-dg-station]'))) {
      var key = b.getAttribute('data-dg-station');
      applyStationFilter(stationFilter === key ? '' : key);
      return;
    }
    if (e.target.closest('[data-dg-open-needs]')) {
      var s = document.getElementById('dgNeedsSheet');
      if (s) s.hidden = false;
      return;
    }
    if (e.target.closest('[data-dg-close-needs]')) {
      var s2 = document.getElementById('dgNeedsSheet');
      if (s2) s2.hidden = true;
      return;
    }
    if (e.target.closest('#dgCopyList')) {
      var txt = shareText(currentSavedTab());
      if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(function(){});
      toast('คัดลอกรายการแล้ว', 'List copied');
      return;
    }
  });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape') {
      var s = document.getElementById('dgNeedsSheet');
      if (s) s.hidden = true;
    }
  });
  window.addEventListener('storage', function(){ syncButtons(); renderSavedPage(); });
  window.addEventListener('hashchange', function(){ setTimeout(runAll, 30); });

  // Observe SPA view updates inside #view-home / #view-results
  var main = document.getElementById('main');
  if (main && typeof MutationObserver !== 'undefined') {
    var timer = null;
    new MutationObserver(function(){
      if (_suppressMO || timer) return;
      timer = setTimeout(function(){
        timer = null;
        enhanceHome();
        enhanceCards(main);
        placeMobileMap();
        syncButtons();
      }, 40);
    }).observe(main, { childList: true, subtree: true });
  }

  // Deferred scripts run while the document is already "interactive", before app.js
  // renders on DOMContentLoaded. Wait until that render has finished, then reveal.
  var initialDone = false;
  function initialRun(){
    if (initialDone) return;
    initialDone = true;
    try { runAll(); }
    finally {
      if (window.__mcDgShow) window.__mcDgShow();
      else document.documentElement.classList.remove('mc-dg-wait');
    }
  }
  if (window.__mcAppWillRender && !window.__mcAppRendered) {
    window.MCDesktopGInitial = initialRun;
    window.addEventListener('load', initialRun, { once: true });
  } else {
    initialRun();
  }

  // Preview: full-screen project search. Nothing is built or fetched until it opens.
  (function(){
    var overlay = null, panel = null, input = null, content = null, status = null;
    var projects = [], stations = [], areas = [], limit = 30, timer = null;
    var triggerEl = null, pending = null, closing = false, session = 0;
    var near = null, nearBusy = false, savedY = 0, inertEls = [], pushed = false;
    var restoring = false;
    var PAGE = 30;

    function en(){ return document.documentElement.classList.contains('mc-en') || document.documentElement.lang === 'en'; }
    function t(th, eng){ return en() ? eng : th; }
    function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
    function norm(s){
      var v = String(s || '').toLowerCase();
      if (v.normalize) v = v.normalize('NFKC');
      return v.replace(/[\s\-–—_.,'’()/]+/g, '');
    }
    function icon(d){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
    var I = {
      x: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
      search: icon('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
      near: icon('<path d="m21 3-7.5 18-3.8-7.7L2 9.5 21 3Z"/><path d="m9.7 13.3 5-5"/>'),
      map: icon('<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15M15 6v15"/>'),
      pin: icon('<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>'),
      train: icon('<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M8 21l2-4m6 4-2-4M8.5 14h.01m7 0h.01"/>')
    };
    var extra = {
      'ทองหล่อ':['Thonglor','Thong Lo','ทองหลอ'],
      'อ่อนนุช':['On Nut','Onnut'],
      'อโศก':['Asoke','Asok'],
      'พระราม 9':['Rama 9','Phra Ram 9','พระรามเก้า'],
      'พร้อมพงษ์':['Phrom Phong','Prompong'],
      'พระโขนง':['Phra Khanong','Phrakhanong']
    };
    // Search-only spellings; project names are displayed exactly as listed.
    var projectWords = {
      'ideo':['ไอดีโอ','ไอเดโอ'], 'noble':['โนเบิล'], 'aspire':['แอสปาย','แอสไพร์'],
      'life':['ไลฟ์'], 'supalai':['ศุภาลัย','ศุภาลัย'], 'kawa':['คาวะ','คาว่า'],
      'mori':['โมริ'], 'oka':['โอกะ'], 'the base':['เดอะเบส'], 'rhythm':['ริธึ่ม','ริทึ่ม'],
      'chapter':['แชปเตอร์'], 'condo':['คอนโด']
    };
    function names(){ return (window.MC_I18N && window.MC_I18N.names) || {}; }
    function local(v){
      if (!v) return '';
      if (!en()) return v;
      var n = names();
      return n[v] || AREA_EN[v] || v;
    }
    function variants(v){
      var out = [v || ''];
      var n = names();
      if (n[v]) out.push(n[v]);
      if (AREA_EN[v]) out.push(AREA_EN[v]);
      Object.keys(extra).forEach(function(k){ if (String(v || '').indexOf(k) >= 0) out = out.concat(extra[k]); });
      if (typeof AREA_ALIASES !== 'undefined') {
        AREA_ALIASES.forEach(function(row){ if (row[0] === v) out = out.concat(row[1]); });
      }
      return out;
    }
    function searchable(list){ return list.map(norm).filter(Boolean).join('|'); }
    function has(text, q){ return text.indexOf(q) >= 0; }
    function countText(n){ return en() ? n + (n === 1 ? ' available room' : ' available rooms') : 'ว่าง ' + n + ' ห้อง'; }
    function mode(obj){
      return Object.keys(obj).sort(function(a,b){ return obj[b]-obj[a] || a.localeCompare(b,'th'); })[0] || '';
    }
    function build(){
      var pm = Object.create(null), sm = Object.create(null), am = Object.create(null);
      availableRooms().forEach(function(l){
        var name = String(l.project || '').trim();
        if (!name) return;
        var key = norm(name);
        var p = pm[key];
        if (!p) p = pm[key] = { name:name, count:0, areas:Object.create(null), stations:Object.create(null), aliases:[], lat:l.lat, lng:l.lng };
        p.count++;
        if (l.area) p.areas[l.area] = (p.areas[l.area] || 0) + 1;
        if (l.transit) p.stations[l.transit] = (p.stations[l.transit] || 0) + 1;
        [l.projectTh,l.projectEn,l.nameTh,l.nameEn].forEach(function(a){ if(a) p.aliases.push(a); });
        if (l.transit) sm[l.transit] = (sm[l.transit] || 0) + 1;
        if (l.area) am[l.area] = (am[l.area] || 0) + 1;
      });
      projects = Object.keys(pm).map(function(k){
        var p = pm[k];
        p.area = mode(p.areas); p.station = mode(p.stations);
        p.aliases.unshift(p.name);
        var lower = p.name.toLowerCase();
        // Translate place names within a project name so Thai and English both match.
        var translated = lower;
        var pairs = [];
        Object.keys(names()).forEach(function(th){
          if (th.indexOf('BTS ') !== 0 && th.indexOf('MRT ') !== 0 && names()[th]) pairs.push([String(names()[th]).toLowerCase(),th]);
        });
        Object.keys(extra).forEach(function(th){
          extra[th].forEach(function(alias){ if (/^[a-z0-9 ]+$/i.test(alias)) pairs.push([alias.toLowerCase(),th]); });
        });
        pairs.forEach(function(pair){
          if (lower.indexOf(pair[0]) >= 0) p.aliases.push(lower.split(pair[0]).join(pair[1]));
        });
        Object.keys(projectWords).forEach(function(w){
          if (lower.indexOf(w) >= 0) p.aliases = p.aliases.concat(projectWords[w]);
        });
        var loc = [];
        Object.keys(p.areas).concat(Object.keys(p.stations)).forEach(function(v){ loc = loc.concat(variants(v)); });
        p.nameIndex = searchable(p.aliases);
        p.index = searchable(p.aliases.concat(loc));
        delete p.areas; delete p.stations;
        return p;
      }).sort(function(a,b){ return b.count-a.count || a.name.localeCompare(b.name); });
      stations = Object.keys(sm).map(function(k){ return {kind:'station',name:k,count:sm[k],index:searchable(variants(k))}; })
        .sort(function(a,b){return b.count-a.count;});
      areas = Object.keys(am).map(function(k){ return {kind:'area',name:k,count:am[k],index:searchable([k,names()[k]||'',AREA_EN[k]||''].concat(extra[k]||[],typeof AREA_ALIASES !== 'undefined' ? (AREA_ALIASES.filter(function(r){return r[0]===k;})[0] || [k,[]])[1] : []))}; })
        .sort(function(a,b){return b.count-a.count;});
    }

    function distance(a,b,c,d){
      var r = Math.PI/180, x=(c-a)*r, y=(d-b)*r;
      var h=Math.sin(x/2)*Math.sin(x/2)+Math.cos(a*r)*Math.cos(c*r)*Math.sin(y/2)*Math.sin(y/2);
      return 12742*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
    }
    function distText(d){ return d < 1 ? Math.round(d*1000) + (en()?' m':' ม.') : d.toFixed(1) + (en()?' km':' กม.'); }
    function filteredProjects(q){
      var list = projects;
      if (q) list = list.filter(function(p){
        if (has(p.index,q)) return true;
        // Allow combined queries such as "ideo อ่อนนุช".
        var raw = input.value.trim().split(/\s+/).map(norm).filter(Boolean);
        return raw.length > 1 && raw.every(function(w){ return has(p.index,w); });
      });
      if (near) list = list.slice().sort(function(a,b){
        var ad = a.distance == null ? Infinity : a.distance;
        var bd = b.distance == null ? Infinity : b.distance;
        return ad === bd ? b.count-a.count : ad-bd;
      });
      else if(q) {
        list=list.slice().sort(function(a,b){
          var ar=has(a.nameIndex,q)?0:1, br=has(b.nameIndex,q)?0:1;
          return ar-br || b.count-a.count || a.name.localeCompare(b.name);
        });
      }
      return list;
    }

    var shownProjects = [], shownPlaces = [];
    function projectRow(p){
      var i = shownProjects.length; shownProjects.push(p);
      var sub=[local(p.area),local(p.station),countText(p.count)].filter(Boolean).join(' · ');
      var d=near && p.distance != null ? '<span class="mcps-distance">'+esc(distText(p.distance))+'</span>' : '';
      return '<li><button type="button" class="mcps-row" data-ps-project="'+i+'"><span class="mcps-pin">'+I.pin+'</span><span class="mcps-text"><b>'+esc(p.name)+'</b><span class="mcps-sub">'+esc(sub)+'</span></span>'+d+'</button></li>';
    }
    function render(){
      if(!overlay) return;
      clearTimeout(timer); timer=null;
      var q=norm(input.value);
      var list=filteredProjects(q);
      shownProjects=[]; shownPlaces=[];
      var html='';
      var secondary=[];
      if(q){
        var sq=q.replace(/^(bts|mrt)/,'');
        stations.forEach(function(s){ if(has(s.index,q) && secondary.length<6) secondary.push(s); });
        if(sq && sq!==q) stations.forEach(function(s){ if(secondary.indexOf(s)<0 && has(s.index,sq) && secondary.length<6) secondary.push(s); });
        areas.filter(function(a){return has(a.index,q);}).slice(0,4).forEach(function(a){secondary.push(a);});
      }
      var top=overlay.querySelector('.mcps-shortcuts');
      top.hidden=!!q;
      overlay.querySelector('.mcps-clear').hidden=!input.value;
      if(secondary.length){
        shownPlaces=secondary;
        html+='<section class="mcps-secondary" aria-label="'+esc(t('สถานีและย่าน','Stations and areas'))+'"><h3>'+t('สถานีและย่าน','Stations & areas')+'</h3><div class="mcps-chips">'+
          secondary.map(function(s,i){
            var label=s.kind==='area'?t('ย่าน'+s.name,local(s.name)):local(s.name);
            return '<button type="button" class="mcps-chip" data-ps-place="'+i+'">'+(s.kind==='station'?I.train:I.pin)+'<span>'+esc(label)+'</span></button>';
          }).join('')+'</div></section>';
      }
      if(list.length){
        html+='<div class="mcps-section"><h3>'+t('โครงการ','Projects')+'</h3><span>'+list.length+(en()?(list.length===1?' project':' projects'):' โครงการ')+'</span>'+
          (near?'<button type="button" data-ps-reset>'+t('เรียงตามจำนวนห้อง','Sort by availability')+'</button>':'')+'</div>';
        html+='<ul class="mcps-list">'+list.slice(0,limit).map(projectRow).join('')+'</ul>';
        if(list.length>limit) html+='<button type="button" class="mcps-more" data-ps-more>'+t('ดูเพิ่ม','Show more')+'</button>';
      } else if(!secondary.length){
        html+='<div class="mcps-empty">'+I.search+'<b>'+t('ไม่พบโครงการ ทำเล หรือสถานีที่ค้นหา','No matching projects, areas or stations')+'</b><p>'+t('ลองค้นหาด้วยชื่อโครงการ ย่าน หรือสถานีอื่น','Try another project name, area or station.')+'</p><button type="button" class="mcps-more" data-ps-clear>'+t('ล้างคำค้นหา','Clear search')+'</button></div>';
      }
      content.innerHTML=html;
    }
    function more(){
      var q=norm(input.value), list=filteredProjects(q), start=limit;
      limit+=PAGE;
      var ul=content.querySelector('.mcps-list');
      if(ul) ul.insertAdjacentHTML('beforeend',list.slice(start,limit).map(projectRow).join(''));
      var b=content.querySelector('[data-ps-more]');
      if(b && limit>=list.length) b.remove();
    }

    function message(th,eng){ if(status){status.textContent=t(th,eng);status.hidden=!status.textContent;} }
    function validCoord(lat,lng){return typeof lat==='number' && typeof lng==='number' && isFinite(lat) && isFinite(lng) && !(lat===0 && lng===0);}
    function locate(){
      if(nearBusy) return;
      input.blur();
      if(!navigator.geolocation){
        message('อุปกรณ์นี้ไม่รองรับการระบุตำแหน่ง คุณยังค้นหาโครงการได้ตามปกติ','Location is not available on this device. You can still search for projects.');
        return;
      }
      var id=session;
      nearBusy=true;
      message('กำลังค้นหาคอนโดใกล้คุณ…','Finding condos near you…');
      function fail(err){
        if(id!==session || !overlay) return;
        nearBusy=false;
        if(err && err.code===1) message('ไม่ได้รับอนุญาตให้เข้าถึงตำแหน่ง คุณยังค้นหาโครงการหรือเลือกบนแผนที่ได้','Location permission was denied. You can still search for projects or choose on the map.');
        else message('ไม่สามารถระบุตำแหน่งได้ในขณะนี้ กรุณาลองอีกครั้งหรือค้นหาโครงการ','Could not get your location. Please try again or search for a project.');
      }
      try{
        navigator.geolocation.getCurrentPosition(function(pos){
          if(id!==session || !overlay) return;
          var allHaveCoords=projects.every(function(p){return validCoord(p.lat,p.lng);});
          var loading=allHaveCoords?Promise.resolve({projects:{}}):fetch(BASE+'data/project-coords.json?v=20270103r2').then(function(r){if(!r.ok)throw new Error('coords');return r.json();});
          loading.then(function(d){
            if(id!==session || !overlay) return;
            var coords=d.projects||{}, missing=0;
            projects.forEach(function(p){
              var c=validCoord(p.lat,p.lng)?p:coords[p.name];
              if(c && validCoord(c.lat,c.lng)) p.distance=distance(pos.coords.latitude,pos.coords.longitude,c.lat,c.lng);
              else {p.distance=null;missing++;}
            });
            near=true;nearBusy=false;limit=PAGE;
            var th='เรียงโครงการจากใกล้คุณที่สุด',eng='Projects sorted by distance from you';
            if(missing){th+=' · โครงการที่ไม่มีข้อมูลตำแหน่งแสดงอยู่ท้ายรายการ';eng+=' · Projects without location data are listed last';}
            message(th,eng);
            render();scrollBody();
          }).catch(function(){
            if(id!==session || !overlay)return;
            nearBusy=false;
            message('ไม่สามารถโหลดตำแหน่งโครงการได้ กรุณาลองอีกครั้ง','Could not load project locations. Please try again.');
          });
        },fail,{enableHighAccuracy:false,timeout:10000,maximumAge:60000});
      }catch(e){fail(e);}
    }
    function scrollBody(){if(overlay)overlay.querySelector('.mcps-body').scrollTop=0;}

    function syncViewport(){
      if(!overlay || !window.visualViewport || isDesktop)return;
      var v=window.visualViewport;
      overlay.style.height=v.height+'px';
      overlay.style.top=v.offsetTop+'px';
    }
    function langUrl(url){
      if(!en())return url;
      var parts=url.split('#');
      var u=parts[0] || BASE;
      if(!/[?&]lang=en(?:&|$)/.test(u))u+=(u.indexOf('?')>=0?'&':'?')+'lang=en';
      return u+(parts.length>1?'#'+parts.slice(1).join('#'):'');
    }
    function isIndex(){
      return !!document.getElementById('view-home') && (location.pathname===BASE || location.pathname===BASE+'index.html');
    }
    function goHash(hash){
      if(isIndex()){
        if(location.hash===hash){
          window.dispatchEvent(new Event('hashchange'));
        }else location.hash=hash;
      }else location.href=langUrl(BASE+hash);
    }
    function pendingStation(){
      var h=location.hash||'';
      var idx=h.indexOf('#/?searchstation=');
      if(idx!==0)return;
      var key='';
      try{key=new URLSearchParams(h.slice(3)).get('searchstation')||'';}catch(e){}
      try{history.replaceState(history.state,'',location.pathname+location.search+'#/');}catch(e){}
      var tries=0;
      function apply(){
        if(document.getElementById('dgTrack') && (document.getElementById('dgStationBar') || isDesktop)){
          selectStation(key);
        }else if(++tries<40)setTimeout(apply,50);
      }
      apply();
    }
    function selectStation(key){
      applyStationFilter(key);
      var target=document.getElementById('dgStationBar') || document.getElementById('dgTrack');
      if(target){
        var header=document.querySelector('header.app');
        var offset=header?header.getBoundingClientRect().height+12:80;
        var y=target.getBoundingClientRect().top+window.scrollY-offset;
        window.scrollTo({top:Math.max(0,y),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
      }
    }
    function stationAction(key){
      var rail=STATION_ORDER.some(function(s){return s.key===key;});
      if(!rail){goHash('#/search?st='+encodeURIComponent(key));return;}
      if(isIndex() && document.getElementById('dgTrack') && location.hash.indexOf('#/search')!==0){selectStation(key);return;}
      goHash('#/?searchstation='+encodeURIComponent(key));
    }

    function destroy(restore){
      if(!overlay)return;
      session++;
      clearTimeout(timer);timer=null;
      if(input)input.blur();
      overlay.remove();
      overlay=panel=input=content=status=null;
      projects=[];stations=[];areas=[];shownProjects=[];shownPlaces=[];
      near=null;nearBusy=false;
      document.documentElement.classList.remove('mcps-open');
      inertEls.forEach(function(e){e.inert=false;});inertEls=[];
      if(window.visualViewport){
        window.visualViewport.removeEventListener('resize',syncViewport);
        window.visualViewport.removeEventListener('scroll',syncViewport);
      }
      if(window.scrollY!==savedY)window.scrollTo(0,savedY);
      if(restore && triggerEl && triggerEl.isConnected){
        restoring=true;
        try{triggerEl.focus({preventScroll:true});}catch(e){}
        if(triggerEl.matches && triggerEl.matches('input'))triggerEl.blur();
        restoring=false;
      }
      triggerEl=null;
    }
    function close(action){
      if(!overlay || closing)return;
      var cb=typeof action==='function'?action:null;
      destroy(!cb);
      if(pushed && history.state && history.state.mcProjectSearch){
        closing=true;
        pending={cb:cb};
        history.back();
      }else{
        pushed=false;
        if(cb)cb();
      }
    }
    window.addEventListener('popstate',function(e){
      if(closing){
        var p=pending;pending=null;
        // Let every popstate listener finish before opening another overlay or navigating.
        setTimeout(function(){
          closing=false;pushed=false;
          if(p && p.cb)p.cb();
        },0);
        return;
      }
      if(overlay){
        pushed=false;
        destroy(true);
      }else if(history.state && history.state.mcProjectSearch){
        var clean=Object.assign({},history.state);delete clean.mcProjectSearch;
        try{history.replaceState(clean,'',location.href);}catch(err){}
      }
    });
    window.addEventListener('hashchange',function(){
      if(overlay){pushed=false;destroy(false);}
      setTimeout(pendingStation,45);
    });

    function open(el){
      if(overlay || closing)return;
      if(typeof isBuyIntent==='function' && isBuyIntent() && el && el.closest('.hero-search'))return;
      triggerEl=el;
      savedY=window.scrollY;
      session++;limit=PAGE;
      build();
      var ph=t('ค้นหาด้วยชื่อโครงการ ทำเล หรือสถานีรถไฟฟ้า','Search by project, area or BTS/MRT station');
      overlay=document.createElement('div');
      overlay.id='mcProjectSearch';
      overlay.setAttribute('data-i18n-skip','');
      overlay.innerHTML='<div class="mcps-panel" role="dialog" aria-modal="true" aria-labelledby="mcps-title">'+
        '<div class="mcps-head"><span class="mcps-grab" aria-hidden="true"></span><h2 id="mcps-title">'+t('ค้นหา','Search')+'</h2><button type="button" class="mcps-close" aria-label="'+t('ปิด','Close')+'">'+I.x+'</button></div>'+
        '<form class="mcps-search" role="search">'+I.search+'<input type="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search" maxlength="100" placeholder="'+esc(ph)+'" aria-label="'+esc(ph)+'"><button type="button" class="mcps-clear" aria-label="'+t('ล้างคำค้นหา','Clear search')+'" hidden>'+I.x+'</button></form>'+
        '<div class="mcps-body"><div class="mcps-shortcuts">'+
        '<button type="button" class="mcps-action" data-ps-near>'+I.near+'<span>'+t('คอนโดใกล้ฉัน','Condos near me')+'</span></button>'+
        '<button type="button" class="mcps-action" data-ps-map>'+I.map+'<span>'+t('เลือกบนแผนที่','Choose on the map')+'</span></button></div>'+
        '<p class="mcps-status" role="status" aria-live="polite" hidden></p><div class="mcps-content"></div></div></div>';
      Array.prototype.forEach.call(document.body.children,function(e){
        if(!e.inert && e.tagName!=='SCRIPT' && e.tagName!=='STYLE'){e.inert=true;inertEls.push(e);}
      });
      document.body.appendChild(overlay);
      panel=overlay.querySelector('.mcps-panel');
      input=overlay.querySelector('input');
      content=overlay.querySelector('.mcps-content');
      status=overlay.querySelector('.mcps-status');
      document.documentElement.classList.add('mcps-open');
      try{
        var state=Object.assign({},history.state||{},{mcProjectSearch:1});
        history.pushState(state,'',location.href);pushed=true;
      }catch(e){pushed=false;}
      render();
      input.focus({preventScroll:true});
      if(window.visualViewport){
        window.visualViewport.addEventListener('resize',syncViewport);
        window.visualViewport.addEventListener('scroll',syncViewport);
        syncViewport();
      }

      input.addEventListener('input',function(e){
        overlay && (overlay.querySelector('.mcps-clear').hidden=!input.value);
        clearTimeout(timer);
        if(e.isComposing)return;
        timer=setTimeout(function(){limit=PAGE;render();scrollBody();},120);
      });
      input.addEventListener('compositionend',function(){
        clearTimeout(timer);
        timer=setTimeout(function(){limit=PAGE;render();scrollBody();},120);
      });
      overlay.querySelector('form').addEventListener('submit',function(e){
        e.preventDefault();render();input.blur();
      });
      overlay.addEventListener('click',function(e){
        if(e.target===overlay){close();return;}
        var b=e.target.closest('button');
        if(!b)return;
        if(b.classList.contains('mcps-close')){close();return;}
        if(b.classList.contains('mcps-clear') || b.hasAttribute('data-ps-clear')){
          input.value='';limit=PAGE;render();scrollBody();input.focus({preventScroll:true});return;
        }
        if(b.hasAttribute('data-ps-more')){more();return;}
        if(b.hasAttribute('data-ps-near')){locate();return;}
        if(b.hasAttribute('data-ps-reset')){
          near=null;limit=PAGE;message('','');render();scrollBody();return;
        }
        if(b.hasAttribute('data-ps-map')){
          close(function(){
            if(window.MoveCondoMapFab && window.MCMapBridge){
              var route=window.MCMapBridge.route();
              if(isIndex() && (route==='home'||route==='search')){window.MoveCondoMapFab.open();return;}
            }
            try{sessionStorage.setItem('mc-open-map','1');}catch(err){}
            location.href=langUrl(BASE);
          });return;
        }
        if(b.hasAttribute('data-ps-project')){
          var p=shownProjects[Number(b.getAttribute('data-ps-project'))];
          if(p){var name=p.name;close(function(){goHash('#/search?project='+encodeURIComponent(name));});}
          return;
        }
        if(b.hasAttribute('data-ps-place')){
          var place=shownPlaces[Number(b.getAttribute('data-ps-place'))];
          if(place)close(function(){
            if(place.kind==='station')stationAction(place.name);
            else goHash('#/search?searcharea='+encodeURIComponent(place.name));
          });
        }
      });

      var startX=0,startY=0,lastY=0,tracking=false,dragging=false;
      panel.addEventListener('touchstart',function(e){
        if(isDesktop || e.touches.length!==1){tracking=false;return;}
        var body=panel.querySelector('.mcps-body');
        tracking=!!e.target.closest('.mcps-head') || (body.scrollTop<=0 && !e.target.closest('input'));
        dragging=false;
        startX=e.touches[0].clientX;startY=lastY=e.touches[0].clientY;
      },{passive:true});
      panel.addEventListener('touchmove',function(e){
        if(!tracking || !panel)return;
        var dx=e.touches[0].clientX-startX,dy=e.touches[0].clientY-startY;
        lastY=e.touches[0].clientY;
        if(!dragging){
          if(dy<0 || Math.abs(dx)>Math.abs(dy)){if(Math.abs(dx)>8 || dy<-8)tracking=false;return;}
          if(dy<8)return;
          dragging=true;
        }
        if(e.cancelable)e.preventDefault();
        panel.style.transform='translateY('+Math.max(0,dy)+'px)';
      },{passive:false});
      function endSwipe(cancelled){
        if(!panel)return;
        var dy=lastY-startY;
        if(!cancelled && dragging && dy>100){close();return;}
        if(dragging){
          panel.style.transition='transform .18s ease';
          panel.style.transform='';
          var p=panel;setTimeout(function(){p.style.transition='';},200);
        }
        tracking=dragging=false;
      }
      panel.addEventListener('touchend',function(){endSwipe(false);},{passive:true});
      panel.addEventListener('touchcancel',function(){endSwipe(true);},{passive:true});
    }

    function findTrigger(target){
      if(!target || !target.closest)return null;
      if(target.closest('[data-dg-open-needs],.dg-search-filter,.hero-search-filters,.hero-search-clear,[data-open-filters],.hero-search-suggest,.mc-hr-search-card,.mc-sticky-search,#mcFilterSheet'))return null;
      var form=target.closest('.dg-qsearch,.hero-search-pill');
      if(!form)form=target.closest('header [data-header-search],header [role="search"],header input[type="search"]');
      if(!form)return null;
      if(form.closest('[data-intent="buy"]') || (typeof isBuyIntent==='function' && isBuyIntent()))return null;
      var rel=location.pathname.indexOf(BASE)===0?location.pathname.slice(BASE.length):'';
      if(/^(buy|type)\//.test(rel))return null;
      return form;
    }
    document.addEventListener('pointerdown',function(e){
      if(overlay || e.pointerType==='mouse')return;
      var f=findTrigger(e.target);
      if(f && e.target.matches('input')){
        // Keep the keyboard from opening for the underlying search field.
        e.target.setAttribute('inputmode','none');
      }
    },true);
    document.addEventListener('mousedown',function(e){
      if(overlay)return;
      if(findTrigger(e.target))e.preventDefault();
    },true);
    document.addEventListener('click',function(e){
      if(overlay)return;
      var f=findTrigger(e.target);
      if(!f)return;
      e.preventDefault();e.stopImmediatePropagation();
      var inp=f.querySelector('input');
      if(inp)inp.removeAttribute('inputmode');
      open(inp||f);
    },true);
    document.addEventListener('submit',function(e){
      if(overlay)return;
      var f=findTrigger(e.target);
      if(!f)return;
      e.preventDefault();e.stopImmediatePropagation();
      open(f.querySelector('input')||f);
    },true);
    document.addEventListener('focusin',function(e){
      if(overlay || restoring || closing)return;
      if(!e.target.matches || !e.target.matches('input'))return;
      var f=findTrigger(e.target);
      if(f)open(e.target);
    },true);
    document.addEventListener('keydown',function(e){
      if(!overlay){
        return;
      }
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return;}
      if(e.key==='Tab'){
        var els=Array.prototype.filter.call(panel.querySelectorAll('button,input,a[href]'),function(x){return !x.disabled && x.getClientRects().length;});
        if(!els.length)return;
        var first=els[0],last=els[els.length-1];
        if(e.shiftKey && (document.activeElement===first || !panel.contains(document.activeElement))){e.preventDefault();last.focus();}
        else if(!e.shiftKey && (document.activeElement===last || !panel.contains(document.activeElement))){e.preventDefault();first.focus();}
      }
    },true);

    window.addEventListener('load',function(){
      setTimeout(pendingStation,60);
      if(isIndex()){
        var openMap=false;
        try{openMap=sessionStorage.getItem('mc-open-map')==='1';if(openMap)sessionStorage.removeItem('mc-open-map');}catch(e){}
        if(openMap && window.MoveCondoMapFab)window.MoveCondoMapFab.open();
      }
    });
  })();


  /* =========================================================================
   * MoveCondo Homepage Redesign (Mobile-First Preview)
   * ========================================================================= */
  (function(){
    var HR_PAGE_SIZE = 12;
    var HR_SORTS = [
      ['verified', 'แนะนำ', 'Recommended'],
      ['latest', 'อัปเดตล่าสุด', 'Latest updates'],
      ['price_asc', 'ราคาต่ำไปสูง', 'Price: low to high'],
      ['price_desc', 'ราคาสูงไปต่ำ', 'Price: high to low'],
      ['size_desc', 'พื้นที่มากไปน้อย', 'Largest area first'],
      ['walk', 'ใกล้ BTS/MRT ที่สุด', 'Closest to BTS/MRT']
    ];
    function validSort(v){ return HR_SORTS.some(function(o){ return o[0] === v; }); }
    var hrState = {
      q: '',
      station: '',
      area: '',
      pmin: '',
      pmax: '',
      beds: '',
      smin: '',
      smax: '',
      walk5: false,
      furn: false,
      ready: false,
      sort: 'verified',
      shown: HR_PAGE_SIZE
    };
    var hrInited = false;
    var hrSuggestTimer = 0;

    function isEn(){
      return document.documentElement.classList.contains('mc-en') ||
        document.documentElement.lang === 'en' ||
        !!(window.MC_I18N && window.MC_I18N.lang === 'en');
    }
    function L(th, en){ return isEn() ? en : th; }
    function escH(s){
      return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
        return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
      });
    }
    function normQ(s){ return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }

    function isHomePage(){
      var vh = document.getElementById('view-home');
      if (!vh || !vh.classList.contains('on')) return false;
      if (location.hash && location.hash.indexOf('#/search') === 0) return false;
      if (location.hash && location.hash.indexOf('#/match') === 0) return false;
      return true;
    }

    function allLiveRooms(){
      return getListings().filter(function(l){
        if (!l || EXCLUDED_IDS[l.id]) return false;
        if (l.status === 'RENTED' || l.status === 'SOLD') return false;
        if (typeof soonFrom === 'function') {
          var s = soonFrom(l);
          if (s && typeof soonLimitISO === 'function' && s > soonLimitISO()) return false;
        }
        return true;
      });
    }

    function recentCutoffISO(){
      var d = new Date(Date.now() + 7 * 3600e3 - 14 * 864e5);
      return d.toISOString().slice(0, 10);
    }
    function isNewRoom(l){
      return !!(l && l.posted && /^d{4}-d{2}-d{2}$/.test(l.posted) && l.posted >= recentCutoffISO());
    }
    function isFurnished(l){
      if (!l || !Array.isArray(l.amenities)) return false;
      return l.amenities.some(function(a){ return /เฟอร์|furn/i.test(String(a || '')); });
    }
    function bedNum(l){
      var t = String((l && (l.beds || l.type)) || '').toLowerCase();
      if (/สตูดิโอ|studio/.test(t)) return 'studio';
      var m = /(\d+)/.exec(t);
      if (m) {
        var n = parseInt(m[1], 10);
        return n >= 3 ? '3' : String(n);
      }
      return '';
    }
    function isDuplexRoom(l){
      var text = [l.beds, l.type, Array.isArray(l.amenities) ? l.amenities.join(' ') : '', l.blurb]
        .filter(function(v){ return v != null && v !== ''; }).join(' ');
      return /duplex|ดูเพล็กซ์|ดูเพลกซ์|ดูเพล็ก|ดูเพลซ์/i.test(text);
    }
    function areaEnName(ar){
      var map = {
        'ทองหล่อ':'Thonglor','เอกมัย':'Ekkamai','อ่อนนุช':'On Nut','พระโขนง':'Phra Khanong',
        'พร้อมพงษ์':'Phrom Phong','อโศก':'Asoke','พระราม 9':'Rama 9','บางนา':'Bang Na',
        'ชิดลม':'Chit Lom','อารีย์':'Ari','ห้วยขวาง':'Huai Khwang','พระราม 4':'Rama 4',
        'สามย่าน-สีลม':'Samyan-Silom','เจริญนคร':'Charoen Nakhon','นานา':'Nana','บางจาก':'Bang Chak'
      };
      return map[ar] || ar || '';
    }
    function stationEnName(st){
      var map = {
        'BTS อ่อนนุช':'BTS On Nut','BTS พระโขนง':'BTS Phra Khanong','BTS เอกมัย':'BTS Ekkamai',
        'BTS ทองหล่อ':'BTS Thong Lo','BTS พร้อมพงษ์':'BTS Phrom Phong','BTS อโศก':'BTS Asok',
        'MRT พระราม 9':'MRT Phra Ram 9','BTS บางจาก':'BTS Bang Chak','BTS ปุณณวิถี':'BTS Punnawithi',
        'BTS อุดมสุข':'BTS Udom Suk','BTS นานา':'BTS Nana','BTS เพลินจิต':'BTS Phloen Chit',
        'BTS ชิดลม':'BTS Chit Lom','BTS อารีย์':'BTS Ari','MRT เพชรบุรี':'MRT Phetchaburi',
        'MRT สุขุมวิท':'MRT Sukhumvit','MRT ห้วยขวาง':'MRT Huai Khwang',
        'MRT ศูนย์การประชุมแห่งชาติสิริกิติ์':'MRT Queen Sirikit','MRT คลองเตย':'MRT Khlong Toei'
      };
      return map[st] || st || '';
    }

    var fsPropertyType = 'condo';
    function activeFilterCount(){
      var n = 0;
      if (fsPropertyType !== 'condo') n++;
      if (hrState.pmin || hrState.pmax) n++;
      if (hrState.beds) n++;
      if (hrState.smin || hrState.smax) n++;
      if (hrState.station) n++;
      if (hrState.walk5) n++;
      if (hrState.furn) n++;
      if (hrState.ready) n++;
      return n;
    }

    function readUrlState(){
      try {
        var qs = new URLSearchParams(location.search);
        if (qs.get('q')) hrState.q = qs.get('q');
        if (qs.get('st')) hrState.station = qs.get('st');
        if (qs.get('area')) hrState.area = qs.get('area');
        if (qs.get('pmin')) hrState.pmin = qs.get('pmin');
        if (qs.get('pmax')) hrState.pmax = qs.get('pmax');
        if (qs.get('beds')) hrState.beds = qs.get('beds');
        if (qs.get('smin')) hrState.smin = qs.get('smin');
        if (qs.get('smax')) hrState.smax = qs.get('smax');
        if ((Number(qs.get('smin')) === 80 && Number(qs.get('smax')) === 120) ||
            (Number(qs.get('smin')) === 120 && !qs.get('smax'))) {
          hrState.smin = '80';
          hrState.smax = '';
          qs.set('smin', '80');
          qs.delete('smax');
          history.replaceState(history.state, '', location.pathname + '?' + qs.toString() + location.hash);
        }
        if (qs.get('walk5') === '1') hrState.walk5 = true;
        if (qs.get('furn') === '1') hrState.furn = true;
        if (qs.get('ready') === '1') hrState.ready = true;
        if (validSort(qs.get('sort'))) hrState.sort = qs.get('sort');
      } catch(e){}
    }

    function syncUrlState(){
      try {
        var p = new URLSearchParams(location.search);
        ['q','st','area','pmin','pmax','beds','smin','smax','walk5','furn','ready','sort'].forEach(function(k){ p.delete(k); });
        if (hrState.q) p.set('q', hrState.q);
        if (hrState.station) p.set('st', hrState.station);
        if (hrState.area) p.set('area', hrState.area);
        if (hrState.pmin) p.set('pmin', hrState.pmin);
        if (hrState.pmax) p.set('pmax', hrState.pmax);
        if (hrState.beds) p.set('beds', hrState.beds);
        if (hrState.smin) p.set('smin', hrState.smin);
        if (hrState.smax) p.set('smax', hrState.smax);
        if (hrState.walk5) p.set('walk5', '1');
        if (hrState.furn) p.set('furn', '1');
        if (hrState.ready) p.set('ready', '1');
        if (hrState.sort && hrState.sort !== 'verified') p.set('sort', hrState.sort);
        var s = p.toString();
        var next = location.pathname + (s ? '?' + s : '') + (location.hash || '');
        if (next !== location.pathname + location.search + (location.hash || '')) {
          history.replaceState(null, '', next);
        }
      } catch(e){}
    }

    function filterRooms(st){
      st = st || hrState;
      var q = normQ(st.q);
      var list = allLiveRooms().filter(function(l){
        if (st.station && l.transit !== st.station) return false;
        if (st.area && l.area !== st.area) return false;
        if (st.pmin && Number(l.price || 0) < Number(st.pmin)) return false;
        if (st.pmax && Number(l.price || 0) > Number(st.pmax)) return false;
        if (st.beds && (st.beds === 'duplex' ? !isDuplexRoom(l) : bedNum(l) !== st.beds)) return false;
        if (st.smin && Number(l.size || 0) < Number(st.smin)) return false;
        if (st.smax && Number(l.size || 0) > Number(st.smax)) return false;
        if (st.walk5 && !(typeof l.walk === 'number' && l.walk > 0 && l.walk <= 5)) return false;
        if (st.furn && !isFurnished(l)) return false;
        if (st.ready && !(l.status === 'AVAILABLE' && !(typeof soonFrom === 'function' && soonFrom(l)))) return false;
        if (q) {
          var hay = normQ([
            l.project, l.area, areaEnName(l.area), l.transit, stationEnName(l.transit)
          ].join(' '));
          if (hay.indexOf(q) < 0) return false;
        }
        return true;
      });
      list.sort(function(a, b){
        var resA = a.status === 'RESERVED' ? 1 : 0;
        var resB = b.status === 'RESERVED' ? 1 : 0;
        if (resA !== resB) return resA - resB;
        if (st.sort === 'price_asc') return (a.price || 0) - (b.price || 0);
        if (st.sort === 'price_desc') return (b.price || 0) - (a.price || 0);
        if (st.sort === 'size_desc') return (b.size || 0) - (a.size || 0);
        if (st.sort === 'latest') {
          var dateA = String(a.posted || ''), dateB = String(b.posted || '');
          if (a.lastVerified && String(a.lastVerified) > dateA) dateA = String(a.lastVerified);
          if (b.lastVerified && String(b.lastVerified) > dateB) dateB = String(b.lastVerified);
          return dateB.localeCompare(dateA);
        }
        if (st.sort === 'walk') {
          var walkA = typeof a.walk === 'number' && isFinite(a.walk) && a.walk > 0 ? a.walk : Infinity;
          var walkB = typeof b.walk === 'number' && isFinite(b.walk) && b.walk > 0 ? b.walk : Infinity;
          return walkA === walkB ? 0 : (walkA < walkB ? -1 : 1);
        }
        var avA = (a.status === 'AVAILABLE' && !(typeof soonFrom === 'function' && soonFrom(a))) ? 1 : 0;
        var avB = (b.status === 'AVAILABLE' && !(typeof soonFrom === 'function' && soonFrom(b))) ? 1 : 0;
        if (avA !== avB) return avB - avA;
        return String(b.lastVerified || '').localeCompare(String(a.lastVerified || ''));
      });
      return list;
    }

    /* ---- 1. Header Hamburger & Drawer ---- */
    function initHeaderMenu(){
      var cta = document.querySelector('header.app .header-cta');
      if (cta && !cta.querySelector('.mc-ham-btn')) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mc-ham-btn';
        btn.setAttribute('aria-label', L('เปิดเมนู', 'Open menu'));
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', 'mcNavDrawer');
        btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
        cta.appendChild(btn);
      }
      if (!document.getElementById('mcNavDrawer')) {
        var enPrefix = isEn() ? 'en/' : '';
        var dr = document.createElement('div');
        dr.id = 'mcNavDrawer';
        dr.className = 'mc-drawer';
        dr.hidden = true;
        dr.innerHTML =
          '<div class="mc-drawer-bg" data-mc-drawer-close></div>' +
          '<nav class="mc-drawer-panel" role="dialog" aria-modal="true" aria-label="' + L('เมนูหลัก', 'Main navigation') + '">' +
            '<div class="mc-drawer-head">' +
              '<div class="mc-drawer-brand"><div class="logo" aria-hidden="true">M</div><b>MoveCondo</b></div>' +
              '<button type="button" class="mc-drawer-x" data-mc-drawer-close aria-label="' + L('ปิดเมนู', 'Close menu') + '">×</button>' +
            '</div>' +
            '<div class="mc-drawer-links">' +
              '<a href="' + BASE + enPrefix + '"><span class="t-th">หน้าแรก</span><span class="t-en">Home</span></a>' +
              '<a href="' + BASE + enPrefix + '#listings" data-mc-drawer-close><span class="t-th">คอนโดให้เช่า</span><span class="t-en">Condos for Rent</span></a>' +
              '<a href="' + BASE + enPrefix + 'buy/"><span class="t-th">ซื้อคอนโดและบ้าน</span><span class="t-en">Buy Condo &amp; House</span></a>' +
              '<a href="' + BASE + '#/match" data-mc-drawer-close><span class="t-th">จับคู่ห้องที่ใช่</span><span class="t-en">Room Match Quiz</span></a>' +
              '<a href="' + BASE + enPrefix + '#areas" data-mc-drawer-close><span class="t-th">สำรวจย่านยอดนิยม</span><span class="t-en">Explore Areas</span></a>' +
              '<a href="' + BASE + 'saved/"><span class="t-th">ห้องที่บันทึกไว้</span><span class="t-en">Saved Rooms</span></a>' +
              '<a href="' + BASE + enPrefix + 'guides/"><span class="t-th">คู่มือใช้ชีวิตตามสถานี</span><span class="t-en">Station Guides</span></a>' +
              '<a href="' + BASE + 'partner/"><span class="t-th">ร่วมเป็น Partner</span><span class="t-en">Partner with Us</span></a>' +
            '</div>' +
            '<div class="mc-drawer-foot">' +
              '<a class="mc-drawer-line" href="' + LINE + '" target="_blank" rel="noopener noreferrer">' + SVG.line + '<span><span class="t-th">ทักไลน์สอบถามห้องว่าง</span><span class="t-en">Chat on LINE for availability</span></span></a>' +
            '</div>' +
          '</nav>';
        document.body.appendChild(dr);
      }
    }

    function setDrawer(open){
      var dr = document.getElementById('mcNavDrawer');
      var btn = document.querySelector('.mc-ham-btn');
      if (!dr) return;
      dr.hidden = !open;
      document.documentElement.classList.toggle('mc-modal-open', open);
      if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    /* ---- 2. Unified Card Renderer (4:3, Heart + Share, Badges, Real Data) ---- */
    function roomMetaLocation(l){
      var areaTh = l.area || '';
      var areaEn = areaEnName(areaTh);
      var stTh = l.transit || '';
      var stEn = stationEnName(stTh);
      var walk = (typeof l.walk === 'number' && l.walk > 0) ? l.walk : 0;
      var locTh = areaTh;
      var locEn = areaEn;
      if (stTh) {
        locTh += (locTh ? ' · ' : '') + (walk ? ('เดิน ' + walk + ' นาทีถึง ' + stTh) : ('ใกล้ ' + stTh + ' (ไม่ระบุเวลาเดิน)'));
        locEn += (locEn ? ' · ' : '') + (walk ? (walk + ' min walk to ' + stEn) : ('Near ' + stEn + ' (walking time not specified)'));
      } else {
        locTh += (locTh ? ' · ' : '') + 'ไม่ระบุสถานีและเวลาเดิน';
        locEn += (locEn ? ' · ' : '') + 'Station and walking time not specified';
      }
      return '<span class="t-th">' + escH(locTh) + '</span><span class="t-en">' + escH(locEn) + '</span>';
    }

    function roomSpecsHTML(l){
      var bedTh = l.type || l.beds || '';
      var bedEn = bedTh.replace('ห้องนอน', 'BR').replace('สตูดิโอ', 'Studio');
      var sizeTh = l.sizeLabel || (l.size ? l.size + ' ตร.ม.' : '');
      var sizeEn = l.size ? l.size + ' sq.m.' : (l.sizeLabel ? String(l.sizeLabel).replace('ตร.ม.', 'sq.m.') : '');
      var fl = l.floorRange || l.floor || '';
      var flTh = fl ? ('ชั้น ' + String(fl).replace(/^ชั้น\s*/, '')) : '';
      var flEn = fl ? ('Fl. ' + String(fl).replace(/^ชั้น\s*/, '')) : '';
      bedEn = bedEn.replace(/ดูเพล็กซ์/g, 'Duplex');
      var partsTh = [bedTh || 'ไม่ระบุห้องนอน', sizeTh || 'ไม่ระบุขนาด', flTh].filter(Boolean).join(' · ');
      var partsEn = [bedEn || 'Bedrooms not specified', sizeEn || 'Size not specified', flEn].filter(Boolean).join(' · ');
      return '<span class="t-th">' + escH(partsTh) + '</span><span class="t-en">' + escH(partsEn) + '</span>';
    }

    function cardHTML(l, idx, eager){
      var imgUrl = rImg(l.id);
      var href = rHref(l.id);
      var soon = typeof soonFrom === 'function' ? soonFrom(l) : null;
      var avTh, avEn;
      if (l.status === 'RESERVED') {
        avTh = 'ห้องนี้จองแล้ว'; avEn = 'This room is reserved';
      } else if (soon) {
        avTh = 'เข้าอยู่ได้ ' + ((typeof thDateShort === 'function') ? thDateShort(soon) : soon);
        avEn = 'Available from ' + soon;
      } else if (l.status === 'AVAILABLE') {
        avTh = l.lastVerified ? ('พร้อมเข้าอยู่ · ยืนยัน ' + ((typeof thDateShort === 'function') ? thDateShort(l.lastVerified) : l.lastVerified)) : 'พร้อมเข้าอยู่';
        avEn = l.lastVerified ? ('Ready to move in · Verified ' + l.lastVerified) : 'Ready to move in';
      } else {
        avTh = l.statusLabel || 'สอบถามวันเข้าอยู่'; avEn = 'Ask about availability';
      }
      var verLine = '<div class="mc-card-ver' + (l.status === 'AVAILABLE' ? '' : ' pending') + '">' +
        '<span><span class="t-th">' + escH(avTh) + '</span><span class="t-en">' + escH(avEn) + '</span></span></div>';
      var photoCount = (typeof PHOTOS !== 'undefined' && PHOTOS[l.id]) ? PHOTOS[l.id].length : 0;
      var photoHTML = photoCount ? '<span class="mc-card-photos" aria-label="' + L('รูปที่ 1 จาก ' + photoCount + ' รูป', 'Photo 1 of ' + photoCount) + '">1 / ' + photoCount + '</span>' : '';
      return '<article class="mc-card" data-mc-id="' + escH(l.id) + '">' +
        '<div class="mc-card-media">' +
          '<a class="mc-card-img-link" href="' + href + '" aria-label="' + escH(l.project) + '">' +
            '<img src="' + imgUrl + '" alt="' + escH(l.project + ' ' + (l.area || '')) + '" width="800" height="600" loading="' + (eager ? 'eager' : 'lazy') + '" decoding="async">' +
          '</a>' +
          '<div class="mc-card-badges">' + badgeHTML(l) + '</div>' +
          photoHTML +
          '<div class="mc-card-acts">' +
            '<button type="button" class="mc-icon-btn like" data-dg-save="' + escH(l.id) + '" aria-pressed="false" aria-label="' + L('บันทึกห้องนี้', 'Save room') + '">' + SVG.heart + '</button>' +
            '<button type="button" class="mc-icon-btn share" data-mc-share="' + escH(l.id) + '" aria-label="' + L('แชร์ห้องนี้', 'Share room') + '">' + SVG.share + '</button>' +
          '</div>' +
        '</div>' +
        '<a class="mc-card-body" href="' + href + '">' +
          '<div class="mc-card-loc">' + roomMetaLocation(l) + '</div>' +
          '<h3 class="mc-card-title">' + escH(l.project) + '</h3>' +
          '<div class="mc-card-price">' + fmtPrice(l.price) + ' <small><span class="t-th">บาท/เดือน</span><span class="t-en">THB/mo</span></small></div>' +
          '<div class="mc-card-specs">' + roomSpecsHTML(l) + '</div>' +
          verLine +
        '</a>' +
              '</article>';
    }

    function skeletonHTML(count){
      var s = '';
      for (var i = 0; i < (count || 4); i++) {
        s += '<div class="mc-skel-card" aria-hidden="true">' +
          '<div class="mc-skel-ph"></div>' +
          '<div class="mc-skel-b"><div class="mc-skel-l w70"></div><div class="mc-skel-l w90"></div><div class="mc-skel-l w45"></div><div class="mc-skel-l w60"></div></div>' +
        '</div>';
      }
      return s;
    }

    /* ---- 3. Autocomplete Data & Rendering ---- */
    var acIndex = null;
    function getAcIndex(){
      if (acIndex) return acIndex;
      var rooms = allLiveRooms();
      var stMap = {}, arMap = {}, prMap = {};
      rooms.forEach(function(l){
        if (l.transit) stMap[l.transit] = (stMap[l.transit] || 0) + 1;
        if (l.area) arMap[l.area] = (arMap[l.area] || 0) + 1;
        if (l.project) {
          if (!prMap[l.project]) prMap[l.project] = { project: l.project, area: l.area || '', transit: l.transit || '', count: 0 };
          prMap[l.project].count++;
        }
      });
      var stations = Object.keys(stMap).map(function(k){
        return { kind: 'station', key: k, th: k, en: stationEnName(k), count: stMap[k], hay: normQ(k + ' ' + stationEnName(k)) };
      }).sort(function(a, b){ return b.count - a.count; });
      var areas = Object.keys(arMap).map(function(k){
        return { kind: 'area', key: k, th: k, en: areaEnName(k), count: arMap[k], hay: normQ(k + ' ' + areaEnName(k)) };
      }).sort(function(a, b){ return b.count - a.count; });
      var projects = Object.keys(prMap).map(function(k){
        var p = prMap[k];
        return { kind: 'project', key: k, th: k, en: k, area: p.area, transit: p.transit, count: p.count,
          hay: normQ(k + ' ' + p.area + ' ' + areaEnName(p.area) + ' ' + p.transit + ' ' + stationEnName(p.transit)) };
      }).sort(function(a, b){ return b.count - a.count; });
      acIndex = { stations: stations, areas: areas, projects: projects };
      return acIndex;
    }

    function renderSuggest(box, query){
      if (!box) return;
      var q = normQ(query);
      var idx = getAcIndex();
      var stHits = q ? idx.stations.filter(function(x){ return x.hay.indexOf(q) >= 0; }).slice(0, 3) : idx.stations.slice(0, 4);
      var arHits = q ? idx.areas.filter(function(x){ return x.hay.indexOf(q) >= 0; }).slice(0, 2) : [];
      var prHits = q ? idx.projects.filter(function(x){ return x.hay.indexOf(q) >= 0; }).slice(0, 5) : idx.projects.slice(0, 4);

      if (!stHits.length && !arHits.length && !prHits.length) {
        box.innerHTML = '<div class="mc-ac-empty"><span class="t-th">ไม่พบโครงการหรือสถานีที่ตรงกับ “' + escH(query) + '”</span><span class="t-en">No projects or stations matching “' + escH(query) + '”</span></div>';
        box.hidden = false;
        return;
      }

      var html = '';
      if (stHits.length) {
        html += '<div class="mc-ac-grp"><span class="t-th">สถานี BTS / MRT</span><span class="t-en">BTS / MRT Stations</span></div>';
        stHits.forEach(function(s){
          html += '<button type="button" class="mc-ac-item" data-ac-kind="station" data-ac-val="' + escH(s.key) + '">' +
            '<span class="mc-ac-ic">🚆</span>' +
            '<span class="mc-ac-lbl"><span class="t-th">' + escH(s.th) + '</span><span class="t-en">' + escH(s.en) + '</span></span>' +
            '<span class="mc-ac-cnt">' + s.count + ' <span class="t-th">ห้อง</span><span class="t-en">units</span></span>' +
          '</button>';
        });
      }
      if (arHits.length) {
        html += '<div class="mc-ac-grp"><span class="t-th">ย่าน / ทำเล</span><span class="t-en">Areas</span></div>';
        arHits.forEach(function(a){
          html += '<button type="button" class="mc-ac-item" data-ac-kind="area" data-ac-val="' + escH(a.key) + '">' +
            '<span class="mc-ac-ic">📍</span>' +
            '<span class="mc-ac-lbl"><span class="t-th">' + escH(a.th) + '</span><span class="t-en">' + escH(a.en) + '</span></span>' +
            '<span class="mc-ac-cnt">' + a.count + ' <span class="t-th">ห้อง</span><span class="t-en">units</span></span>' +
          '</button>';
        });
      }
      if (prHits.length) {
        html += '<div class="mc-ac-grp"><span class="t-th">' + (q ? 'โครงการที่เกี่ยวข้อง' : 'โครงการยอดนิยม') + '</span><span class="t-en">' + (q ? 'Matching Projects' : 'Popular Projects') + '</span></div>';
        prHits.forEach(function(p){
          html += '<button type="button" class="mc-ac-item" data-ac-kind="project" data-ac-val="' + escH(p.key) + '">' +
            '<span class="mc-ac-ic">🏢</span>' +
            '<span class="mc-ac-lbl"><b>' + escH(p.th) + '</b><small><span class="t-th">' + escH(p.area + (p.transit ? ' · ' + p.transit : '')) + '</span><span class="t-en">' + escH(areaEnName(p.area) + (p.transit ? ' · ' + stationEnName(p.transit) : '')) + '</span></small></span>' +
            '<span class="mc-ac-cnt">' + p.count + ' <span class="t-th">ห้อง</span><span class="t-en">units</span></span>' +
          '</button>';
        });
      }
      box.innerHTML = html;
      box.hidden = false;
    }

    function hideAllSuggest(){
      document.querySelectorAll('.mc-ac-box').forEach(function(b){ b.hidden = true; });
    }

    /* ---- 4. Filter Bottom Sheet ---- */
    function ensureFilterSheet(){
      if (document.getElementById('mcFilterSheet')) return;
      var stOpts = '<option value="">' + L('ทุกสถานี BTS / MRT', 'All BTS / MRT stations') + '</option>';
      var seenSt = {};
      STATION_ORDER.forEach(function(s){
        seenSt[s.key] = 1;
        stOpts += '<option value="' + escH(s.key) + '">' + escH(isEn() ? stationEnName(s.key) : s.key) + '</option>';
      });
      getAcIndex().stations.forEach(function(s){
        if (!seenSt[s.key]) {
          seenSt[s.key] = 1;
          stOpts += '<option value="' + escH(s.key) + '">' + escH(isEn() ? s.en : s.th) + '</option>';
        }
      });

      var propertyTypes = [
        ['condo','คอนโด','Condo'], ['house','บ้าน','House'], ['land','ที่ดิน','Land'],
        ['office','ออฟฟิศ','Office'], ['warehouse','โกดัง','Warehouse'], ['other','อื่น ๆ','Other']
      ];
      var typeOptions = propertyTypes.map(function(t){
        var on = t[0] === 'condo';
        return '<button type="button" class="mc-fchip' + (on ? ' on' : '') + '" data-ptype="' + t[0] + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span class="t-th">' + t[1] + '</span><span class="t-en">' + t[2] + '</span></button>';
      }).join('');
      var el = document.createElement('div');
      el.id = 'mcFilterSheet';
      el.className = 'mc-fsheet';
      el.hidden = true;
      el.innerHTML =
        '<div class="mc-fsheet-bg" data-mc-fs-close></div>' +
        '<div class="mc-fsheet-box" role="dialog" aria-modal="true" aria-labelledby="mcFsTitle">' +
          '<div class="mc-fsheet-grab" aria-hidden="true"></div>' +
          '<div class="mc-fsheet-head">' +
            '<h2 id="mcFsTitle"><span class="t-th">ตัวกรองค้นหาคอนโด</span><span class="t-en">Filter Condos</span></h2>' +
            '<button type="button" class="mc-fsheet-x" data-mc-fs-close aria-label="' + L('ปิด', 'Close') + '">×</button>' +
          '</div>' +
          '<div class="mc-fsheet-body">' +
            '<div class="mc-fgrp" role="group" aria-labelledby="mcFsTypeLabel">' +
              '<div class="mc-flbl" id="mcFsTypeLabel"><span class="t-th">ประเภททรัพย์</span><span class="t-en">Property Type</span></div>' +
              '<div class="mc-fchips mc-fgrid-type" data-fchip-group="ptype">' +
                typeOptions +
              '</div>' +
              '<p class="mc-ftype-note" id="mcFsTypeNote" hidden><span class="t-th">กดปุ่มด้านล่างเพื่อเปิดหน้าประกาศของประเภททรัพย์นี้</span><span class="t-en">Use the button below to open the listings page for this property type.</span></p>' +
            '</div>' +

            '<div class="mc-fgrp">' +
              '<label class="mc-flbl"><span class="t-th">ช่วงราคา (บาท/เดือน)</span><span class="t-en">Monthly Rent (THB)</span></label>' +
              '<div class="mc-fchips mc-fgrid-price" data-fchip-group="price">' +
                '<button type="button" class="mc-fchip" data-pmin="" data-pmax=""><span class="t-th">ทั้งหมด</span><span class="t-en">Any</span></button>' +
                '<button type="button" class="mc-fchip" data-pmin="" data-pmax="15000"><span class="t-th">ไม่เกิน 15,000</span><span class="t-en">Up to 15,000</span></button>' +
                '<button type="button" class="mc-fchip" data-pmin="15000" data-pmax="20000">15,000–20,000</button>' +
                '<button type="button" class="mc-fchip" data-pmin="20000" data-pmax="25000">20,000–25,000</button>' +
                '<button type="button" class="mc-fchip" data-pmin="25000" data-pmax="30000">25,000–30,000</button>' +
                '<button type="button" class="mc-fchip" data-pmin="30000" data-pmax="40000">30,000–40,000</button>' +
                '<button type="button" class="mc-fchip" data-pmin="40000" data-pmax="60000">40,000–60,000</button>' +
                '<button type="button" class="mc-fchip" data-pmin="60000" data-pmax="">60,000+</button>' +
              '</div>' +
              '<div class="mc-frange">' +
                '<input type="number" id="mcFsPmin" inputmode="numeric" placeholder="' + L('ต่ำสุด เช่น 12000', 'Min e.g. 12000') + '">' +
                '<span>–</span>' +
                '<input type="number" id="mcFsPmax" inputmode="numeric" placeholder="' + L('สูงสุด เช่น 35000', 'Max e.g. 35000') + '">' +
              '</div>' +
            '</div>' +

            '<div class="mc-fgrp">' +
              '<label class="mc-flbl"><span class="t-th">จำนวนห้องนอน</span><span class="t-en">Bedrooms</span></label>' +
              '<div class="mc-fchips" data-fchip-group="beds">' +
                '<button type="button" class="mc-fchip" data-beds=""><span class="t-th">ทั้งหมด</span><span class="t-en">Any</span></button>' +
                '<button type="button" class="mc-fchip" data-beds="studio"><span class="t-th">สตูดิโอ</span><span class="t-en">Studio</span></button>' +
                '<button type="button" class="mc-fchip" data-beds="1"><span class="t-th">1 ห้องนอน</span><span class="t-en">1 BR</span></button>' +
                '<button type="button" class="mc-fchip" data-beds="2"><span class="t-th">2 ห้องนอน</span><span class="t-en">2 BR</span></button>' +
                '<button type="button" class="mc-fchip" data-beds="3"><span class="t-th">3+ ห้องนอน</span><span class="t-en">3+ BR</span></button>' +
                '<button type="button" class="mc-fchip" data-beds="duplex">ดูเพล็กซ์ / Duplex</button>' +
              '</div>' +
            '</div>' +

            '<div class="mc-fgrp">' +
              '<label class="mc-flbl"><span class="t-th">ขนาดห้อง (ตร.ม.)</span><span class="t-en">Room Size (sq.m.)</span></label>' +
              '<div class="mc-fchips mc-fgrid-size" data-fchip-group="size">' +
                '<button type="button" class="mc-fchip" data-smin="" data-smax=""><span class="t-th">ทั้งหมด</span><span class="t-en">Any</span></button>' +
                '<button type="button" class="mc-fchip" data-smin="" data-smax="30"><span class="t-th">ไม่เกิน 30</span><span class="t-en">Up to 30</span></button>' +
                '<button type="button" class="mc-fchip" data-smin="30" data-smax="35">30–35</button>' +
                '<button type="button" class="mc-fchip" data-smin="35" data-smax="40">35–40</button>' +
                '<button type="button" class="mc-fchip" data-smin="40" data-smax="45">40–45</button>' +
                '<button type="button" class="mc-fchip" data-smin="45" data-smax="50">45–50</button>' +
                '<button type="button" class="mc-fchip" data-smin="50" data-smax="60">50–60</button>' +
                '<button type="button" class="mc-fchip" data-smin="60" data-smax="80">60–80</button>' +
                '<button type="button" class="mc-fchip" data-smin="80" data-smax="">80+</button>' +
              '</div>' +
              '<div class="mc-frange">' +
                '<input type="number" id="mcFsSmin" min="0" step="any" inputmode="decimal" placeholder="' + L('ต่ำสุด เช่น 30', 'Min e.g. 30') + '" aria-label="' + L('ขนาดห้องต่ำสุด (ตร.ม.)', 'Minimum room size (sq.m.)') + '">' +
                '<span>–</span>' +
                '<input type="number" id="mcFsSmax" min="0" step="any" inputmode="decimal" placeholder="' + L('สูงสุด เช่น 80', 'Max e.g. 80') + '" aria-label="' + L('ขนาดห้องสูงสุด (ตร.ม.)', 'Maximum room size (sq.m.)') + '">' +
              '</div>' +
            '</div>' +

            '<div class="mc-fgrp">' +
              '<label class="mc-flbl" for="mcFsStation"><span class="t-th">ใกล้สถานี BTS / MRT</span><span class="t-en">Near BTS / MRT</span></label>' +
              '<select id="mcFsStation" class="mc-fselect">' + stOpts + '</select>' +
            '</div>' +

            '<div class="mc-fgrp mc-ftoggles">' +
              '<label class="mc-fcheck"><input type="checkbox" id="mcFsWalk5"><span><span class="t-th">เดินถึง BTS/MRT ใน 5 นาที</span><span class="t-en">Within 5 min walk to BTS/MRT</span></span></label>' +
              '<label class="mc-fcheck"><input type="checkbox" id="mcFsFurn"><span><span class="t-th">เฟอร์นิเจอร์ครบ</span><span class="t-en">Fully furnished</span></span></label>' +
              '<label class="mc-fcheck"><input type="checkbox" id="mcFsReady"><span><span class="t-th">พร้อมเข้าอยู่ทันที</span><span class="t-en">Ready to move in now</span></span></label>' +
            '</div>' +
          '</div>' +
          '<div class="mc-fsheet-foot">' +
            '<button type="button" class="mc-fs-reset" id="mcFsReset"><span class="t-th">ล้างตัวกรอง</span><span class="t-en">Reset</span></button>' +
            '<button type="button" class="mc-fs-apply" id="mcFsApply"><span class="t-th">ดูห้องว่าง</span><span class="t-en">Show rooms</span></button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(el);

      function draftFromSheet(){
        return {
          q: hrState.q,
          area: hrState.area,
          pmin: (document.getElementById('mcFsPmin').value || '').trim(),
          pmax: (document.getElementById('mcFsPmax').value || '').trim(),
          beds: (el.querySelector('[data-fchip-group="beds"] .mc-fchip.on') || {}).dataset ? (el.querySelector('[data-fchip-group="beds"] .mc-fchip.on').dataset.beds || '') : '',
          smin: (document.getElementById('mcFsSmin').value || '').trim(),
          smax: (document.getElementById('mcFsSmax').value || '').trim(),
          station: document.getElementById('mcFsStation').value || '',
          walk5: document.getElementById('mcFsWalk5').checked,
          furn: document.getElementById('mcFsFurn').checked,
          ready: document.getElementById('mcFsReady').checked,
          sort: hrState.sort
        };
      }
      function syncRangeChips(){
        [['price','p','P'],['size','s','S']].forEach(function(r){
          var lo=(document.getElementById('mcFs'+r[2]+'min').value || '').trim();
          var hi=(document.getElementById('mcFs'+r[2]+'max').value || '').trim();
          function same(a,b){ return a === b || (a !== '' && b !== '' && Number(a) === Number(b)); }
          el.querySelectorAll('[data-fchip-group="'+r[0]+'"] .mc-fchip').forEach(function(c){
            var on=same(c.dataset[r[1]+'min'] || '',lo) && same(c.dataset[r[1]+'max'] || '',hi);
            c.classList.toggle('on',on);
            c.setAttribute('aria-pressed',on ? 'true' : 'false');
          });
        });
      }
      function setPropertyType(type){
        fsPropertyType = type || 'condo';
        el.querySelectorAll('[data-fchip-group="ptype"] .mc-fchip').forEach(function(c){
          var on = c.dataset.ptype === fsPropertyType;
          c.classList.toggle('on', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        syncSearchUI();
      }
      function updateApplyPreview(){
        syncRangeChips();
        var n = filterRooms(draftFromSheet()).length;
        var b = document.getElementById('mcFsApply');
        var otherType = fsPropertyType !== 'condo';
        document.getElementById('mcFsTypeNote').hidden = !otherType;
        if (otherType) {
          var selectedType = propertyTypes.filter(function(t){ return t[0] === fsPropertyType; })[0];
          var otherHtml = '<span class="t-th">ดูประกาศ' + selectedType[1] + '</span><span class="t-en">View ' + selectedType[2].toLowerCase() + ' listings</span>';
          if (b && b.innerHTML !== otherHtml) b.innerHTML = otherHtml;
          return;
        }
        var html = '<span class="t-th">ดู ' + n + ' ห้องว่าง</span><span class="t-en">Show ' + n + ' rooms</span>';
        if (b && b.innerHTML !== html) b.innerHTML = html;
      }

      el.addEventListener('click', function(e){
        var chip = e.target.closest('.mc-fchip');
        if (!chip) return;
        var grp = chip.closest('[data-fchip-group]');
        if (!grp) return;
        var name = grp.getAttribute('data-fchip-group');
        if (name === 'ptype') {
          setPropertyType(chip.dataset.ptype);
        } else if (name === 'price' || name === 'size') {
          var key = name === 'price' ? 'p' : 's';
          var id = name === 'price' ? 'P' : 'S';
          var wasOn = chip.classList.contains('on');
          var lo = wasOn ? '' : (chip.dataset[key+'min'] || '');
          var hi = wasOn ? '' : (chip.dataset[key+'max'] || '');
          document.getElementById('mcFs'+id+'min').value = lo;
          document.getElementById('mcFs'+id+'max').value = hi;
        } else {
          grp.querySelectorAll('.mc-fchip').forEach(function(c){ c.classList.remove('on'); });
          chip.classList.add('on');
        }
        updateApplyPreview();
      });
      el.addEventListener('input', updateApplyPreview);
      el.addEventListener('change', updateApplyPreview);

      document.getElementById('mcFsReset').addEventListener('click', function(){
        document.getElementById('mcFsPmin').value = '';
        document.getElementById('mcFsPmax').value = '';
        document.getElementById('mcFsSmin').value = '';
        document.getElementById('mcFsSmax').value = '';
        document.getElementById('mcFsStation').value = '';
        document.getElementById('mcFsWalk5').checked = false;
        document.getElementById('mcFsFurn').checked = false;
        document.getElementById('mcFsReady').checked = false;
        el.querySelectorAll('.mc-fchip').forEach(function(c){ c.classList.remove('on'); });
        var bAny = el.querySelector('[data-fchip-group="beds"] [data-beds=""]');
        if (bAny) bAny.classList.add('on');
        var sAny = el.querySelector('[data-fchip-group="size"] [data-smin=""][data-smax=""]');
        if (sAny) sAny.classList.add('on');
        setPropertyType('condo');
        updateApplyPreview();
      });

      document.getElementById('mcFsApply').addEventListener('click', function(){
        if (fsPropertyType !== 'condo') {
          var categoryUrl = BASE + 'type/' + fsPropertyType + '/';
          if (isEn()) categoryUrl += '?lang=en';
          location.assign(categoryUrl);
          return;
        }
        var d = draftFromSheet();
        hrState.pmin = d.pmin;
        hrState.pmax = d.pmax;
        hrState.beds = d.beds;
        hrState.smin = d.smin;
        hrState.smax = d.smax;
        hrState.station = d.station;
        hrState.walk5 = d.walk5;
        hrState.furn = d.furn;
        hrState.ready = d.ready;
        hrState.shown = HR_PAGE_SIZE;
        setFilterSheet(false);
        applyHomeFilters(true, true);
      });

      el.__syncFromState = function(){
        setPropertyType('condo');
        document.getElementById('mcFsPmin').value = hrState.pmin || '';
        document.getElementById('mcFsPmax').value = hrState.pmax || '';
        document.getElementById('mcFsSmin').value = hrState.smin || '';
        document.getElementById('mcFsSmax').value = hrState.smax || '';
        document.getElementById('mcFsStation').value = hrState.station || '';
        document.getElementById('mcFsWalk5').checked = !!hrState.walk5;
        document.getElementById('mcFsFurn').checked = !!hrState.furn;
        document.getElementById('mcFsReady').checked = !!hrState.ready;
        el.querySelectorAll('[data-fchip-group="price"] .mc-fchip').forEach(function(c){
          c.classList.toggle('on', (c.dataset.pmin || '') === (hrState.pmin || '') && (c.dataset.pmax || '') === (hrState.pmax || '') && !!(hrState.pmin || hrState.pmax));
        });
        el.querySelectorAll('[data-fchip-group="beds"] .mc-fchip').forEach(function(c){
          c.classList.toggle('on', (c.dataset.beds || '') === (hrState.beds || ''));
        });
        el.querySelectorAll('[data-fchip-group="size"] .mc-fchip').forEach(function(c){
          c.classList.toggle('on', (c.dataset.smin || '') === (hrState.smin || '') && (c.dataset.smax || '') === (hrState.smax || ''));
        });
        updateApplyPreview();
      };
    }

    function setFilterSheet(open){
      ensureFilterSheet();
      var el = document.getElementById('mcFilterSheet');
      if (!el) return;
      if (open && el.__syncFromState) el.__syncFromState();
      el.hidden = !open;
      if (!open && fsPropertyType !== 'condo') {
        fsPropertyType = 'condo';
        syncSearchUI();
      }
      document.documentElement.classList.toggle('mc-modal-open', open);
    }

    window.addEventListener('pageshow', function(e){
      if (e.persisted && fsPropertyType !== 'condo') {
        fsPropertyType = 'condo';
        var sheet = document.getElementById('mcFilterSheet');
        if (sheet) sheet.hidden = true;
        document.documentElement.classList.remove('mc-modal-open');
        syncSearchUI();
      }
    });

    /* ---- 5. Sync Filter Buttons, Inputs, Pills, and Render Homepage Listings ---- */
    function inlineFilterContent(cnt){
      return SVG.sliders + (cnt ? '<span class="mc-filter-count" aria-hidden="true">' + cnt + '</span>' : '');
    }
    function inlineFilterHTML(){
      return '<button type="button" class="mc-filter-trigger mc-inline-filter" data-mc-open-filter aria-haspopup="dialog" aria-controls="mcFilterSheet" aria-label="' +
        L('ตัวกรอง', 'Filters') + '" title="' + L('ตัวกรอง', 'Filters') + '">' + inlineFilterContent(0) + '</button>';
    }

    function syncSearchUI(){
      var cnt = activeFilterCount();
      document.querySelectorAll('.mc-filter-trigger').forEach(function(b){
        b.classList.toggle('has-active', cnt > 0);
        if (b.classList.contains('mc-inline-filter')) {
          var label = L('ตัวกรอง', 'Filters') + (cnt ? L(' (ใช้งานอยู่ ' + cnt + ' รายการ)', ' (' + cnt + ' active)') : '');
          b.setAttribute('aria-label', label);
          b.setAttribute('title', label);
          var content = inlineFilterContent(cnt);
          if (b.getAttribute('data-filter-count') !== String(cnt)) {
            b.innerHTML = content;
            b.setAttribute('data-filter-count', String(cnt));
            requestAnimationFrame(function(){ window.dispatchEvent(new Event('mc-filter-layout')); });
          }
          return;
        }
        b.innerHTML = SVG.sliders +
          '<span><span class="t-th">ตัวกรอง' + (cnt ? ' (' + cnt + ')' : '') + '</span><span class="t-en">Filters' + (cnt ? ' (' + cnt + ')' : '') + '</span></span>';
      });
      document.querySelectorAll('.mc-hr-input').forEach(function(inp){
        if (inp.value !== hrState.q) inp.value = hrState.q;
        var wrap = inp.closest('.mc-hr-input-wrap');
        var clr = wrap && wrap.querySelector('.mc-hr-clear');
        if (clr) clr.hidden = !inp.value;
      });
      document.querySelectorAll('.mc-st-pill[data-hr-station]').forEach(function(p){
        var on = p.getAttribute('data-hr-station') === hrState.station;
        p.classList.toggle('on', on);
        p.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    function renderHomeListings(withSkeleton){
      var sec = document.getElementById('listings');
      if (!sec) return;
      var matches = filterRooms();
      var bar = document.getElementById('mcResultBar');
      var grid = document.getElementById('mcHomeGrid');
      var moreWrap = document.getElementById('mcLoadMoreWrap');

      if (!bar) {
        sec.innerHTML =
          '<div class="mc-res-bar" id="mcResultBar"></div>' +
          '<div class="mc-active-chips" id="mcActiveChips" hidden></div>' +
          '<div class="mc-home-grid" id="mcHomeGrid"></div>' +
          '<div class="mc-more-wrap" id="mcLoadMoreWrap"></div>';
        bar = document.getElementById('mcResultBar');
        grid = document.getElementById('mcHomeGrid');
        moreWrap = document.getElementById('mcLoadMoreWrap');
      }

      bar.innerHTML =
        '<div class="mc-res-cnt"><b>' + matches.length + '</b> <span class="t-th">ห้องว่างที่ตรงเงื่อนไข</span><span class="t-en">available rooms</span></div>' +
        '<div class="mc-res-sort"><label class="sr-only" for="mcHomeSort">Sort</label><select id="mcHomeSort" aria-label="' + L('เรียงลำดับ', 'Sort by') + '">' +
          HR_SORTS.map(function(o){ return '<option value="' + o[0] + '"' + (hrState.sort === o[0] ? ' selected' : '') + '>' + L(o[1], o[2]) + '</option>'; }).join('') +
        '</select></div>';

      var sortEl = document.getElementById('mcHomeSort');
      if (sortEl) {
        sortEl.addEventListener('change', function(){
          hrState.sort = validSort(this.value) ? this.value : 'verified';
          hrState.shown = HR_PAGE_SIZE;
          syncUrlState();
          renderHomeListings(false);
        });
      }

      // Active filter chips
      var chipsEl = document.getElementById('mcActiveChips');
      var activeChips = [];
      if (hrState.q) activeChips.push({ k: 'q', lbl: '“' + hrState.q + '”' });
      if (hrState.station) activeChips.push({ k: 'station', lbl: isEn() ? stationEnName(hrState.station) : hrState.station });
      if (hrState.area) activeChips.push({ k: 'area', lbl: isEn() ? areaEnName(hrState.area) : hrState.area });
      if (hrState.pmin || hrState.pmax) activeChips.push({ k: 'price', lbl: (hrState.pmin ? fmtPrice(hrState.pmin) : '0') + '–' + (hrState.pmax ? fmtPrice(hrState.pmax) : '∞') + ' ฿' });
      if (hrState.beds) activeChips.push({ k: 'beds', lbl: hrState.beds === 'duplex' ? 'ดูเพล็กซ์ / Duplex' : hrState.beds === 'studio' ? L('สตูดิโอ','Studio') : (hrState.beds + (hrState.beds === '3' ? '+ ' : ' ') + L('ห้องนอน','BR')) });
      if (hrState.smin || hrState.smax) activeChips.push({ k: 'size', lbl: (hrState.smin || '0') + '–' + (hrState.smax || '∞') + ' ' + L('ตร.ม.','sq.m.') });
      if (hrState.walk5) activeChips.push({ k: 'walk5', lbl: L('เดิน ≤ 5 นาที','≤ 5 min walk') });
      if (hrState.furn) activeChips.push({ k: 'furn', lbl: L('เฟอร์นิเจอร์ครบ','Furnished') });
      if (hrState.ready) activeChips.push({ k: 'ready', lbl: L('พร้อมเข้าอยู่','Ready now') });

      if (chipsEl) {
        if (activeChips.length) {
          chipsEl.hidden = false;
          chipsEl.innerHTML = activeChips.map(function(c){
            return '<button type="button" class="mc-achip" data-mc-rm-filter="' + c.k + '">' + escH(c.lbl) + ' <span aria-hidden="true">×</span></button>';
          }).join('') + '<button type="button" class="mc-achip-clr" data-mc-rm-filter="all"><span class="t-th">ล้างทั้งหมด</span><span class="t-en">Clear all</span></button>';
        } else {
          chipsEl.hidden = true;
          chipsEl.innerHTML = '';
        }
      }

      function paint(){
        if (!matches.length) {
          grid.innerHTML = '<div class="mc-empty-box"><p><span class="t-th">ไม่พบห้องที่ตรงเงื่อนไข ลองปรับช่วงราคาหรือล้างตัวกรองดูนะครับ</span><span class="t-en">No rooms match these filters. Try adjusting price or clearing filters.</span></p><button type="button" class="mc-btn-terracotta" data-mc-rm-filter="all"><span class="t-th">ดูห้องว่างทั้งหมด</span><span class="t-en">Show all available rooms</span></button></div>';
          moreWrap.innerHTML = '';
          return;
        }
        var slice = matches.slice(0, hrState.shown);
        grid.innerHTML = slice.map(function(l, i){ return cardHTML(l, i, i < 2); }).join('');
        var rem = matches.length - slice.length;
        if (rem > 0) {
          moreWrap.innerHTML =
            '<button type="button" class="mc-load-more" id="mcLoadMoreBtn"><span class="t-th">ดูห้องเพิ่ม (แสดง ' + slice.length + ' จาก ' + matches.length + ' ห้อง)</span><span class="t-en">Load more (' + slice.length + ' of ' + matches.length + ')</span></button>' +
            '<a class="mc-view-all-btn" href="#/search"><span class="t-th">ดูทั้งหมด ' + matches.length + ' ห้อง →</span><span class="t-en">View all ' + matches.length + ' rooms →</span></a>';
          document.getElementById('mcLoadMoreBtn').addEventListener('click', function(){
            hrState.shown += HR_PAGE_SIZE;
            renderHomeListings(false);
          });
        } else {
          moreWrap.innerHTML = '<div class="mc-end-note"><span class="t-th">แสดงครบทั้ง ' + matches.length + ' ห้องแล้ว</span><span class="t-en">Showing all ' + matches.length + ' rooms</span></div>';
        }
        syncButtons();
      }

      if (withSkeleton) {
        grid.innerHTML = skeletonHTML(4);
        moreWrap.innerHTML = '';
        setTimeout(paint, 140);
      } else {
        paint();
      }
    }

    function applyHomeFilters(withSkeleton, scrollToList){
      syncSearchUI();
      syncUrlState();
      renderHomeListings(withSkeleton);
      if (scrollToList) {
        var el = document.getElementById('listings');
        if (el) {
          var y = el.getBoundingClientRect().top + window.scrollY - 120;
          window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        }
      }
    }

    /* ---- 6. Build Redesigned Hero, Search Card, Location Pills, Sticky Search, Back-to-Top ---- */
    function upgradeHomeUI(){
      if (!isHomePage()) return;
      var feed = document.querySelector('#view-home .dg-feed');
      var hero = feed && feed.querySelector('.dghs.dghs-home');
      if (!feed || !hero || feed.getAttribute('data-mc-hr') === '1') return;
      feed.setAttribute('data-mc-hr', '1');

      var enPrefix = isEn() ? 'en/' : '';

      // 6a. Hero overlay, copy, LINE subline, CTA & trust signal
      var content = hero.querySelector('.dghs-content');
      if (content) {
        // Hide old top search inside hero on mobile (we place our clean search card right below hero)
        var oldTop = content.querySelector('.dg-top');
        if (oldTop) oldTop.classList.add('mc-old-hero-top');
        var oldIntent = content.querySelector('.dg-intent');
        if (oldIntent) oldIntent.remove();

        var h2 = content.querySelector('.dghs-title');
        if (h2) {
          h2.innerHTML =
            '<span class="mc-hero-h"><span class="t-th"><span class="mc-hero-line">ค้นหา<span class="mc-hero-em">คอนโดที่ใช่</span></span><br class="mc-hero-br"> <span class="mc-hero-line mc-hero-second">ในแบบที่คุณต้องการ</span></span><span class="t-en mc-hero-en"><span class="mc-hero-line">Find the <span class="mc-hero-em">right condo,</span></span><br class="mc-hero-br"> <span class="mc-hero-line mc-hero-second">your way</span></span></span>';
          var eyebrow = document.createElement('div');
          eyebrow.className = 'mc-hero-eyebrow';
          eyebrow.innerHTML = '<span class="mc-hero-eyebrow-dot" aria-hidden="true"></span><span class="t-th">ยืนยันห้องว่างจริง · อัปเดตทุกวัน</span><span class="t-en">Verified availability · Updated daily</span>';
          h2.insertAdjacentElement('beforebegin', eyebrow);

          var heroRooms = availableRooms().filter(function(r){ return !EXCLUDED_IDS[r.id] && r.status !== 'RENTED'; });
          var heroProjects = {};
          heroRooms.forEach(function(r){ if (r.project) heroProjects[r.project] = 1; });
          var heroCount = heroRooms.length;
          var heroProjectCount = Object.keys(heroProjects).length;
          var updateMeta = document.querySelector('meta[name="mc-listings-updated"]');
          var updated = updateMeta ? (updateMeta.getAttribute('content') || '').slice(0,10) : '';
          if (!updated) {
            updated = getListings().reduce(function(max,r){ var d=String(r.lastVerified||'').slice(0,10); return d>max?d:max; }, '');
          }
          var today = typeof todayISO === 'function' ? todayISO() : new Date(Date.now()+7*3600e3).toISOString().slice(0,10);
          var upTh = updated === today ? 'อัปเดตวันนี้' : (updated && typeof thDateShort === 'function' ? 'อัปเดต ' + thDateShort(updated) : '');
          var upEn = '';
          if (updated === today) upEn = 'Updated today';
          else if (updated) upEn = 'Updated ' + new Date(updated+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
          var trust = document.createElement('div');
          trust.className = 'mc-hero-live';
          trust.innerHTML =
            '<span class="t-th">' + escH(heroCount.toLocaleString('th-TH') + ' ห้องพร้อมอยู่ · ' + heroProjectCount.toLocaleString('th-TH') + ' โครงการ' + (upTh ? ' · ' + upTh : '')) + '</span>' +
            '<span class="t-en">' + escH(heroCount.toLocaleString('en-US') + ' rooms available · ' + heroProjectCount.toLocaleString('en-US') + ' projects' + (upEn ? ' · ' + upEn : '')) + '</span>';
          h2.insertAdjacentElement('afterend', trust);
        }
        var intro = content.querySelector('.dg-intro');
        if (intro) intro.remove();
      }

      // 6b. Unified Search Card right under Hero
      var searchCard = document.createElement('section');
      searchCard.className = 'mc-hr-search-card dg-wrap';
      searchCard.setAttribute('aria-label', L('ค้นหาคอนโด', 'Search condos'));
      searchCard.innerHTML =
        '<div class="mc-hr-search-inner">' +
          '<div class="mc-seg" role="tablist" aria-label="' + L('เช่าหรือซื้อ', 'Rent or Buy') + '">' +
            '<button type="button" class="mc-seg-btn on" role="tab" aria-selected="true" data-mc-intent="rent"><span class="t-th">เช่า</span><span class="t-en">Rent</span></button>' +
            '<a class="mc-seg-btn" role="tab" aria-selected="false" href="' + BASE + enPrefix + 'buy/" data-mc-intent="buy"><span class="t-th">ซื้อ</span><span class="t-en">Buy</span></a>' +
          '</div>' +
          '<div class="mc-hr-search-row">' +
            '<form class="mc-hr-input-wrap" id="mcHomeSearchForm" role="search">' +
              '<button type="submit" class="mc-hr-mag" aria-label="' + L('ค้นหา', 'Search') + '">' + SVG.search + '</button>' +
              '<input type="search" id="mcHomeSearchInput" class="mc-hr-input" autocomplete="off" enterkeyhint="search" placeholder="' + L('ชื่อโครงการ ทำเล หรือ BTS / MRT', 'Project, area or BTS / MRT') + '" aria-label="' + L('ค้นหาชื่อคอนโด ทำเล หรือสถานี BTS', 'Search condo, area, or BTS station') + '">' +
              '<button type="button" class="mc-hr-clear" aria-label="' + L('ล้างคำค้นหา', 'Clear search') + '" hidden>×</button>' +
              inlineFilterHTML() +
              '<div class="mc-ac-box" id="mcHomeSuggest" hidden role="listbox"></div>' +
            '</form>' +
          '</div>' +
          '<p class="mc-search-note"><span class="t-th"><span>✓ ยืนยันห้องว่างแล้ว ·</span> <span>✓ ทักไลน์ได้ทันที</span></span><span class="t-en"><span>✓ Availability verified ·</span> <span>✓ Chat on LINE now</span></span></p>' +
        '</div>';
      hero.insertAdjacentElement('afterend', searchCard);

      // 6c. Upgraded Location Pills with right-edge fade & "ดูทั้งหมด"
      var oldBar = feed.querySelector('#dgStationBar');
      if (oldBar) oldBar.remove();
      var pin = '<svg class="dg-stpin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
      var pillsHtml = STATION_ORDER.map(function(st){
        var labelTh = (st.slug === 'mrt-phra-ram-9' ? 'MRT ' : '') + st.th;
        var labelEn = (st.slug === 'mrt-phra-ram-9' ? 'MRT ' : '') + st.en;
        return '<button type="button" class="mc-st-pill" data-hr-station="' + escH(st.key) + '" aria-pressed="false">' +
          pin +
          '<span class="mc-st-name"><span class="t-th">' + escH(labelTh) + '</span><span class="t-en">' + escH(labelEn) + '</span></span>' +
        '</button>';
      }).join('') +
      '<a class="mc-st-pill mc-st-all" href="#areas"><span class="t-th">ดูทั้งหมด →</span><span class="t-en">View all →</span></a>';

      var stWrap = document.createElement('div');
      stWrap.className = 'mc-stline-wrap dg-wrap';
      stWrap.innerHTML = '<div class="mc-stline" id="mcStationPills" role="group" aria-label="BTS / MRT">' + pillsHtml + '</div>';
      searchCard.insertAdjacentElement('afterend', stWrap);

      // Hide redundant carousel track on mobile so the clean, filterable 4:3 card grid + Load More shines immediately!
      // Keep desktop carousel coherent; on mobile we hide duplicate .dg-track-wrap & .dg-hint so user goes straight from pills -> result count -> 4:3 cards!
      var trackWrap = feed.querySelector('.dg-track-wrap');
      var hintBar = feed.querySelector('.dg-hint');
      if (trackWrap) trackWrap.classList.add('mc-desktop-only-feed');
      if (hintBar) hintBar.classList.add('mc-desktop-only-feed');

      feed.querySelectorAll('.dg-slide[data-dg-id]').forEach(function(slide){
        var l = findRoom(slide.getAttribute('data-dg-id'));
        var sub = slide.querySelector('.dg-sub');
        if (!l || !sub || slide.querySelector('.dg-card-location')) return;
        var locationLine = document.createElement('div');
        locationLine.className = 'dg-sub dg-card-location';
        locationLine.innerHTML = roomMetaLocation(l);
        var title = slide.querySelector('.dg-meta h2');
        if (title) title.insertAdjacentElement('afterend', locationLine);
        var bedTh = l.type || l.beds || 'ไม่ระบุห้องนอน';
        var bedEn = (l.type || l.beds || 'Bedrooms not specified').replace('ห้องนอน', 'BR').replace('สตูดิโอ', 'Studio').replace(/ดูเพล็กซ์/g, 'Duplex');
        var sizeTh = l.sizeLabel || (l.size ? l.size + ' ตร.ม.' : 'ไม่ระบุขนาด');
        var sizeEn = l.size ? l.size + ' sq.m.' : (l.sizeLabel ? String(l.sizeLabel).replace('ตร.ม.', 'sq.m.') : 'Size not specified');
        sub.innerHTML = '<span class="t-th">' + escH(bedTh + ' · ' + sizeTh) + '</span><span class="t-en">' + escH(bedEn + ' · ' + sizeEn) + '</span>';
        var check = slide.querySelector('.dg-row .dg-chk');
        var availability = document.createElement('span');
        availability.className = 'dg-chk';
        availability.innerHTML = '<span class="t-th">พร้อมเข้าอยู่' + (l.lastVerified ? ' · ยืนยัน ' + escH(thDateShort(l.lastVerified)) : '') + '</span><span class="t-en">Ready to move in' + (l.lastVerified ? ' · Verified ' + escH(l.lastVerified) : '') + '</span>';
        if (check) check.replaceWith(availability);
        else slide.querySelector('.dg-row').appendChild(availability);
      });

      // 6d. Sticky Mobile Compact Search Bar
      if (!document.getElementById('mcStickySearch')) {
        var sticky = document.createElement('div');
        sticky.id = 'mcStickySearch';
        sticky.className = 'mc-sticky-search';
        sticky.setAttribute('aria-hidden', 'true');
        sticky.innerHTML =
          '<form class="mc-hr-input-wrap" id="mcStickySearchForm" role="search">' +
            '<button type="submit" class="mc-hr-mag" aria-label="' + L('ค้นหา', 'Search') + '">' + SVG.search + '</button>' +
            '<input type="search" id="mcStickySearchInput" class="mc-hr-input" autocomplete="off" enterkeyhint="search" placeholder="' + L('คอนโด ทำเล หรือ BTS', 'Condo, area or BTS') + '" aria-label="' + L('ค้นหาชื่อคอนโด ทำเล หรือสถานี BTS', 'Search condo, area, or BTS station') + '">' +
            '<button type="button" class="mc-hr-clear" aria-label="' + L('ล้างคำค้นหา', 'Clear search') + '" hidden>×</button>' +
            inlineFilterHTML() +
            '<div class="mc-ac-box" id="mcStickySuggest" hidden role="listbox"></div>' +
          '</form>';
        document.body.appendChild(sticky);
      }

      // 6e. Back-to-top button
      if (!document.getElementById('mcBackTop')) {
        var btt = document.createElement('button');
        btt.id = 'mcBackTop';
        btt.type = 'button';
        btt.className = 'mc-back-top';
        btt.setAttribute('aria-label', L('กลับขึ้นด้านบน', 'Back to top'));
        btt.hidden = true;
        btt.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 15l-6-6-6 6"/></svg>';
        btt.addEventListener('click', function(){ window.scrollTo({ top: 0, behavior: 'smooth' }); });
        document.body.appendChild(btt);
      }

      // Wire search inputs & autocomplete
      function bindSearchBox(formId, inputId, suggestId){
        var fm = document.getElementById(formId);
        var inp = document.getElementById(inputId);
        var sug = document.getElementById(suggestId);
        if (!fm || !inp || !sug) return;
        inp.addEventListener('focus', function(){ renderSuggest(sug, inp.value); });
        inp.addEventListener('input', function(){
          hrState.q = inp.value;
          var clr = fm.querySelector('.mc-hr-clear');
          if (clr) clr.hidden = !inp.value;
          clearTimeout(hrSuggestTimer);
          hrSuggestTimer = setTimeout(function(){ renderSuggest(sug, inp.value); }, 60);
        });
        function submitSearch(){
          clearTimeout(hrSuggestTimer);
          hrState.q = (inp.value || '').trim();
          hrState.shown = HR_PAGE_SIZE;
          hideAllSuggest();
          applyHomeFilters(true, true);
        }
        inp.setAttribute('enterkeyhint', 'search');
        inp.addEventListener('keydown', function(e){
          if (e.key !== 'Enter') return;
          if (e.isComposing || e.keyCode === 229) return;
          e.preventDefault();
          submitSearch();
          inp.blur();
        });
        fm.addEventListener('submit', function(e){
          e.preventDefault();
          submitSearch();
        });
        var clr = fm.querySelector('.mc-hr-clear');
        if (clr) {
          clr.addEventListener('click', function(){
            hrState.q = '';
            hrState.shown = HR_PAGE_SIZE;
            syncSearchUI();
            hideAllSuggest();
            applyHomeFilters(false, false);
            inp.focus();
          });
        }
      }
      bindSearchBox('mcHomeSearchForm', 'mcHomeSearchInput', 'mcHomeSuggest');
      bindSearchBox('mcStickySearchForm', 'mcStickySearchInput', 'mcStickySuggest');

      function updateSearchPlaceholder(){
        var mainInput = document.getElementById('mcHomeSearchInput');
        if (!mainInput) return;
        var full = L('ชื่อโครงการ ทำเล หรือ BTS / MRT', 'Project, area or BTS / MRT');
        var short = L('โครงการ ทำเล BTS/MRT', 'Project, area, BTS/MRT');
        mainInput.setAttribute('placeholder', full);
        var cs = window.getComputedStyle(mainInput);
        var canvas = document.createElement('canvas');
        var ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.font = cs.fontSize + ' ' + cs.fontFamily;
        var available = mainInput.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
        if (available > 0 && ctx.measureText(full).width > available) {
          mainInput.setAttribute('placeholder', short);
          if (ctx.measureText(short).width > available) mainInput.setAttribute('placeholder', L('ค้นหาคอนโด', 'Search condos'));
        }
      }
      updateSearchPlaceholder();
      window.addEventListener('resize', updateSearchPlaceholder);
      window.addEventListener('mc-filter-layout', updateSearchPlaceholder);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateSearchPlaceholder);

      // Scroll listener for Sticky Search + Back-to-Top
      if (!hrInited) {
        hrInited = true;
        var sRaf = 0;
        window.addEventListener('scroll', function(){
          if (sRaf) return;
          sRaf = requestAnimationFrame(function(){
            sRaf = 0;
            var sticky = document.getElementById('mcStickySearch');
            var sc = document.querySelector('.mc-hr-search-card');
            if (sticky && sc && isHomePage() && window.innerWidth < 1024) {
              var showSticky = sc.getBoundingClientRect().bottom < 49;
              sticky.classList.toggle('show', showSticky);
              sticky.setAttribute('aria-hidden', showSticky ? 'false' : 'true');
            } else if (sticky) {
              sticky.classList.remove('show');
              sticky.setAttribute('aria-hidden', 'true');
            }
            var btt = document.getElementById('mcBackTop');
            if (btt) btt.hidden = window.scrollY < 560;
          });
        }, { passive: true });
      }

      readUrlState();
      syncSearchUI();
      renderHomeListings(false);
    }

    /* ---- 7. Global Delegation for Redesign Controls ---- */
    document.addEventListener('click', function(e){
      var t = e.target;
      if (!t || !t.closest) return;

      // Hamburger & drawer
      if (t.closest('.mc-ham-btn')) {
        e.preventDefault();
        var dr = document.getElementById('mcNavDrawer');
        setDrawer(dr ? dr.hidden : true);
        return;
      }
      if (t.closest('[data-mc-drawer-close]')) {
        setDrawer(false);
        return;
      }

      // Filter bottom sheet
      if (t.closest('[data-mc-open-filter]')) {
        e.preventDefault();
        hideAllSuggest();
        setFilterSheet(true);
        return;
      }
      if (t.closest('[data-mc-fs-close]')) {
        setFilterSheet(false);
        return;
      }

      // Autocomplete item click
      var ac = t.closest('.mc-ac-item');
      if (ac) {
        e.preventDefault();
        var kind = ac.getAttribute('data-ac-kind');
        var val = ac.getAttribute('data-ac-val');
        if (kind === 'station') {
          hrState.station = val;
          hrState.area = '';
          hrState.q = '';
        } else if (kind === 'area') {
          hrState.area = val;
          hrState.station = '';
          hrState.q = '';
        } else {
          hrState.q = val;
          hrState.station = '';
          hrState.area = '';
        }
        hrState.shown = HR_PAGE_SIZE;
        hideAllSuggest();
        applyHomeFilters(true, true);
        return;
      }

      // Close autocomplete when clicking outside
      if (!t.closest('.mc-hr-input-wrap')) {
        hideAllSuggest();
      }

      // Location pill click
      var stPill = t.closest('.mc-st-pill[data-hr-station]');
      if (stPill) {
        e.preventDefault();
        var sk = stPill.getAttribute('data-hr-station');
        hrState.station = (hrState.station === sk) ? '' : sk;
        hrState.area = '';
        hrState.shown = HR_PAGE_SIZE;
        applyHomeFilters(true, false);
        return;
      }

      // Remove active filter chip
      var rm = t.closest('[data-mc-rm-filter]');
      if (rm) {
        e.preventDefault();
        var k = rm.getAttribute('data-mc-rm-filter');
        if (k === 'all') {
          hrState.q = ''; hrState.station = ''; hrState.area = '';
          hrState.pmin = ''; hrState.pmax = ''; hrState.beds = '';
          hrState.smin = ''; hrState.smax = '';
          hrState.walk5 = false; hrState.furn = false; hrState.ready = false;
        } else if (k === 'price') { hrState.pmin = ''; hrState.pmax = ''; }
        else if (k === 'size') { hrState.smin = ''; hrState.smax = ''; }
        else if (k === 'walk5' || k === 'furn' || k === 'ready') { hrState[k] = false; }
        else { hrState[k] = ''; }
        hrState.shown = HR_PAGE_SIZE;
        applyHomeFilters(true, false);
        return;
      }

      // Share button (Web Share API with clipboard fallback)
      var sh = t.closest('[data-mc-share]');
      if (sh) {
        e.preventDefault(); e.stopPropagation();
        var rid = sh.getAttribute('data-mc-share');
        var room = findRoom(rid);
        var shareUrl = new URL(rHref(rid), location.href).href;
        var shareTitle = room ? (room.project + ' · ' + fmtPrice(room.price) + ' ' + L('บาท/เดือน','THB/mo')) : 'MoveCondo';
        if (navigator.share) {
          navigator.share({ title: shareTitle, url: shareUrl }).catch(function(){});
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareUrl).then(function(){
            toast('คัดลอกลิงก์ห้องแล้ว', 'Room link copied');
          }).catch(function(){
            toast('คัดลอกลิงก์ห้องแล้ว', 'Room link copied');
          });
        } else {
          toast('คัดลอกลิงก์ห้องแล้ว', 'Room link copied');
        }
        return;
      }
    });

    document.addEventListener('keydown', function(e){
      if (e.key === 'Escape') {
        setDrawer(false);
        setFilterSheet(false);
        hideAllSuggest();
      }
    });


    /* ---- 8. Mobile bottom navigation: home and listing collections ---- */
    function initBottomNav(){
      var navEl = document.getElementById('mcBottomNav');
      var prefix = BASE || '/';
      var rel = location.pathname;
      if (rel.indexOf(prefix) === 0) rel = rel.slice(prefix.length);
      var enPath = /^en(\/|$)/.test(rel);
      if (enPath) rel = rel.replace(/^en\/?/, '');
      var isRoot = rel === '' || rel === 'index.html';
      var excluded = /^(rooms)(\/|$)/.test(rel) || /^buy\/.+/.test(rel) || document.body.classList.contains('room-page');
      var collection = /^(areas|stations|type|condo|buy)(\/|$)/.test(rel) || /^saved(\/|$)/.test(rel);
      if (excluded || (!isRoot && !collection)) return;
      var homeHref = prefix + (enPath ? 'en/' : '');

      function visibleInput(list){
        for (var i = 0; i < list.length; i++) {
          var e = list[i];
          if (e.id === 'mcStickySearchInput') continue;
          if (e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden') return e;
        }
        return null;
      }
      function focusSearch(){
        var input = visibleInput(document.querySelectorAll('#mcHomeSearchInput, #view-home .search-page input[type="search"], main input[type="search"]'));
        if (!input) {
          if (!isRoot) { location.href = homeHref + '#mc-search'; }
          return;
        }
        var target = input.closest('.mc-hr-search-card') || input;
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        input.focus({ preventScroll: true });
      }
      if (!navEl) {
        navEl = document.createElement('nav');
        navEl.id = 'mcBottomNav';
        navEl.className = 'mc-bottom-nav';
        navEl.setAttribute('aria-label', L('เมนูด้านล่าง', 'Mobile navigation'));
        navEl.innerHTML =
          '<a href="' + homeHref + '#mc-search" data-mc-nav-search>' + SVG.search + '<span><span class="t-th">ค้นหา</span><span class="t-en">Search</span></span></a>' +
          '<a href="' + prefix + 'saved/"><span class="mc-bottom-icon">' + SVG.heart + '<b class="mc-bottom-badge" data-dg-cnt="saved" hidden>0</b></span><span><span class="t-th">รายการโปรด</span><span class="t-en">Favourites</span></span></a>' +
          '<a href="https://line.me/R/ti/p/%40576yhgtz" target="_blank" rel="noopener noreferrer">' + SVG.line + '<span><span class="t-th">ติดต่อเรา</span><span class="t-en">Contact us</span></span></a>';
        document.body.appendChild(navEl);
        navEl.querySelector('[data-mc-nav-search]').addEventListener('click', function(e){
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          hideAllSuggest();
          focusSearch();
        });
        ['view-home','view-match','view-results','view-detail'].forEach(function(id){
          var v = document.getElementById(id);
          if (v && window.MutationObserver) new MutationObserver(update).observe(v, { attributes: true, attributeFilter: ['class'] });
        });
      }
      function update(){
        var active = document.querySelector('#view-match.on, #view-detail.on');
        var show = !active;
        navEl.hidden = !show;
        document.documentElement.classList.toggle('mc-has-bottom-nav', show);
      }
      update();
      syncButtons();
    }
    var bottomNavRouted = false;
    function openNavSearchHash(){
      if (location.hash !== '#mc-search') return;
      setTimeout(function(){
        var input = document.getElementById('mcHomeSearchInput');
        if (!input) return;
        history.replaceState(history.state, '', location.pathname + location.search);
        input.closest('.mc-hr-search-card').scrollIntoView({ block: 'center' });
        input.focus({ preventScroll: true });
      }, 100);
    }
    window.addEventListener('hashchange', function(){ setTimeout(function(){ initBottomNav(); openNavSearchHash(); }, 60); });
    window.addEventListener('storage', function(){ syncButtons(); });
    window.addEventListener('pageshow', function(){ syncButtons(); });

    // Hook into runAll and initial load
    var origRunAll = runAll;
    runAll = function(){
      origRunAll();
      initHeaderMenu();
      upgradeHomeUI();
      initBottomNav();
    };
    initHeaderMenu();
    upgradeHomeUI();
    initBottomNav();
    openNavSearchHash();
    window.addEventListener('hashchange', function(){ setTimeout(function(){ initHeaderMenu(); upgradeHomeUI(); }, 40); });
  })();

})();



/* Preview v4: manual photo carousels and whole-card links on all listing pages. */
(function(){
  'use strict';
  var base = typeof SITE_BASE !== 'undefined' ? SITE_BASE : '/';
  var cardSelector = 'article.mc-card, article.dg-slide, article.card, article.dg-si';
  var controls = 'a,button,input,select,textarea,label,summary,[role="button"],[contenteditable="true"]';
  function en(){ return document.documentElement.lang === 'en' || document.documentElement.classList.contains('mc-en'); }
  function detailLink(card){
    var links = card.querySelectorAll('a[href]');
    for (var i=0;i<links.length;i++){
      var u;
      try { u = new URL(links[i].getAttribute('href'), location.href); } catch(e){ continue; }
      if (u.origin === location.origin && /\/(?:rooms\/mc-\d+|buy\/[^/?#]+)\/(?:index\.html)?$/i.test(u.pathname)) return links[i];
    }
    return null;
  }
  function photosFor(card, link){
    if (!link) return [];
    var path = new URL(link.getAttribute('href'), location.href).pathname;
    var rent = /\/rooms\/(mc-\d+)\//i.exec(path);
    if (rent && typeof PHOTOS !== 'undefined') {
      var id = rent[1].toUpperCase();
      return (PHOTOS[id] || []).map(function(p){
        var f = typeof p === 'string' ? p : p.file;
        return base + 'images/rooms/' + rent[1].toLowerCase() + '/' + f;
      });
    }
    var sale = /\/buy\/([^/]+)\//.exec(path);
    if (sale && typeof SALE_LISTINGS !== 'undefined') {
      var item = SALE_LISTINGS.find(function(x){ return x.slug === sale[1]; });
      return item && item.photos ? item.photos.map(function(p){ return base + p; }) : [];
    }
    return [];
  }
  function removeCardActions(card){
    card.querySelectorAll('.mc-card-foot,.dg-details,.dg-photo-line,.dg-acts .line,.dg-acts .det,.dg-si-acts .dg-line-sm').forEach(function(e){ e.remove(); });
  }
  function make(tag, cls){
    var e=document.createElement(tag); e.className=cls; return e;
  }
  function mount(card){
    removeCardActions(card);
    var link=detailLink(card);
    if(!link)return;
    card.classList.add('mcv-card');
    var host=card.querySelector(':scope > .mc-card-media,:scope > .dg-ph,:scope > .card-slider,:scope > a.cover,:scope > .dg-si-img');
    if(!host || host.__mcv)return;
    var first=host.querySelector('img');
    if(!first)return;
    var photos=photosFor(card,link);
    var track=host.matches('.card-slider') ? host.querySelector(':scope > .card-track') : null;
    if(photos.length<=1 && track){
      photos=[...track.querySelectorAll('img')].map(function(im){return im.getAttribute('src')||im.getAttribute('data-mc-src')||im.getAttribute('data-src')||'';});
    }
    if(photos.length<=1)return;
    host.__mcv=true;
    host.classList.add('mcv-host');
    var slides=[];
    if(track){
      slides=[...track.querySelectorAll(':scope > .card-slide')];
    }else{
      var parent=first.parentElement;
      track=make('span','mcv-track');
      parent.insertBefore(track,first);
      var slide=make('span','mcv-photo');
      slide.appendChild(first);
      track.appendChild(slide);
      slides=[slide];
    }
    track.classList.add('mcv-scroller');
    track.setAttribute('draggable','false');
    for(var i=slides.length;i<photos.length;i++){
      var sl=make(track.matches('.card-track')?'figure':'span',track.matches('.card-track')?'card-slide':'mcv-photo');
      var im=document.createElement('img');
      if(first.className)im.className=first.className;
      im.alt=(first.getAttribute('alt')||'').replace(/\s+(?:ภาพที่|photo)\s*\d+\s*$/i,'')+' — '+(i+1);
      im.width=800;im.height=600;
      sl.appendChild(im);track.appendChild(sl);slides.push(sl);
    }
    slides.forEach(function(sl,i){
      sl.classList.add('mcv-slide');
      var im=sl.querySelector('img');
      if(!im)return;
      im.draggable=false;
      im.classList.add('mcv-image');
      if(i===0)return;
      var src=photos[i]||im.getAttribute('src')||im.getAttribute('data-mc-src')||im.getAttribute('data-src');
      im.setAttribute('data-v4-src',src||'');
      im.removeAttribute('src');
      im.removeAttribute('data-src');
      im.removeAttribute('data-mc-src');
      im.removeAttribute('srcset');
      im.setAttribute('loading','lazy');
      im.setAttribute('decoding','async');
    });

    // Put controls outside linked photo containers where the photo host itself is a link.
    var controlHost=host;
    if(host.matches('a')){
      card.classList.add('mcv-linked-host');
      controlHost=make('span','mcv-controls');
      host.insertAdjacentElement('afterend',controlHost);
    }else{
      controlHost=make('span','mcv-controls');
      host.appendChild(controlHost);
    }
    var counter=make('span','mcv-counter');
    counter.setAttribute('data-i18n-skip','');
    controlHost.appendChild(counter);
    host.querySelectorAll('.mc-card-photos,.dg-dots,.card-dots').forEach(function(e){e.classList.add('mcv-old-indicator');});

    var idx=0,raf=0;
    function load(i){
      if(i<0||i>=slides.length)return;
      var im=slides[i].querySelector('img');
      if(!im)return;
      var src=im.getAttribute('data-v4-src');
      if(src&&!im.getAttribute('src'))im.setAttribute('src',src);
      if(i===0&&!im.getAttribute('src')){
        var firstSrc=im.getAttribute('data-src')||im.getAttribute('data-mc-src');
        if(firstSrc)im.setAttribute('src',firstSrc);
      }
    }
    function update(){
      var w=track.clientWidth;
      if(w)idx=Math.max(0,Math.min(slides.length-1,Math.round(track.scrollLeft/w)));
      var text=(idx+1)+' / '+slides.length;
      if(counter.textContent!==text)counter.textContent=text;
      counter.setAttribute('aria-label',en()?('Photo '+(idx+1)+' of '+slides.length):('รูปที่ '+(idx+1)+' จาก '+slides.length));
      prev.disabled=idx===0;
      next.disabled=idx===slides.length-1;
    }
    function preload(){load(idx-1);load(idx);load(idx+1);}
    function go(i){
      i=Math.max(0,Math.min(slides.length-1,i));
      load(i);load(i-1);load(i+1);
      var reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollTo({left:i*track.clientWidth,behavior:reduced?'auto':'smooth'});
    }
    function arrow(dir){
      var b=make('button','mcv-arrow '+(dir<0?'mcv-prev':'mcv-next'));
      b.type='button';
      b.setAttribute('aria-label',dir<0?(en()?'Previous photo':'รูปก่อนหน้า'):(en()?'Next photo':'รูปถัดไป'));
      b.innerHTML=dir<0?
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>':
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
      b.addEventListener('click',function(e){
        e.preventDefault();e.stopPropagation();
        go(idx+dir);
      });
      controlHost.appendChild(b);
      return b;
    }
    var prev=arrow(-1),next=arrow(1);
    update();

    function alignControls(){
      if(!host.matches('a'))return;
      var hr=host.getBoundingClientRect(),cr=card.getBoundingClientRect();
      if(!hr.width)return;
      controlHost.style.left=(hr.left-cr.left-card.clientLeft)+'px';
      controlHost.style.top=(hr.top-cr.top-card.clientTop)+'px';
      controlHost.style.width=hr.width+'px';
      controlHost.style.height=hr.height+'px';
    }
    if(host.matches('a')&&typeof ResizeObserver!=='undefined'){
      var ro=new ResizeObserver(alignControls);
      ro.observe(host);ro.observe(card);
    }
    alignControls();

    track.addEventListener('scroll',function(){
      if(raf)return;
      raf=requestAnimationFrame(function(){raf=0;update();preload();});
    },{passive:true});
    card.addEventListener('touchstart',preload,{passive:true});
    card.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')preload();});
    card.addEventListener('focusin',preload);
    track.addEventListener('dragstart',function(e){e.preventDefault();});

    var down=false,moved=false,x0=0,left0=0;
    track.addEventListener('pointerdown',function(e){
      if(e.pointerType!=='mouse'||e.button!==0)return;
      if(e.target.closest('button,[role="button"]'))return;
      down=true;moved=false;x0=e.clientX;left0=track.scrollLeft;
      preload();
    });
    window.addEventListener('pointermove',function(e){
      if(!down)return;
      var dx=e.clientX-x0;
      if(Math.abs(dx)>6){
        moved=true;
        track.style.scrollSnapType='none';
      }
      if(moved){e.preventDefault();track.scrollLeft=left0-dx;preload();}
    });
    function endMouse(){
      if(!down)return;
      down=false;
      if(moved){
        var w=track.clientWidth||1;
        var start=Math.round(left0/w);
        var delta=track.scrollLeft-left0;
        var target=Math.round(track.scrollLeft/w);
        if(Math.abs(delta)>w*.15 && target===start)target=start+(delta>0?1:-1);
        track.style.scrollSnapType='';
        go(target);
      }
    }
    window.addEventListener('pointerup',endMouse);
    window.addEventListener('pointercancel',endMouse);
  }

  function syncLine(){
    var english=en();
    document.querySelectorAll('a[data-mc-room-line]').forEach(function(a){
      var href=a.getAttribute(english?'data-line-en':'data-line-th');
      if(href&&a.getAttribute('href')!==href)a.setAttribute('href',href);
      var label=a.querySelector('.mc-room-line-label');
      var text=english?'Ask about this room on LINE':'ทักไลน์สอบถามห้องนี้';
      if(label&&label.textContent!==text)label.textContent=text;
    });
  }
  function scan(){
    document.querySelectorAll(cardSelector).forEach(mount);
    syncLine();
  }
  var queued=false;
  function queue(){
    if(queued)return;
    queued=true;
    requestAnimationFrame(function(){queued=false;scan();});
  }

  var start=null,suppressedUntil=0;
  function begin(e){
    var p=e.touches?e.touches[0]:e;
    var card=e.target.closest&&e.target.closest(cardSelector+'.mcv-card,article.mcv-card');
    if(!card)card=e.target.closest&&e.target.closest('article.mcv-card');
    suppressedUntil=0;
    start=card?{card:card,x:p.clientX,y:p.clientY,moved:false}:null;
  }
  function move(e){
    if(!start)return;
    var p=e.touches?e.touches[0]:e;
    if(!p)return;
    if(Math.abs(p.clientX-start.x)>10 || Math.abs(p.clientY-start.y)>14)start.moved=true;
  }
  function end(){
    if(start&&start.moved)suppressedUntil=Date.now()+700;
  }
  document.addEventListener('pointerdown',begin,true);
  document.addEventListener('pointermove',move,{capture:true,passive:true});
  document.addEventListener('pointerup',end,true);
  document.addEventListener('pointercancel',end,true);
  document.addEventListener('touchstart',begin,{capture:true,passive:true});
  document.addEventListener('touchmove',move,{capture:true,passive:true});
  document.addEventListener('touchend',end,{capture:true,passive:true});
  document.addEventListener('touchcancel',end,{capture:true,passive:true});

  window.addEventListener('click',function(e){
    var card=e.target.closest&&e.target.closest('article.mcv-card');
    if(!card||e.detail===0)return;
    if(Date.now()<suppressedUntil || (start&&start.card===card&&start.moved)){
      e.preventDefault();e.stopImmediatePropagation();
      suppressedUntil=0;
      if(start)start.moved=false;
    }
  },true);

  document.addEventListener('click',function(e){
    if(e.defaultPrevented||e.button!==0)return;
    var card=e.target.closest&&e.target.closest('article.mcv-card');
    if(!card||e.target.closest(controls))return;
    if(window.getSelection&&String(window.getSelection()).length)return;
    var link=detailLink(card);
    if(!link)return;
    if(e.ctrlKey||e.metaKey){window.open(link.href,'_blank','noopener');return;}
    location.assign(link.href);
  });

  function init(){
    scan();
    if(typeof MutationObserver!=='undefined'){
      new MutationObserver(function(muts){
        for(var i=0;i<muts.length;i++){
          if(muts[i].type==='attributes'){queue();return;}
          for(var j=0;j<muts[i].addedNodes.length;j++){
            var n=muts[i].addedNodes[j];
            if(n.nodeType===1&&(n.matches(cardSelector)||n.querySelector(cardSelector)||n.matches('.dg-photo-line,.mc-card-foot'))){queue();return;}
          }
        }
      }).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['lang']});
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
  else init();
  window.addEventListener('load',scan);
})();
