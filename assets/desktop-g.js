/* MoveCondo — Desktop Editorial Style G (PC >= 1024px) + Saved/Guides support */
(function(){
  var isDesktop = window.matchMedia && window.matchMedia('(min-width: 1024px)').matches;

  var BASE = (typeof SITE_BASE !== 'undefined') ? SITE_BASE : '/';
  var LINE = (typeof LINE_HREF !== 'undefined') ? LINE_HREF : 'https://line.me/R/ti/p/%40576yhgtz';
  var EXCLUDED_IDS = { 'MC-080': 1, 'MC-372': 1 };
  var KEY = { saved: 'mc_g_saved', liked: 'mc_g_liked' };

  // Inject editorial Google Fonts on desktop only (mobile never loads this file)
  if (!document.getElementById('dg-fonts')) {
    var fl = document.createElement('link');
    fl.id = 'dg-fonts';
    fl.rel = 'stylesheet';
    fl.href = isDesktop ? 'https://fonts.googleapis.com/css2?family=Sarabun:wght@300;400;500;600;700&family=Trirong:wght@400;500;600&display=swap' : 'https://fonts.googleapis.com/css2?family=Prompt:wght@300;400;500;600;700&display=swap';
    document.head.appendChild(fl);
  }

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
    if (cta && !cta.querySelector('.dg-saved-btn')) {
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

  function desktopPhotoLineHTML(){
    var label = mobileCardEnglish() ? 'Contact on LINE' : 'ติดต่อทาง LINE';
    return '<a class="dg-act line dg-photo-line" href="' + LINE + '" target="_blank" rel="noopener noreferrer" data-i18n-skip aria-label="' + label + '" title="' + label + '"><i>' + SVG.line + '</i></a>';
  }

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
      desktopPhotoLineHTML() +
      '</div>' : '';
    return '<article class="dg-slide' + (isDesktop ? ' dg-photo-card' : '') + '" data-dg-id="' + l.id + '" data-dg-idx="' + idx + '">' +
      '<a class="dg-ph" href="' + rHref(l.id) + '">' +
        '<img ' + imgAttr + ' alt="' + l.project + '" loading="' + (idx < eagerCut ? 'eager' : 'lazy') + '" decoding="async">' +
        '<span class="dg-dots">' + (idx + 1) + ' / ' + total + '</span>' +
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
            '<a class="dg-act line" href="' + LINE + '" target="_blank" rel="noopener noreferrer"><i>' + SVG.line + '</i><span>LINE</span></a>' +
            '<a class="dg-act det" href="' + rHref(l.id) + '"><span><span class="t-th">ดูห้องนี้</span><span class="t-en">View room</span></span></a>' +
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
      { th:'ทองหล่อ', en:'Thonglor', slug:'thonglor', img: BASE + 'images/rooms/mc-429/6.webp' },
      { th:'เอกมัย', en:'Ekkamai', slug:'ekkamai', img: BASE + 'images/rooms/mc-155/1.webp' },
      { th:'อ่อนนุช', en:'On Nut', slug:'on-nut', img: BASE + 'images/rooms/mc-447/1.webp' },
      { th:'พระโขนง', en:'Phra Khanong', slug:'phra-khanong', img: BASE + 'images/rooms/mc-281/1.webp' }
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
    var chips = STATION_ORDER.map(function(st){
      var n = counts[st.key] || 0;
      return '<button type="button" class="dg-stchip' + (stationFilter === st.key ? ' on' : '') + '" data-dg-station="' + st.key + '" data-slug="' + st.slug + '">' +
        '<i></i><span class="t-th">' + st.th + '</span><span class="t-en">' + st.en + '</span> <b>' + n + '</b>' +
        (st.slug === 'mrt-phra-ram-9' ? '<small class="dg-rail-mrt">MRT</small>' : '') + '</button>';
    }).join('');
    return '<div class="dg-stline dg-rail" id="dgStationBar" role="group" aria-label="BTS / MRT"><span class="dg-stlbl"><span class="t-th">แนว BTS</span><span class="t-en">BTS line</span></span>' + chips + '<span class="dg-rail-train" aria-hidden="true"><svg viewBox="0 0 54 31" focusable="false"><g class="dg-rail-wheel"><circle cx="11.5" cy="31" r="3" fill="#3A3633"/><circle cx="10.85" cy="30.4" r=".85" fill="#D8D3CE"/></g><g class="dg-rail-wheel"><circle cx="43" cy="31" r="3" fill="#3A3633"/><circle cx="42.35" cy="30.4" r=".85" fill="#D8D3CE"/></g><path d="M12 12h27.5c3.5 0 5.5 1.6 7 4.5l2.2 4.5c2.3 4.7.7 7-3.2 7H12c-3.2 0-5-2-5-5.2v-5.6C7 14 8.8 12 12 12z" fill="#6FAF3C"/><path d="M12.5 16h8v4h-8zm11 0h8v4h-8zm11 0h7.2l2 4H34.5z" fill="#fff"/></svg></span>' + '</div>';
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
      b.classList.toggle('on', b.getAttribute('data-dg-station') === stationFilter);
    });
    var railBar = document.getElementById('dgStationBar');
    if (railBar && railBar.__dgRailSelect) railBar.__dgRailSelect();
    var hint = document.querySelector('.dg-feed .dg-hint b');
    if (hint) {
      var total = availableRooms().length;
      hint.innerHTML = '<span class="t-th">' + rooms.length + ' จาก ' + total + ' ห้องว่าง</span><span class="t-en">' + rooms.length + ' of ' + total + ' available rooms</span>';
    }
    syncButtons();
  }

  var stationRailCleanup = null;
  function initStationRail(bar){
    if (stationRailCleanup) stationRailCleanup();
    var chips = Array.prototype.slice.call(bar.querySelectorAll('.dg-stchip'));
    var train = bar.querySelector('.dg-rail-train');
    if (!chips.length || !train) return;
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    var current = chips.findIndex(function(c){ return c.classList.contains('on'); });
    var userScroll = false, scrollTimer = 0, moveTimer = 0;
    var visible = true, lastCenter = null;

    function center(c){
      return c.getBoundingClientRect().left - bar.getBoundingClientRect().left + bar.scrollLeft + c.getBoundingClientRect().width / 2;
    }
    function instant(){
      return reduced.matches || !visible || document.hidden;
    }
    function stop(){
      clearTimeout(moveTimer);
      train.classList.remove('is-moving');
      train.classList.add('is-instant');
    }
    function paint(animate){
      var c = chips[current < 0 ? 0 : current];
      if (!bar.isConnected || !c.getBoundingClientRect().width) return;
      var x = center(c);
      chips.forEach(function(ch, i){
        ch.classList.toggle('dg-rail-active', i === current);
        ch.setAttribute('aria-pressed', ch.classList.contains('on') ? 'true' : 'false');
      });
      clearTimeout(moveTimer);
      train.classList.remove('is-moving');
      if (!animate || instant() || lastCenter === null) {
        train.classList.add('is-instant');
      } else {
        train.classList.remove('is-instant');
        void train.offsetWidth;
        train.classList.toggle('is-reverse', x < lastCenter);
        train.classList.add('is-moving');
        moveTimer = setTimeout(function(){ train.classList.remove('is-moving'); }, 720);
      }
      train.style.transform = 'translate3d(' + (x - 20.25) + 'px,0,0)';
      train.setAttribute('data-station', c.getAttribute('data-slug'));
      lastCenter = x;
    }
    function ensureVisible(centerIt){
      var c = chips[current < 0 ? 0 : current];
      var x = center(c);
      var left = bar.scrollLeft, right = left + bar.clientWidth;
      var half = Math.max(20.25, c.getBoundingClientRect().width / 2);
      if (!centerIt && x - half >= left && x + half <= right) return;
      var max = Math.max(0, bar.scrollWidth - bar.clientWidth);
      var target = Math.max(0, Math.min(max, x - bar.clientWidth / 2));
      if (Math.abs(target - left) < 1) return;
      userScroll = false;
      clearTimeout(scrollTimer);
      bar.scrollTo({ left: target, behavior: instant() ? 'auto' : 'smooth' });
    }
    var selectingBySwipe = false;
    function selected(){
      clearTimeout(scrollTimer);
      userScroll = false;
      var idx = chips.findIndex(function(c){ return c.classList.contains('on'); });
      current = idx;
      paint(true);
      ensureVisible(!selectingBySwipe);
    }
    function onUser(){ userScroll = true; }
    function onPointer(e){
      // A tap must not be treated as a swipe; only subsequent scrolling is.
      userScroll = true;
    }
    function onScroll(){
      if (!userScroll) return;
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function(){
        if (!userScroll || !bar.isConnected) return;
        userScroll = false;
        var max = Math.max(0, bar.scrollWidth - bar.clientWidth);
        var idx = 0;
        if (bar.scrollLeft <= 1) idx = 0;
        else if (max > 1 && bar.scrollLeft >= max - 1) idx = chips.length - 1;
        else {
          var mid = bar.scrollLeft + bar.clientWidth / 2, best = Infinity;
          chips.forEach(function(c, i){
            var d = Math.abs(center(c) - mid);
            if (d < best) { best = d; idx = i; }
          });
        }
        if (idx !== current) {
          selectingBySwipe = true;
          try { applyStationFilter(chips[idx].getAttribute('data-dg-station')); }
          finally { selectingBySwipe = false; }
        }
      }, 140);
    }
    bar.__dgRailSelect = selected;
    bar.addEventListener('touchstart', onUser, { passive:true });
    bar.addEventListener('pointerdown', onPointer, { passive:true });
    bar.addEventListener('wheel', onUser, { passive:true });
    bar.addEventListener('keydown', onUser);
    bar.addEventListener('scroll', onScroll, { passive:true });

    function halt(){
      clearTimeout(scrollTimer);
      userScroll = false;
      stop();
      paint(false);
    }
    var io = null, ro = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function(entries){
        var now = entries[0].isIntersecting;
        if (visible && !now) { visible = false; halt(); }
        else visible = now;
      });
      io.observe(bar);
    }
    function onVisibility(){ if (document.hidden) halt(); }
    document.addEventListener('visibilitychange', onVisibility);
    function onReduced(){ if (reduced.matches) halt(); }
    if (reduced.addEventListener) reduced.addEventListener('change', onReduced);

    function remeasure(){
      if (!bar.isConnected) { if (stationRailCleanup === cleanup) cleanup(); return; }
      var c = chips[current < 0 ? 0 : current];
      if (!c.getBoundingClientRect().width) return;
      var x = center(c);
      if (lastCenter === null || Math.abs(x - lastCenter) > .5) paint(false);
    }
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(remeasure);
      ro.observe(bar);
      chips.forEach(function(c){ ro.observe(c); });
    } else window.addEventListener('resize', remeasure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){
      if (bar.isConnected) remeasure();
    });

    function cleanup(){
      clearTimeout(scrollTimer); clearTimeout(moveTimer);
      if (io) io.disconnect();
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', remeasure);
      document.removeEventListener('visibilitychange', onVisibility);
      if (reduced.removeEventListener) reduced.removeEventListener('change', onReduced);
      stationRailCleanup = null;
    }
    stationRailCleanup = cleanup;
    paint(false);
  }

  function ensureStationBar(){
    if (isDesktop) return;
    var feed = document.querySelector('#view-home .dg-feed');
    if (!feed || feed.querySelector('#dgStationBar')) return;
    var wrap = feed.querySelector('.dg-track-wrap');
    if (!wrap) return;
    var box = document.createElement('div');
    box.innerHTML = stationBarHTML();
    var bar = box.firstChild;
    wrap.parentNode.insertBefore(bar, wrap);
    initStationRail(bar);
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
        (isDesktop ? desktopPhotoLineHTML() : '');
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
    scope.querySelectorAll('.dg-keep-grid > .dg-slide:not(.mcc)').forEach(function(card){
      card.classList.add('mcc');
      card.parentElement.classList.add('mcc-grid');
      // This pill is the list item index, not a photo counter.
      card.querySelectorAll('.dg-ph > .dg-dots').forEach(function(counter){ counter.remove(); });
      var chk = card.querySelector('.dg-chk');
      var l = findRoom(card.getAttribute('data-dg-id'));
      if (chk && l && l.lastVerified) {
        var d = mobileCardThaiDate(l.lastVerified);
        chk.setAttribute('data-i18n-skip', '');
        if (en) mobileCardEnglishChecked(chk, l.lastVerified);
        else chk.textContent = 'ตรวจ ' + d;
        chk.title = en ? 'Checked ' + l.lastVerified : 'ตรวจล่าสุด ' + (typeof thDateShort === 'function' ? thDateShort(l.lastVerified) : d);
      }
      var price = card.querySelector('.dg-price small');
      if (price) {
        price.setAttribute('data-i18n-skip', '');
        price.textContent = en ? '/month' : '/เดือน';
      }
      var sub = card.querySelector('.dg-sub');
      if (sub) {
        var lang = sub.querySelector(en ? '.t-en' : '.t-th');
        mobileCardMeta(sub, (lang || sub).textContent.trim());
      }
      mobileCardLabels(card);
    });

    scope.querySelectorAll('article.card').forEach(function(card){
      if (card.classList.contains('mcc')) { mobileCardPrice(card); return; }
      var host = card.querySelector(':scope > .card-slider, :scope > .cover');
      var body = card.querySelector(':scope > .card-body');
      var mini = card.querySelector('.dg-mini');
      if (!host || !body) return;
      var id = host.getAttribute('data-listing');
      var l = findRoom(id);
      if (!l) return;
      if (!mini) {
        if (!EXCLUDED_IDS[id]) return;
        mini = document.createElement('span'); // Preserve the existing exclusion of Like/Save controls.
      }
      card.classList.add('mcc');
      var parent = card.parentElement;
      if (parent) parent.classList.add('mcc-grid');

      var status = host.querySelector(':scope > .badge-vacant:not(.badge-sale-rent)');
      var row = document.createElement('div');
      row.className = 'dg-row mcc-status';
      if (status) row.appendChild(status);
      else row.innerHTML = badgeHTML(l);
      var st = row.querySelector('.badge-vacant, .dg-badge');
      var inactive = st && (st.classList.contains('badge-reserved') || st.classList.contains('badge-soon') ||
        st.classList.contains('badge-rented') || st.classList.contains('badge-sold'));
      var verified = l.lastVerified || (st && st.getAttribute('data-last-verified'));
      if (!inactive && l.status === 'AVAILABLE' && verified) {
        var date = document.createElement('span');
        date.className = 'dg-chk';
        date.setAttribute('data-i18n-skip', '');
        var ds = mobileCardThaiDate(verified);
        if (en) mobileCardEnglishChecked(date, verified);
        else date.textContent = 'ตรวจ ' + ds;
        date.title = en ? 'Checked ' + verified : 'ตรวจล่าสุด ' + (typeof thDateShort === 'function' ? thDateShort(verified) : ds);
        row.appendChild(date);
      }
      body.insertBefore(row, body.firstChild);

      var meta = body.querySelector(':scope > .meta');
      if (meta) {
        var metaText = meta.textContent.trim();
        // Show the same room details on every mobile card, including the floor.
        if (l.floor && !(en ? /Fl\.?\s*\S+/i.test(metaText) : /ชั้น\s*\S+/.test(metaText))) {
          if (en && window.MC_I18N) metaText = window.MC_I18N.t(metaText);
          var metaParts = metaText.split(/\s*·\s*/).filter(Boolean);
          var floorText = en ? 'Fl. ' + l.floor : 'ชั้น ' + l.floor;
          var pos = metaParts.findIndex(function(part){ return /ตร\.ม\.|sq\.?m/i.test(part); });
          metaParts.splice(pos >= 0 ? pos + 1 : Math.min(2, metaParts.length), 0, floorText);
          metaText = metaParts.join(' · ');
        }
        mobileCardMeta(meta, metaText);
      }
      mobileCardPrice(card);

      var acts = document.createElement('div');
      acts.className = 'dg-acts';
      mini.querySelectorAll('.m').forEach(function(b){
        b.className = 'dg-act ' + (b.classList.contains('save') ? 'save' : 'like') + (b.classList.contains('on') ? ' on' : '');
        acts.appendChild(b);
      });
      mini.remove();
      var line = document.createElement('a');
      line.className = 'dg-act line';
      line.href = LINE;
      line.target = '_blank';
      line.rel = 'noopener noreferrer';
      line.innerHTML = '<i>' + SVG.line + '</i><span>LINE</span>';
      acts.appendChild(line);
      card.appendChild(acts);
      mobileCardLabels(card);
    });
  }
  document.addEventListener('click', function(e){
    if (isDesktop || !window.matchMedia('(max-width: 1023px)').matches || e.defaultPrevented) return;
    var t = e.target;
    if (!t || !t.closest) return;
    var card = t.closest('article.mcc');
    if (!card || t.closest('a,button,input,select,textarea,label,[role="button"]')) return;
    var selection = window.getSelection && window.getSelection();
    if (selection && String(selection).length) return;
    var link = card.querySelector(':scope > .card-body, .dg-meta h2 a');
    if (link) link.click();
  });

  function enhanceRoomPage(){
    var m = /\/rooms\/(mc-\d+)/i.exec(location.pathname);
    if (!m) return;
    var id = m[1].toUpperCase();
    var bc = document.querySelector('.detail-side .book-card');
    if (bc && !bc.querySelector('.dg-room-acts')) {
      var box = document.createElement('div');
      box.className = 'dg-room-acts';
      box.innerHTML =
        '<button type="button" class="dg-act like" data-dg-like="' + id + '" aria-pressed="false"><i>' + SVG.heart + '</i><span><span class="t-th">ถูกใจ</span><span class="t-en">Like</span></span></button>' +
        '<button type="button" class="dg-act save" data-dg-save="' + id + '" aria-pressed="false"><i>' + SVG.book + '</i><span class="lbl-off"><span class="t-th">บันทึก</span><span class="t-en">Save</span></span><span class="lbl-on"><span class="t-th">บันทึกแล้ว</span><span class="t-en">Saved</span></span></button>';
      var lineBtn = bc.querySelector('.btn-line');
      bc.insertBefore(box, lineBtn || null);
      var sv = document.createElement('a');
      sv.className = 'dg-side-saved';
      sv.href = BASE + 'saved/';
      sv.innerHTML = '<span class="t-th">ดูห้องที่บันทึกไว้</span><span class="t-en">See saved rooms</span>';
      bc.appendChild(sv);
    }
    if (!isDesktop) {
      var host = document.querySelector('.detail-main') || document.querySelector('.detail');
      if (host && !document.querySelector('.dg-room-acts-m')) {
        var mbox = document.createElement('div');
        mbox.className = 'dg-room-acts dg-room-acts-m';
        mbox.innerHTML =
          '<button type="button" class="dg-act like" data-dg-like="' + id + '" aria-pressed="false"><i>' + SVG.heart + '</i><span><span class="t-th">ถูกใจ</span><span class="t-en">Like</span></span></button>' +
          '<button type="button" class="dg-act save" data-dg-save="' + id + '" aria-pressed="false"><i>' + SVG.book + '</i><span class="lbl-off"><span class="t-th">บันทึก</span><span class="t-en">Save</span></span><span class="lbl-on"><span class="t-th">บันทึกแล้ว</span><span class="t-en">Saved</span></span></button>' +
          '<a class="dg-side-saved" href="' + BASE + 'saved/"><span class="t-th">ดูห้องที่บันทึกไว้</span><span class="t-en">See saved rooms</span></a>';
        host.insertBefore(mbox, host.firstChild);
      }
    }
    var mainCol = document.querySelector('.detail-grid > div:first-child');
    if (mainCol && !mainCol.querySelector('.dg-nearby-guide')) {
      var room = findRoom(m[1].toUpperCase()) || {};
      var areaGuides = [{"th": "ทองหล่อ", "en": "Thonglor", "slug": "thonglor", "st": "bts-thong-lo", "img": "images/rooms/mc-429/6.webp"}, {"th": "เอกมัย", "en": "Ekkamai", "slug": "ekkamai", "st": "bts-ekkamai", "img": "images/rooms/mc-155/1.webp"}, {"th": "อ่อนนุช", "en": "On Nut", "slug": "on-nut", "st": "bts-on-nut", "img": "images/rooms/mc-447/1.webp"}, {"th": "พระโขนง", "en": "Phra Khanong", "slug": "phra-khanong", "st": "bts-phra-khanong", "img": "images/rooms/mc-281/1.webp"}, {"th": "พร้อมพงษ์", "en": "Phrom Phong", "slug": "phrom-phong", "st": "bts-phrom-phong", "img": "images/rooms/mc-021/2.webp"}, {"th": "อโศก", "en": "Asoke", "slug": "asoke", "st": "bts-asok", "img": "images/rooms/mc-020/2.webp"}, {"th": "พระราม 9", "en": "Rama 9", "slug": "rama-9", "st": "mrt-phra-ram-9", "img": "images/rooms/mc-030/2.webp"}];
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
              '<div class="dg-si-acts"><a class="dg-line-sm" href="' + LINE + '" target="_blank" rel="noopener noreferrer"><span class="t-th">ถามทาง LINE</span><span class="t-en">Ask on LINE</span></a>' + sv + rm + '</div>' +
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
    return list.map(function(p){
      var l = findRoom(p.id);
      if (!l || l.status !== 'AVAILABLE' || EXCLUDED_IDS[l.id]) return null;
      if (typeof soonFrom === 'function' && soonFrom(l)) return null;
      if (/^\d{4}-\d{2}-\d{2}$/.test(l.available || '') && typeof todayISO === 'function' && l.available > todayISO()) return null;
      return { src:rImg(l.id,p.file), project:l.project, area:l.area, href:rHref(l.id), pos:p.pos };
    }).filter(Boolean);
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
    th1: 'คอนโดที่ใช่ ในราคาที่ชอบ',
    th2: 'ห้องว่างพร้อมเข้าอยู่ ทักไลน์ได้ทันที',
    en1: 'The right condo, at a price you love',
    en2: 'Available now · chat on LINE instantly'
  };

  function enhanceHeroSliders(){
    var feed = document.querySelector('#view-home .dg-feed');
    if (feed && !feed.querySelector('.dghs') && !feed.hasAttribute('data-hero-init')) {
      feed.setAttribute('data-hero-init','1');
      var slides = heroRentalSlides(HERO_ROOMS);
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
    } else if (rel === 'saved/' || rel === 'saved' || rel === 'saved/index.html') {
      var ss = heroRentalSlides(HERO_ROOMS);
      if (ss.length > 1) ss = ss.slice(1).concat(ss.slice(0,1));
      wrapHeroHeader(document.querySelector('.dg-shead'), 'dghs-saved', ss);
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
          var loading=allHaveCoords?Promise.resolve({projects:{}}):fetch(BASE+'data/project-coords.json?v=20270101m12').then(function(r){if(!r.ok)throw new Error('coords');return r.json();});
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
      if(isDesktop && !document.getElementById('mcps-font')){
        var f=document.createElement('link');f.id='mcps-font';f.rel='stylesheet';
        f.href='https://fonts.googleapis.com/css2?family=Prompt:wght@400;500;600&display=swap';
        document.head.appendChild(f);
      }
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
      if(target.closest('[data-dg-open-needs],.dg-search-filter,.hero-search-filters,.hero-search-clear,[data-open-filters],.hero-search-suggest'))return null;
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

})();
