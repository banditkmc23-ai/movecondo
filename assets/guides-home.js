/* MoveCondo preview-blog-content: point home "บทความ" cards at the real articles/guides
   and drop the "บทความตัวอย่าง" label there. Does not modify desktop-g.js. */
(function () {
  var s = document.currentScript && document.currentScript.src || '';
  var BASE = s.replace(/assets\/guides-home\.js.*$/, '');
  var ARTS = [
    'guides/before-signing-condo-lease/',
    'guides/condo-outright-down-payment-booking-sale/',
    'guides/moving-into-bangkok-condo-foreigners/',
    'guides/deposit-advance-rent-one-year-contract/'
  ];
  var AREAS = { 'ทองหล่อ': 'thonglor', 'เอกมัย': 'ekkamai', 'อ่อนนุช': 'on-nut', 'พระโขนง': 'phra-khanong' };
  function txt(el) { return (el && el.textContent || '').replace(/\s+/g, ' ').trim(); }
  function apply() {
    var blog = document.getElementById('dg-blog');
    if (blog) {
      var arts = blog.querySelectorAll('.dg-arts .dg-art');
      for (var i = 0; i < arts.length && i < ARTS.length; i++) {
        arts[i].setAttribute('href', BASE + ARTS[i]);
        var lbl = arts[i].querySelector('.dg-exlbl');
        if (lbl) lbl.remove();
      }
      var gs = blog.querySelectorAll('.dg-guides .dg-guide');
      for (var j = 0; j < gs.length; j++) {
        var th = gs[j].querySelector('h3 .t-th');
        var name = txt(th).replace(/^ใช้ชีวิตย่าน/, '');
        if (AREAS[name]) {
          gs[j].setAttribute('href', BASE + 'guides/' + AREAS[name] + '/');
          var l2 = gs[j].querySelector('.dg-exlbl');
          if (l2) l2.remove();
        }
      }
      var p = blog.querySelector('.dg-sec-h p');
      if (p && /เนื้อหาตัวอย่าง/.test(txt(p))) {
        p.innerHTML = '<span class="t-th">เคล็ดลับการเช่าและซื้อ พร้อมคู่มือร้านอาหาร ห้าง ฟิตเนส และสปาใกล้แต่ละสถานี</span><span class="t-en">Renting and buying tips, plus guides to food, malls, fitness and spas near each station.</span>';
      }
    }
    var near = document.querySelectorAll('.dg-nearby-guide .dg-art');
    for (var k = 0; k < near.length; k++) {
      if (/ทองหล่อ/.test(txt(near[k]))) {
        near[k].setAttribute('href', BASE + 'guides/thonglor/');
        var l3 = near[k].querySelector('.dg-exlbl');
        if (l3) l3.remove();
      }
    }
  }
  var pending = false;
  function schedule() { if (pending) return; pending = true; setTimeout(function () { pending = false; apply(); }, 50); }
  function start() {
    apply();
    if (typeof MutationObserver !== 'undefined') new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
