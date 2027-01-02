const PHOTO_AI_LABEL = "ภาพตัวอย่าง (สร้างด้วย AI) ไม่ใช่ห้องจริง";
const SCENE_TH = {
  "living room": "ห้องนั่งเล่น",
  "bedroom": "ห้องนอน",
  "kitchen": "ครัว",
  "bathroom": "ห้องน้ำ",
  "city view": "วิวเมือง",
  "studio living area": "พื้นที่นั่งเล่นสตูดิโอ",
  "kitchenette": "ครัวเล็ก",
  "work desk": "มุมทำงาน",
  "river view": "วิวแม่น้ำ",
  "second bedroom": "ห้องนอนที่สอง"
};
const AREA_SLUGS = {
  "ทองหล่อ": "thonglor",
  "พร้อมพงษ์": "phrom-phong",
  "เอกมัย": "ekkamai",
  "พระโขนง": "phrakhanong",
  "อ่อนนุช": "on-nut",
  "อโศก": "asoke",
  "อารีย์": "ari",
  "พระราม 9": "rama-9",
  "เจริญนคร": "charoennakhon",
  "บางนา": "bangna",
  "ชิดลม": "chidlom",
  "พระราม 4": "rama-4",
  "สามย่าน-สีลม": "samyan-silom",
  "ห้วยขวาง": "huai-khwang"
};
const STATION_SLUGS = {"BTS อ่อนนุช": "bts-on-nut", "BTS ทองหล่อ": "bts-thong-lo", "BTS พร้อมพงษ์": "bts-phrom-phong", "BTS พระโขนง": "bts-phra-khanong", "BTS เอกมัย": "bts-ekkamai", "MRT พระราม 9": "mrt-phra-ram-9", "BTS ปุณณวิถี": "bts-punnawithi", "BTS บางจาก": "bts-bang-chak", "MRT ศูนย์การประชุมแห่งชาติสิริกิติ์": "mrt-queen-sirikit", "MRT เพชรบุรี": "mrt-phetchaburi", "BTS อโศก": "bts-asok", "MRT สุขุมวิท": "mrt-sukhumvit", "BTS นานา": "bts-nana", "BTS เพลินจิต": "bts-phloen-chit", "BTS ชิดลม": "bts-chit-lom", "BTS อุดมสุข": "bts-udom-suk", "BTS อารีย์": "bts-ari", "MRT ห้วยขวาง": "mrt-huai-khwang", "BTS ราชดำริ": "bts-ratchadamri", "BTS ศาลาแดง": "bts-sala-daeng", "BTS สุรศักดิ์": "bts-surasak", "MRT คลองเตย": "mrt-khlong-toei"};
function todayISO(){ return new Date(Date.now() + 7*3600e3).toISOString().slice(0,10); }
function soonFrom(l){
  const a = l && l.available;
  return (l && l.status!=="AVAILABLE" && /^\d{4}-\d{2}-\d{2}$/.test(a||"") && a > todayISO()) ? a : null;
}
const SOON_WINDOW_DAYS = 30;
function soonLimitISO(){ return new Date(Date.now() + 7*3600e3 + SOON_WINDOW_DAYS*864e5).toISOString().slice(0,10); }
const TH_MON_SHORT = ["ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];
function thDateShort(iso){
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso||"");
  if(!m) return "";
  const y = +m[1], mo = +m[2], d = +m[3];
  const txt = d + " " + TH_MON_SHORT[mo-1];
  const yearNow = new Date(Date.now() + 7*3600e3).getUTCFullYear();
  return y === yearNow ? txt : txt + " " + y;
}
function listingById(id){
  return (typeof LISTINGS!=="undefined" ? LISTINGS : []).find(x => x.id===id) || null;
}
function verifiedBadgeHTML(l){
  if(!l) return `<span class="badge-vacant">ว่าง</span>`;
  const soon = soonFrom(l);
  const lv = l.lastVerified || "";
  const lvAttr = lv ? ` data-last-verified="${lv}"` : "";
  if(l.status==="RESERVED"){
    return `<span class="badge-vacant badge-reserved"${lvAttr}>จองแล้ว</span>`;
  }
  if(soon){
    const text = "เข้าอยู่ได้ " + thDateShort(soon);
    return `<span class="badge-vacant badge-soon" data-avail-from="${soon}"${lvAttr}>${text}</span>`;
  }
  return `<span class="badge-vacant"${lvAttr}>ว่าง</span>`;
}
function stationHubHref(name){
  const map = (typeof STATION_SLUGS!=="undefined") ? STATION_SLUGS : {};
  const slug = name ? map[name] : "";
  return slug ? SITE_BASE + "stations/" + slug + "/" : "";
}
function refreshSoonBadges(root){
  const t = todayISO(), lim = soonLimitISO();
  (root||document).querySelectorAll("[data-avail-from]").forEach(el => {
    if(el.classList.contains("badge-rented") || el.classList.contains("badge-sold") || el.classList.contains("badge-reserved")) return;
    if((el.getAttribute("data-avail-from")||"") > lim){ const c = el.closest(".card"); if(c) c.classList.add("soon-out"); return; }
    if((el.getAttribute("data-avail-from")||"") <= t){
      const moved = el.closest("article.card.mcc");
      const host = el.closest("[data-listing]") || (moved && moved.querySelector("[data-listing]"));
      const l = host ? listingById(host.getAttribute("data-listing")) : null;
      const next = verifiedBadgeHTML(l ? Object.assign({}, l, {status:"AVAILABLE", available:null}) : {lastVerified: el.getAttribute("data-last-verified")||""});
      el.outerHTML = next;
    }
  });
}
function enhanceVerifiedBadges(root){
  const scope = root||document;
  const seen = new Set();
  scope.querySelectorAll("[data-listing]").forEach(el => {
    const id = el.getAttribute("data-listing");
    if(!id || seen.has(el)) return;
    const movedCard = el.closest("article.card.mcc");
    const badge = (movedCard && movedCard.querySelector(".mcc-status .badge-vacant")) || el.querySelector(".badge-vacant");
    if(!badge || badge.classList.contains("badge-rented") || badge.classList.contains("badge-sold")) return;
    const l = listingById(id);
    if(!l) return;
    seen.add(el);
    badge.outerHTML = verifiedBadgeHTML(l);
  });
}
let MORE_LIST = [], MORE_SHOWN = 0, MORE_RENDER = null;
const MORE_STEP = 24;
function pagedGrid(items, renderFn, cls){
  MORE_LIST = items; MORE_RENDER = renderFn; MORE_SHOWN = Math.min(MORE_STEP, items.length);
  const more = items.length > MORE_SHOWN ? `<div class="load-more-wrap"><button type="button" class="btn btn-md btn-ghost load-more" data-load-more-js>ดูเพิ่มเติม</button></div>` : "";
  return `<div class="grid${cls?" "+cls:""}" data-js-grid>${items.slice(0, MORE_SHOWN).map(renderFn).join("")}</div>${more}`;
}
const LINE_HREF = "https://line.me/R/ti/p/%40576yhgtz";

const iconBack = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-8 7 8 7"/></svg>`;
const iconCheck = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>`;
const iconClose = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
const SITE_BASE = (typeof location!=='undefined' && /\/movecondo(\/|$)/.test(location.pathname)) ? '/movecondo/' : '/';
function roomHref(id){ return SITE_BASE + 'rooms/' + String(id).toLowerCase() + '/'; }
function areaHref(area){ return SITE_BASE + 'areas/' + (AREA_SLUGS[area]||'') + '/'; }
function photoUrl(id, file, kind){
  const base = SITE_BASE + "images/rooms/" + String(id).toLowerCase() + "/";
  if(kind==="cover") return base + "cover.webp";
  if(kind==="thumb") return base + String(file).replace(".webp","-th.webp");
  return base + file;
}
function listingPhotos(id){
  return (PHOTOS[id]||[]).map(p => ({
    ...p,
    gallery: photoUrl(id, p.file, "gallery"),
    thumb: photoUrl(id, p.file, "thumb"),
    cover: p.file==="1.webp" ? photoUrl(id, p.file, "cover") : undefined
  }));
}
function coverSrc(id){
  const p = (PHOTOS[id]||[])[0];
  return p ? photoUrl(id, p.file, "cover") : "";
}
function photoImg(src, alt, cls, w, h, eager){
  const load = eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"';
  return `<img class="${cls||""}" src="${src}" alt="${alt}" width="${w}" height="${h}" ${load} draggable="false">`;
}
const PROJECT_SLUGS = {"Aspire Onnut Station": "aspire-onnut-station", "Bangkok Feliz Sukhumvit 69-2": "bangkok-feliz-sukhumvit-69-2", "Blocs 77": "blocs-77", "Chapter Thonglor 25": "chapter-thonglor-25", "IDEO Mobi Sukhumvit 81": "ideo-mobi-sukhumvit-81", "Kawa Haus": "kawa-haus", "Mori Haus": "mori-haus", "Nia By Sansiri": "nia-by-sansiri", "Noble Ora": "noble-ora", "Oka Haus": "oka-haus", "The Line Sukhumvit 71": "the-line-sukhumvit-71", "The Room Sukhumvit 21": "the-room-sukhumvit-21", "The Teak Sukhumvit 39": "the-teak-sukhumvit-39", "Wyne By Sansiri": "wyne-by-sansiri", "XT Ekkamai": "xt-ekkamai", "Modiz Sukhumvit 50": "modiz-sukhumvit-50", "Nue District R9": "nue-district-r9", "Life Sukhumvit 48": "life-sukhumvit-48", "Rhythm Sukhumvit 44/1": "rhythm-sukhumvit-44-1", "Hasu Haus": "hasu-haus", "The Niche Mono Sukhumvit 50": "the-niche-mono-sukhumvit-50", "The Base Sukhumvit 77": "the-base-sukhumvit-77", "The Base Park West": "the-base-park-west", "Le Cote": "le-cote", "The Tempo Ratchada": "the-tempo-ratchada", "Townhome Thonglor 19": "townhome-thonglor-19", "The President Sukhumvit 81": "the-president-sukhumvit-81", "Q House Sukhumvit 79": "q-house-sukhumvit-79", "The Crest Sukhumvit 34": "the-crest-sukhumvit-34", "House Soi Soonvijai": "house-soi-soonvijai", "The Niche Pride Thonglor-Petchaburi": "the-niche-pride-thonglor-petchaburi", "Life Asoke Hype": "life-asoke-hype", "The Lumpini 24": "the-lumpini-24", "The Tree Pattanakarn-Ekkamai": "the-tree-pattanakarn-ekkamai", "Chewathai Residence Asoke": "chewathai-residence-asoke", "IDEO Rama 9-Asoke": "ideo-rama-9-asoke", "The Base Park East": "the-base-park-east", "C Ekkamai": "c-ekkamai", "Life One Wireless": "life-one-wireless", "Rhythm Ekkamai Estate": "rhythm-ekkamai-estate", "Fynn Asoke": "fynn-asoke", "Knightsbridge Space Sukhumvit-Rama 4": "knightsbridge-space-sukhumvit-rama-4", "Whizdom Connect Sukhumvit": "whizdom-connect-sukhumvit", "Ideo S93": "ideo-s93", "Noble Form Thonglor": "noble-form-thonglor", "The Base Sukhumvit 50": "the-base-sukhumvit-50", "Noble Around 33": "noble-around-33", "The Hyde Sukhumvit 13": "the-hyde-sukhumvit-13", "Ceil By Sansiri": "ceil-by-sansiri", "Life Rama 4 - Asoke": "life-rama-4-asoke", "The Tree Sukhumvit 71": "the-tree-sukhumvit-71", "Ideo Mobi Asoke": "ideo-mobi-asoke", "Park Origin Thonglor": "park-origin-thonglor", "28 Chidlom": "28-chidlom", "The Lofts Asoke": "the-lofts-asoke", "Waterford Diamond Sukhumvit 30/1": "waterford-diamond-sukhumvit-30-1", "Park Origin 24 Phrom Phong": "park-origin-24-phrom-phong", "Rhythm Asoke": "rhythm-asoke", "Culture Thonglor": "culture-thonglor", "The Emporio Place Sukhumvit 24": "the-emporio-place-sukhumvit-24", "The Esse Sukhumvit 36": "the-esse-sukhumvit-36", "Noble Remix Thonglor": "noble-remix-thonglor", "Aspire Rama 9": "aspire-rama-9", "Life Asoke": "life-asoke", "Quintara Mhy'zen Phromphong": "quintara-mhy-zen-phromphong", "Rhythm Asoke 2": "rhythm-asoke-2", "Siamese Sukhumvit 48": "siamese-sukhumvit-48", "Noble Revo Silom": "noble-revo-silom", "Noble Ploenchit": "noble-ploenchit", "Qube Suites Sukhumvit 46": "qube-suites-sukhumvit-46", "Ramada by Wyndham (Siamese) Sukhumvit 87": "ramada-by-wyndham-siamese-sukhumvit-87", "The Reserve Sukhumvit 61": "the-reserve-sukhumvit-61", "Edge Sukhumvit 23": "edge-sukhumvit-23", "Noble State 39": "noble-state-39", "Siri At Sukhumvit": "siri-at-sukhumvit", "Skyrise Sukhumvit 64": "skyrise-sukhumvit-64", "Beatniq Sukhumvit 32": "beatniq-sukhumvit-32", "Life Sukhumvit 62": "life-sukhumvit-62", "Whizdom Inspire Sukhumvit": "whizdom-inspire-sukhumvit", "Address Sukhumvit 61": "address-sukhumvit-61", "Culture Chula": "culture-chula", "Q Langsuan": "q-langsuan", "Noble Reveal Ekkamai": "noble-reveal-ekkamai", "Coco Parc Rama 4": "coco-parc-rama-4", "Rhythm Sukhumvit 50": "rhythm-sukhumvit-50", "Ideo Mix Sukhumvit 103": "ideo-mix-sukhumvit-103", "Khun by Yoo": "khun-by-yoo", "Noble Around Ari": "noble-around-ari", "Aestiq Thonglor": "aestiq-thonglor", "Grand Park View Asoke": "grand-park-view-asoke", "Rhythm Ekkamai": "rhythm-ekkamai", "The Room Sukhumvit 79": "the-room-sukhumvit-79", "The Base Petchburi-Thonglor": "the-base-petchburi-thonglor", "Ideo Morph 38": "ideo-morph-38", "One9Five Asoke-Rama 9": "one9five-asoke-rama-9", "Aspire Sukhumvit 48": "aspire-sukhumvit-48", "Sense Sukhumvit": "sense-sukhumvit", "Life Sukhumvit 65": "life-sukhumvit-65", "The Clover Thonglor 18": "the-clover-thonglor-18", "Noble BE19": "noble-be19", "Ideo Q36 Thonglor": "ideo-q36-thonglor", "Noble BE33": "noble-be33", "Whizdom Essence Sukhumvit 101": "whizdom-essence-sukhumvit-101", "The Nest Sukhumvit 71": "the-nest-sukhumvit-71", "Ashton Asoke-Rama 9": "ashton-asoke-rama-9", "The XXXIX Sukhumvit 39": "the-xxxix-sukhumvit-39", "Mayfair Place Sukhumvit 50": "mayfair-place-sukhumvit-50", "The Room Sukhumvit 62": "the-room-sukhumvit-62", "IDEO Sukhumvit 93": "ideo-sukhumvit-93", "Laviq Thonglor Sukhumvit 57": "laviq-thonglor-sukhumvit-57", "The Nest Ploenchit": "the-nest-ploenchit", "H Sukhumvit 43": "h-sukhumvit-43", "Park Origin Phrom Phong": "park-origin-phrom-phong", "The Line Sukhumvit 101": "the-line-sukhumvit-101", "Sky Walk Residences": "sky-walk-residences", "Quattro by Sansiri": "quattro-by-sansiri", "The Alcove Thonglor 10": "the-alcove-thonglor-10", "BaanSiri 24": "baansiri-24", "The Strand Thonglor": "the-strand-thonglor", "Supalai Oriental Sukhumvit 39": "supalai-oriental-sukhumvit-39", "The Diplomat 39": "the-diplomat-39", "Le Luk Condominium": "le-luk-condominium", "Chalermnit Art De Maison": "chalermnit-art-de-maison", "Noble Solo": "noble-solo", "Noble Refine Sukhumvit 26": "noble-refine-sukhumvit-26", "Taka Haus": "taka-haus", "The Tree Onnut Station": "the-tree-onnut-station", "Rhythm Sukhumvit 42": "rhythm-sukhumvit-42", "XT Huaikhwang": "xt-huaikhwang", "Aspire Sukhumvit-Rama 4": "aspire-sukhumvit-rama-4", "Eight Thonglor Residence": "eight-thonglor-residence", "The Privacy Rama 9": "the-privacy-rama-9", "The Seed Mingle Suanplu Soi 8": "the-seed-mingle-suanplu-soi-8", "Liv@49": "liv-49", "DLV Thonglor 20": "dlv-thonglor-20", "Nusasiri Ekkamai": "nusasiri-ekkamai", "The Excel Hideaway Sukhumvit 50": "the-excel-hideaway-sukhumvit-50", "VTARA 36": "vtara-36", "Hive Sukhumvit 65": "hive-sukhumvit-65", "VIA 61": "via-61", "59 Heritage": "59-heritage", "The Icon III Thonglor": "the-icon-iii-thonglor", "The Tree Sukhumvit 64": "the-tree-sukhumvit-64", "Supalai Premier @ Asoke": "supalai-premier-asoke", "The Fine Bangkok Thonglor-Ekamai": "the-fine-bangkok-thonglor-ekamai", "15 Sukhumvit Residences": "15-sukhumvit-residences", "Siamese Exclusive Sukhumvit 42": "siamese-exclusive-sukhumvit-42", "Keyne by Sansiri": "keyne-by-sansiri", "IDEO Sukhumvit Rama 4": "ideo-sukhumvit-rama-4", "Siamese 39": "siamese-39", "The Room Sukhumvit 38": "the-room-sukhumvit-38", "Wind Sukhumvit 23": "wind-sukhumvit-23", "The ACE Ekamai": "the-ace-ekamai", "Valles Haus": "valles-haus", "MODE Sukhumvit 61": "mode-sukhumvit-61", "Ramada Plaza by Wyndham Bangkok Sukhumvit 48": "ramada-plaza-by-wyndham-bangkok-sukhumvit-48", "Belle Grand Rama 9": "belle-grand-rama-9", "MARU Ekkamai 2": "maru-ekkamai-2", "Knightsbridge Prime Onnut": "knightsbridge-prime-onnut", "Baan Klang Muang Rama 9": "baan-klang-muang-rama-9", "The Address Sukhumvit 42": "the-address-sukhumvit-42", "Artemis Sukhumvit 77": "artemis-sukhumvit-77"};
const SALE_LISTINGS = [{"slug": "noble-state-39-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Noble State 39", "area": "พร้อมพงษ์", "areaSlug": "phrom-phong", "station": "BTS พร้อมพงษ์", "stationDistanceM": 450, "bedrooms": 1, "size": 34.74, "salePrice": 7500000, "floor": "12A", "photos": ["images/sale/noble-state-39-1-bed/1.webp", "images/sale/noble-state-39-1-bed/2.webp", "images/sale/noble-state-39-1-bed/3.webp", "images/sale/noble-state-39-1-bed/4.webp", "images/sale/noble-state-39-1-bed/5.webp", "images/sale/noble-state-39-1-bed/6.webp", "images/sale/noble-state-39-1-bed/7.webp"]}, {"slug": "address-sukhumvit-61-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Address Sukhumvit 61", "area": "เอกมัย", "areaSlug": "ekkamai", "bedrooms": 1, "size": 56.5, "salePrice": 9000000, "floor": "1", "rentRoomSlug": "mc-131", "rentPrice": 40000, "photos": ["images/sale/address-sukhumvit-61-1-bed/1.webp", "images/sale/address-sukhumvit-61-1-bed/2.webp", "images/sale/address-sukhumvit-61-1-bed/3.webp", "images/sale/address-sukhumvit-61-1-bed/4.webp", "images/sale/address-sukhumvit-61-1-bed/5.webp", "images/sale/address-sukhumvit-61-1-bed/6.webp"]}, {"slug": "aspire-sukhumvit-48-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Aspire Sukhumvit 48", "area": "พระโขนง", "areaSlug": "phrakhanong", "station": "BTS พระโขนง", "stationDistanceM": 600, "bedrooms": 1, "size": 32.0, "salePrice": 3000000, "floor": "12A", "rentRoomSlug": "mc-342", "rentPrice": 16000, "photos": ["images/sale/aspire-sukhumvit-48-1-bed/1.webp", "images/sale/aspire-sukhumvit-48-1-bed/2.webp", "images/sale/aspire-sukhumvit-48-1-bed/3.webp", "images/sale/aspire-sukhumvit-48-1-bed/4.webp", "images/sale/aspire-sukhumvit-48-1-bed/5.webp", "images/sale/aspire-sukhumvit-48-1-bed/6.webp"]}, {"slug": "aspire-sukhumvit-48-2-bed", "propertyType": "condo", "saleType": "outright", "project": "Aspire Sukhumvit 48", "area": "พระโขนง", "areaSlug": "phrakhanong", "station": "BTS พระโขนง", "bedrooms": 2, "size": 53.95, "salePrice": 4400000, "floor": "17", "photos": ["images/sale/aspire-sukhumvit-48-2-bed/1.webp", "images/sale/aspire-sukhumvit-48-2-bed/2.webp", "images/sale/aspire-sukhumvit-48-2-bed/3.webp", "images/sale/aspire-sukhumvit-48-2-bed/4.webp", "images/sale/aspire-sukhumvit-48-2-bed/5.webp", "images/sale/aspire-sukhumvit-48-2-bed/6.webp", "images/sale/aspire-sukhumvit-48-2-bed/7.webp", "images/sale/aspire-sukhumvit-48-2-bed/8.webp", "images/sale/aspire-sukhumvit-48-2-bed/9.webp", "images/sale/aspire-sukhumvit-48-2-bed/10.webp"]}, {"slug": "beatniq-sukhumvit-32-1-bed-57-sqm", "propertyType": "condo", "saleType": "outright", "project": "Beatniq Sukhumvit 32", "area": "ทองหล่อ", "areaSlug": "thonglor", "station": "BTS ทองหล่อ", "bedrooms": 1, "size": 57.0, "salePrice": 17900000, "floor": "7", "rentRoomSlug": "mc-128", "rentPrice": 60000, "photos": ["images/sale/beatniq-sukhumvit-32-1-bed-57-sqm/1.webp", "images/sale/beatniq-sukhumvit-32-1-bed-57-sqm/2.webp", "images/sale/beatniq-sukhumvit-32-1-bed-57-sqm/3.webp", "images/sale/beatniq-sukhumvit-32-1-bed-57-sqm/4.webp", "images/sale/beatniq-sukhumvit-32-1-bed-57-sqm/5.webp", "images/sale/beatniq-sukhumvit-32-1-bed-57-sqm/6.webp"]}, {"slug": "beatniq-sukhumvit-32-1-bed-43-42-sqm", "propertyType": "condo", "saleType": "outright", "project": "Beatniq Sukhumvit 32", "area": "ทองหล่อ", "areaSlug": "thonglor", "station": "BTS ทองหล่อ", "bedrooms": 1, "size": 43.42, "salePrice": 13000000, "floor": "16", "rentRoomSlug": "mc-302", "rentPrice": 52000, "photos": ["images/sale/beatniq-sukhumvit-32-1-bed-43-42-sqm/1.webp", "images/sale/beatniq-sukhumvit-32-1-bed-43-42-sqm/2.webp", "images/sale/beatniq-sukhumvit-32-1-bed-43-42-sqm/3.webp", "images/sale/beatniq-sukhumvit-32-1-bed-43-42-sqm/4.webp", "images/sale/beatniq-sukhumvit-32-1-bed-43-42-sqm/5.webp", "images/sale/beatniq-sukhumvit-32-1-bed-43-42-sqm/6.webp", "images/sale/beatniq-sukhumvit-32-1-bed-43-42-sqm/7.webp", "images/sale/beatniq-sukhumvit-32-1-bed-43-42-sqm/8.webp"]}, {"slug": "beatniq-sukhumvit-32-1-bed-57-57-sqm", "propertyType": "condo", "saleType": "outright", "project": "Beatniq Sukhumvit 32", "area": "ทองหล่อ", "areaSlug": "thonglor", "station": "BTS ทองหล่อ", "bedrooms": 1, "size": 57.57, "salePrice": 18300000, "floor": "20", "rentRoomSlug": "mc-308", "rentPrice": 65000, "photos": ["images/sale/beatniq-sukhumvit-32-1-bed-57-57-sqm/1.webp", "images/sale/beatniq-sukhumvit-32-1-bed-57-57-sqm/2.webp", "images/sale/beatniq-sukhumvit-32-1-bed-57-57-sqm/3.webp", "images/sale/beatniq-sukhumvit-32-1-bed-57-57-sqm/4.webp", "images/sale/beatniq-sukhumvit-32-1-bed-57-57-sqm/5.webp", "images/sale/beatniq-sukhumvit-32-1-bed-57-57-sqm/6.webp", "images/sale/beatniq-sukhumvit-32-1-bed-57-57-sqm/7.webp", "images/sale/beatniq-sukhumvit-32-1-bed-57-57-sqm/8.webp"]}, {"slug": "blocs-77-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Blocs 77", "area": "อ่อนนุช", "areaSlug": "on-nut", "station": "BTS อ่อนนุช", "bedrooms": 1, "size": 40.5, "salePrice": 4300000, "floor": "27", "rentRoomSlug": "mc-286", "rentPrice": 20000, "photos": ["images/sale/blocs-77-1-bed/1.webp", "images/sale/blocs-77-1-bed/2.webp", "images/sale/blocs-77-1-bed/3.webp", "images/sale/blocs-77-1-bed/4.webp", "images/sale/blocs-77-1-bed/5.webp", "images/sale/blocs-77-1-bed/6.webp", "images/sale/blocs-77-1-bed/7.webp", "images/sale/blocs-77-1-bed/8.webp"]}, {"slug": "ceil-by-sansiri-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Ceil By Sansiri", "area": "เอกมัย", "areaSlug": "ekkamai", "station": "BTS ทองหล่อ", "bedrooms": 1, "size": 35.31, "salePrice": 5500000, "floor": "6", "rentRoomSlug": "mc-078", "rentPrice": 23000, "photos": ["images/sale/ceil-by-sansiri-1-bed/1.webp", "images/sale/ceil-by-sansiri-1-bed/2.webp", "images/sale/ceil-by-sansiri-1-bed/3.webp", "images/sale/ceil-by-sansiri-1-bed/4.webp", "images/sale/ceil-by-sansiri-1-bed/5.webp"]}, {"slug": "chapter-thonglor-25-2-bed", "propertyType": "condo", "saleType": "outright", "project": "Chapter Thonglor 25", "area": "ทองหล่อ", "areaSlug": "thonglor", "station": "BTS ทองหล่อ", "bedrooms": 2, "size": 48.0, "salePrice": 8800000, "floor": "8", "rentRoomSlug": "mc-029", "rentPrice": 35000, "photos": ["images/sale/chapter-thonglor-25-2-bed/1.webp", "images/sale/chapter-thonglor-25-2-bed/2.webp", "images/sale/chapter-thonglor-25-2-bed/3.webp", "images/sale/chapter-thonglor-25-2-bed/4.webp", "images/sale/chapter-thonglor-25-2-bed/5.webp"]}, {"slug": "chewathai-residence-asoke-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Chewathai Residence Asoke", "area": "พระราม 9", "areaSlug": "rama-9", "station": "MRT พระราม 9", "bedrooms": 1, "size": 45.0, "salePrice": 5400000, "floor": "21", "rentRoomSlug": "mc-060", "rentPrice": 27000, "photos": ["images/sale/chewathai-residence-asoke-1-bed/1.webp", "images/sale/chewathai-residence-asoke-1-bed/2.webp", "images/sale/chewathai-residence-asoke-1-bed/3.webp", "images/sale/chewathai-residence-asoke-1-bed/4.webp", "images/sale/chewathai-residence-asoke-1-bed/5.webp", "images/sale/chewathai-residence-asoke-1-bed/6.webp"]}, {"slug": "h-sukhumvit-43-1-bed", "propertyType": "condo", "saleType": "outright", "project": "H Sukhumvit 43", "area": "พร้อมพงษ์", "areaSlug": "phrom-phong", "station": "BTS พร้อมพงษ์", "bedrooms": 1, "size": 45.0, "salePrice": 6500000, "floor": "16", "rentRoomSlug": "mc-275", "rentPrice": 35000, "photos": ["images/sale/h-sukhumvit-43-1-bed/1.webp", "images/sale/h-sukhumvit-43-1-bed/2.webp", "images/sale/h-sukhumvit-43-1-bed/3.webp"]}, {"slug": "house-soi-soonvijai-2-bed", "propertyType": "house", "saleType": "outright", "project": "House Soi Soonvijai", "area": "พระราม 9", "areaSlug": "rama-9", "bedrooms": 2, "size": 140.0, "salePrice": 13000000, "rentRoomSlug": "mc-054", "rentPrice": 62000, "photos": ["images/sale/house-soi-soonvijai-2-bed/1.webp", "images/sale/house-soi-soonvijai-2-bed/2.webp", "images/sale/house-soi-soonvijai-2-bed/3.webp", "images/sale/house-soi-soonvijai-2-bed/4.webp", "images/sale/house-soi-soonvijai-2-bed/5.webp", "images/sale/house-soi-soonvijai-2-bed/6.webp"]}, {"slug": "ideo-s93-studio", "propertyType": "condo", "saleType": "outright", "project": "Ideo S93", "area": "อ่อนนุช", "areaSlug": "on-nut", "station": "BTS บางจาก", "salePrice": 3500000, "rentRoomSlug": "mc-188", "rentPrice": 15000, "photos": ["images/sale/ideo-s93-studio/1.webp", "images/sale/ideo-s93-studio/2.webp", "images/sale/ideo-s93-studio/3.webp", "images/sale/ideo-s93-studio/4.webp"]}, {"slug": "ideo-sukhumvit-93-2-bed", "propertyType": "condo", "saleType": "outright", "project": "IDEO Sukhumvit 93", "area": "อ่อนนุช", "areaSlug": "on-nut", "station": "BTS บางจาก", "bedrooms": 2, "size": 52.0, "salePrice": 6900000, "floor": "9", "rentRoomSlug": "mc-208", "rentPrice": 25000, "photos": ["images/sale/ideo-sukhumvit-93-2-bed/1.webp", "images/sale/ideo-sukhumvit-93-2-bed/2.webp", "images/sale/ideo-sukhumvit-93-2-bed/3.webp", "images/sale/ideo-sukhumvit-93-2-bed/4.webp", "images/sale/ideo-sukhumvit-93-2-bed/5.webp", "images/sale/ideo-sukhumvit-93-2-bed/6.webp"]}, {"slug": "kawa-haus-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Kawa Haus", "area": "อ่อนนุช", "areaSlug": "on-nut", "station": "BTS อ่อนนุช", "bedrooms": 1, "size": 37.0, "salePrice": 4430000, "floor": "6", "photos": ["images/sale/kawa-haus-1-bed/1.webp", "images/sale/kawa-haus-1-bed/2.webp", "images/sale/kawa-haus-1-bed/3.webp", "images/sale/kawa-haus-1-bed/4.webp", "images/sale/kawa-haus-1-bed/5.webp", "images/sale/kawa-haus-1-bed/6.webp", "images/sale/kawa-haus-1-bed/7.webp", "images/sale/kawa-haus-1-bed/8.webp", "images/sale/kawa-haus-1-bed/9.webp", "images/sale/kawa-haus-1-bed/10.webp"]}, {"slug": "le-luk-condominium-2-bed", "propertyType": "condo", "saleType": "outright", "project": "Le Luk Condominium", "area": "พระโขนง", "areaSlug": "phrakhanong", "station": "BTS พระโขนง", "bedrooms": 2, "size": 78.16, "salePrice": 12000000, "floor": "9", "rentRoomSlug": "mc-281", "rentPrice": 50000, "photos": ["images/sale/le-luk-condominium-2-bed/1.webp", "images/sale/le-luk-condominium-2-bed/2.webp", "images/sale/le-luk-condominium-2-bed/3.webp", "images/sale/le-luk-condominium-2-bed/4.webp", "images/sale/le-luk-condominium-2-bed/5.webp", "images/sale/le-luk-condominium-2-bed/6.webp", "images/sale/le-luk-condominium-2-bed/7.webp", "images/sale/le-luk-condominium-2-bed/8.webp"]}, {"slug": "life-asoke-hype-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Life Asoke Hype", "area": "พระราม 9", "areaSlug": "rama-9", "station": "MRT พระราม 9", "bedrooms": 1, "size": 35.5, "salePrice": 5900000, "floor": "16", "rentRoomSlug": "mc-056", "rentPrice": 26000, "photos": ["images/sale/life-asoke-hype-1-bed/1.webp", "images/sale/life-asoke-hype-1-bed/2.webp", "images/sale/life-asoke-hype-1-bed/3.webp", "images/sale/life-asoke-hype-1-bed/4.webp", "images/sale/life-asoke-hype-1-bed/5.webp", "images/sale/life-asoke-hype-1-bed/6.webp"]}, {"slug": "life-sukhumvit-48-2-bed", "propertyType": "condo", "saleType": "outright", "project": "Life Sukhumvit 48", "area": "พระโขนง", "areaSlug": "phrakhanong", "station": "BTS พระโขนง", "bedrooms": 2, "size": 49.0, "salePrice": 5500000, "floor": "4", "rentRoomSlug": "mc-214", "rentPrice": 25000, "photos": ["images/sale/life-sukhumvit-48-2-bed/1.webp", "images/sale/life-sukhumvit-48-2-bed/2.webp", "images/sale/life-sukhumvit-48-2-bed/3.webp", "images/sale/life-sukhumvit-48-2-bed/4.webp", "images/sale/life-sukhumvit-48-2-bed/5.webp", "images/sale/life-sukhumvit-48-2-bed/6.webp"]}, {"slug": "life-sukhumvit-62-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Life Sukhumvit 62", "area": "อ่อนนุช", "areaSlug": "on-nut", "station": "BTS บางจาก", "bedrooms": 1, "size": 35.0, "salePrice": 4800000, "floor": "23", "rentRoomSlug": "mc-129", "rentPrice": 25000, "photos": ["images/sale/life-sukhumvit-62-1-bed/1.webp", "images/sale/life-sukhumvit-62-1-bed/2.webp", "images/sale/life-sukhumvit-62-1-bed/3.webp", "images/sale/life-sukhumvit-62-1-bed/4.webp", "images/sale/life-sukhumvit-62-1-bed/5.webp", "images/sale/life-sukhumvit-62-1-bed/6.webp"]}, {"slug": "mayfair-place-sukhumvit-50-2-bed", "propertyType": "condo", "saleType": "outright", "project": "Mayfair Place Sukhumvit 50", "area": "อ่อนนุช", "areaSlug": "on-nut", "station": "BTS อ่อนนุช", "bedrooms": 2, "size": 45.0, "salePrice": 6900000, "floor": "17", "rentRoomSlug": "mc-203", "rentPrice": 23000, "photos": ["images/sale/mayfair-place-sukhumvit-50-2-bed/1.webp", "images/sale/mayfair-place-sukhumvit-50-2-bed/2.webp", "images/sale/mayfair-place-sukhumvit-50-2-bed/3.webp", "images/sale/mayfair-place-sukhumvit-50-2-bed/4.webp", "images/sale/mayfair-place-sukhumvit-50-2-bed/5.webp", "images/sale/mayfair-place-sukhumvit-50-2-bed/6.webp"]}, {"slug": "mori-haus-by-sansiri-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Mori Haus", "area": "อ่อนนุช", "areaSlug": "on-nut", "station": "BTS อ่อนนุช", "bedrooms": 1, "size": 36.04, "salePrice": 5000000, "photos": ["images/sale/mori-haus-by-sansiri-1-bed/1.webp", "images/sale/mori-haus-by-sansiri-1-bed/2.webp", "images/sale/mori-haus-by-sansiri-1-bed/3.webp", "images/sale/mori-haus-by-sansiri-1-bed/4.webp", "images/sale/mori-haus-by-sansiri-1-bed/5.webp", "images/sale/mori-haus-by-sansiri-1-bed/6.webp", "images/sale/mori-haus-by-sansiri-1-bed/7.webp", "images/sale/mori-haus-by-sansiri-1-bed/8.webp"]}, {"slug": "noble-around-ari-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Noble Around Ari", "area": "อารีย์", "areaSlug": "ari", "station": "BTS อารีย์", "bedrooms": 1, "size": 35.0, "salePrice": 8500000, "floor": "11", "rentRoomSlug": "mc-369", "rentPrice": 33000, "photos": ["images/sale/noble-around-ari-1-bed/1.webp", "images/sale/noble-around-ari-1-bed/2.webp", "images/sale/noble-around-ari-1-bed/3.webp", "images/sale/noble-around-ari-1-bed/4.webp", "images/sale/noble-around-ari-1-bed/5.webp", "images/sale/noble-around-ari-1-bed/6.webp", "images/sale/noble-around-ari-1-bed/7.webp", "images/sale/noble-around-ari-1-bed/8.webp"]}, {"slug": "noble-be19-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Noble BE19", "area": "อโศก", "areaSlug": "asoke", "station": "BTS นานา", "bedrooms": 1, "size": 50.96, "salePrice": 10500000, "floor": "6", "photos": ["images/sale/noble-be19-1-bed/1.webp", "images/sale/noble-be19-1-bed/2.webp", "images/sale/noble-be19-1-bed/3.webp", "images/sale/noble-be19-1-bed/4.webp", "images/sale/noble-be19-1-bed/5.webp", "images/sale/noble-be19-1-bed/6.webp", "images/sale/noble-be19-1-bed/7.webp", "images/sale/noble-be19-1-bed/8.webp"]}, {"slug": "noble-ploenchit-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Noble Ploenchit", "area": "ชิดลม", "areaSlug": "chidlom", "station": "BTS เพลินจิต", "stationDistanceM": 10, "bedrooms": 1, "size": 48.0, "salePrice": 13500000, "floor": "12", "rentRoomSlug": "mc-108", "rentPrice": 33000, "photos": ["images/sale/noble-ploenchit-1-bed/1.webp", "images/sale/noble-ploenchit-1-bed/2.webp", "images/sale/noble-ploenchit-1-bed/3.webp", "images/sale/noble-ploenchit-1-bed/4.webp", "images/sale/noble-ploenchit-1-bed/5.webp"]}, {"slug": "noble-remix-thonglor-2-bed", "propertyType": "condo", "saleType": "outright", "project": "Noble Remix Thonglor", "area": "ทองหล่อ", "areaSlug": "thonglor", "station": "BTS ทองหล่อ", "bedrooms": 2, "size": 96.96, "salePrice": 16500000, "floor": "24", "rentRoomSlug": "mc-165", "rentPrice": 56000, "photos": ["images/sale/noble-remix-thonglor-2-bed/1.webp", "images/sale/noble-remix-thonglor-2-bed/2.webp", "images/sale/noble-remix-thonglor-2-bed/3.webp", "images/sale/noble-remix-thonglor-2-bed/4.webp", "images/sale/noble-remix-thonglor-2-bed/5.webp", "images/sale/noble-remix-thonglor-2-bed/6.webp"]}, {"slug": "noble-revo-silom-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Noble Revo Silom", "area": "สามย่าน-สีลม", "areaSlug": "samyan-silom", "station": "BTS สุรศักดิ์", "bedrooms": 1, "size": 33.72, "salePrice": 5500000, "floor": "18", "rentRoomSlug": "mc-107", "rentPrice": 22000, "photos": ["images/sale/noble-revo-silom-1-bed/1.webp", "images/sale/noble-revo-silom-1-bed/2.webp", "images/sale/noble-revo-silom-1-bed/3.webp", "images/sale/noble-revo-silom-1-bed/4.webp", "images/sale/noble-revo-silom-1-bed/5.webp", "images/sale/noble-revo-silom-1-bed/6.webp"]}, {"slug": "nusasiri-ekkamai-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Nusasiri Ekkamai", "area": "เอกมัย", "areaSlug": "ekkamai", "station": "BTS เอกมัย", "bedrooms": 1, "size": 38.0, "salePrice": 7000000, "floor": "21", "rentRoomSlug": "mc-333", "rentPrice": 25000, "photos": ["images/sale/nusasiri-ekkamai-1-bed/1.webp", "images/sale/nusasiri-ekkamai-1-bed/2.webp", "images/sale/nusasiri-ekkamai-1-bed/3.webp", "images/sale/nusasiri-ekkamai-1-bed/4.webp", "images/sale/nusasiri-ekkamai-1-bed/5.webp", "images/sale/nusasiri-ekkamai-1-bed/6.webp", "images/sale/nusasiri-ekkamai-1-bed/7.webp", "images/sale/nusasiri-ekkamai-1-bed/8.webp"]}, {"slug": "oka-haus-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Oka Haus", "area": "ทองหล่อ", "areaSlug": "thonglor", "station": "BTS ทองหล่อ", "bedrooms": 1, "size": 34.75, "salePrice": 6500000, "floor": "21", "rentRoomSlug": "mc-336", "rentPrice": 20000, "photos": ["images/sale/oka-haus-1-bed/1.webp", "images/sale/oka-haus-1-bed/2.webp", "images/sale/oka-haus-1-bed/3.webp", "images/sale/oka-haus-1-bed/4.webp", "images/sale/oka-haus-1-bed/5.webp", "images/sale/oka-haus-1-bed/6.webp"]}, {"slug": "park-origin-24-phrom-phong-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Park Origin 24 Phrom Phong", "area": "พร้อมพงษ์", "areaSlug": "phrom-phong", "station": "MRT ศูนย์การประชุมแห่งชาติสิริกิติ์", "bedrooms": 1, "size": 28.45, "salePrice": 4990000, "floor": "8", "photos": ["images/sale/park-origin-24-phrom-phong-1-bed/1.webp", "images/sale/park-origin-24-phrom-phong-1-bed/2.webp", "images/sale/park-origin-24-phrom-phong-1-bed/3.webp", "images/sale/park-origin-24-phrom-phong-1-bed/4.webp", "images/sale/park-origin-24-phrom-phong-1-bed/5.webp"]}, {"slug": "park-origin-24-phrom-phong-2-bed-55-33-sqm", "propertyType": "condo", "saleType": "outright", "project": "Park Origin 24 Phrom Phong", "area": "พร้อมพงษ์", "areaSlug": "phrom-phong", "station": "MRT ศูนย์การประชุมแห่งชาติสิริกิติ์", "bedrooms": 2, "size": 55.33, "salePrice": 9900000, "floor": "8", "photos": ["images/sale/park-origin-24-phrom-phong-2-bed-55-33-sqm/1.webp", "images/sale/park-origin-24-phrom-phong-2-bed-55-33-sqm/2.webp", "images/sale/park-origin-24-phrom-phong-2-bed-55-33-sqm/3.webp", "images/sale/park-origin-24-phrom-phong-2-bed-55-33-sqm/4.webp", "images/sale/park-origin-24-phrom-phong-2-bed-55-33-sqm/5.webp", "images/sale/park-origin-24-phrom-phong-2-bed-55-33-sqm/6.webp", "images/sale/park-origin-24-phrom-phong-2-bed-55-33-sqm/7.webp"]}, {"slug": "park-origin-24-phrom-phong-2-bed-55-sqm", "propertyType": "condo", "saleType": "outright", "project": "Park Origin 24 Phrom Phong", "area": "พร้อมพงษ์", "areaSlug": "phrom-phong", "station": "MRT ศูนย์การประชุมแห่งชาติสิริกิติ์", "bedrooms": 2, "size": 55.0, "salePrice": 11000000, "floor": "17", "rentRoomSlug": "mc-090", "rentPrice": 42000, "photos": ["images/sale/park-origin-24-phrom-phong-2-bed-55-sqm/1.webp", "images/sale/park-origin-24-phrom-phong-2-bed-55-sqm/2.webp", "images/sale/park-origin-24-phrom-phong-2-bed-55-sqm/3.webp", "images/sale/park-origin-24-phrom-phong-2-bed-55-sqm/4.webp", "images/sale/park-origin-24-phrom-phong-2-bed-55-sqm/5.webp"]}, {"slug": "park-origin-thonglor-2-bed", "propertyType": "condo", "saleType": "outright", "project": "Park Origin Thonglor", "area": "ทองหล่อ", "areaSlug": "thonglor", "bedrooms": 2, "size": 68.0, "salePrice": 23000000, "floor": "51", "rentRoomSlug": "mc-234", "rentPrice": 75000, "photos": ["images/sale/park-origin-thonglor-2-bed/1.webp", "images/sale/park-origin-thonglor-2-bed/2.webp", "images/sale/park-origin-thonglor-2-bed/3.webp", "images/sale/park-origin-thonglor-2-bed/4.webp", "images/sale/park-origin-thonglor-2-bed/5.webp", "images/sale/park-origin-thonglor-2-bed/6.webp"]}, {"slug": "rhythm-ekkamai-2-bed", "propertyType": "condo", "saleType": "outright", "project": "Rhythm Ekkamai", "area": "เอกมัย", "areaSlug": "ekkamai", "station": "BTS เอกมัย", "bedrooms": 2, "size": 80.0, "salePrice": 13000000, "floor": "13", "rentRoomSlug": "mc-289", "rentPrice": 80000, "photos": ["images/sale/rhythm-ekkamai-2-bed/1.webp", "images/sale/rhythm-ekkamai-2-bed/2.webp", "images/sale/rhythm-ekkamai-2-bed/3.webp", "images/sale/rhythm-ekkamai-2-bed/4.webp", "images/sale/rhythm-ekkamai-2-bed/5.webp", "images/sale/rhythm-ekkamai-2-bed/6.webp", "images/sale/rhythm-ekkamai-2-bed/7.webp", "images/sale/rhythm-ekkamai-2-bed/8.webp"]}, {"slug": "siri-at-sukhumvit-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Siri At Sukhumvit", "area": "ทองหล่อ", "areaSlug": "thonglor", "station": "BTS ทองหล่อ", "bedrooms": 1, "size": 51.0, "salePrice": 8900000, "floor": "21", "rentRoomSlug": "mc-136", "rentPrice": 37000, "photos": ["images/sale/siri-at-sukhumvit-1-bed/1.webp", "images/sale/siri-at-sukhumvit-1-bed/2.webp", "images/sale/siri-at-sukhumvit-1-bed/3.webp", "images/sale/siri-at-sukhumvit-1-bed/4.webp", "images/sale/siri-at-sukhumvit-1-bed/5.webp", "images/sale/siri-at-sukhumvit-1-bed/6.webp"]}, {"slug": "taka-haus-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Taka Haus", "area": "เอกมัย", "areaSlug": "ekkamai", "bedrooms": 1, "size": 34.75, "salePrice": 7500000, "floor": "5", "rentRoomSlug": "mc-306", "rentPrice": 20000, "photos": ["images/sale/taka-haus-1-bed/1.webp", "images/sale/taka-haus-1-bed/2.webp", "images/sale/taka-haus-1-bed/3.webp", "images/sale/taka-haus-1-bed/4.webp", "images/sale/taka-haus-1-bed/5.webp", "images/sale/taka-haus-1-bed/6.webp"]}, {"slug": "the-base-sukhumvit-50-2-bed", "propertyType": "condo", "saleType": "outright", "project": "The Base Sukhumvit 50", "area": "อ่อนนุช", "areaSlug": "on-nut", "station": "BTS อ่อนนุช", "bedrooms": 2, "size": 46.0, "salePrice": 4490000, "floor": "8", "rentRoomSlug": "mc-101", "rentPrice": 24000, "photos": ["images/sale/the-base-sukhumvit-50-2-bed/1.webp", "images/sale/the-base-sukhumvit-50-2-bed/2.webp", "images/sale/the-base-sukhumvit-50-2-bed/3.webp", "images/sale/the-base-sukhumvit-50-2-bed/4.webp", "images/sale/the-base-sukhumvit-50-2-bed/5.webp", "images/sale/the-base-sukhumvit-50-2-bed/6.webp"]}, {"slug": "the-crest-sukhumvit-34-2-bed", "propertyType": "condo", "saleType": "outright", "project": "The Crest Sukhumvit 34", "area": "ทองหล่อ", "areaSlug": "thonglor", "station": "BTS ทองหล่อ", "stationDistanceM": 200, "bedrooms": 2, "size": 98.0, "salePrice": 16900000, "floor": "12-13", "rentRoomSlug": "mc-053", "rentPrice": 85000, "photos": ["images/sale/the-crest-sukhumvit-34-2-bed/1.webp", "images/sale/the-crest-sukhumvit-34-2-bed/2.webp", "images/sale/the-crest-sukhumvit-34-2-bed/3.webp", "images/sale/the-crest-sukhumvit-34-2-bed/4.webp", "images/sale/the-crest-sukhumvit-34-2-bed/5.webp", "images/sale/the-crest-sukhumvit-34-2-bed/6.webp"]}, {"slug": "the-esse-sukhumvit-36-1-bed", "propertyType": "condo", "saleType": "outright", "project": "The Esse Sukhumvit 36", "area": "ทองหล่อ", "areaSlug": "thonglor", "station": "BTS ทองหล่อ", "bedrooms": 1, "size": 38.5, "salePrice": 13500000, "floor": "17", "rentRoomSlug": "mc-097", "rentPrice": 48000, "photos": ["images/sale/the-esse-sukhumvit-36-1-bed/1.webp", "images/sale/the-esse-sukhumvit-36-1-bed/2.webp", "images/sale/the-esse-sukhumvit-36-1-bed/3.webp", "images/sale/the-esse-sukhumvit-36-1-bed/4.webp", "images/sale/the-esse-sukhumvit-36-1-bed/5.webp"]}, {"slug": "the-excel-hideaway-sukhumvit-50-2-bed", "propertyType": "condo", "saleType": "outright", "project": "The Excel Hideaway Sukhumvit 50", "area": "อ่อนนุช", "areaSlug": "on-nut", "station": "BTS อ่อนนุช", "bedrooms": 2, "size": 48.71, "salePrice": 3500000, "floor": "8", "photos": ["images/sale/the-excel-hideaway-sukhumvit-50-2-bed/1.webp", "images/sale/the-excel-hideaway-sukhumvit-50-2-bed/2.webp", "images/sale/the-excel-hideaway-sukhumvit-50-2-bed/3.webp", "images/sale/the-excel-hideaway-sukhumvit-50-2-bed/4.webp", "images/sale/the-excel-hideaway-sukhumvit-50-2-bed/5.webp"]}, {"slug": "the-lofts-asoke-2-bed", "propertyType": "condo", "saleType": "outright", "project": "The Lofts Asoke", "area": "อโศก", "areaSlug": "asoke", "bedrooms": 2, "size": 86.0, "salePrice": 19800000, "rentRoomSlug": "mc-087", "rentPrice": 75000, "photos": ["images/sale/the-lofts-asoke-2-bed/1.webp", "images/sale/the-lofts-asoke-2-bed/2.webp", "images/sale/the-lofts-asoke-2-bed/3.webp", "images/sale/the-lofts-asoke-2-bed/4.webp", "images/sale/the-lofts-asoke-2-bed/5.webp", "images/sale/the-lofts-asoke-2-bed/6.webp"]}, {"slug": "the-lumpini-24-1-bed-29-sqm", "propertyType": "condo", "saleType": "outright", "project": "The Lumpini 24", "area": "พร้อมพงษ์", "areaSlug": "phrom-phong", "station": "BTS พร้อมพงษ์", "bedrooms": 1, "size": 29.0, "salePrice": 5890000, "floor": "30", "rentRoomSlug": "mc-057", "rentPrice": 23000, "photos": ["images/sale/the-lumpini-24-1-bed-29-sqm/1.webp", "images/sale/the-lumpini-24-1-bed-29-sqm/2.webp"]}, {"slug": "the-lumpini-24-1-bed-30-5-sqm", "propertyType": "condo", "saleType": "outright", "project": "The Lumpini 24", "area": "พร้อมพงษ์", "areaSlug": "phrom-phong", "station": "BTS พร้อมพงษ์", "bedrooms": 1, "size": 30.5, "salePrice": 6300000, "floor": "24", "rentRoomSlug": "mc-125", "rentPrice": 25000, "photos": ["images/sale/the-lumpini-24-1-bed-30-5-sqm/1.webp", "images/sale/the-lumpini-24-1-bed-30-5-sqm/2.webp", "images/sale/the-lumpini-24-1-bed-30-5-sqm/3.webp", "images/sale/the-lumpini-24-1-bed-30-5-sqm/4.webp", "images/sale/the-lumpini-24-1-bed-30-5-sqm/5.webp", "images/sale/the-lumpini-24-1-bed-30-5-sqm/6.webp"]}, {"slug": "the-lumpini-24-1-bed-55-sqm", "propertyType": "condo", "saleType": "outright", "project": "The Lumpini 24", "area": "พร้อมพงษ์", "areaSlug": "phrom-phong", "station": "MRT ศูนย์การประชุมแห่งชาติสิริกิติ์", "bedrooms": 1, "size": 55.0, "salePrice": 13500000, "rentRoomSlug": "mc-133", "rentPrice": 40000, "photos": ["images/sale/the-lumpini-24-1-bed-55-sqm/1.webp", "images/sale/the-lumpini-24-1-bed-55-sqm/2.webp", "images/sale/the-lumpini-24-1-bed-55-sqm/3.webp", "images/sale/the-lumpini-24-1-bed-55-sqm/4.webp", "images/sale/the-lumpini-24-1-bed-55-sqm/5.webp", "images/sale/the-lumpini-24-1-bed-55-sqm/6.webp"]}, {"slug": "the-reserve-sukhumvit-61-1-bed", "propertyType": "condo", "saleType": "outright", "project": "The Reserve Sukhumvit 61", "area": "เอกมัย", "areaSlug": "ekkamai", "station": "BTS ทองหล่อ", "bedrooms": 1, "size": 50.0, "salePrice": 9700000, "floor": "3", "rentRoomSlug": "mc-116", "rentPrice": 55000, "photos": ["images/sale/the-reserve-sukhumvit-61-1-bed/1.webp", "images/sale/the-reserve-sukhumvit-61-1-bed/2.webp", "images/sale/the-reserve-sukhumvit-61-1-bed/3.webp", "images/sale/the-reserve-sukhumvit-61-1-bed/4.webp", "images/sale/the-reserve-sukhumvit-61-1-bed/5.webp", "images/sale/the-reserve-sukhumvit-61-1-bed/6.webp"]}, {"slug": "the-room-sukhumvit-62-1-bed", "propertyType": "condo", "saleType": "outright", "project": "The Room Sukhumvit 62", "area": "บางนา", "areaSlug": "bangna", "station": "BTS ปุณณวิถี", "bedrooms": 1, "size": 45.0, "salePrice": 5800000, "floor": "9", "rentRoomSlug": "mc-207", "rentPrice": 25000, "photos": ["images/sale/the-room-sukhumvit-62-1-bed/1.webp", "images/sale/the-room-sukhumvit-62-1-bed/2.webp", "images/sale/the-room-sukhumvit-62-1-bed/3.webp", "images/sale/the-room-sukhumvit-62-1-bed/4.webp", "images/sale/the-room-sukhumvit-62-1-bed/5.webp", "images/sale/the-room-sukhumvit-62-1-bed/6.webp"]}, {"slug": "the-teak-sukhumvit-39-2-bed", "propertyType": "condo", "saleType": "outright", "project": "The Teak Sukhumvit 39", "area": "พร้อมพงษ์", "areaSlug": "phrom-phong", "station": "BTS พร้อมพงษ์", "bedrooms": 2, "size": 56.6, "salePrice": 9900000, "floor": "5", "rentRoomSlug": "mc-192", "rentPrice": 42000, "photos": ["images/sale/the-teak-sukhumvit-39-2-bed/1.webp", "images/sale/the-teak-sukhumvit-39-2-bed/2.webp", "images/sale/the-teak-sukhumvit-39-2-bed/3.webp", "images/sale/the-teak-sukhumvit-39-2-bed/4.webp", "images/sale/the-teak-sukhumvit-39-2-bed/5.webp", "images/sale/the-teak-sukhumvit-39-2-bed/6.webp"]}, {"slug": "the-teak-sukhumvit-39-1-bed", "propertyType": "condo", "saleType": "outright", "project": "The Teak Sukhumvit 39", "area": "พร้อมพงษ์", "areaSlug": "phrom-phong", "station": "BTS พร้อมพงษ์", "bedrooms": 1, "size": 29.0, "salePrice": 3800000, "floor": "7", "photos": ["images/sale/the-teak-sukhumvit-39-1-bed/1.webp", "images/sale/the-teak-sukhumvit-39-1-bed/2.webp", "images/sale/the-teak-sukhumvit-39-1-bed/3.webp", "images/sale/the-teak-sukhumvit-39-1-bed/4.webp", "images/sale/the-teak-sukhumvit-39-1-bed/5.webp", "images/sale/the-teak-sukhumvit-39-1-bed/6.webp", "images/sale/the-teak-sukhumvit-39-1-bed/7.webp", "images/sale/the-teak-sukhumvit-39-1-bed/8.webp", "images/sale/the-teak-sukhumvit-39-1-bed/9.webp", "images/sale/the-teak-sukhumvit-39-1-bed/10.webp"]}, {"slug": "the-tree-onnut-station-2-bed", "propertyType": "condo", "saleType": "outright", "project": "The Tree Onnut Station", "area": "อ่อนนุช", "areaSlug": "on-nut", "station": "BTS อ่อนนุช", "bedrooms": 2, "size": 39.58, "salePrice": 5800000, "floor": "7", "rentRoomSlug": "mc-309", "rentPrice": 23000, "photos": ["images/sale/the-tree-onnut-station-2-bed/1.webp", "images/sale/the-tree-onnut-station-2-bed/2.webp", "images/sale/the-tree-onnut-station-2-bed/3.webp", "images/sale/the-tree-onnut-station-2-bed/4.webp", "images/sale/the-tree-onnut-station-2-bed/5.webp", "images/sale/the-tree-onnut-station-2-bed/6.webp", "images/sale/the-tree-onnut-station-2-bed/7.webp", "images/sale/the-tree-onnut-station-2-bed/8.webp"]}, {"slug": "the-xxxix-sukhumvit-39-1-bed", "propertyType": "condo", "saleType": "outright", "project": "The XXXIX Sukhumvit 39", "area": "พร้อมพงษ์", "areaSlug": "phrom-phong", "station": "BTS พร้อมพงษ์", "bedrooms": 1, "size": 55.0, "salePrice": 17200000, "floor": "19", "rentRoomSlug": "mc-195", "rentPrice": 59000, "photos": ["images/sale/the-xxxix-sukhumvit-39-1-bed/1.webp", "images/sale/the-xxxix-sukhumvit-39-1-bed/2.webp", "images/sale/the-xxxix-sukhumvit-39-1-bed/3.webp", "images/sale/the-xxxix-sukhumvit-39-1-bed/4.webp", "images/sale/the-xxxix-sukhumvit-39-1-bed/5.webp", "images/sale/the-xxxix-sukhumvit-39-1-bed/6.webp"]}, {"slug": "wyne-by-sansiri-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Wyne By Sansiri", "area": "พระโขนง", "areaSlug": "phrakhanong", "station": "BTS พระโขนง", "stationDistanceM": 350, "bedrooms": 1, "size": 30.0, "salePrice": 3490000, "floor": "17", "rentRoomSlug": "mc-362", "rentPrice": 16000, "photos": ["images/sale/wyne-by-sansiri-1-bed/1.webp", "images/sale/wyne-by-sansiri-1-bed/2.webp", "images/sale/wyne-by-sansiri-1-bed/3.webp", "images/sale/wyne-by-sansiri-1-bed/4.webp", "images/sale/wyne-by-sansiri-1-bed/5.webp", "images/sale/wyne-by-sansiri-1-bed/6.webp", "images/sale/wyne-by-sansiri-1-bed/7.webp"]}, {"slug": "xt-ekkamai-1-bed", "propertyType": "condo", "saleType": "outright", "project": "XT Ekkamai", "area": "เอกมัย", "areaSlug": "ekkamai", "station": "BTS เอกมัย", "bedrooms": 1, "size": 30.0, "salePrice": 4490000, "rentRoomSlug": "mc-074", "rentPrice": 21000, "photos": ["images/sale/xt-ekkamai-1-bed/1.webp", "images/sale/xt-ekkamai-1-bed/2.webp", "images/sale/xt-ekkamai-1-bed/3.webp", "images/sale/xt-ekkamai-1-bed/4.webp", "images/sale/xt-ekkamai-1-bed/5.webp", "images/sale/xt-ekkamai-1-bed/6.webp"]}, {"slug": "xt-ekkamai-2-bed", "propertyType": "condo", "saleType": "outright", "project": "XT Ekkamai", "area": "เอกมัย", "areaSlug": "ekkamai", "station": "BTS ทองหล่อ", "bedrooms": 2, "size": 53.5, "salePrice": 11000000, "floor": "8", "rentRoomSlug": "mc-301", "rentPrice": 43000, "photos": ["images/sale/xt-ekkamai-2-bed/1.webp", "images/sale/xt-ekkamai-2-bed/2.webp", "images/sale/xt-ekkamai-2-bed/3.webp", "images/sale/xt-ekkamai-2-bed/4.webp", "images/sale/xt-ekkamai-2-bed/5.webp", "images/sale/xt-ekkamai-2-bed/6.webp", "images/sale/xt-ekkamai-2-bed/7.webp", "images/sale/xt-ekkamai-2-bed/8.webp"]}, {"slug": "xt-huaikhwang-1-bed", "propertyType": "condo", "saleType": "outright", "project": "XT Huaikhwang", "area": "ห้วยขวาง", "areaSlug": "huai-khwang", "station": "MRT ห้วยขวาง", "bedrooms": 1, "size": 31.0, "salePrice": 4000000, "floor": "33", "rentRoomSlug": "mc-313", "rentPrice": 18000, "photos": ["images/sale/xt-huaikhwang-1-bed/1.webp", "images/sale/xt-huaikhwang-1-bed/2.webp", "images/sale/xt-huaikhwang-1-bed/3.webp", "images/sale/xt-huaikhwang-1-bed/4.webp", "images/sale/xt-huaikhwang-1-bed/5.webp", "images/sale/xt-huaikhwang-1-bed/6.webp", "images/sale/xt-huaikhwang-1-bed/7.webp", "images/sale/xt-huaikhwang-1-bed/8.webp"]}, {"slug": "aspire-sukhumvit-48-1-bed-38-33-sqm", "propertyType": "condo", "saleType": "outright", "project": "Aspire Sukhumvit 48", "area": "พระโขนง", "areaSlug": "phrakhanong", "station": "BTS พระโขนง", "bedrooms": 1, "size": 38.33, "salePrice": 2890000, "floor": "21", "rentRoomSlug": "mc-383", "rentPrice": 15000, "photos": ["images/sale/aspire-sukhumvit-48-1-bed-38-33-sqm/1.webp", "images/sale/aspire-sukhumvit-48-1-bed-38-33-sqm/2.webp", "images/sale/aspire-sukhumvit-48-1-bed-38-33-sqm/3.webp", "images/sale/aspire-sukhumvit-48-1-bed-38-33-sqm/4.webp", "images/sale/aspire-sukhumvit-48-1-bed-38-33-sqm/5.webp", "images/sale/aspire-sukhumvit-48-1-bed-38-33-sqm/6.webp", "images/sale/aspire-sukhumvit-48-1-bed-38-33-sqm/7.webp", "images/sale/aspire-sukhumvit-48-1-bed-38-33-sqm/8.webp"]}, {"slug": "park-origin-24-phrom-phong-1-bed-29-62-sqm", "propertyType": "condo", "saleType": "outright", "project": "Park Origin 24 Phrom Phong", "area": "พร้อมพงษ์", "areaSlug": "phrom-phong", "station": "BTS พร้อมพงษ์", "bedrooms": 1, "size": 29.62, "salePrice": 5500000, "floor": "33", "photos": ["images/sale/park-origin-24-phrom-phong-1-bed-29-62-sqm/1.webp", "images/sale/park-origin-24-phrom-phong-1-bed-29-62-sqm/2.webp", "images/sale/park-origin-24-phrom-phong-1-bed-29-62-sqm/3.webp", "images/sale/park-origin-24-phrom-phong-1-bed-29-62-sqm/4.webp", "images/sale/park-origin-24-phrom-phong-1-bed-29-62-sqm/5.webp", "images/sale/park-origin-24-phrom-phong-1-bed-29-62-sqm/6.webp"]}, {"slug": "rhythm-ekkamai-estate-2-bed", "propertyType": "condo", "saleType": "outright", "project": "Rhythm Ekkamai Estate", "area": "เอกมัย", "areaSlug": "ekkamai", "station": "BTS เอกมัย", "bedrooms": 2, "size": 110.0, "salePrice": 29900000, "floor": "29", "rentRoomSlug": "mc-388", "rentPrice": 129000, "photos": ["images/sale/rhythm-ekkamai-estate-2-bed/1.webp", "images/sale/rhythm-ekkamai-estate-2-bed/2.webp", "images/sale/rhythm-ekkamai-estate-2-bed/3.webp", "images/sale/rhythm-ekkamai-estate-2-bed/4.webp", "images/sale/rhythm-ekkamai-estate-2-bed/5.webp", "images/sale/rhythm-ekkamai-estate-2-bed/6.webp", "images/sale/rhythm-ekkamai-estate-2-bed/7.webp", "images/sale/rhythm-ekkamai-estate-2-bed/8.webp"]}, {"slug": "rhythm-sukhumvit-42-1-bed", "propertyType": "condo", "saleType": "outright", "project": "Rhythm Sukhumvit 42", "area": "เอกมัย", "areaSlug": "ekkamai", "station": "BTS เอกมัย", "bedrooms": 1, "size": 48.0, "salePrice": 8990000, "floor": "12", "rentRoomSlug": "mc-389", "rentPrice": 40000, "photos": ["images/sale/rhythm-sukhumvit-42-1-bed/1.webp", "images/sale/rhythm-sukhumvit-42-1-bed/2.webp", "images/sale/rhythm-sukhumvit-42-1-bed/3.webp", "images/sale/rhythm-sukhumvit-42-1-bed/4.webp", "images/sale/rhythm-sukhumvit-42-1-bed/5.webp", "images/sale/rhythm-sukhumvit-42-1-bed/6.webp", "images/sale/rhythm-sukhumvit-42-1-bed/7.webp", "images/sale/rhythm-sukhumvit-42-1-bed/8.webp"]}];
const LISTINGS = [{"id": "MC-001", "project": "Aspire Onnut Station", "area": "อ่อนนุช", "price": 22000, "size": 34, "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": "now", "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS อ่อนนุช", "floorRange": "4", "deposit": "2 months", "lastVerified": "2027-01-01", "blurb": "ให้เช่า Aspire Onnut Station | 1 Bed 34 ตร.ม. ห้องมุม 22,000 บ./เดือน | BTS อ่อนนุช 200 ม. | พร้อมอยู่\n\n1 Bedroom | 1 Bathroom\n34 SQ.M. | Corner Unit\nBuilt-in Furniture | Warm Brow", "amenities": ["เฟอร์นิเจอร์บิลต์อิน", "ห้องมุม"], "floor": "4", "posted": "2026-10-02"}, {"id": "MC-002", "project": "Bangkok Feliz Sukhumvit 69-2", "area": "พระโขนง", "price": 13500, "size": 34, "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 1, "transit": "BTS พระโขนง", "floorRange": "8", "deposit": "2 months", "lastVerified": "2026-11-07", "blurb": "ให้เช่า Bangkok Feliz Sukhumvit 69 | 1 Bed 34 SQM. 13,500 บาท/เดือน | ใกล้ BTS พระโขนง 100 เมตร\n\nทำเลสุขุมวิท 69 ติด BTS พระโขนง เดินเพียง 100 เมตรถึงสถานี เดินทางสะดวก เข้าเมืองง่", "amenities": ["เฟอร์นิเจอร์ครบ", "หันทิศเหนือ", "วิวเปิดโล่ง ไม่มีตึกบัง"], "floor": "8", "posted": "2026-11-02"}, {"id": "MC-003", "project": "Blocs 77", "area": "อ่อนนุช", "price": 18000, "size": 40, "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "BTS อ่อนนุช", "floorRange": "11", "deposit": "2 months", "lastVerified": "2026-11-08", "blurb": "ให้เช่า Blocs 77 Sukhumvit 77 | 1 Bed 40 SQM. 18,000 บาท/เดือน | วิวคลอง ใกล้ BTS อ่อนนุช 400 m.\n\nทำเลสุขุมวิท 77 ใกล้ BTS อ่อนนุช เดินทางสะดวก ใกล้ T77 Community และแหล่งช้อปปิ้ง ", "amenities": ["หันทิศใต้", "วิวคลองพระโขนง", "ใกล้ T77 Community", "ใกล้ Big C อ่อนนุช", "ใกล้ Lotus's อ่อนนุช", "ใกล้ Habito Mall"], "floor": "11", "posted": "2026-11-01"}, {"id": "MC-005", "project": "Chapter Thonglor 25", "area": "ทองหล่อ", "price": 21000, "size": 35, "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": "now", "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 26, "transit": "BTS พร้อมพงษ์", "floorRange": "4", "deposit": "2 months", "lastVerified": "2026-11-20", "blurb": "ให้เช่า Chapter Thonglor 25 1 Bedroom 35 Sq.m 21,000 บ./เดือน พร้อมเข้าอยู่\n\n• 1 ห้องนอน | 1 ห้องนั่งเล่น | 1 ห้องน้ำ\n• ขนาด 35 ตร.ม.\n\nเฟอร์นิเจอร์และเครื่องใช้ไฟฟ้าครบ\n\nสิ่งอำนวยค", "amenities": ["เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ", "ฟิตเนส"], "floor": "4", "posted": "2026-09-16"}, {"id": "MC-006", "project": "IDEO Mobi Sukhumvit 81", "area": "อ่อนนุช", "price": 24000, "size": 46, "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": "now", "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS อ่อนนุช", "floorRange": "16", "deposit": "2 months", "lastVerified": "2026-11-07", "blurb": "ให้เช่า IDEO Mobi Sukhumvit 81 | 2 Bed 1 Bath 46 Sqm. ห้องมุม | 24,000 บ./เดือน ติด BTS อ่อนนุช | พร้อมอยู่\n\nรายละเอียดห้อง | Room Details\n• 2 Bedrooms 1 Bathroom 46 SQ.M.\n• Corner", "amenities": ["ห้องมุม", "เฟอร์นิเจอร์ครบ", "พร้อมเข้าอยู่"], "floor": "16", "posted": "2026-09-09"}, {"id": "MC-007", "project": "Kawa Haus", "area": "อ่อนนุช", "price": 19000, "size": 33, "sizeLabel": "33 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 14, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "3", "floorRange": "3", "deposit": "2 months", "lastVerified": "2027-01-01", "posted": "2026-09-09", "blurb": "ให้เช่า Kawa Haus 1 Bed 33 Sq.m. 19,000 บ./เดือน มีรถรับ-ส่ง ใกล้ BTS อ่อนนุช, Bangkok Prep, Habito Mall พร้อมอยู่\n\n1 ห้องนอน | 1 ห้องน้ำ\nขนาด 33 ตร.ม.\n\nเฟอร์นิเจอร์ + เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่\nส่วนกลางครบครัน\n• ฟิตเนส สระว่ายน้ำ\n• บ่อแช่น้ำอุ่น - เย็น\n• Co Working Space - Co Kitchen\n• รถรับ-ส่ง ภายใน T77 Sansiri Campus และ BTS อ่อนนุช\n\nค่าเช่า 19,000 บาท/เดือน\n• สัญญาขั้นต่ำ 1 ปี\n• ประกันห้อง 2 เดือน + ล่วงหน้า 1 เดือน", "amenities": ["เฟอร์นิเจอร์ครบ", "ฟิตเนส", "สระว่ายน้ำ", "บ่อแช่น้ำอุ่น–เย็น", "Co-working space", "Co-kitchen", "รถรับ–ส่งใน T77 Sansiri Campus และไป BTS อ่อนนุช"]}, {"id": "MC-009", "project": "Kawa Haus", "area": "อ่อนนุช", "price": 23000, "size": 38, "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 14, "transit": "BTS อ่อนนุช", "floorRange": "6", "deposit": "2 months", "lastVerified": "2027-01-01", "blurb": "ให้เช่า Kawa Haus 1 Bedroom 38 Sq.m 23,000 บ./เดือน ห้องมุม วิวสระ และคลอง ใกล้ BTS อ่อนนุช มีรถรับ-ส่ง\n\n• 1 ห้องนอน 1 ห้องน้ำ ห้องมุม\n• ขนาด 38 ตร.ม.\n\nตกแต่งและเฟอร์นิเจอร์ครบ สวย", "amenities": ["ห้องมุม", "เฟอร์นิเจอร์ครบ", "วิวสระและคลอง", "รถรับ–ส่ง"], "floor": "6", "posted": "2026-11-02"}, {"id": "MC-011", "project": "Mori Haus", "area": "อ่อนนุช", "price": 28000, "size": 47, "sizeLabel": "47 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 14, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "5", "floorRange": "5", "deposit": "2 months", "lastVerified": "2027-01-01", "posted": "2026-11-07", "blurb": "ให้เช่า Mori Haus - 1 Bedroom 47 Sq.m. 28,000 บ./เดือน มีอ่างอาบน้ำ T77 Community ใกล้ BTS อ่อนนุช มีรถรับ-ส่ง พร้อมเข้าอยู่ทันที\n\nทำเลย่านอ่อนนุช – T77 (Sansiri Community) เดินทางสะดวก ใกล้ BTS อ่อนนุช\n• มี Free Shuttle Bus\n• ใกล้ Habito Mall\n• 300 ม. ถึง Big C และตลาดอาหาร\n• ตรงข้าม Bangkok Prep International School\n\n• 1 ห้องนอน 1 ห้องน้ำ\n• ขนาด 47 ตร.ม. + อ่างอาบน้ำ\n• วิวสระว่ายน้ำ\n\nเฟอร์นิเจอร์ + เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่ (Just pack & move in)\n• เตียงนอนนุ่ม\n• TV\n• เครื่องซักผ้า\n• ตู้เย็น / Freezer\n• Microwave\n• Digital Door Lock\n\nสิ่งอำนวยความสะดวกภายในโครงการ\n• สระว่ายน้ำ Outdoor + ฟิตเนส\n• สวนและพื้นที่สีเขียว\n• ระบบคีย์การ์ด\n• Free Shuttle Bus & Golf Cart Service\n\nค่าเช่า 28,000 บาท/เดือน\n• สัญญาขั้นต่ำ 1 ปี\n• มัดจำ 2 เดือน + ล่วงหน้า 1 เดือน", "amenities": ["อ่างอาบน้ำ", "เฟอร์นิเจอร์ครบ", "โทรทัศน์", "เครื่องซักผ้า", "ตู้เย็น", "ไมโครเวฟ", "กลอนดิจิทัล", "สระว่ายน้ำกลางแจ้ง", "ฟิตเนส", "สวน", "ระบบคีย์การ์ด", "รถรับ–ส่งและรถกอล์ฟฟรี", "วิวสระว่ายน้ำ"]}, {"id": "MC-012", "project": "Nia By Sansiri", "area": "อ่อนนุช", "price": 24500, "size": 48, "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": "now", "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 13, "transit": "BTS อ่อนนุช", "floorRange": "15", "deposit": "2 months", "lastVerified": "2026-12-14", "blurb": "ให้เช่า Nia By Sansiri สุขุมวิท 71 | 2 Bed 1 Bath 48 ตร.ม. ห้องมุม | 24,500 /เดือน ใกล้ BTS อ่อนนุช\n\nรายละเอียดห้อง\n• 2 ห้องนอน 1 ห้องน้ำ\n• ขนาด 48 ตร.ม.\n• เตียงขนาด 5 ฟุตทั้ง 2 ห้", "amenities": ["ห้องมุม", "เฟอร์นิเจอร์ครบ", "เตียง 5 ฟุต สองห้อง", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "สวนบนดาดฟ้า"], "floor": "15", "posted": "2026-09-09"}, {"id": "MC-013", "project": "Noble Ora", "area": "ทองหล่อ", "price": 50000, "size": 115, "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "RESERVED", "statusLabel": "จองแล้ว", "walk": 19, "transit": "BTS ทองหล่อ", "floorRange": "11", "deposit": "2 months", "lastVerified": "2026-12-24", "blurb": "Noble Ora for Rent | 2 Bedrooms | 115 SQ.M. Near BTS Thong Lo 600 m. 50,000 THB/month\n\nSpacious 2-bedroom, 2-bathroom unit, fully furnished and ready to move in.\n\nRoom Details\n• 2  จองแล้ว", "amenities": ["เฟอร์นิเจอร์ครบ", "อ่างอาบน้ำ", "สระว่ายน้ำ", "ฟิตเนส"], "floor": "11", "posted": "2026-10-30"}, {"id": "MC-014", "project": "Oka Haus", "area": "ทองหล่อ", "price": 29000, "size": 41, "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": "now", "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 18, "transit": "BTS ทองหล่อ", "floorRange": "33", "deposit": "2 months", "lastVerified": "2026-11-17", "blurb": "ให้เช่า Oka Haus 2 Bedroom 41 Sq.m 29,000 บ./เดือน ใกล้ BTS ทองหล่อ พร้อมเข้าอยู่\n\n• 2 ห้องนอน | 1 ห้องนั่งเล่น | 1 ห้องน้ำ\n• ขนาด 41 ตร.ม.\n\nเฟอร์นิเจอร์และเครื่องใช้ไฟฟ้าครบ\n\nสิ่ง", "amenities": ["เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ", "ฟิตเนส"], "floor": "33", "posted": "2026-11-04"}, {"id": "MC-018", "project": "The Line Sukhumvit 71", "area": "พระโขนง", "price": 35000, "size": 61.1, "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": "now", "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS พระโขนง", "floorRange": "7", "deposit": "2 months", "lastVerified": "2026-11-23", "blurb": "ให้เช่า The Line Sukhumvit 71 | 2 Bedroom 2 Bathroom | 61.1 SQM. | 35,000 บาท/เดือน\n\nทำเลสุขุมวิท 71 ใกล้ BTS พระโขนง เพียง 450 เมตร เดินทางสะดวก เชื่อมต่อเอกมัยและทองหล่อ\n\nรายละเอ", "amenities": ["เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "สวน", "รปภ. 24 ชั่วโมง"], "floor": "7", "posted": "2026-11-05"}, {"id": "MC-020", "project": "The Room Sukhumvit 21", "area": "อโศก", "price": 30000, "size": 53.09, "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": "now", "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "MRT เพชรบุรี", "floorRange": "24", "deposit": "2 months", "lastVerified": "2026-11-07", "blurb": "ให้เช่า The Room สุขุมวิท 21 1 Bedroom 53.09 Sq.m 30,000 บ./เดือน วิวสวย ใกล้ MRT เพชรบุรี 550 เมตร พร้อมเข้าอยู่\n\n• 1 ห้องนอน | 1 ห้องนั่งเล่น | 1 ห้องน้ำ\n• ขนาด 53.09 ตร.ม.\n• วิว", "amenities": ["เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ", "ฟิตเนส", "ห้องสมุด", "สวน", "ที่จอดรถ"], "floor": "24", "posted": "2026-11-02"}, {"id": "MC-021", "project": "The Teak Sukhumvit 39", "area": "พร้อมพงษ์", "price": 28000, "size": 41, "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 18, "transit": "BTS พร้อมพงษ์", "floorRange": "8", "deposit": "2 months", "lastVerified": "2026-11-08", "blurb": "ให้เช่า The Teak Sukhumvit 39 - 1 Bed Plus 41 Sq.m (มีอ่างอาบน้ำ) 28,000 บ./เดือน ใกล้ BTS พร้อมพงษ์\n\n• 1 ห้องนอน 1 ห้องน้ำ พร้อมอ่างอาบน้ำ\n• 41 Sq.m.\n• ห้องนั่งเล่นและพื้นที่รับปร", "amenities": ["อ่างอาบน้ำ", "เฟอร์นิเจอร์ครบ", "มีชุดเครื่องนอน", "ห้องนั่งเล่นและพื้นที่รับประทานอาหาร", "ครัว/pantry พร้อมอุปกรณ์พื้นฐาน"], "floor": "8", "posted": "2026-11-05"}, {"id": "MC-022", "project": "Wyne By Sansiri", "area": "พระโขนง", "price": 20000, "size": 35.1, "sizeLabel": "35.1 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS พระโขนง", "shuttle": false, "floor": "29", "floorRange": "29", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-09", "blurb": "ห้อง 1 ห้องนอน ขนาด 35.1 ตร.ม. ที่ Wyne By Sansiri ย่านพระโขนง พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-023", "project": "Nia By Sansiri", "area": "อ่อนนุช", "price": 30000, "size": 54.0, "sizeLabel": "54 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "8", "floorRange": "8", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-09", "blurb": "ห้อง 2 ห้องนอน ขนาด 54 ตร.ม. ที่ Nia By Sansiri ย่านอ่อนนุช เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ"]}, {"id": "MC-025", "project": "XT Ekkamai", "area": "เอกมัย", "price": 24000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS เอกมัย", "shuttle": false, "floor": "4", "floorRange": "4", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-09", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ XT Ekkamai ย่านเอกมัย เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ"]}, {"id": "MC-027", "project": "Modiz Sukhumvit 50", "area": "อ่อนนุช", "price": 16000, "size": 31.0, "sizeLabel": "31 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 21, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "19", "floorRange": "19", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-09", "blurb": "ห้อง 1 ห้องนอน ขนาด 31 ตร.ม. ที่ Modiz Sukhumvit 50 ย่านอ่อนนุช ห้องมุม หันทิศเหนือ เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "หันทิศเหนือ", "พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ"]}, {"id": "MC-029", "project": "Chapter Thonglor 25", "area": "ทองหล่อ", "price": 35000, "size": 48.0, "sizeLabel": "48 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "8", "floorRange": "8", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-09-09", "blurb": "ห้อง 2 ห้องนอน ขนาด 48 ตร.ม. ที่ Chapter Thonglor 25 ย่านทองหล่อ ห้องมุม เฟอร์นิเจอร์ครบ เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องใช้ไฟฟ้าครบ"]}, {"id": "MC-030", "project": "Nue District R9", "area": "พระราม 9", "price": 52000, "size": 60.4, "sizeLabel": "60.4 ตร.ม.", "beds": "3 ห้องนอน", "type": "3 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "MRT พระราม 9", "shuttle": false, "floor": "19", "floorRange": "19", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-09", "blurb": "ห้อง 3 ห้องนอน ขนาด 60.4 ตร.ม. ที่ Nue District R9 ย่านพระราม 9 วิวไม่มีตึกบัง หันทิศตะวันออก", "amenities": ["วิวไม่มีตึกบัง", "หันทิศตะวันออก"]}, {"id": "MC-031", "project": "Chapter Thonglor 25", "area": "ทองหล่อ", "price": 20000, "size": 29.0, "sizeLabel": "29 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "6", "floorRange": "6", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-09", "blurb": "ห้อง 1 ห้องนอน ขนาด 29 ตร.ม. ที่ Chapter Thonglor 25 ย่านทองหล่อ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-032", "project": "Life Sukhumvit 48", "area": "พระโขนง", "price": 16000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 9, "transit": "BTS พระโขนง", "shuttle": false, "floor": "10", "floorRange": "10", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-09", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ Life Sukhumvit 48 ย่านพระโขนง พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-033", "project": "Rhythm Sukhumvit 44/1", "area": "พระโขนง", "price": 22000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 1, "transit": "BTS พระโขนง", "shuttle": false, "floor": "12", "floorRange": "12", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-11", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Rhythm Sukhumvit 44/1 ย่านพระโขนง พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-034", "project": "Chapter Thonglor 25", "area": "ทองหล่อ", "price": 25000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "7", "floorRange": "7", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-14", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Chapter Thonglor 25 ย่านทองหล่อ ห้องมุม วิวสระว่ายน้ำ เฟอร์นิเจอร์ครบ เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "วิวสระว่ายน้ำ", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องใช้ไฟฟ้าครบ", "สระว่ายน้ำ"]}, {"id": "MC-035", "project": "Life Sukhumvit 48", "area": "พระโขนง", "price": 17000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 9, "transit": "BTS พระโขนง", "shuttle": false, "floor": "14", "floorRange": "14", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-16", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ Life Sukhumvit 48 ย่านพระโขนง พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-036", "project": "Kawa Haus", "area": "อ่อนนุช", "price": 22000, "size": 38.0, "sizeLabel": "38 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 18, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "3", "floorRange": "3", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-16", "blurb": "ห้อง 1 ห้องนอน ขนาด 38 ตร.ม. ที่ Kawa Haus ย่านอ่อนนุช พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-037", "project": "Kawa Haus", "area": "อ่อนนุช", "price": 22000, "size": 38.0, "sizeLabel": "38 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 18, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "3", "floorRange": "3", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-16", "blurb": "ห้อง 1 ห้องนอน ขนาด 38 ตร.ม. ที่ Kawa Haus ย่านอ่อนนุช พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-038", "project": "Hasu Haus", "area": "อ่อนนุช", "price": 48000, "size": null, "sizeLabel": null, "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 15, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "4", "floorRange": "4", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-17", "blurb": "ห้อง 2 ห้องนอน ที่ Hasu Haus ย่านอ่อนนุช พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-039", "project": "The Niche Mono Sukhumvit 50", "area": "อ่อนนุช", "price": 13500, "size": 31.0, "sizeLabel": "31 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 15, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "3", "floorRange": "3", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-19", "blurb": "ห้อง 1 ห้องนอน ขนาด 31 ตร.ม. ที่ The Niche Mono Sukhumvit 50 ย่านอ่อนนุช หันทิศตะวันออก เครื่องใช้ไฟฟ้าครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["หันทิศตะวันออก", "พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า"]}, {"id": "MC-040", "project": "The Base Sukhumvit 77", "area": "อ่อนนุช", "price": 14000, "size": 32.5, "sizeLabel": "32.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "11", "floorRange": "11", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-19", "blurb": "ห้อง 1 ห้องนอน ขนาด 32.5 ตร.ม. ที่ The Base Sukhumvit 77 ย่านอ่อนนุช พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-041", "project": "Kawa Haus", "area": "อ่อนนุช", "price": 24000, "size": 37.0, "sizeLabel": "37 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 18, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "6", "floorRange": "6", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-19", "blurb": "ห้อง 1 ห้องนอน ขนาด 37 ตร.ม. ที่ Kawa Haus ย่านอ่อนนุช เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space"]}, {"id": "MC-043", "project": "The Base Park West", "area": "อ่อนนุช", "price": 13000, "size": 31.0, "sizeLabel": "31 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 13, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "9", "floorRange": "9", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-27", "blurb": "ห้อง 1 ห้องนอน ขนาด 31 ตร.ม. ที่ The Base Park West ย่านอ่อนนุช พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-044", "project": "Le Cote", "area": "ทองหล่อ", "price": 17500, "size": 33.0, "sizeLabel": "33 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "3", "floorRange": "3", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-09-28", "blurb": "ห้อง 1 ห้องนอน ขนาด 33 ตร.ม. ที่ Le Cote ย่านทองหล่อ เฟอร์นิเจอร์ครบ เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องใช้ไฟฟ้าครบ", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-046", "project": "The Tempo Ratchada", "area": "ห้วยขวาง", "price": 15000, "size": 27.0, "sizeLabel": "27 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 3, "transit": "MRT ห้วยขวาง", "shuttle": false, "floor": "3", "floorRange": "3", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-10-09", "blurb": "ห้อง 1 ห้องนอน ขนาด 27 ตร.ม. ที่ The Tempo Ratchada ย่านห้วยขวาง พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-047", "project": "Townhome Thonglor 19", "area": "ทองหล่อ", "price": 90000, "size": 180.0, "sizeLabel": "180 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": null, "floorRange": null, "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-10-09", "blurb": "ห้อง 2 ห้องนอน 2 ห้องนั่งเล่น 4 ห้องน้ำ ขนาด 180 ตร.ม. ที่ Townhome Thonglor 19 ย่านทองหล่อ เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "ที่จอดรถ"]}, {"id": "MC-048", "project": "Life Sukhumvit 48", "area": "พระโขนง", "price": 28000, "size": 49.0, "sizeLabel": "49 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS พระโขนง", "shuttle": false, "floor": "12A", "floorRange": "12A", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-10-22", "blurb": "ห้อง 2 ห้องนอน ขนาด 49 ตร.ม. ที่ Life Sukhumvit 48 ย่านพระโขนง ห้องมุม พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-049", "project": "The President Sukhumvit 81", "area": "อ่อนนุช", "price": 17000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "9", "floorRange": "9", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-10-23", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ The President Sukhumvit 81 ย่านอ่อนนุช", "amenities": []}, {"id": "MC-050", "project": "Q House Sukhumvit 79", "area": "อ่อนนุช", "price": 19000, "size": 31.0, "sizeLabel": "31 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "22", "floorRange": "22", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-10-23", "blurb": "ห้อง 1 ห้องนอน ขนาด 31 ตร.ม. ที่ Q House Sukhumvit 79 ย่านอ่อนนุช หันทิศใต้", "amenities": ["หันทิศใต้"]}, {"id": "MC-051", "project": "Life Sukhumvit 48", "area": "พระโขนง", "price": 17500, "size": 33.0, "sizeLabel": "33 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS พระโขนง", "shuttle": false, "floor": "16", "floorRange": "16", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-10-24", "blurb": "ห้อง 1 ห้องนอน ขนาด 33 ตร.ม. ที่ Life Sukhumvit 48 ย่านพระโขนง พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่"]}, {"id": "MC-052", "project": "Nia By Sansiri", "area": "อ่อนนุช", "price": 16000, "size": 29.2, "sizeLabel": "29.2 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "19", "floorRange": "19", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-10-25", "blurb": "ห้อง 1 ห้องนอน ขนาด 29.2 ตร.ม. ที่ Nia By Sansiri ย่านอ่อนนุช วิวสระว่ายน้ำ หันทิศเหนือ เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["วิวสระว่ายน้ำ", "หันทิศเหนือ", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ"]}, {"id": "MC-053", "project": "The Crest Sukhumvit 34", "area": "ทองหล่อ", "price": 85000, "size": 98.0, "sizeLabel": "98 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "12–13", "floorRange": "12-13", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-10-30", "blurb": "ห้อง 2 ห้องนอน ขนาด 98 ตร.ม. ที่ The Crest Sukhumvit 34 ย่านทองหล่อ ห้องดูเพล็กซ์ เฟอร์นิเจอร์บิลต์อิน เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["ห้องดูเพล็กซ์", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์บิลต์อิน", "เครื่องใช้ไฟฟ้าครบ", "ที่จอดรถ"]}, {"id": "MC-054", "project": "House Soi Soonvijai", "area": "พระราม 9", "price": 62000, "size": 140.0, "sizeLabel": "140 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": null, "floorRange": null, "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-10-31", "blurb": "ห้อง 2 ห้องนอน ขนาด 140 ตร.ม. ที่ House Soi Soonvijai ย่านพระราม 9", "amenities": ["ที่จอดรถ"]}, {"id": "MC-055", "project": "The Niche Pride Thonglor-Petchaburi", "area": "ทองหล่อ", "price": 18000, "size": 36.0, "sizeLabel": "36 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 29, "transit": "MRT เพชรบุรี", "shuttle": true, "floor": "32", "floorRange": "32", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-01", "blurb": "ห้อง 1 ห้องนอน ขนาด 36 ตร.ม. ที่ The Niche Pride Thonglor-Petchaburi ย่านทองหล่อ", "amenities": []}, {"id": "MC-056", "project": "Life Asoke Hype", "area": "พระราม 9", "price": 26000, "size": 35.5, "sizeLabel": "35.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "MRT พระราม 9", "shuttle": false, "floor": "16", "floorRange": "16", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 35.5 ตร.ม. ที่ Life Asoke Hype ย่านพระราม 9 วิวเมือง พร้อมเข้าอยู่", "amenities": ["วิวเมือง", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ที่จอดรถ"]}, {"id": "MC-057", "project": "The Lumpini 24", "area": "พร้อมพงษ์", "price": 23000, "size": 29.0, "sizeLabel": "29 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "30", "floorRange": "30", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 29 ตร.ม. ที่ The Lumpini 24 ย่านพร้อมพงษ์ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-058", "project": "Nia By Sansiri", "area": "อ่อนนุช", "price": 29000, "size": 54.0, "sizeLabel": "54 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "8", "floorRange": "8", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 54 ตร.ม. ที่ Nia By Sansiri ย่านอ่อนนุช พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-059", "project": "The Tree Pattanakarn-Ekkamai", "area": "เอกมัย", "price": 25000, "size": 40.0, "sizeLabel": "40 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "27", "floorRange": "27", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 40 ตร.ม. ที่ The Tree Pattanakarn-Ekkamai ย่านเอกมัย หันทิศใต้ พร้อมเข้าอยู่", "amenities": ["หันทิศใต้", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ที่จอดรถ"]}, {"id": "MC-060", "project": "Chewathai Residence Asoke", "area": "พระราม 9", "price": 27000, "size": 45.0, "sizeLabel": "45 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "MRT พระราม 9", "shuttle": false, "floor": "21", "floorRange": "21", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 45 ตร.ม. ที่ Chewathai Residence Asoke ย่านพระราม 9 ห้องมุม วิวสวน พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "วิวสวน", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-061", "project": "IDEO Rama 9-Asoke", "area": "พระราม 9", "price": 20000, "size": 32.0, "sizeLabel": "32 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "MRT พระราม 9", "shuttle": false, "floor": "10", "floorRange": "10", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 32 ตร.ม. ที่ IDEO Rama 9-Asoke ย่านพระราม 9 วิวเมือง พร้อมเข้าอยู่", "amenities": ["วิวเมือง", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-062", "project": "The Base Park East", "area": "อ่อนนุช", "price": 16000, "size": 32.0, "sizeLabel": "32 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 15, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "16", "floorRange": "16", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 32 ตร.ม. ที่ The Base Park East ย่านอ่อนนุช ห้องมุม หันทิศตะวันตก", "amenities": ["ห้องมุม", "หันทิศตะวันตก", "สระว่ายน้ำ"]}, {"id": "MC-063", "project": "The Teak Sukhumvit 39", "area": "พร้อมพงษ์", "price": 28000, "size": 41.0, "sizeLabel": "41 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 20, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "8", "floorRange": "8", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 41 ตร.ม. ที่ The Teak Sukhumvit 39 ย่านพร้อมพงษ์ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-064", "project": "C Ekkamai", "area": "เอกมัย", "price": 17500, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS เอกมัย", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ C Ekkamai ย่านเอกมัย พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ที่จอดรถ"]}, {"id": "MC-065", "project": "Life One Wireless", "area": "ชิดลม", "price": 26500, "size": 38.26, "sizeLabel": "38.26 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "BTS เพลินจิต", "shuttle": false, "floor": "12A", "floorRange": "12A", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 38.26 ตร.ม. ที่ Life One Wireless ย่านชิดลม พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-066", "project": "Rhythm Ekkamai Estate", "area": "เอกมัย", "price": 38000, "size": 35.25, "sizeLabel": "35.25 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS เอกมัย", "shuttle": true, "floor": "12", "floorRange": "12", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 35.25 ตร.ม. ที่ Rhythm Ekkamai Estate ย่านเอกมัย วิวเมือง พร้อมเข้าอยู่", "amenities": ["วิวเมือง", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า"]}, {"id": "MC-067", "project": "Fynn Asoke", "area": "อโศก", "price": 38000, "size": 41.0, "sizeLabel": "41 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "BTS อโศก", "shuttle": false, "floor": "3", "floorRange": "3", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 41 ตร.ม. ที่ Fynn Asoke ย่านอโศก พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-068", "project": "Knightsbridge Space Sukhumvit-Rama 4", "area": "พระโขนง", "price": 40000, "size": 40.0, "sizeLabel": "40 ตร.ม.", "beds": "ดูเพล็กซ์", "type": "ดูเพล็กซ์", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "BTS พระโขนง", "shuttle": false, "floor": "25", "floorRange": "25", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง ดูเพล็กซ์ ขนาด 40 ตร.ม. ที่ Knightsbridge Space Sukhumvit-Rama 4 ย่านพระโขนง ห้องดูเพล็กซ์ วิวเมือง พร้อมเข้าอยู่", "amenities": ["ห้องดูเพล็กซ์", "วิวเมือง", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-069", "project": "Whizdom Connect Sukhumvit", "area": "บางนา", "price": 18000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 8, "transit": "BTS ปุณณวิถี", "shuttle": false, "floor": "32", "floorRange": "32", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ Whizdom Connect Sukhumvit ย่านบางนา เฟอร์นิเจอร์ครบ เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องใช้ไฟฟ้าครบ", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space"]}, {"id": "MC-070", "project": "The Base Sukhumvit 77", "area": "อ่อนนุช", "price": 26000, "size": null, "sizeLabel": null, "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ที่ The Base Sukhumvit 77 ย่านอ่อนนุช ห้องมุม พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-071", "project": "Ideo S93", "area": "อ่อนนุช", "price": 19000, "size": 32.0, "sizeLabel": "32 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS บางจาก", "shuttle": false, "floor": "7", "floorRange": "7", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 32 ตร.ม. ที่ Ideo S93 ย่านอ่อนนุช พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ซาวน่า"]}, {"id": "MC-072", "project": "Noble Form Thonglor", "area": "ทองหล่อ", "price": 33000, "size": 33.0, "sizeLabel": "33 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "14", "floorRange": "14", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 33 ตร.ม. ที่ Noble Form Thonglor ย่านทองหล่อ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-073", "project": "The Base Sukhumvit 50", "area": "อ่อนนุช", "price": 25000, "size": 46.0, "sizeLabel": "46 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 16, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "5", "floorRange": "5", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 46 ตร.ม. ที่ The Base Sukhumvit 50 ย่านอ่อนนุช วิวสระว่ายน้ำ พร้อมเข้าอยู่", "amenities": ["วิวสระว่ายน้ำ", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space"]}, {"id": "MC-074", "project": "XT Ekkamai", "area": "เอกมัย", "price": 21000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS เอกมัย", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ XT Ekkamai ย่านเอกมัย วิวเมือง หันทิศใต้ พร้อมเข้าอยู่", "amenities": ["วิวเมือง", "หันทิศใต้", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space"]}, {"id": "MC-075", "project": "Aspire Onnut Station", "area": "อ่อนนุช", "price": 17000, "size": 27.5, "sizeLabel": "27.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 27.5 ตร.ม. ที่ Aspire Onnut Station ย่านอ่อนนุช", "amenities": ["สระว่ายน้ำ", "ฟิตเนส", "Co-working space"]}, {"id": "MC-076", "project": "Noble Around 33", "area": "พร้อมพงษ์", "price": 55000, "size": 55.19, "sizeLabel": "55.19 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "6", "floorRange": "6", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 55.19 ตร.ม. ที่ Noble Around 33 ย่านพร้อมพงษ์ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-077", "project": "The Hyde Sukhumvit 13", "area": "อโศก", "price": 58000, "size": 75.0, "sizeLabel": "75 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 1, "transit": "BTS นานา", "shuttle": false, "floor": "9", "floorRange": "9", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 75 ตร.ม. ที่ The Hyde Sukhumvit 13 ย่านอโศก วิวไม่มีตึกบัง วิวสระว่ายน้ำ พร้อมเข้าอยู่", "amenities": ["วิวไม่มีตึกบัง", "วิวสระว่ายน้ำ", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-078", "project": "Ceil By Sansiri", "area": "เอกมัย", "price": 23000, "size": 35.31, "sizeLabel": "35.31 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 20, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "6", "floorRange": "6", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 35.31 ตร.ม. ที่ Ceil By Sansiri ย่านเอกมัย พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-079", "project": "Life Rama 4 - Asoke", "area": "พระราม 4", "price": 27000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "MRT ศูนย์การประชุมแห่งชาติสิริกิติ์", "shuttle": false, "floor": "25", "floorRange": "25", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Life Rama 4 - Asoke ย่านพระราม 4 วิวสวน หันทิศเหนือ พร้อมเข้าอยู่", "amenities": ["วิวสวน", "หันทิศเหนือ", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-081", "project": "The Tree Sukhumvit 71", "area": "พระโขนง", "price": 35000, "size": 57.0, "sizeLabel": "57 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "15", "floorRange": "15", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 57 ตร.ม. ที่ The Tree Sukhumvit 71 ย่านพระโขนง พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-082", "project": "Ideo Mobi Asoke", "area": "พระราม 9", "price": 35000, "size": 47.0, "sizeLabel": "47 ตร.ม.", "beds": "1 ห้องนอน (ดูเพล็กซ์)", "type": "1 ห้องนอน (ดูเพล็กซ์)", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "24", "floorRange": "24", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน (ดูเพล็กซ์) ขนาด 47 ตร.ม. ที่ Ideo Mobi Asoke ย่านพระราม 9 ห้องดูเพล็กซ์ พร้อมเข้าอยู่", "amenities": ["ห้องดูเพล็กซ์", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-083", "project": "Noble Form Thonglor", "area": "ทองหล่อ", "price": 35000, "size": 33.0, "sizeLabel": "33 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "26", "floorRange": "26", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 33 ตร.ม. ที่ Noble Form Thonglor ย่านทองหล่อ วิวเมือง พร้อมเข้าอยู่", "amenities": ["วิวเมือง", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-084", "project": "Park Origin Thonglor", "area": "ทองหล่อ", "price": 39500, "size": 33.0, "sizeLabel": "33 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "20", "floorRange": "20", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 33 ตร.ม. ที่ Park Origin Thonglor ย่านทองหล่อ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-085", "project": "28 Chidlom", "area": "ชิดลม", "price": 42000, "size": 38.65, "sizeLabel": "38.65 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "BTS ชิดลม", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 38.65 ตร.ม. ที่ 28 Chidlom ย่านชิดลม พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-086", "project": "Park Origin Thonglor", "area": "ทองหล่อ", "price": 47000, "size": 45.0, "sizeLabel": "45 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 45 ตร.ม. ที่ Park Origin Thonglor ย่านทองหล่อ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-087", "project": "The Lofts Asoke", "area": "อโศก", "price": 75000, "size": 86.0, "sizeLabel": "86 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 86 ตร.ม. ที่ The Lofts Asoke ย่านอโศก วิวเมือง พร้อมเข้าอยู่", "amenities": ["วิวเมือง", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-088", "project": "Waterford Diamond Sukhumvit 30/1", "area": "พร้อมพงษ์", "price": 36000, "size": 70.0, "sizeLabel": "70 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 9, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "28", "floorRange": "28", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 70 ตร.ม. ที่ Waterford Diamond Sukhumvit 30/1 ย่านพร้อมพงษ์ วิวเมือง พร้อมเข้าอยู่", "amenities": ["วิวเมือง", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-089", "project": "Aspire Onnut Station", "area": "อ่อนนุช", "price": 20000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "11", "floorRange": "11", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ Aspire Onnut Station ย่านอ่อนนุช พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-090", "project": "Park Origin 24 Phrom Phong", "area": "พร้อมพงษ์", "price": 42000, "size": 55.0, "sizeLabel": "55 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 11, "transit": "MRT ศูนย์การประชุมแห่งชาติสิริกิติ์", "shuttle": false, "floor": "17", "floorRange": "17", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 55 ตร.ม. ที่ Park Origin 24 Phrom Phong ย่านพร้อมพงษ์ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-091", "project": "Rhythm Asoke", "area": "พระราม 9", "price": 21000, "size": 31.15, "sizeLabel": "31.15 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "MRT พระราม 9", "shuttle": false, "floor": "18", "floorRange": "18", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 31.15 ตร.ม. ที่ Rhythm Asoke ย่านพระราม 9 พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-092", "project": "The Niche Pride Thonglor-Petchaburi", "area": "ทองหล่อ", "price": 17000, "size": 31.0, "sizeLabel": "31 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "28", "floorRange": "28", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 31 ตร.ม. ที่ The Niche Pride Thonglor-Petchaburi ย่านทองหล่อ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-093", "project": "Wyne By Sansiri", "area": "พระโขนง", "price": 18000, "size": 33.0, "sizeLabel": "33 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS พระโขนง", "shuttle": false, "floor": "15", "floorRange": "15", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 33 ตร.ม. ที่ Wyne By Sansiri ย่านพระโขนง พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-094", "project": "Culture Thonglor", "area": "ทองหล่อ", "price": 55000, "size": 52.0, "sizeLabel": "52 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 3, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 52 ตร.ม. ที่ Culture Thonglor ย่านทองหล่อ วิวเมือง", "amenities": ["วิวเมือง"]}, {"id": "MC-095", "project": "Park Origin Thonglor", "area": "ทองหล่อ", "price": 45000, "size": 45.0, "sizeLabel": "45 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 45 ตร.ม. ที่ Park Origin Thonglor ย่านทองหล่อ", "amenities": []}, {"id": "MC-096", "project": "The Emporio Place Sukhumvit 24", "area": "พร้อมพงษ์", "price": 55000, "size": 83.0, "sizeLabel": "83 ตร.ม.", "beds": "1 ห้องนอน (ดูเพล็กซ์)", "type": "1 ห้องนอน (ดูเพล็กซ์)", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 13, "transit": "MRT ศูนย์การประชุมแห่งชาติสิริกิติ์", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน (ดูเพล็กซ์) ขนาด 83 ตร.ม. ที่ The Emporio Place Sukhumvit 24 ย่านพร้อมพงษ์ ห้องดูเพล็กซ์ พร้อมเข้าอยู่", "amenities": ["ห้องดูเพล็กซ์", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-097", "project": "The Esse Sukhumvit 36", "area": "ทองหล่อ", "price": 48000, "size": 38.5, "sizeLabel": "38.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "17", "floorRange": "17", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 38.5 ตร.ม. ที่ The Esse Sukhumvit 36 ย่านทองหล่อ หันทิศตะวันตก พร้อมเข้าอยู่", "amenities": ["หันทิศตะวันตก", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-098", "project": "Noble Remix Thonglor", "area": "ทองหล่อ", "price": 25000, "size": 42.0, "sizeLabel": "42 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 3, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "14", "floorRange": "14", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 42 ตร.ม. ที่ Noble Remix Thonglor ย่านทองหล่อ", "amenities": []}, {"id": "MC-099", "project": "Aspire Rama 9", "area": "พระราม 9", "price": 18000, "size": 39.0, "sizeLabel": "39 ตร.ม.", "beds": null, "type": null, "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "MRT พระราม 9", "shuttle": false, "floor": "16", "floorRange": "16", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง ขนาด 39 ตร.ม. ที่ Aspire Rama 9 ย่านพระราม 9 วิวไม่มีตึกบัง", "amenities": ["วิวไม่มีตึกบัง"]}, {"id": "MC-100", "project": "Life Asoke", "area": "พระราม 9", "price": 17000, "size": 29.0, "sizeLabel": "29 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "MRT พระราม 9", "shuttle": false, "floor": "24", "floorRange": "24", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 29 ตร.ม. ที่ Life Asoke ย่านพระราม 9 วิวสวน หันทิศเหนือ", "amenities": ["วิวสวน", "หันทิศเหนือ"]}, {"id": "MC-101", "project": "The Base Sukhumvit 50", "area": "อ่อนนุช", "price": 24000, "size": 46.0, "sizeLabel": "46 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 16, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "8", "floorRange": "8", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 46 ตร.ม. ที่ The Base Sukhumvit 50 ย่านอ่อนนุช วิวสระว่ายน้ำ หันทิศเหนือ เครื่องซักผ้า", "amenities": ["วิวสระว่ายน้ำ", "หันทิศเหนือ", "เครื่องซักผ้า", "สระว่ายน้ำ"]}, {"id": "MC-102", "project": "Quintara Mhy'zen Phromphong", "area": "พร้อมพงษ์", "price": 16000, "size": 25.0, "sizeLabel": "25 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "4", "floorRange": "4", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 25 ตร.ม. ที่ Quintara Mhy'zen Phromphong ย่านพร้อมพงษ์", "amenities": []}, {"id": "MC-103", "project": "Park Origin Thonglor", "area": "ทองหล่อ", "price": 30000, "size": 33.0, "sizeLabel": "33 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "30", "floorRange": "30", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 33 ตร.ม. ที่ Park Origin Thonglor ย่านทองหล่อ หันทิศเหนือ อ่างอาบน้ำ เครื่องซักผ้า", "amenities": ["หันทิศเหนือ", "อ่างอาบน้ำ", "เครื่องซักผ้า", "ที่จอดรถ"]}, {"id": "MC-104", "project": "Q House Sukhumvit 79", "area": "อ่อนนุช", "price": 40000, "size": 60.0, "sizeLabel": "60 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "22", "floorRange": "22", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 60 ตร.ม. ที่ Q House Sukhumvit 79 ย่านอ่อนนุช วิวไม่มีตึกบัง อ่างอาบน้ำ", "amenities": ["วิวไม่มีตึกบัง", "อ่างอาบน้ำ"]}, {"id": "MC-105", "project": "Rhythm Asoke 2", "area": "พระราม 9", "price": 18000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "MRT พระราม 9", "shuttle": false, "floor": "27", "floorRange": "27", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ Rhythm Asoke 2 ย่านพระราม 9", "amenities": []}, {"id": "MC-106", "project": "Siamese Sukhumvit 48", "area": "อ่อนนุช", "price": 28000, "size": 44.0, "sizeLabel": "44 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "19", "floorRange": "19", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 44 ตร.ม. ที่ Siamese Sukhumvit 48 ย่านอ่อนนุช หันทิศตะวันออก", "amenities": ["หันทิศตะวันออก", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-107", "project": "Noble Revo Silom", "area": "สามย่าน-สีลม", "price": 22000, "size": 33.72, "sizeLabel": "33.72 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS สุรศักดิ์", "shuttle": false, "floor": "18", "floorRange": "18", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 33.72 ตร.ม. ที่ Noble Revo Silom ย่านสามย่าน-สีลม หันทิศเหนือ พร้อมเข้าอยู่", "amenities": ["หันทิศเหนือ", "พร้อมเข้าอยู่"]}, {"id": "MC-108", "project": "Noble Ploenchit", "area": "ชิดลม", "price": 33000, "size": 48.0, "sizeLabel": "48 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 1, "transit": "BTS เพลินจิต", "shuttle": false, "floor": "12", "floorRange": "12", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 48 ตร.ม. ที่ Noble Ploenchit ย่านชิดลม วิวสระว่ายน้ำ", "amenities": ["วิวสระว่ายน้ำ", "สระว่ายน้ำ"]}, {"id": "MC-109", "project": "Qube Suites Sukhumvit 46", "area": "พระโขนง", "price": 28000, "size": 60.0, "sizeLabel": "60 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 1, "transit": "BTS พระโขนง", "shuttle": true, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 60 ตร.ม. ที่ Qube Suites Sukhumvit 46 ย่านพระโขนง อ่างอาบน้ำ เครื่องซักผ้า", "amenities": ["อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-110", "project": "Ramada by Wyndham (Siamese) Sukhumvit 87", "area": "อ่อนนุช", "price": 25000, "size": 45.0, "sizeLabel": "45 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "8", "floorRange": "8", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 45 ตร.ม. ที่ Ramada by Wyndham (Siamese) Sukhumvit 87 ย่านอ่อนนุช ห้องแบบลอฟต์ 2 ชั้น วิวเมือง เครื่องซักผ้า", "amenities": ["ห้องแบบลอฟต์ 2 ชั้น", "วิวเมือง", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-111", "project": "Rhythm Ekkamai Estate", "area": "เอกมัย", "price": 30000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "12", "floorRange": "12", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Rhythm Ekkamai Estate ย่านเอกมัย", "amenities": []}, {"id": "MC-112", "project": "The Line Sukhumvit 71", "area": "พระโขนง", "price": 19000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS พระโขนง", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ The Line Sukhumvit 71 ย่านพระโขนง หันทิศใต้", "amenities": ["หันทิศใต้"]}, {"id": "MC-113", "project": "Oka Haus", "area": "ทองหล่อ", "price": 22000, "size": 34.0, "sizeLabel": "34 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 15, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "33", "floorRange": "33", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 34 ตร.ม. ที่ Oka Haus ย่านทองหล่อ เฟอร์นิเจอร์ครบ", "amenities": ["เฟอร์นิเจอร์ครบ"]}, {"id": "MC-114", "project": "Oka Haus", "area": "ทองหล่อ", "price": 22000, "size": 34.0, "sizeLabel": "34 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 25, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "17", "floorRange": "17", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 34 ตร.ม. ที่ Oka Haus ย่านทองหล่อ หันทิศใต้ อ่างอาบน้ำ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["หันทิศใต้", "พร้อมเข้าอยู่", "อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ที่จอดรถ"]}, {"id": "MC-115", "project": "28 Chidlom", "area": "ชิดลม", "price": 42000, "size": 38.65, "sizeLabel": "38.65 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 3, "transit": "BTS ชิดลม", "shuttle": false, "floor": "12A", "floorRange": "12A", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 38.65 ตร.ม. ที่ 28 Chidlom ย่านชิดลม", "amenities": ["สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า"]}, {"id": "MC-116", "project": "The Reserve Sukhumvit 61", "area": "เอกมัย", "price": 55000, "size": 50.0, "sizeLabel": "50 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 14, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "3", "floorRange": "3", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 50 ตร.ม. ที่ The Reserve Sukhumvit 61 ย่านเอกมัย อ่างอาบน้ำ เครื่องซักผ้า", "amenities": ["อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-117", "project": "Ceil By Sansiri", "area": "เอกมัย", "price": 26000, "size": 46.0, "sizeLabel": "46 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS เอกมัย", "shuttle": true, "floor": "7", "floorRange": "7", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 46 ตร.ม. ที่ Ceil By Sansiri ย่านเอกมัย ห้องมุม เครื่องใช้ไฟฟ้าครบ", "amenities": ["ห้องมุม", "เครื่องใช้ไฟฟ้าครบ", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-118", "project": "Ceil By Sansiri", "area": "เอกมัย", "price": 32000, "size": 49.0, "sizeLabel": "49 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 20, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "10", "floorRange": "10", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 49 ตร.ม. ที่ Ceil By Sansiri ย่านเอกมัย ห้องมุม เฟอร์นิเจอร์บิลต์อิน เครื่องซักผ้า", "amenities": ["ห้องมุม", "เฟอร์นิเจอร์บิลต์อิน", "เครื่องซักผ้า", "ฟิตเนส", "ซาวน่า", "ที่จอดรถ"]}, {"id": "MC-119", "project": "Chapter Thonglor 25", "area": "ทองหล่อ", "price": 34000, "size": 47.0, "sizeLabel": "47 ตร.ม.", "beds": "1+1 ห้องนอน", "type": "1+1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": true, "floor": "3", "floorRange": "3", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1+1 ห้องนอน ขนาด 47 ตร.ม. ที่ Chapter Thonglor 25 ย่านทองหล่อ วิวสวน", "amenities": ["วิวสวน", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space"]}, {"id": "MC-120", "project": "Edge Sukhumvit 23", "area": "อโศก", "price": 38000, "size": 43.2, "sizeLabel": "43.2 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS อโศก", "shuttle": false, "floor": "10", "floorRange": "10", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 43.2 ตร.ม. ที่ Edge Sukhumvit 23 ย่านอโศก ห้องมุม วิวเมือง วิวสวน อ่างอาบน้ำ เครื่องซักผ้า", "amenities": ["ห้องมุม", "วิวเมือง", "วิวสวน", "หันทิศตะวันออก", "อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ"]}, {"id": "MC-121", "project": "Kawa Haus", "area": "อ่อนนุช", "price": 23000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 18, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "3", "floorRange": "3", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Kawa Haus ย่านอ่อนนุช หันทิศตะวันออก", "amenities": ["หันทิศตะวันออก", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-122", "project": "Noble State 39", "area": "พร้อมพงษ์", "price": 45000, "size": 42.0, "sizeLabel": "42 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "22", "floorRange": "22", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 42 ตร.ม. ที่ Noble State 39 ย่านพร้อมพงษ์ เครื่องซักผ้า", "amenities": ["เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-123", "project": "Noble State 39", "area": "พร้อมพงษ์", "price": 60000, "size": 60.0, "sizeLabel": "60 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 60 ตร.ม. ที่ Noble State 39 ย่านพร้อมพงษ์ ห้องมุม", "amenities": ["ห้องมุม"]}, {"id": "MC-124", "project": "Siri At Sukhumvit", "area": "ทองหล่อ", "price": 35000, "size": 52.0, "sizeLabel": "52 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "18", "floorRange": "18", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 52 ตร.ม. ที่ Siri At Sukhumvit ย่านทองหล่อ", "amenities": []}, {"id": "MC-125", "project": "The Lumpini 24", "area": "พร้อมพงษ์", "price": 25000, "size": 30.5, "sizeLabel": "30.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "24", "floorRange": "24", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 30.5 ตร.ม. ที่ The Lumpini 24 ย่านพร้อมพงษ์", "amenities": []}, {"id": "MC-126", "project": "Skyrise Sukhumvit 64", "area": "บางนา", "price": 24000, "size": 45.0, "sizeLabel": "45 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 8, "transit": "BTS อุดมสุข", "shuttle": false, "floor": "35", "floorRange": "35", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 45 ตร.ม. ที่ Skyrise Sukhumvit 64 ย่านบางนา", "amenities": []}, {"id": "MC-127", "project": "The Esse Sukhumvit 36", "area": "ทองหล่อ", "price": 48000, "size": 43.0, "sizeLabel": "43 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "21", "floorRange": "21", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 43 ตร.ม. ที่ The Esse Sukhumvit 36 ย่านทองหล่อ", "amenities": []}, {"id": "MC-128", "project": "Beatniq Sukhumvit 32", "area": "ทองหล่อ", "price": 60000, "size": 57.0, "sizeLabel": "57 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "7", "floorRange": "7", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 57 ตร.ม. ที่ Beatniq Sukhumvit 32 ย่านทองหล่อ", "amenities": ["สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า"]}, {"id": "MC-129", "project": "Life Sukhumvit 62", "area": "อ่อนนุช", "price": 25000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS บางจาก", "shuttle": false, "floor": "23", "floorRange": "23", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Life Sukhumvit 62 ย่านอ่อนนุช หันทิศตะวันออก", "amenities": ["หันทิศตะวันออก", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ซาวน่า"]}, {"id": "MC-130", "project": "Whizdom Inspire Sukhumvit", "area": "บางนา", "price": 30000, "size": 48.0, "sizeLabel": "48 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 8, "transit": "BTS ปุณณวิถี", "shuttle": false, "floor": "7", "floorRange": "7", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 48 ตร.ม. ที่ Whizdom Inspire Sukhumvit ย่านบางนา วิวสวน", "amenities": ["วิวสวน"]}, {"id": "MC-131", "project": "Address Sukhumvit 61", "area": "เอกมัย", "price": 40000, "size": 56.5, "sizeLabel": "56.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "1", "floorRange": "1", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 56.5 ตร.ม. ที่ Address Sukhumvit 61 ย่านเอกมัย เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ"]}, {"id": "MC-132", "project": "Culture Chula", "area": "สามย่าน-สีลม", "price": 33000, "size": 36.0, "sizeLabel": "36 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "BTS ศาลาแดง", "shuttle": false, "floor": "14", "floorRange": "14", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 36 ตร.ม. ที่ Culture Chula ย่านสามย่าน-สีลม เครื่องซักผ้า", "amenities": ["เครื่องซักผ้า"]}, {"id": "MC-133", "project": "The Lumpini 24", "area": "พร้อมพงษ์", "price": 40000, "size": 55.0, "sizeLabel": "55 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 11, "transit": "MRT ศูนย์การประชุมแห่งชาติสิริกิติ์", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 55 ตร.ม. ที่ The Lumpini 24 ย่านพร้อมพงษ์", "amenities": []}, {"id": "MC-134", "project": "Noble Around 33", "area": "พร้อมพงษ์", "price": 25000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 11, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "9", "floorRange": "9", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Noble Around 33 ย่านพร้อมพงษ์", "amenities": []}, {"id": "MC-135", "project": "Q Langsuan", "area": "ชิดลม", "price": 70000, "size": 85.0, "sizeLabel": "85 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "BTS ราชดำริ", "shuttle": false, "floor": "8", "floorRange": "8", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 85 ตร.ม. ที่ Q Langsuan ย่านชิดลม", "amenities": []}, {"id": "MC-136", "project": "Siri At Sukhumvit", "area": "ทองหล่อ", "price": 37000, "size": 51.0, "sizeLabel": "51 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "21", "floorRange": "21", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 51 ตร.ม. ที่ Siri At Sukhumvit ย่านทองหล่อ", "amenities": []}, {"id": "MC-137", "project": "C Ekkamai", "area": "เอกมัย", "price": 19000, "size": 34.0, "sizeLabel": "34 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "12", "floorRange": "12", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 34 ตร.ม. ที่ C Ekkamai ย่านเอกมัย ห้องมุม", "amenities": ["ห้องมุม"]}, {"id": "MC-138", "project": "Siri At Sukhumvit", "area": "ทองหล่อ", "price": 35000, "size": 50.0, "sizeLabel": "50 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "20", "floorRange": "20", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 50 ตร.ม. ที่ Siri At Sukhumvit ย่านทองหล่อ เครื่องซักผ้า", "amenities": ["เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-139", "project": "Noble Reveal Ekkamai", "area": "เอกมัย", "price": 36000, "size": 54.0, "sizeLabel": "54 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS เอกมัย", "shuttle": false, "floor": "24", "floorRange": "24", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 54 ตร.ม. ที่ Noble Reveal Ekkamai ย่านเอกมัย ห้องมุม", "amenities": ["ห้องมุม"]}, {"id": "MC-140", "project": "Coco Parc Rama 4", "area": "พระราม 4", "price": 44000, "size": 36.46, "sizeLabel": "36.46 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 1, "transit": "MRT คลองเตย", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 36.46 ตร.ม. ที่ Coco Parc Rama 4 ย่านพระราม 4 ห้องมุม พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "พร้อมเข้าอยู่"]}, {"id": "MC-141", "project": "Noble Ploenchit", "area": "ชิดลม", "price": 35000, "size": 51.0, "sizeLabel": "51 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS เพลินจิต", "shuttle": false, "floor": "11", "floorRange": "11", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 51 ตร.ม. ที่ Noble Ploenchit ย่านชิดลม", "amenities": []}, {"id": "MC-142", "project": "Rhythm Sukhumvit 50", "area": "อ่อนนุช", "price": 30000, "size": 46.0, "sizeLabel": "46 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": null, "floorRange": null, "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 46 ตร.ม. ที่ Rhythm Sukhumvit 50 ย่านอ่อนนุช วิวไม่มีตึกบัง พร้อมเข้าอยู่", "amenities": ["วิวไม่มีตึกบัง", "พร้อมเข้าอยู่"]}, {"id": "MC-143", "project": "Ideo Mix Sukhumvit 103", "area": "บางนา", "price": 14400, "size": 32.25, "sizeLabel": "32.25 ตร.ม.", "beds": null, "type": null, "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS อุดมสุข", "shuttle": false, "floor": "14", "floorRange": "14", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง ขนาด 32.25 ตร.ม. ที่ Ideo Mix Sukhumvit 103 ย่านบางนา หันทิศตะวันออก", "amenities": ["หันทิศตะวันออก", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-144", "project": "Khun by Yoo", "area": "ทองหล่อ", "price": 120000, "size": 84.0, "sizeLabel": "84 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 17, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "11", "floorRange": "11", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 84 ตร.ม. ที่ Khun by Yoo ย่านทองหล่อ", "amenities": []}, {"id": "MC-145", "project": "Noble Reveal Ekkamai", "area": "เอกมัย", "price": 33000, "size": 55.0, "sizeLabel": "55 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS เอกมัย", "shuttle": false, "floor": "12A", "floorRange": "12A", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 55 ตร.ม. ที่ Noble Reveal Ekkamai ย่านเอกมัย ห้องมุม อ่างอาบน้ำ", "amenities": ["ห้องมุม", "อ่างอาบน้ำ"]}, {"id": "MC-146", "project": "Noble Around Ari", "area": "อารีย์", "price": 32000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS อารีย์", "shuttle": false, "floor": "35", "floorRange": "35", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Noble Around Ari ย่านอารีย์ หันทิศตะวันออก พร้อมเข้าอยู่", "amenities": ["หันทิศตะวันออก", "พร้อมเข้าอยู่"]}, {"id": "MC-147", "project": "Aestiq Thonglor", "area": "ทองหล่อ", "price": 48000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "15", "floorRange": "15", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Aestiq Thonglor ย่านทองหล่อ", "amenities": []}, {"id": "MC-148", "project": "Noble State 39", "area": "พร้อมพงษ์", "price": 37000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "30", "floorRange": "30", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Noble State 39 ย่านพร้อมพงษ์ หันทิศเหนือ", "amenities": ["หันทิศเหนือ"]}, {"id": "MC-149", "project": "Life Rama 4 - Asoke", "area": "พระราม 4", "price": 27500, "size": 32.4, "sizeLabel": "32.4 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "MRT ศูนย์การประชุมแห่งชาติสิริกิติ์", "shuttle": false, "floor": "14", "floorRange": "14", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 32.4 ตร.ม. ที่ Life Rama 4 - Asoke ย่านพระราม 4 วิวสวน พร้อมเข้าอยู่", "amenities": ["วิวสวน", "พร้อมเข้าอยู่", "ที่จอดรถ"]}, {"id": "MC-150", "project": "The Esse Sukhumvit 36", "area": "ทองหล่อ", "price": 45000, "size": 38.14, "sizeLabel": "38.14 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "25", "floorRange": "25", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 38.14 ตร.ม. ที่ The Esse Sukhumvit 36 ย่านทองหล่อ วิวไม่มีตึกบัง หันทิศตะวันตก", "amenities": ["วิวไม่มีตึกบัง", "หันทิศตะวันตก"]}, {"id": "MC-151", "project": "Edge Sukhumvit 23", "area": "อโศก", "price": 25000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "MRT สุขุมวิท", "shuttle": false, "floor": "6", "floorRange": "6", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ Edge Sukhumvit 23 ย่านอโศก หันทิศตะวันตก", "amenities": ["หันทิศตะวันตก"]}, {"id": "MC-152", "project": "Grand Park View Asoke", "area": "อโศก", "price": 23000, "size": 48.0, "sizeLabel": "48 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "MRT สุขุมวิท", "shuttle": false, "floor": "24", "floorRange": "24", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 48 ตร.ม. ที่ Grand Park View Asoke ย่านอโศก ห้องมุม วิวสระว่ายน้ำ หันทิศเหนือ", "amenities": ["ห้องมุม", "วิวสระว่ายน้ำ", "หันทิศเหนือ", "สระว่ายน้ำ"]}, {"id": "MC-153", "project": "Mori Haus", "area": "อ่อนนุช", "price": 24000, "size": 36.43, "sizeLabel": "36.43 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 18, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "5", "floorRange": "5", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 36.43 ตร.ม. ที่ Mori Haus ย่านอ่อนนุช ห้องมุม พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "พร้อมเข้าอยู่"]}, {"id": "MC-154", "project": "Life Asoke Hype", "area": "พระราม 9", "price": 22500, "size": 32.0, "sizeLabel": "32 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "MRT พระราม 9", "shuttle": false, "floor": "31", "floorRange": "31", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 32 ตร.ม. ที่ Life Asoke Hype ย่านพระราม 9 พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่"]}, {"id": "MC-155", "project": "Rhythm Ekkamai", "area": "เอกมัย", "price": 65000, "size": 70.0, "sizeLabel": "70 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS เอกมัย", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 70 ตร.ม. ที่ Rhythm Ekkamai ย่านเอกมัย พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่"]}, {"id": "MC-156", "project": "Rhythm Ekkamai", "area": "เอกมัย", "price": 38000, "size": 38.0, "sizeLabel": "38 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS เอกมัย", "shuttle": false, "floor": "29", "floorRange": "29", "deposit": null, "lastVerified": "2026-11-25", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 38 ตร.ม. ที่ Rhythm Ekkamai ย่านเอกมัย ห้องมุม พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-159", "project": "The Room Sukhumvit 79", "area": "อ่อนนุช", "price": 25000, "size": 58.0, "sizeLabel": "58 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "5", "floorRange": "5", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 58 ตร.ม. ที่ The Room Sukhumvit 79 ย่านอ่อนนุช ห้องมุม พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "พร้อมเข้าอยู่"]}, {"id": "MC-161", "project": "Life Asoke Hype", "area": "พระราม 9", "price": 23000, "size": 32.0, "sizeLabel": "32 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "MRT พระราม 9", "shuttle": false, "floor": "33", "floorRange": "33", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 32 ตร.ม. ที่ Life Asoke Hype ย่านพระราม 9 เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space"]}, {"id": "MC-162", "project": "Chapter Thonglor 25", "area": "ทองหล่อ", "price": 22000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "8", "floorRange": "8", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-03", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Chapter Thonglor 25 ย่านทองหล่อ เฟอร์นิเจอร์ครบ", "amenities": ["เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ"]}, {"id": "MC-163", "project": "The Base Petchburi-Thonglor", "area": "ทองหล่อ", "price": 18000, "size": 33.0, "sizeLabel": "33 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "10", "floorRange": "10", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-03", "blurb": "ห้อง 1 ห้องนอน ขนาด 33 ตร.ม. ที่ The Base Petchburi-Thonglor ย่านทองหล่อ วิวสระว่ายน้ำ", "amenities": ["วิวสระว่ายน้ำ", "สระว่ายน้ำ"]}, {"id": "MC-164", "project": "Ideo Morph 38", "area": "ทองหล่อ", "price": 32000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "ดูเพล็กซ์", "type": "ดูเพล็กซ์", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "10", "floorRange": "10", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-03", "blurb": "ห้อง ดูเพล็กซ์ ขนาด 35 ตร.ม. ที่ Ideo Morph 38 ย่านทองหล่อ", "amenities": []}, {"id": "MC-165", "project": "Noble Remix Thonglor", "area": "ทองหล่อ", "price": 56000, "size": 96.96, "sizeLabel": "96.96 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 3, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "24", "floorRange": "24", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-04", "blurb": "ห้อง 2 ห้องนอน ขนาด 96.96 ตร.ม. ที่ Noble Remix Thonglor ย่านทองหล่อ อ่างอาบน้ำ เครื่องซักผ้า", "amenities": ["อ่างอาบน้ำ", "เครื่องซักผ้า"]}, {"id": "MC-166", "project": "One9Five Asoke-Rama 9", "area": "พระราม 9", "price": 56000, "size": 68.0, "sizeLabel": "68 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "MRT พระราม 9", "shuttle": false, "floor": "16", "floorRange": "16", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-04", "blurb": "ห้อง 2 ห้องนอน ขนาด 68 ตร.ม. ที่ One9Five Asoke-Rama 9 ย่านพระราม 9 พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-167", "project": "Nue District R9", "area": "พระราม 9", "price": 42000, "size": 62.0, "sizeLabel": "62 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "MRT พระราม 9", "shuttle": false, "floor": "27", "floorRange": "27", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-04", "blurb": "ห้อง 2 ห้องนอน ขนาด 62 ตร.ม. ที่ Nue District R9 ย่านพระราม 9 เฟอร์นิเจอร์ครบ", "amenities": ["เฟอร์นิเจอร์ครบ", "ที่จอดรถ"]}, {"id": "MC-169", "project": "The Base Sukhumvit 77", "area": "อ่อนนุช", "price": 15000, "size": 31.0, "sizeLabel": "31 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "26", "floorRange": "26", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-04", "blurb": "ห้อง 1 ห้องนอน ขนาด 31 ตร.ม. ที่ The Base Sukhumvit 77 ย่านอ่อนนุช วิวสระว่ายน้ำ", "amenities": ["วิวสระว่ายน้ำ"]}, {"id": "MC-170", "project": "Aspire Sukhumvit 48", "area": "พระโขนง", "price": 14000, "size": 27.0, "sizeLabel": "27 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "BTS พระโขนง", "shuttle": false, "floor": "27", "floorRange": "27", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-04", "blurb": "ห้อง 1 ห้องนอน ขนาด 27 ตร.ม. ที่ Aspire Sukhumvit 48 ย่านพระโขนง พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-171", "project": "Sense Sukhumvit", "area": "บางนา", "price": 16000, "size": 42.5, "sizeLabel": "42.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "BTS อุดมสุข", "shuttle": false, "floor": "7", "floorRange": "7", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 1 ห้องนอน ขนาด 42.5 ตร.ม. ที่ Sense Sukhumvit ย่านบางนา เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า"]}, {"id": "MC-172", "project": "Life Sukhumvit 65", "area": "พระโขนง", "price": 35000, "size": 60.0, "sizeLabel": "60 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 2 ห้องนอน ขนาด 60 ตร.ม. ที่ Life Sukhumvit 65 ย่านพระโขนง ห้องมุม", "amenities": ["ห้องมุม"]}, {"id": "MC-173", "project": "The Clover Thonglor 18", "area": "ทองหล่อ", "price": 19000, "size": 46.0, "sizeLabel": "46 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "6", "floorRange": "6", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 1 ห้องนอน ขนาด 46 ตร.ม. ที่ The Clover Thonglor 18 ย่านทองหล่อ เครื่องซักผ้า", "amenities": ["เครื่องซักผ้า"]}, {"id": "MC-174", "project": "Life Sukhumvit 48", "area": "พระโขนง", "price": 18000, "size": null, "sizeLabel": "33–34 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "BTS พระโขนง", "shuttle": false, "floor": "23", "floorRange": "23", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 1 ห้องนอน ขนาด 33–34 ตร.ม. ที่ Life Sukhumvit 48 ย่านพระโขนง พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ที่จอดรถ"]}, {"id": "MC-175", "project": "Park Origin 24 Phrom Phong", "area": "พร้อมพงษ์", "price": 40000, "size": 58.0, "sizeLabel": "58 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "27", "floorRange": "27", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 1 ห้องนอน ขนาด 58 ตร.ม. ที่ Park Origin 24 Phrom Phong ย่านพร้อมพงษ์ เครื่องซักผ้า", "amenities": ["เครื่องซักผ้า"]}, {"id": "MC-176", "project": "Rhythm Asoke", "area": "พระราม 9", "price": 20000, "size": 34.0, "sizeLabel": "34 ตร.ม.", "beds": null, "type": null, "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "MRT พระราม 9", "shuttle": false, "floor": "9", "floorRange": "9", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง ขนาด 34 ตร.ม. ที่ Rhythm Asoke ย่านพระราม 9 เฟอร์นิเจอร์บิลต์อิน เครื่องซักผ้า", "amenities": ["เฟอร์นิเจอร์บิลต์อิน", "เครื่องซักผ้า", "สระว่ายน้ำ", "ซาวน่า"]}, {"id": "MC-177", "project": "Aspire Sukhumvit 48", "area": "พระโขนง", "price": 12000, "size": 28.0, "sizeLabel": "28 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 8, "transit": "BTS พระโขนง", "shuttle": false, "floor": "24", "floorRange": "24", "deposit": "2 months", "lastVerified": "2027-01-01", "posted": "2026-11-05", "blurb": "ห้อง 1 ห้องนอน ขนาด 28 ตร.ม. ที่ Aspire Sukhumvit 48 ย่านพระโขนง เฟอร์นิเจอร์บิลต์อิน เครื่องใช้ไฟฟ้าครบ", "amenities": ["เฟอร์นิเจอร์บิลต์อิน", "เครื่องใช้ไฟฟ้าครบ"]}, {"id": "MC-178", "project": "Noble BE19", "area": "อโศก", "price": 70000, "size": 74.0, "sizeLabel": "74 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "BTS นานา", "shuttle": false, "floor": "30", "floorRange": "30", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 2 ห้องนอน ขนาด 74 ตร.ม. ที่ Noble BE19 ย่านอโศก วิวเมือง วิวสวน เครื่องซักผ้า", "amenities": ["วิวเมือง", "วิวสวน", "เครื่องซักผ้า"]}, {"id": "MC-179", "project": "Ideo Q36 Thonglor", "area": "ทองหล่อ", "price": 65000, "size": 65.0, "sizeLabel": "65 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 2 ห้องนอน ขนาด 65 ตร.ม. ที่ Ideo Q36 Thonglor ย่านทองหล่อ วิวไม่มีตึกบัง วิวเมือง พร้อมเข้าอยู่", "amenities": ["วิวไม่มีตึกบัง", "วิวเมือง", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-180", "project": "Noble State 39", "area": "พร้อมพงษ์", "price": 35000, "size": 37.0, "sizeLabel": "37 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "30", "floorRange": "30", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 1 ห้องนอน ขนาด 37 ตร.ม. ที่ Noble State 39 ย่านพร้อมพงษ์ วิวสวน เฟอร์นิเจอร์บิลต์อิน พร้อมเข้าอยู่", "amenities": ["วิวสวน", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์บิลต์อิน"]}, {"id": "MC-181", "project": "The Base Sukhumvit 77", "area": "อ่อนนุช", "price": 26000, "size": 58.0, "sizeLabel": "58 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": null, "floorRange": null, "deposit": null, "lastVerified": "2026-12-11", "posted": "2026-11-05", "blurb": "ห้อง 2 ห้องนอน ขนาด 58 ตร.ม. ที่ The Base Sukhumvit 77 ย่านอ่อนนุช ห้องมุม", "amenities": ["ห้องมุม", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-182", "project": "Noble BE33", "area": "พร้อมพงษ์", "price": 39500, "size": 52.0, "sizeLabel": "52 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "BTS พร้อมพงษ์", "shuttle": true, "floor": "23", "floorRange": "23", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 2 ห้องนอน ขนาด 52 ตร.ม. ที่ Noble BE33 ย่านพร้อมพงษ์ หันทิศตะวันออก", "amenities": ["หันทิศตะวันออก", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-183", "project": "Whizdom Essence Sukhumvit 101", "area": "บางนา", "price": 38000, "size": null, "sizeLabel": null, "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 8, "transit": "BTS ปุณณวิถี", "shuttle": false, "floor": "34", "floorRange": "34", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 2 ห้องนอน ที่ Whizdom Essence Sukhumvit 101 ย่านบางนา วิวเมือง เฟอร์นิเจอร์ครบ", "amenities": ["วิวเมือง", "เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า"]}, {"id": "MC-184", "project": "The Line Sukhumvit 71", "area": "พระโขนง", "price": 30000, "size": 41.0, "sizeLabel": "41 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "BTS พระโขนง", "shuttle": false, "floor": "19", "floorRange": "19", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 1 ห้องนอน ขนาด 41 ตร.ม. ที่ The Line Sukhumvit 71 ย่านพระโขนง วิวเมือง พร้อมเข้าอยู่", "amenities": ["วิวเมือง", "พร้อมเข้าอยู่"]}, {"id": "MC-185", "project": "The Nest Sukhumvit 71", "area": "พระโขนง", "price": 13500, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 13, "transit": "BTS พระโขนง", "shuttle": true, "floor": "4", "floorRange": "4", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ The Nest Sukhumvit 71 ย่านพระโขนง เฟอร์นิเจอร์บิลต์อิน เครื่องซักผ้า", "amenities": ["เฟอร์นิเจอร์บิลต์อิน", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ที่จอดรถ"]}, {"id": "MC-186", "project": "Oka Haus", "area": "ทองหล่อ", "price": 19000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 15, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "20", "floorRange": "20", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Oka Haus ย่านทองหล่อ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่"]}, {"id": "MC-187", "project": "Noble State 39", "area": "พร้อมพงษ์", "price": 32000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "33", "floorRange": "33", "deposit": null, "lastVerified": "2026-12-07", "posted": "2026-11-05", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ Noble State 39 ย่านพร้อมพงษ์ เฟอร์นิเจอร์ครบ", "amenities": ["เฟอร์นิเจอร์ครบ"]}, {"id": "MC-188", "project": "Ideo S93", "area": "อ่อนนุช", "price": 15000, "size": null, "sizeLabel": null, "beds": "สตูดิโอ", "type": "สตูดิโอ", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS บางจาก", "shuttle": false, "floor": null, "floorRange": null, "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง สตูดิโอ ที่ Ideo S93 ย่านอ่อนนุช พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่"]}, {"id": "MC-189", "project": "Ashton Asoke-Rama 9", "area": "พระราม 9", "price": 38000, "size": 38.5, "sizeLabel": "38.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 3, "transit": "MRT พระราม 9", "shuttle": false, "floor": "24", "floorRange": "24", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 1 ห้องนอน ขนาด 38.5 ตร.ม. ที่ Ashton Asoke-Rama 9 ย่านพระราม 9 ห้องมุม พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "พร้อมเข้าอยู่"]}, {"id": "MC-190", "project": "The Teak Sukhumvit 39", "area": "พร้อมพงษ์", "price": 23000, "size": 36.0, "sizeLabel": "36 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 20, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "4", "floorRange": "4", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 1 ห้องนอน ขนาด 36 ตร.ม. ที่ The Teak Sukhumvit 39 ย่านพร้อมพงษ์ เฟอร์นิเจอร์ครบ อ่างอาบน้ำ", "amenities": ["เฟอร์นิเจอร์ครบ", "อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-191", "project": "The Teak Sukhumvit 39", "area": "พร้อมพงษ์", "price": 26000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 20, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "5", "floorRange": "5", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ The Teak Sukhumvit 39 ย่านพร้อมพงษ์ วิวสวน เครื่องซักผ้า", "amenities": ["วิวสวน", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-192", "project": "The Teak Sukhumvit 39", "area": "พร้อมพงษ์", "price": 42000, "size": 56.6, "sizeLabel": "56.6 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 20, "transit": "BTS พร้อมพงษ์", "shuttle": true, "floor": "5", "floorRange": "5", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 2 ห้องนอน ขนาด 56.6 ตร.ม. ที่ The Teak Sukhumvit 39 ย่านพร้อมพงษ์ วิวสวน อ่างอาบน้ำ เครื่องซักผ้า", "amenities": ["วิวสวน", "อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-193", "project": "The Teak Sukhumvit 39", "area": "พร้อมพงษ์", "price": 38000, "size": 58.0, "sizeLabel": "58 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 20, "transit": "BTS พร้อมพงษ์", "shuttle": true, "floor": "6", "floorRange": "6", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 2 ห้องนอน ขนาด 58 ตร.ม. ที่ The Teak Sukhumvit 39 ย่านพร้อมพงษ์ ห้องมุม อ่างอาบน้ำ", "amenities": ["ห้องมุม", "อ่างอาบน้ำ"]}, {"id": "MC-194", "project": "The Teak Sukhumvit 39", "area": "พร้อมพงษ์", "price": 18000, "size": 31.0, "sizeLabel": "31 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 19, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "2", "floorRange": "2", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 1 ห้องนอน ขนาด 31 ตร.ม. ที่ The Teak Sukhumvit 39 ย่านพร้อมพงษ์ เฟอร์นิเจอร์บิลต์อิน เครื่องซักผ้า", "amenities": ["เฟอร์นิเจอร์บิลต์อิน", "เครื่องซักผ้า"]}, {"id": "MC-195", "project": "The XXXIX Sukhumvit 39", "area": "พร้อมพงษ์", "price": 59000, "size": 55.0, "sizeLabel": "55 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "19", "floorRange": "19", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-05", "blurb": "ห้อง 1 ห้องนอน ขนาด 55 ตร.ม. ที่ The XXXIX Sukhumvit 39 ย่านพร้อมพงษ์ ห้องมุม หันทิศเหนือ", "amenities": ["ห้องมุม", "หันทิศเหนือ"]}, {"id": "MC-196", "project": "Grand Park View Asoke", "area": "อโศก", "price": 28000, "size": 50.0, "sizeLabel": "50 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS อโศก", "shuttle": false, "floor": "26", "floorRange": "26", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-06", "blurb": "ห้อง 1 ห้องนอน ขนาด 50 ตร.ม. ที่ Grand Park View Asoke ย่านอโศก เครื่องซักผ้า", "amenities": ["เครื่องซักผ้า", "ที่จอดรถ"]}, {"id": "MC-197", "project": "Life Sukhumvit 48", "area": "พระโขนง", "price": 35000, "size": 62.0, "sizeLabel": "62 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 9, "transit": "BTS พระโขนง", "shuttle": false, "floor": null, "floorRange": null, "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-06", "blurb": "ห้อง 2 ห้องนอน ขนาด 62 ตร.ม. ที่ Life Sukhumvit 48 ย่านพระโขนง ห้องมุม เครื่องซักผ้า", "amenities": ["ห้องมุม", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ซาวน่า"]}, {"id": "MC-198", "project": "Life Sukhumvit 62", "area": "อ่อนนุช", "price": 20000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS บางจาก", "shuttle": false, "floor": "23", "floorRange": "23", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-06", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ Life Sukhumvit 62 ย่านอ่อนนุช เฟอร์นิเจอร์ครบ", "amenities": ["เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า"]}, {"id": "MC-199", "project": "Life Sukhumvit 62", "area": "อ่อนนุช", "price": 20000, "size": 50.0, "sizeLabel": "50 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS บางจาก", "shuttle": false, "floor": "9", "floorRange": "9", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-06", "blurb": "ห้อง 2 ห้องนอน ขนาด 50 ตร.ม. ที่ Life Sukhumvit 62 ย่านอ่อนนุช ห้องมุม", "amenities": ["ห้องมุม"]}, {"id": "MC-200", "project": "Life Sukhumvit 62", "area": "อ่อนนุช", "price": 25000, "size": 55.0, "sizeLabel": "55 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS บางจาก", "shuttle": false, "floor": "12", "floorRange": "12", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-06", "blurb": "ห้อง 2 ห้องนอน ขนาด 55 ตร.ม. ที่ Life Sukhumvit 62 ย่านอ่อนนุช ห้องมุม วิวเมือง เฟอร์นิเจอร์ครบ เฟอร์นิเจอร์บิลต์อิน", "amenities": ["ห้องมุม", "วิวเมือง", "เฟอร์นิเจอร์ครบ", "เฟอร์นิเจอร์บิลต์อิน"]}, {"id": "MC-202", "project": "Life Sukhumvit 62", "area": "อ่อนนุช", "price": 13000, "size": 25.0, "sizeLabel": "25 ตร.ม.", "beds": "สตูดิโอ", "type": "สตูดิโอ", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS บางจาก", "shuttle": false, "floor": "16", "floorRange": "16", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-06", "blurb": "ห้อง สตูดิโอ ขนาด 25 ตร.ม. ที่ Life Sukhumvit 62 ย่านอ่อนนุช พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่"]}, {"id": "MC-203", "project": "Mayfair Place Sukhumvit 50", "area": "อ่อนนุช", "price": 23000, "size": 45.0, "sizeLabel": "45 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 11, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "17", "floorRange": "17", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-06", "blurb": "ห้อง 2 ห้องนอน ขนาด 45 ตร.ม. ที่ Mayfair Place Sukhumvit 50 ย่านอ่อนนุช ห้องมุม", "amenities": ["ห้องมุม"]}, {"id": "MC-204", "project": "Rhythm Sukhumvit 50", "area": "อ่อนนุช", "price": 40000, "size": 65.0, "sizeLabel": "65 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "19", "floorRange": "19", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-06", "blurb": "ห้อง 2 ห้องนอน ขนาด 65 ตร.ม. ที่ Rhythm Sukhumvit 50 ย่านอ่อนนุช เฟอร์นิเจอร์ครบ อ่างอาบน้ำ", "amenities": ["เฟอร์นิเจอร์ครบ", "อ่างอาบน้ำ", "เครื่องซักผ้า"]}, {"id": "MC-205", "project": "The Base Sukhumvit 77", "area": "อ่อนนุช", "price": 12000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "31", "floorRange": "31", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-06", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ The Base Sukhumvit 77 ย่านอ่อนนุช วิวสระว่ายน้ำ", "amenities": ["วิวสระว่ายน้ำ", "สระว่ายน้ำ"]}, {"id": "MC-207", "project": "The Room Sukhumvit 62", "area": "บางนา", "price": 25000, "size": 45.0, "sizeLabel": "45 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ปุณณวิถี", "shuttle": false, "floor": "9", "floorRange": "9", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-06", "blurb": "ห้อง 1 ห้องนอน ขนาด 45 ตร.ม. ที่ The Room Sukhumvit 62 ย่านบางนา", "amenities": []}, {"id": "MC-208", "project": "IDEO Sukhumvit 93", "area": "อ่อนนุช", "price": 25000, "size": 52.0, "sizeLabel": "52 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS บางจาก", "shuttle": false, "floor": "9", "floorRange": "9", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-06", "blurb": "ห้อง 2 ห้องนอน ขนาด 52 ตร.ม. ที่ IDEO Sukhumvit 93 ย่านอ่อนนุช วิวสระว่ายน้ำ เฟอร์นิเจอร์บิลต์อิน อ่างอาบน้ำ", "amenities": ["วิวสระว่ายน้ำ", "เฟอร์นิเจอร์บิลต์อิน", "อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า"]}, {"id": "MC-209", "project": "IDEO Sukhumvit 93", "area": "อ่อนนุช", "price": 35000, "size": 52.0, "sizeLabel": "52 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS บางจาก", "shuttle": false, "floor": "9", "floorRange": "9", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-06", "blurb": "ห้อง 2 ห้องนอน ขนาด 52 ตร.ม. ที่ IDEO Sukhumvit 93 ย่านอ่อนนุช เฟอร์นิเจอร์บิลต์อิน เครื่องซักผ้า", "amenities": ["เฟอร์นิเจอร์บิลต์อิน", "เครื่องซักผ้า"]}, {"id": "MC-210", "project": "The Base Sukhumvit 77", "area": "อ่อนนุช", "price": 13000, "size": 37.0, "sizeLabel": "37 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "23", "floorRange": "23", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-07", "blurb": "ห้อง 1 ห้องนอน ขนาด 37 ตร.ม. ที่ The Base Sukhumvit 77 ย่านอ่อนนุช ห้องมุม", "amenities": ["ห้องมุม"]}, {"id": "MC-211", "project": "Laviq Thonglor Sukhumvit 57", "area": "ทองหล่อ", "price": 45000, "size": 46.0, "sizeLabel": "46 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "25", "floorRange": "25", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-07", "blurb": "ห้อง 1 ห้องนอน ขนาด 46 ตร.ม. ที่ Laviq Thonglor Sukhumvit 57 ย่านทองหล่อ", "amenities": []}, {"id": "MC-212", "project": "The Nest Ploenchit", "area": "ชิดลม", "price": 28000, "size": 40.0, "sizeLabel": "40 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS เพลินจิต", "shuttle": false, "floor": "3", "floorRange": "3", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-07", "blurb": "ห้อง 1 ห้องนอน ขนาด 40 ตร.ม. ที่ The Nest Ploenchit ย่านชิดลม เครื่องซักผ้า", "amenities": ["เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-214", "project": "Life Sukhumvit 48", "area": "พระโขนง", "price": 25000, "size": 49.0, "sizeLabel": "49 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 9, "transit": "BTS พระโขนง", "shuttle": false, "floor": "4", "floorRange": "4", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-07", "blurb": "ห้อง 2 ห้องนอน ขนาด 49 ตร.ม. ที่ Life Sukhumvit 48 ย่านพระโขนง", "amenities": []}, {"id": "MC-215", "project": "The Room Sukhumvit 21", "area": "อโศก", "price": 39000, "size": 51.0, "sizeLabel": "51 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "MRT สุขุมวิท", "shuttle": false, "floor": "5", "floorRange": "5", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-07", "blurb": "ห้อง 1 ห้องนอน ขนาด 51 ตร.ม. ที่ The Room Sukhumvit 21 ย่านอโศก วิวสวน หันทิศเหนือ", "amenities": ["วิวสวน", "หันทิศเหนือ", "สระว่ายน้ำ"]}, {"id": "MC-216", "project": "Whizdom Inspire Sukhumvit", "area": "บางนา", "price": 20000, "size": 33.0, "sizeLabel": "33 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS ปุณณวิถี", "shuttle": false, "floor": "18", "floorRange": "18", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-07", "blurb": "ห้อง 1 ห้องนอน ขนาด 33 ตร.ม. ที่ Whizdom Inspire Sukhumvit ย่านบางนา", "amenities": ["สระว่ายน้ำ", "ซาวน่า"]}, {"id": "MC-217", "project": "H Sukhumvit 43", "area": "พร้อมพงษ์", "price": 54000, "size": 70.0, "sizeLabel": "70 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 9, "transit": "BTS พร้อมพงษ์", "shuttle": true, "floor": "10", "floorRange": "10", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-07", "blurb": "ห้อง 2 ห้องนอน ขนาด 70 ตร.ม. ที่ H Sukhumvit 43 ย่านพร้อมพงษ์ เฟอร์นิเจอร์ครบ เครื่องซักผ้า", "amenities": ["เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า", "ที่จอดรถ"]}, {"id": "MC-218", "project": "Park Origin Phrom Phong", "area": "พร้อมพงษ์", "price": 24000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 11, "transit": "MRT ศูนย์การประชุมแห่งชาติสิริกิติ์", "shuttle": true, "floor": "12", "floorRange": "12", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-07", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ Park Origin Phrom Phong ย่านพร้อมพงษ์ เฟอร์นิเจอร์ครบ", "amenities": ["เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-219", "project": "Modiz Sukhumvit 50", "area": "อ่อนนุช", "price": 15000, "size": 27.0, "sizeLabel": "27 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 21, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "11", "floorRange": "11", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-07", "blurb": "ห้อง 1 ห้องนอน ขนาด 27 ตร.ม. ที่ Modiz Sukhumvit 50 ย่านอ่อนนุช หันทิศเหนือ เฟอร์นิเจอร์ครบ เครื่องซักผ้า", "amenities": ["หันทิศเหนือ", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า"]}, {"id": "MC-220", "project": "Oka Haus", "area": "ทองหล่อ", "price": 40000, "size": 50.0, "sizeLabel": "50 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 15, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "38", "floorRange": "38", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-07", "blurb": "ห้อง 2 ห้องนอน ขนาด 50 ตร.ม. ที่ Oka Haus ย่านทองหล่อ หันทิศใต้ เฟอร์นิเจอร์ครบ", "amenities": ["หันทิศใต้", "เฟอร์นิเจอร์ครบ"]}, {"id": "MC-221", "project": "Life Asoke Hype", "area": "พระราม 9", "price": 25000, "size": 33.0, "sizeLabel": "33 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "MRT พระราม 9", "shuttle": false, "floor": "30", "floorRange": "30", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-09", "blurb": "ห้อง 1 ห้องนอน ขนาด 33 ตร.ม. ที่ Life Asoke Hype ย่านพระราม 9 เครื่องใช้ไฟฟ้าครบ", "amenities": ["เครื่องใช้ไฟฟ้าครบ"]}, {"id": "MC-222", "project": "Aspire Onnut Station", "area": "อ่อนนุช", "price": 20000, "size": 30.88, "sizeLabel": "30.88 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 3, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "3", "floorRange": "3", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-09", "blurb": "ห้อง 1 ห้องนอน ขนาด 30.88 ตร.ม. ที่ Aspire Onnut Station ย่านอ่อนนุช", "amenities": ["สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ซาวน่า"]}, {"id": "MC-223", "project": "Noble State 39", "area": "พร้อมพงษ์", "price": 30000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "23", "floorRange": "23", "deposit": "2 months", "lastVerified": "2026-12-07", "posted": "2026-11-09", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Noble State 39 ย่านพร้อมพงษ์ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-224", "project": "Park Origin 24 Phrom Phong", "area": "พร้อมพงษ์", "price": 42000, "size": 55.0, "sizeLabel": "55 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": null, "floorRange": null, "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-09", "blurb": "ห้อง 2 ห้องนอน ขนาด 55 ตร.ม. ที่ Park Origin 24 Phrom Phong ย่านพร้อมพงษ์ วิวเมือง", "amenities": ["วิวเมือง"]}, {"id": "MC-225", "project": "The Line Sukhumvit 101", "area": "บางนา", "price": 14000, "size": 28.0, "sizeLabel": "28 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ปุณณวิถี", "shuttle": false, "floor": "24", "floorRange": "24", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-09", "blurb": "ห้อง 1 ห้องนอน ขนาด 28 ตร.ม. ที่ The Line Sukhumvit 101 ย่านบางนา เครื่องซักผ้า", "amenities": ["เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-226", "project": "Whizdom Connect Sukhumvit", "area": "บางนา", "price": 16000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 8, "transit": "BTS ปุณณวิถี", "shuttle": false, "floor": "10", "floorRange": "10", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-10", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ Whizdom Connect Sukhumvit ย่านบางนา วิวสวน เฟอร์นิเจอร์ครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["วิวสวน", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า", "สระว่ายน้ำ"]}, {"id": "MC-227", "project": "Whizdom Inspire Sukhumvit", "area": "บางนา", "price": 42500, "size": 60.0, "sizeLabel": "60 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 8, "transit": "BTS ปุณณวิถี", "shuttle": false, "floor": "27", "floorRange": "27", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-10", "blurb": "ห้อง 2 ห้องนอน ขนาด 60 ตร.ม. ที่ Whizdom Inspire Sukhumvit ย่านบางนา เฟอร์นิเจอร์ครบ เครื่องซักผ้า", "amenities": ["เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-228", "project": "Whizdom Inspire Sukhumvit", "area": "บางนา", "price": 37000, "size": 51.0, "sizeLabel": "51 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 8, "transit": "BTS ปุณณวิถี", "shuttle": false, "floor": "12A", "floorRange": "12A", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-10", "blurb": "ห้อง 2 ห้องนอน ขนาด 51 ตร.ม. ที่ Whizdom Inspire Sukhumvit ย่านบางนา เครื่องใช้ไฟฟ้าครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space"]}, {"id": "MC-229", "project": "Ashton Asoke-Rama 9", "area": "พระราม 9", "price": 46000, "size": 42.0, "sizeLabel": "42 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 3, "transit": "MRT พระราม 9", "shuttle": false, "floor": "17", "floorRange": "17", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-10", "blurb": "ห้อง 1 ห้องนอน ขนาด 42 ตร.ม. ที่ Ashton Asoke-Rama 9 ย่านพระราม 9 เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ"]}, {"id": "MC-230", "project": "Rhythm Asoke", "area": "พระราม 9", "price": 28000, "size": 45.0, "sizeLabel": "45 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "MRT พระราม 9", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-10", "blurb": "ห้อง 2 ห้องนอน ขนาด 45 ตร.ม. ที่ Rhythm Asoke ย่านพระราม 9 หันทิศตะวันตก พร้อมเข้าอยู่", "amenities": ["หันทิศตะวันตก", "พร้อมเข้าอยู่"]}, {"id": "MC-231", "project": "C Ekkamai", "area": "เอกมัย", "price": 30000, "size": 42.0, "sizeLabel": "42 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS เอกมัย", "shuttle": false, "floor": "40", "floorRange": "40", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-10", "blurb": "ห้อง 1 ห้องนอน ขนาด 42 ตร.ม. ที่ C Ekkamai ย่านเอกมัย ห้องแบบลอฟต์ 2 ชั้น วิวไม่มีตึกบัง เครื่องใช้ไฟฟ้าครบ", "amenities": ["ห้องแบบลอฟต์ 2 ชั้น", "วิวไม่มีตึกบัง", "เครื่องใช้ไฟฟ้าครบ"]}, {"id": "MC-232", "project": "Sky Walk Residences", "area": "พระโขนง", "price": 35000, "size": 60.0, "sizeLabel": "60 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 1, "transit": "BTS พระโขนง", "shuttle": false, "floor": "18", "floorRange": "18", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-11", "blurb": "ห้อง 2 ห้องนอน ขนาด 60 ตร.ม. ที่ Sky Walk Residences ย่านพระโขนง พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่"]}, {"id": "MC-233", "project": "Noble BE33", "area": "พร้อมพงษ์", "price": 70000, "size": 76.0, "sizeLabel": "76 ตร.ม.", "beds": "3 ห้องนอน", "type": "3 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "BTS พร้อมพงษ์", "shuttle": true, "floor": "18", "floorRange": "18", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-11", "blurb": "ห้อง 3 ห้องนอน ขนาด 76 ตร.ม. ที่ Noble BE33 ย่านพร้อมพงษ์ ห้องมุม วิวเมือง หันทิศตะวันออก เฟอร์นิเจอร์ครบ เครื่องซักผ้า", "amenities": ["ห้องมุม", "วิวเมือง", "หันทิศตะวันออก", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-234", "project": "Park Origin Thonglor", "area": "ทองหล่อ", "price": 75000, "size": 68.0, "sizeLabel": "68 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "51", "floorRange": "51", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-11", "blurb": "ห้อง 2 ห้องนอน ขนาด 68 ตร.ม. ที่ Park Origin Thonglor ย่านทองหล่อ", "amenities": []}, {"id": "MC-235", "project": "Quattro by Sansiri", "area": "ทองหล่อ", "price": 67000, "size": 80.0, "sizeLabel": "80 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 8, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "20", "floorRange": "20", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-11", "blurb": "ห้อง 1 ห้องนอน ขนาด 80 ตร.ม. ที่ Quattro by Sansiri ย่านทองหล่อ เฟอร์นิเจอร์ครบ อ่างอาบน้ำ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "อ่างอาบน้ำ"]}, {"id": "MC-236", "project": "Beatniq Sukhumvit 32", "area": "ทองหล่อ", "price": 57000, "size": 57.57, "sizeLabel": "57.57 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "23", "floorRange": "23", "deposit": "2 months", "lastVerified": "2026-11-13", "posted": "2026-11-12", "blurb": "ห้อง 1 ห้องนอน ขนาด 57.57 ตร.ม. ที่ Beatniq Sukhumvit 32 ย่านทองหล่อ เฟอร์นิเจอร์ครบ เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องใช้ไฟฟ้าครบ"]}, {"id": "MC-237", "project": "The Alcove Thonglor 10", "area": "เอกมัย", "price": 45000, "size": 72.0, "sizeLabel": "72 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 19, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "14", "floorRange": "14", "deposit": null, "lastVerified": "2026-11-13", "posted": "2026-11-12", "blurb": "ห้อง 2 ห้องนอน ขนาด 72 ตร.ม. ที่ The Alcove Thonglor 10 ย่านเอกมัย อ่างอาบน้ำ เครื่องซักผ้า", "amenities": ["อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า", "ที่จอดรถ"]}, {"id": "MC-250", "project": "XT Ekkamai", "area": "เอกมัย", "price": 18000, "size": 31.0, "sizeLabel": "31 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 23, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "12", "floorRange": "12", "deposit": null, "lastVerified": "2026-12-29", "posted": "2026-11-05", "blurb": "ห้อง 1 ห้องนอน ขนาด 31 ตร.ม. ที่ XT Ekkamai ย่านเอกมัย", "amenities": ["สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-252", "project": "Oka Haus", "area": "ทองหล่อ", "price": 25000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 15, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "37", "floorRange": "37", "deposit": "2 months", "lastVerified": "2026-11-17", "posted": "2026-11-12", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Oka Haus ย่านทองหล่อ เฟอร์นิเจอร์ครบ เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องใช้ไฟฟ้าครบ", "อ่างอาบน้ำ", "เครื่องซักผ้า"]}, {"id": "MC-253", "project": "Oka Haus", "area": "ทองหล่อ", "price": 25000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 15, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "41", "floorRange": "41", "deposit": "2 months", "lastVerified": "2026-11-17", "posted": "2026-11-12", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Oka Haus ย่านทองหล่อ เฟอร์นิเจอร์ครบ เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องใช้ไฟฟ้าครบ", "อ่างอาบน้ำ", "เครื่องซักผ้า"]}, {"id": "MC-254", "project": "Noble State 39", "area": "พร้อมพงษ์", "price": 40000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "24", "floorRange": "24", "deposit": null, "lastVerified": "2026-11-17", "posted": "2026-11-12", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Noble State 39 ย่านพร้อมพงษ์ เฟอร์นิเจอร์ครบ เครื่องซักผ้า", "amenities": ["เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-255", "project": "Life Asoke Hype", "area": "พระราม 9", "price": 25000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "MRT พระราม 9", "shuttle": false, "floor": "15", "floorRange": "15", "deposit": "2 months", "lastVerified": "2026-11-17", "posted": "2026-11-14", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Life Asoke Hype ย่านพระราม 9 เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ซาวน่า", "ที่จอดรถ"]}, {"id": "MC-256", "project": "Life Sukhumvit 65", "area": "พระโขนง", "price": 20000, "size": 42.0, "sizeLabel": "42 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 3, "transit": "BTS พระโขนง", "shuttle": false, "floor": "9", "floorRange": "9", "deposit": null, "lastVerified": "2026-11-17", "posted": "2026-11-14", "blurb": "ห้อง 1 ห้องนอน ขนาด 42 ตร.ม. ที่ Life Sukhumvit 65 ย่านพระโขนง พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่"]}, {"id": "MC-257", "project": "BaanSiri 24", "area": "พร้อมพงษ์", "price": 55000, "size": 61.0, "sizeLabel": "61 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "21", "floorRange": "21", "deposit": null, "lastVerified": "2026-11-17", "posted": "2026-11-14", "blurb": "ห้อง 1 ห้องนอน ขนาด 61 ตร.ม. ที่ BaanSiri 24 ย่านพร้อมพงษ์ เครื่องซักผ้า", "amenities": ["เครื่องซักผ้า", "ที่จอดรถ"]}, {"id": "MC-258", "project": "Noble State 39", "area": "พร้อมพงษ์", "price": 65000, "size": 58.45, "sizeLabel": "58.45 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "BTS พร้อมพงษ์", "shuttle": true, "floor": "23", "floorRange": "23", "deposit": null, "lastVerified": "2026-11-17", "posted": "2026-11-14", "blurb": "ห้อง 2 ห้องนอน ขนาด 58.45 ตร.ม. ที่ Noble State 39 ย่านพร้อมพงษ์ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องซักผ้า", "ฟิตเนส"]}, {"id": "MC-260", "project": "Ideo Q36 Thonglor", "area": "ทองหล่อ", "price": 28000, "size": 31.0, "sizeLabel": "31 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "29", "floorRange": "29", "deposit": null, "lastVerified": "2026-11-17", "posted": "2026-11-15", "blurb": "ห้อง 1 ห้องนอน ขนาด 31 ตร.ม. ที่ Ideo Q36 Thonglor ย่านทองหล่อ เฟอร์นิเจอร์บิลต์อิน เครื่องใช้ไฟฟ้าครบ", "amenities": ["เฟอร์นิเจอร์บิลต์อิน", "เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ซาวน่า", "ที่จอดรถ"]}, {"id": "MC-261", "project": "Kawa Haus", "area": "อ่อนนุช", "price": 26000, "size": 39.0, "sizeLabel": "39 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 18, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "3", "floorRange": "3", "deposit": null, "lastVerified": "2026-12-02", "posted": "2026-11-16", "blurb": "ห้อง 1 ห้องนอน ขนาด 39 ตร.ม. ที่ Kawa Haus ย่านอ่อนนุช ห้องมุม วิวสระว่ายน้ำ", "amenities": ["ห้องมุม", "วิวสระว่ายน้ำ", "สระว่ายน้ำ"]}, {"id": "MC-262", "project": "Oka Haus", "area": "ทองหล่อ", "price": 20000, "size": 27.0, "sizeLabel": "27 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 15, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "24", "floorRange": "24", "deposit": null, "lastVerified": "2026-11-17", "posted": "2026-11-17", "blurb": "ห้อง 1 ห้องนอน ขนาด 27 ตร.ม. ที่ Oka Haus ย่านทองหล่อ เฟอร์นิเจอร์ครบ เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า"]}, {"id": "MC-263", "project": "Life Rama 4 - Asoke", "area": "พระราม 4", "price": 26000, "size": 32.39, "sizeLabel": "32.39 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "MRT ศูนย์การประชุมแห่งชาติสิริกิติ์", "shuttle": false, "floor": "22", "floorRange": "22", "deposit": "2 months", "lastVerified": "2026-11-17", "posted": "2026-11-17", "blurb": "ห้อง 1 ห้องนอน ขนาด 32.39 ตร.ม. ที่ Life Rama 4 - Asoke ย่านพระราม 4 หันทิศเหนือ เฟอร์นิเจอร์บิลต์อิน", "amenities": ["หันทิศเหนือ", "เฟอร์นิเจอร์บิลต์อิน"]}, {"id": "MC-264", "project": "Grand Park View Asoke", "area": "อโศก", "price": 15000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "MRT สุขุมวิท", "shuttle": false, "floor": "22", "floorRange": "22", "deposit": "2 months", "lastVerified": "2026-12-01", "posted": "2026-11-13", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Grand Park View Asoke ย่านอโศก วิวเมือง เฟอร์นิเจอร์ครบ", "amenities": ["วิวเมือง", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ"]}, {"id": "MC-265", "project": "The Strand Thonglor", "area": "ทองหล่อ", "price": 75000, "size": 51.6, "sizeLabel": "51.6 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 1, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "15", "floorRange": "15", "deposit": null, "lastVerified": "2026-11-18", "posted": "2026-11-14", "blurb": "ห้อง 1 ห้องนอน ขนาด 51.6 ตร.ม. ที่ The Strand Thonglor ย่านทองหล่อ วิวเมือง เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["วิวเมือง", "พร้อมเข้าอยู่", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า"]}, {"id": "MC-266", "project": "Wyne By Sansiri", "area": "พระโขนง", "price": 20000, "size": 39.0, "sizeLabel": "39 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS พระโขนง", "shuttle": false, "floor": "5", "floorRange": "5", "deposit": null, "lastVerified": "2026-11-29", "posted": "2026-11-07", "blurb": "ห้อง 1 ห้องนอน ขนาด 39 ตร.ม. ที่ Wyne By Sansiri ย่านพระโขนง ว่างตั้งแต่ 28 พ.ย. 2569", "amenities": []}, {"id": "MC-267", "project": "The Base Sukhumvit 77", "area": "อ่อนนุช", "price": 16000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "34", "floorRange": "34", "deposit": "2 months", "lastVerified": "2026-12-29", "posted": "2026-11-11", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ The Base Sukhumvit 77 ย่านอ่อนนุช เครื่องซักผ้า", "amenities": ["เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-269", "project": "The Alcove Thonglor 10", "area": "เอกมัย", "price": 37000, "size": 72.0, "sizeLabel": "72 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 16, "transit": "BTS เอกมัย", "shuttle": false, "floor": "12", "floorRange": "12", "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง 2 ห้องนอน ขนาด 72 ตร.ม. ที่ The Alcove Thonglor 10 ย่านเอกมัย", "amenities": []}, {"id": "MC-270", "project": "Ideo S93", "area": "อ่อนนุช", "price": 15000, "size": 27.0, "sizeLabel": "27 ตร.ม.", "beds": "สตูดิโอ", "type": "สตูดิโอ", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "14", "floorRange": "14", "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง สตูดิโอ ขนาด 27 ตร.ม. ที่ Ideo S93 ย่านอ่อนนุช", "amenities": []}, {"id": "MC-271", "project": "Supalai Oriental Sukhumvit 39", "area": "พร้อมพงษ์", "price": 40000, "size": 66.0, "sizeLabel": "66 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "17", "floorRange": "17", "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง 2 ห้องนอน ขนาด 66 ตร.ม. ที่ Supalai Oriental Sukhumvit 39 ย่านพร้อมพงษ์", "amenities": []}, {"id": "MC-272", "project": "Supalai Oriental Sukhumvit 39", "area": "พร้อมพงษ์", "price": 29000, "size": 57.0, "sizeLabel": "57 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "6", "floorRange": "6", "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง 1 ห้องนอน ขนาด 57 ตร.ม. ที่ Supalai Oriental Sukhumvit 39 ย่านพร้อมพงษ์", "amenities": []}, {"id": "MC-273", "project": "Supalai Oriental Sukhumvit 39", "area": "พร้อมพงษ์", "price": 27000, "size": 39.0, "sizeLabel": "39 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "12", "floorRange": "12", "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง 1 ห้องนอน ขนาด 39 ตร.ม. ที่ Supalai Oriental Sukhumvit 39 ย่านพร้อมพงษ์", "amenities": []}, {"id": "MC-274", "project": "Supalai Oriental Sukhumvit 39", "area": "พร้อมพงษ์", "price": 26000, "size": 57.0, "sizeLabel": "57 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": null, "floorRange": null, "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง 1 ห้องนอน ขนาด 57 ตร.ม. ที่ Supalai Oriental Sukhumvit 39 ย่านพร้อมพงษ์ วิวเมือง", "amenities": ["วิวเมือง"]}, {"id": "MC-275", "project": "H Sukhumvit 43", "area": "พร้อมพงษ์", "price": 35000, "size": 45.0, "sizeLabel": "45 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 9, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "16", "floorRange": "16", "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง 1 ห้องนอน ขนาด 45 ตร.ม. ที่ H Sukhumvit 43 ย่านพร้อมพงษ์ ห้องมุม", "amenities": ["ห้องมุม"]}, {"id": "MC-276", "project": "Aestiq Thonglor", "area": "ทองหล่อ", "price": 45000, "size": 35.5, "sizeLabel": "35.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "11", "floorRange": "11", "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง 1 ห้องนอน ขนาด 35.5 ตร.ม. ที่ Aestiq Thonglor ย่านทองหล่อ", "amenities": []}, {"id": "MC-277", "project": "The Crest Sukhumvit 34", "area": "ทองหล่อ", "price": 90000, "size": 101.71, "sizeLabel": "101.71 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "25", "floorRange": "25", "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง 2 ห้องนอน ขนาด 101.71 ตร.ม. ที่ The Crest Sukhumvit 34 ย่านทองหล่อ", "amenities": []}, {"id": "MC-278", "project": "The Diplomat 39", "area": "พร้อมพงษ์", "price": 57000, "size": 54.0, "sizeLabel": "54 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "10", "floorRange": "10", "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง 1 ห้องนอน ขนาด 54 ตร.ม. ที่ The Diplomat 39 ย่านพร้อมพงษ์", "amenities": []}, {"id": "MC-279", "project": "Kawa Haus", "area": "อ่อนนุช", "price": 23000, "size": 37.0, "sizeLabel": "37 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 18, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": null, "floorRange": null, "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง 1 ห้องนอน ขนาด 37 ตร.ม. ที่ Kawa Haus ย่านอ่อนนุช", "amenities": []}, {"id": "MC-280", "project": "Noble BE33", "area": "พร้อมพงษ์", "price": 28000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "7", "floorRange": "7", "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Noble BE33 ย่านพร้อมพงษ์ วิวสวน หันทิศตะวันออก", "amenities": ["วิวสวน", "หันทิศตะวันออก"]}, {"id": "MC-281", "project": "Le Luk Condominium", "area": "พระโขนง", "price": 50000, "size": 78.16, "sizeLabel": "78.16 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS พระโขนง", "shuttle": false, "floor": "9", "floorRange": "9", "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-16", "blurb": "ห้อง 2 ห้องนอน ขนาด 78.16 ตร.ม. ที่ Le Luk Condominium ย่านพระโขนง", "amenities": []}, {"id": "MC-282", "project": "Park Origin Phrom Phong", "area": "พร้อมพงษ์", "price": 22000, "size": 29.5, "sizeLabel": "29.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 11, "transit": "MRT ศูนย์การประชุมแห่งชาติสิริกิติ์", "shuttle": false, "floor": "11", "floorRange": "11", "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง 1 ห้องนอน ขนาด 29.5 ตร.ม. ที่ Park Origin Phrom Phong ย่านพร้อมพงษ์ วิวเมือง วิวสวน", "amenities": ["วิวเมือง", "วิวสวน"]}, {"id": "MC-283", "project": "Supalai Oriental Sukhumvit 39", "area": "พร้อมพงษ์", "price": 58000, "size": 73.0, "sizeLabel": "73 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": null, "floorRange": null, "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง 2 ห้องนอน ขนาด 73 ตร.ม. ที่ Supalai Oriental Sukhumvit 39 ย่านพร้อมพงษ์ วิวเมือง", "amenities": ["วิวเมือง"]}, {"id": "MC-284", "project": "Supalai Oriental Sukhumvit 39", "area": "พร้อมพงษ์", "price": 32000, "size": 47.0, "sizeLabel": "47 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "19", "floorRange": "19", "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง 1 ห้องนอน ขนาด 47 ตร.ม. ที่ Supalai Oriental Sukhumvit 39 ย่านพร้อมพงษ์", "amenities": []}, {"id": "MC-285", "project": "H Sukhumvit 43", "area": "พร้อมพงษ์", "price": 45000, "size": 72.0, "sizeLabel": "72 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 9, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "12A", "floorRange": "12A", "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง 2 ห้องนอน ขนาด 72 ตร.ม. ที่ H Sukhumvit 43 ย่านพร้อมพงษ์", "amenities": []}, {"id": "MC-286", "project": "Blocs 77", "area": "อ่อนนุช", "price": 20000, "size": 40.5, "sizeLabel": "40.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 9, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "27", "floorRange": "27", "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-18", "blurb": "ห้อง 1 ห้องนอน ขนาด 40.5 ตร.ม. ที่ Blocs 77 ย่านอ่อนนุช", "amenities": []}, {"id": "MC-287", "project": "Noble Form Thonglor", "area": "ทองหล่อ", "price": 70000, "size": 63.71, "sizeLabel": "63.71 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "20", "floorRange": "20", "deposit": null, "lastVerified": "2026-11-19", "posted": "2026-11-07", "blurb": "ห้อง 2 ห้องนอน ขนาด 63.71 ตร.ม. ที่ Noble Form Thonglor ย่านทองหล่อ วิวไม่มีตึกบัง วิวเมือง", "amenities": ["วิวไม่มีตึกบัง", "วิวเมือง"]}, {"id": "MC-289", "project": "Rhythm Ekkamai", "area": "เอกมัย", "price": 80000, "size": 80.0, "sizeLabel": "80 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS เอกมัย", "shuttle": false, "floor": "13", "floorRange": "13", "deposit": null, "lastVerified": "2026-11-20", "posted": "2026-11-19", "blurb": "ห้อง 2 ห้องนอน ขนาด 80 ตร.ม. ที่ Rhythm Ekkamai ย่านเอกมัย ห้องมุม", "amenities": ["ห้องมุม"]}, {"id": "MC-290", "project": "Life Asoke", "area": "พระราม 9", "price": 33000, "size": 55.0, "sizeLabel": "55 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "MRT เพชรบุรี", "shuttle": false, "floor": "20", "floorRange": "20", "deposit": null, "lastVerified": "2026-11-20", "posted": "2026-11-19", "blurb": "ห้อง 2 ห้องนอน ขนาด 55 ตร.ม. ที่ Life Asoke ย่านพระราม 9", "amenities": []}, {"id": "MC-291", "project": "Blocs 77", "area": "อ่อนนุช", "price": 30000, "size": 60.0, "sizeLabel": "60 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 9, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "16", "floorRange": "16", "deposit": "2 months", "lastVerified": "2026-11-20", "posted": "2026-11-19", "blurb": "ห้อง 2 ห้องนอน ขนาด 60 ตร.ม. ที่ Blocs 77 ย่านอ่อนนุช ห้องมุม วิวสระว่ายน้ำ เครื่องใช้ไฟฟ้าครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "วิวสระว่ายน้ำ", "พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ที่จอดรถ"]}, {"id": "MC-292", "project": "Chalermnit Art De Maison", "area": "ทองหล่อ", "price": 46000, "size": 41.0, "sizeLabel": "41 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "5", "floorRange": "5", "deposit": null, "lastVerified": "2026-11-20", "posted": "2026-11-19", "blurb": "ห้อง 1 ห้องนอน ขนาด 41 ตร.ม. ที่ Chalermnit Art De Maison ย่านทองหล่อ เฟอร์นิเจอร์ครบ อ่างอาบน้ำ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-294", "project": "The Alcove Thonglor 10", "area": "เอกมัย", "price": 38000, "size": 54.0, "sizeLabel": "54 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 14, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "14", "floorRange": "14", "deposit": null, "lastVerified": "2026-11-20", "posted": "2026-11-19", "blurb": "ห้อง 1 ห้องนอน ขนาด 54 ตร.ม. ที่ The Alcove Thonglor 10 ย่านเอกมัย ห้องมุม เฟอร์นิเจอร์ครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า", "ที่จอดรถ"]}, {"id": "MC-295", "project": "Noble BE19", "area": "อโศก", "price": 25000, "size": 34.12, "sizeLabel": "34.12 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "BTS นานา", "shuttle": false, "floor": "6", "floorRange": "6", "deposit": null, "lastVerified": "2026-11-20", "posted": "2026-11-19", "blurb": "ห้อง 1 ห้องนอน ขนาด 34.12 ตร.ม. ที่ Noble BE19 ย่านอโศก วิวสวน หันทิศเหนือ เครื่องซักผ้า", "amenities": ["วิวสวน", "หันทิศเหนือ", "เครื่องซักผ้า"]}, {"id": "MC-296", "project": "Noble BE19", "area": "อโศก", "price": 27000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS อโศก", "shuttle": false, "floor": "10", "floorRange": "10", "deposit": "2 months", "lastVerified": "2026-11-20", "posted": "2026-11-19", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Noble BE19 ย่านอโศก หันทิศเหนือ เครื่องซักผ้า", "amenities": ["หันทิศเหนือ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ที่จอดรถ"]}, {"id": "MC-297", "project": "Noble BE19", "area": "อโศก", "price": 45000, "size": 50.0, "sizeLabel": "50 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "BTS นานา", "shuttle": false, "floor": "3", "floorRange": "3", "deposit": null, "lastVerified": "2026-11-20", "posted": "2026-11-19", "blurb": "ห้อง 1 ห้องนอน ขนาด 50 ตร.ม. ที่ Noble BE19 ย่านอโศก เฟอร์นิเจอร์ครบ", "amenities": ["เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-298", "project": "Noble Solo", "area": "ทองหล่อ", "price": 25000, "size": 52.98, "sizeLabel": "52.98 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": true, "floor": "8", "floorRange": "8", "deposit": "2 months", "lastVerified": "2026-11-21", "posted": "2026-11-20", "blurb": "ห้อง 1 ห้องนอน ขนาด 52.98 ตร.ม. ที่ Noble Solo ย่านทองหล่อ วิวสระว่ายน้ำ หันทิศตะวันตก เฟอร์นิเจอร์ครบ อ่างอาบน้ำ พร้อมเข้าอยู่", "amenities": ["วิวสระว่ายน้ำ", "หันทิศตะวันตก", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ที่จอดรถ"]}, {"id": "MC-299", "project": "Aspire Sukhumvit 48", "area": "พระโขนง", "price": 12900, "size": 32.0, "sizeLabel": "32 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "BTS พระโขนง", "shuttle": false, "floor": null, "floorRange": null, "deposit": null, "lastVerified": "2026-11-21", "posted": "2026-11-20", "blurb": "ห้อง 1 ห้องนอน ขนาด 32 ตร.ม. ที่ Aspire Sukhumvit 48 ย่านพระโขนง เฟอร์นิเจอร์ครบ เครื่องซักผ้า", "amenities": ["เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า", "ที่จอดรถ"]}, {"id": "MC-300", "project": "Noble Refine Sukhumvit 26", "area": "พร้อมพงษ์", "price": 50000, "size": 54.0, "sizeLabel": "54 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "9", "floorRange": "9", "deposit": null, "lastVerified": "2026-11-21", "posted": "2026-11-20", "blurb": "ห้อง 1 ห้องนอน ขนาด 54 ตร.ม. ที่ Noble Refine Sukhumvit 26 ย่านพร้อมพงษ์ ห้องมุม วิวเมือง เฟอร์นิเจอร์ครบ", "amenities": ["ห้องมุม", "วิวเมือง", "เฟอร์นิเจอร์ครบ"]}, {"id": "MC-301", "project": "XT Ekkamai", "area": "เอกมัย", "price": 43000, "size": 53.5, "sizeLabel": "53.5 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 23, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "8", "floorRange": "8", "deposit": "2 months", "lastVerified": "2026-11-21", "posted": "2026-11-20", "blurb": "ห้อง 2 ห้องนอน ขนาด 53.5 ตร.ม. ที่ XT Ekkamai ย่านเอกมัย ห้องมุม เฟอร์นิเจอร์ครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-302", "project": "Beatniq Sukhumvit 32", "area": "ทองหล่อ", "price": 52000, "size": 43.42, "sizeLabel": "43.42 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "16", "floorRange": "16", "deposit": null, "lastVerified": "2026-11-21", "posted": "2026-11-20", "blurb": "ห้อง 1 ห้องนอน ขนาด 43.42 ตร.ม. ที่ Beatniq Sukhumvit 32 ย่านทองหล่อ หันทิศตะวันตก เฟอร์นิเจอร์บิลต์อิน เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["หันทิศตะวันตก", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์บิลต์อิน", "เครื่องซักผ้า", "ที่จอดรถ"]}, {"id": "MC-303", "project": "Supalai Oriental Sukhumvit 39", "area": "พร้อมพงษ์", "price": 53000, "size": 84.5, "sizeLabel": "84.5 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "17", "floorRange": "17", "deposit": null, "lastVerified": "2026-11-21", "posted": "2026-11-20", "blurb": "ห้อง 2 ห้องนอน ขนาด 84.5 ตร.ม. ที่ Supalai Oriental Sukhumvit 39 ย่านพร้อมพงษ์ ห้องมุม หันทิศตะวันออก", "amenities": ["ห้องมุม", "หันทิศตะวันออก", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า"]}, {"id": "MC-304", "project": "Nue District R9", "area": "พระราม 9", "price": 19000, "size": null, "sizeLabel": null, "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "MRT พระราม 9", "shuttle": false, "floor": "24", "floorRange": "24", "deposit": null, "lastVerified": "2026-11-21", "posted": "2026-11-20", "blurb": "ห้อง 1 ห้องนอน ที่ Nue District R9 ย่านพระราม 9 หันทิศเหนือ เครื่องใช้ไฟฟ้าครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["หันทิศเหนือ", "พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "Co-working space", "ซาวน่า"]}, {"id": "MC-305", "project": "Grand Park View Asoke", "area": "อโศก", "price": 35000, "size": 68.35, "sizeLabel": "68.35 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "MRT สุขุมวิท", "shuttle": false, "floor": "14", "floorRange": "14", "deposit": null, "lastVerified": "2026-11-21", "posted": "2026-11-20", "blurb": "ห้อง 2 ห้องนอน ขนาด 68.35 ตร.ม. ที่ Grand Park View Asoke ย่านอโศก ห้องมุม วิวสระว่ายน้ำ พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "วิวสระว่ายน้ำ", "พร้อมเข้าอยู่", "สระว่ายน้ำ"]}, {"id": "MC-306", "project": "Taka Haus", "area": "เอกมัย", "price": 20000, "size": 34.75, "sizeLabel": "34.75 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": true, "floor": "5", "floorRange": "5", "deposit": null, "lastVerified": "2026-11-25", "posted": "2026-11-20", "blurb": "ห้อง 1 ห้องนอน ขนาด 34.75 ตร.ม. ที่ Taka Haus ย่านเอกมัย วิวสระว่ายน้ำ เครื่องใช้ไฟฟ้าครบ", "amenities": ["วิวสระว่ายน้ำ", "เครื่องใช้ไฟฟ้าครบ", "สระว่ายน้ำ"]}, {"id": "MC-307", "project": "Noble BE33", "area": "พร้อมพงษ์", "price": 38000, "size": 43.72, "sizeLabel": "43.72 ตร.ม.", "beds": null, "type": null, "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "4", "floorRange": "4", "deposit": null, "lastVerified": "2026-11-22", "posted": "2026-11-21", "blurb": "ห้อง ขนาด 43.72 ตร.ม. ที่ Noble BE33 ย่านพร้อมพงษ์ ห้องมุม วิวต้นไม้ อ่างอาบน้ำ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "วิวต้นไม้", "พร้อมเข้าอยู่", "อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ"]}, {"id": "MC-308", "project": "Beatniq Sukhumvit 32", "area": "ทองหล่อ", "price": 65000, "size": 57.57, "sizeLabel": "57.57 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 3, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "20", "floorRange": "20", "deposit": null, "lastVerified": "2026-11-22", "posted": "2026-11-21", "blurb": "ห้อง 1 ห้องนอน ขนาด 57.57 ตร.ม. ที่ Beatniq Sukhumvit 32 ย่านทองหล่อ หันทิศใต้ เครื่องใช้ไฟฟ้าครบ อ่างอาบน้ำ พร้อมเข้าอยู่", "amenities": ["หันทิศใต้", "พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "อ่างอาบน้ำ", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-309", "project": "The Tree Onnut Station", "area": "อ่อนนุช", "price": 23000, "size": 39.58, "sizeLabel": "39.58 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "7", "floorRange": "7", "deposit": null, "lastVerified": "2026-11-22", "posted": "2026-11-21", "blurb": "ห้อง 2 ห้องนอน ขนาด 39.58 ตร.ม. ที่ The Tree Onnut Station ย่านอ่อนนุช วิวสระว่ายน้ำ พร้อมเข้าอยู่", "amenities": ["วิวสระว่ายน้ำ", "พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า"]}, {"id": "MC-310", "project": "Sky Walk Residences", "area": "พระโขนง", "price": 26000, "size": 54, "sizeLabel": "54 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 3, "transit": "BTS พระโขนง", "shuttle": false, "floor": "21", "floorRange": "21", "deposit": null, "lastVerified": "2026-11-22", "posted": "2026-11-21", "blurb": "ห้อง 1 ห้องนอน ขนาด 54 ตร.ม. ที่ Sky Walk Residences ย่านพระโขนง เฟอร์นิเจอร์ครบ", "amenities": ["เฟอร์นิเจอร์ครบ"]}, {"id": "MC-311", "project": "Rhythm Sukhumvit 42", "area": "เอกมัย", "price": 36000, "size": 56.5, "sizeLabel": "56.5 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 3, "transit": "BTS เอกมัย", "shuttle": false, "floor": "6", "floorRange": "6", "deposit": "2 months", "lastVerified": "2026-11-23", "posted": "2026-11-22", "blurb": "ห้อง 2 ห้องนอน ขนาด 56.5 ตร.ม. ที่ Rhythm Sukhumvit 42 ย่านเอกมัย พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่"]}, {"id": "MC-312", "project": "Aspire Onnut Station", "area": "อ่อนนุช", "price": 29000, "size": 35, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 3, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "22", "floorRange": "22", "deposit": null, "lastVerified": "2026-11-23", "posted": "2026-11-22", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Aspire Onnut Station ย่านอ่อนนุช พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space"]}, {"id": "MC-313", "project": "XT Huaikhwang", "area": "ห้วยขวาง", "price": 18000, "size": 31, "sizeLabel": "31 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 1, "transit": "MRT ห้วยขวาง", "shuttle": false, "floor": "33", "floorRange": "33", "deposit": "2 months", "lastVerified": "2026-11-23", "posted": "2026-11-22", "blurb": "ห้อง 1 ห้องนอน ขนาด 31 ตร.ม. ที่ XT Huaikhwang ย่านห้วยขวาง ห้องมุม เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ซาวน่า"]}, {"id": "MC-314", "project": "Rhythm Sukhumvit 44/1", "area": "พระโขนง", "price": 30000, "size": 45, "sizeLabel": "45 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 1, "transit": "BTS พระโขนง", "shuttle": false, "floor": null, "floorRange": null, "deposit": null, "lastVerified": "2026-11-23", "posted": "2026-11-22", "blurb": "ห้อง 1 ห้องนอน ขนาด 45 ตร.ม. ที่ Rhythm Sukhumvit 44/1 ย่านพระโขนง", "amenities": []}, {"id": "MC-315", "project": "Aspire Sukhumvit-Rama 4", "area": "พระโขนง", "price": 20000, "size": 35, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 8, "transit": "BTS พระโขนง", "shuttle": false, "floor": "30", "floorRange": "30", "deposit": null, "lastVerified": "2026-11-25", "posted": "2026-11-20", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Aspire Sukhumvit-Rama 4 ย่านพระโขนง เฟอร์นิเจอร์ครบ", "amenities": ["เฟอร์นิเจอร์ครบ"]}, {"id": "MC-316", "project": "The Niche Pride Thonglor-Petchaburi", "area": "ทองหล่อ", "price": 15000, "size": 31, "sizeLabel": "31 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 28, "transit": "MRT เพชรบุรี", "shuttle": true, "floor": "10", "floorRange": "10", "deposit": "2 months", "lastVerified": "2026-11-25", "posted": "2026-11-20", "blurb": "ห้อง 1 ห้องนอน ขนาด 31 ตร.ม. ที่ The Niche Pride Thonglor-Petchaburi ย่านทองหล่อ วิวเมือง เครื่องใช้ไฟฟ้าครบ เครื่องซักผ้า", "amenities": ["วิวเมือง", "เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-317", "project": "Noble Form Thonglor", "area": "ทองหล่อ", "price": 34000, "size": 33, "sizeLabel": "33 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "18", "floorRange": "18", "deposit": null, "lastVerified": "2026-11-25", "posted": "2026-11-20", "blurb": "ห้อง 1 ห้องนอน ขนาด 33 ตร.ม. ที่ Noble Form Thonglor ย่านทองหล่อ วิวเมือง เฟอร์นิเจอร์ครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["วิวเมือง", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ซาวน่า"]}, {"id": "MC-318", "project": "Mori Haus", "area": "อ่อนนุช", "price": 28000, "size": 47, "sizeLabel": "47 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 18, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "3", "floorRange": "3", "deposit": "2 months", "lastVerified": "2026-11-25", "posted": "2026-11-24", "blurb": "ห้อง 1 ห้องนอน ขนาด 47 ตร.ม. ที่ Mori Haus ย่านอ่อนนุช วิวสระว่ายน้ำ เครื่องใช้ไฟฟ้าครบ อ่างอาบน้ำ พร้อมเข้าอยู่", "amenities": ["วิวสระว่ายน้ำ", "พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-319", "project": "Life Asoke Hype", "area": "พระราม 9", "price": 17500, "size": 26, "sizeLabel": "26 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "MRT พระราม 9", "shuttle": false, "floor": "7", "floorRange": "7", "deposit": "2 months", "lastVerified": "2026-11-25", "posted": "2026-11-24", "blurb": "ห้อง 1 ห้องนอน ขนาด 26 ตร.ม. ที่ Life Asoke Hype ย่านพระราม 9 เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space"]}, {"id": "MC-320", "project": "Life Asoke", "area": "พระราม 9", "price": 22000, "size": 35, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "MRT เพชรบุรี", "shuttle": false, "floor": "18", "floorRange": "18", "deposit": "2 months", "lastVerified": "2026-11-25", "posted": "2026-11-24", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Life Asoke ย่านพระราม 9 วิวไม่มีตึกบัง หันทิศใต้ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["วิวไม่มีตึกบัง", "หันทิศใต้", "พร้อมเข้าอยู่", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space"]}, {"id": "MC-321", "project": "C Ekkamai", "area": "เอกมัย", "price": 38000, "size": 60, "sizeLabel": "60 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS เอกมัย", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-11-25", "posted": "2026-11-24", "blurb": "ห้อง 2 ห้องนอน ขนาด 60 ตร.ม. ที่ C Ekkamai ย่านเอกมัย เครื่องใช้ไฟฟ้าครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space"]}, {"id": "MC-322", "project": "IDEO Mobi Sukhumvit 81", "area": "อ่อนนุช", "price": 17000, "size": 30, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "7", "floorRange": "7", "deposit": "2 months", "lastVerified": "2026-11-25", "posted": "2026-11-24", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ IDEO Mobi Sukhumvit 81 ย่านอ่อนนุช วิวไม่มีตึกบัง เฟอร์นิเจอร์ครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["วิวไม่มีตึกบัง", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ที่จอดรถ"]}, {"id": "MC-323", "project": "The Base Park West", "area": "อ่อนนุช", "price": 15500, "size": 30, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 13, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "25", "floorRange": "25", "deposit": "2 months", "lastVerified": "2026-11-25", "posted": "2026-11-24", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ The Base Park West ย่านอ่อนนุช เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ"]}, {"id": "MC-324", "project": "Eight Thonglor Residence", "area": "ทองหล่อ", "price": 30000, "size": 45, "sizeLabel": "45 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 13, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": null, "floorRange": null, "deposit": null, "lastVerified": "2026-11-25", "posted": "2026-11-24", "blurb": "ห้อง 1 ห้องนอน ขนาด 45 ตร.ม. ที่ Eight Thonglor Residence ย่านทองหล่อ เฟอร์นิเจอร์ครบ เฟอร์นิเจอร์บิลต์อิน พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เฟอร์นิเจอร์บิลต์อิน", "อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ซาวน่า", "ที่จอดรถ"]}, {"id": "MC-325", "project": "The Privacy Rama 9", "area": "พระราม 9", "price": 12500, "size": 23.5, "sizeLabel": "23.5 ตร.ม.", "beds": "สตูดิโอ", "type": "สตูดิโอ", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "17", "floorRange": "17", "deposit": null, "lastVerified": "2026-11-25", "posted": "2026-11-24", "blurb": "ห้อง สตูดิโอ ขนาด 23.5 ตร.ม. ที่ The Privacy Rama 9 ย่านพระราม 9 เฟอร์นิเจอร์ครบ เครื่องซักผ้า", "amenities": ["เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า"]}, {"id": "MC-327", "project": "Kawa Haus", "area": "อ่อนนุช", "price": 20000, "size": 33, "sizeLabel": "33 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 18, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "6", "floorRange": "6", "deposit": "2 months", "lastVerified": "2026-11-25", "posted": "2026-11-24", "blurb": "ห้อง 1 ห้องนอน ขนาด 33 ตร.ม. ที่ Kawa Haus ย่านอ่อนนุช เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ"]}, {"id": "MC-328", "project": "The Seed Mingle Suanplu Soi 8", "area": "สามย่าน-สีลม", "price": 20000, "size": 42, "sizeLabel": "42 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 11, "transit": "MRT ลุมพินี", "shuttle": true, "floor": "21", "floorRange": "21", "deposit": "2 months", "lastVerified": "2026-11-25", "posted": "2026-11-24", "blurb": "ห้อง 1 ห้องนอน ขนาด 42 ตร.ม. ที่ The Seed Mingle Suanplu Soi 8 ย่านสามย่าน-สีลม เฟอร์นิเจอร์ครบ อ่างอาบน้ำ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า"]}, {"id": "MC-329", "project": "Liv@49", "area": "ทองหล่อ", "price": 50000, "size": 81, "sizeLabel": "81 ตร.ม.", "beds": "ดูเพล็กซ์", "type": "ดูเพล็กซ์", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "7–8", "floorRange": "7-8", "deposit": "2 months", "lastVerified": "2026-11-25", "posted": "2026-11-24", "blurb": "ห้อง ดูเพล็กซ์ ขนาด 81 ตร.ม. ที่ Liv@49 ย่านทองหล่อ ห้องดูเพล็กซ์ เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["ห้องดูเพล็กซ์", "พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ"]}, {"id": "MC-332", "project": "DLV Thonglor 20", "area": "ทองหล่อ", "price": 44000, "size": 83, "sizeLabel": "83 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "3", "floorRange": "3", "deposit": null, "lastVerified": "2026-11-25", "posted": "2026-11-24", "blurb": "ห้อง 2 ห้องนอน ขนาด 83 ตร.ม. ที่ DLV Thonglor 20 ย่านทองหล่อ เครื่องซักผ้า", "amenities": ["เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า"]}, {"id": "MC-333", "project": "Nusasiri Ekkamai", "area": "เอกมัย", "price": 25000, "size": 38, "sizeLabel": "38 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 1, "transit": "BTS เอกมัย", "shuttle": false, "floor": "21", "floorRange": "21", "deposit": null, "lastVerified": "2026-11-25", "posted": "2026-11-24", "blurb": "ห้อง 1 ห้องนอน ขนาด 38 ตร.ม. ที่ Nusasiri Ekkamai ย่านเอกมัย หันทิศเหนือ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["หันทิศเหนือ", "พร้อมเข้าอยู่", "เครื่องซักผ้า", "ฟิตเนส"]}, {"id": "MC-334", "project": "XT Ekkamai", "area": "เอกมัย", "price": 22000, "size": 31, "sizeLabel": "31 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 23, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "30", "floorRange": "30", "deposit": "2 months", "lastVerified": "2026-11-25", "posted": "2026-11-24", "blurb": "ห้อง 1 ห้องนอน ขนาด 31 ตร.ม. ที่ XT Ekkamai ย่านเอกมัย วิวไม่มีตึกบัง เครื่องซักผ้า", "amenities": ["วิวไม่มีตึกบัง", "เครื่องซักผ้า"]}, {"id": "MC-335", "project": "Life Sukhumvit 62", "area": "อ่อนนุช", "price": 35000, "size": 68, "sizeLabel": "68 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS บางจาก", "shuttle": false, "floor": "21", "floorRange": "21", "deposit": "2 months", "lastVerified": "2026-11-25", "posted": "2026-11-24", "blurb": "ห้อง 2 ห้องนอน ขนาด 68 ตร.ม. ที่ Life Sukhumvit 62 ย่านอ่อนนุช เครื่องซักผ้า", "amenities": ["เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-336", "project": "Oka Haus", "area": "ทองหล่อ", "price": 20000, "size": 34.75, "sizeLabel": "34.75 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 15, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "21", "floorRange": "21", "deposit": "2 months", "lastVerified": "2026-11-25", "posted": "2026-11-24", "blurb": "ห้อง 1 ห้องนอน ขนาด 34.75 ตร.ม. ที่ Oka Haus ย่านทองหล่อ หันทิศตะวันออก เฟอร์นิเจอร์ครบ อ่างอาบน้ำ พร้อมเข้าอยู่", "amenities": ["หันทิศตะวันออก", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space"]}, {"id": "MC-337", "project": "The Base Petchburi-Thonglor", "area": "ทองหล่อ", "price": 18000, "size": 33.24, "sizeLabel": "33.24 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": true, "floor": "24", "floorRange": "24", "deposit": null, "lastVerified": "2026-11-26", "posted": "2026-11-24", "blurb": "ห้อง 1 ห้องนอน ขนาด 33.24 ตร.ม. ที่ The Base Petchburi-Thonglor ย่านทองหล่อ เครื่องใช้ไฟฟ้าครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-338", "project": "Noble State 39", "area": "พร้อมพงษ์", "price": 40000, "size": 42, "sizeLabel": "42 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": null, "floorRange": null, "deposit": null, "lastVerified": "2026-11-26", "posted": "2026-11-25", "blurb": "ห้อง 1 ห้องนอน ขนาด 42 ตร.ม. ที่ Noble State 39 ย่านพร้อมพงษ์", "amenities": []}, {"id": "MC-339", "project": "The Excel Hideaway Sukhumvit 50", "area": "อ่อนนุช", "price": 22000, "size": 48, "sizeLabel": "48 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 14, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "4", "floorRange": "4", "deposit": null, "lastVerified": "2026-11-26", "posted": "2026-11-25", "blurb": "ห้อง 2 ห้องนอน ขนาด 48 ตร.ม. ที่ The Excel Hideaway Sukhumvit 50 ย่านอ่อนนุช ห้องมุม วิวสระว่ายน้ำ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "วิวสระว่ายน้ำ", "พร้อมเข้าอยู่", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ที่จอดรถ"]}, {"id": "MC-340", "project": "Noble Refine Sukhumvit 26", "area": "พร้อมพงษ์", "price": 38000, "size": 55, "sizeLabel": "55 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 8, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "10", "floorRange": "10", "deposit": null, "lastVerified": "2026-11-26", "posted": "2026-11-25", "blurb": "ห้อง 1 ห้องนอน ขนาด 55 ตร.ม. ที่ Noble Refine Sukhumvit 26 ย่านพร้อมพงษ์ ห้องมุม", "amenities": ["ห้องมุม", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-341", "project": "The Base Park East", "area": "อ่อนนุช", "price": 16000, "size": 31.5, "sizeLabel": "31.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 15, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "22", "floorRange": "22", "deposit": null, "lastVerified": "2026-11-26", "posted": "2026-11-25", "blurb": "ห้อง 1 ห้องนอน ขนาด 31.5 ตร.ม. ที่ The Base Park East ย่านอ่อนนุช เครื่องใช้ไฟฟ้าครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า"]}, {"id": "MC-342", "project": "Aspire Sukhumvit 48", "area": "พระโขนง", "price": 16000, "size": 32, "sizeLabel": "32 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 8, "transit": "BTS พระโขนง", "shuttle": false, "floor": "12A", "floorRange": "12A", "deposit": null, "lastVerified": "2026-12-03", "posted": "2026-11-25", "blurb": "ห้อง 1 ห้องนอน ขนาด 32 ตร.ม. ที่ Aspire Sukhumvit 48 ย่านพระโขนง หันทิศตะวันออก", "amenities": ["หันทิศตะวันออก", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-343", "project": "Aspire Sukhumvit-Rama 4", "area": "พระโขนง", "price": 14000, "size": 26, "sizeLabel": "26 ตร.ม.", "beds": "สตูดิโอ", "type": "สตูดิโอ", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 10, "transit": "BTS พระโขนง", "shuttle": true, "floor": "15", "floorRange": "15", "deposit": "2 months", "lastVerified": "2026-12-29", "posted": "2026-11-17", "blurb": "ห้อง สตูดิโอ ขนาด 26 ตร.ม. ที่ Aspire Sukhumvit-Rama 4 ย่านพระโขนง วิวสระว่ายน้ำ เฟอร์นิเจอร์ครบ", "amenities": ["วิวสระว่ายน้ำ", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space"]}, {"id": "MC-344", "project": "Aspire Onnut Station", "area": "อ่อนนุช", "price": 23000, "size": 30.5, "sizeLabel": "30.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "6", "floorRange": "6", "deposit": "2 months", "lastVerified": "2026-12-29", "posted": "2026-11-18", "blurb": "ห้อง 1 ห้องนอน ขนาด 30.5 ตร.ม. ที่ Aspire Onnut Station ย่านอ่อนนุช เครื่องซักผ้า", "amenities": ["เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ที่จอดรถ"]}, {"id": "MC-345", "project": "Supalai Oriental Sukhumvit 39", "area": "พร้อมพงษ์", "price": 60000, "size": 85, "sizeLabel": "85 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": true, "floor": "12", "floorRange": "12", "deposit": null, "lastVerified": "2026-12-29", "posted": "2026-11-19", "blurb": "ห้อง 2 ห้องนอน ขนาด 85 ตร.ม. ที่ Supalai Oriental Sukhumvit 39 ย่านพร้อมพงษ์ เฟอร์นิเจอร์ครบ อ่างอาบน้ำ", "amenities": ["เฟอร์นิเจอร์ครบ", "อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ที่จอดรถ"]}, {"id": "MC-346", "project": "Supalai Oriental Sukhumvit 39", "area": "พร้อมพงษ์", "price": 33000, "size": 77.12, "sizeLabel": "77.12 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": null, "shuttle": false, "floor": "3", "floorRange": "3", "deposit": null, "lastVerified": "2026-12-29", "posted": "2026-11-06", "blurb": "ห้อง 2 ห้องนอน ขนาด 77.12 ตร.ม. ที่ Supalai Oriental Sukhumvit 39 ย่านพร้อมพงษ์", "amenities": []}, {"id": "MC-347", "project": "VTARA 36", "area": "ทองหล่อ", "price": 28000, "size": 46, "sizeLabel": "46 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 11, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "8", "floorRange": "8", "deposit": "2 months", "lastVerified": "2026-12-29", "posted": "2026-11-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 46 ตร.ม. ที่ VTARA 36 ย่านทองหล่อ วิวเมือง เครื่องซักผ้า", "amenities": ["วิวเมือง", "พร้อมเข้าอยู่", "เครื่องซักผ้า"]}, {"id": "MC-348", "project": "The Line Sukhumvit 101", "area": "บางนา", "price": 50000, "size": 63, "sizeLabel": "63 ตร.ม.", "beds": "2 ห้องนอน (ดูเพล็กซ์)", "type": "2 ห้องนอน (ดูเพล็กซ์)", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ปุณณวิถี", "shuttle": false, "floor": "36", "floorRange": "36", "deposit": null, "lastVerified": "2026-12-29", "posted": "2026-11-24", "blurb": "ห้อง 2 ห้องนอน (ดูเพล็กซ์) ขนาด 63 ตร.ม. ที่ The Line Sukhumvit 101 ย่านบางนา ห้องมุม ห้องดูเพล็กซ์ วิวเมือง เครื่องใช้ไฟฟ้าครบ เครื่องซักผ้า", "amenities": ["ห้องมุม", "ห้องดูเพล็กซ์", "วิวเมือง", "เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า"]}, {"id": "MC-349", "project": "Kawa Haus", "area": "อ่อนนุช", "price": 23000, "size": 37.25, "sizeLabel": "37.25 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "RESERVED", "statusLabel": "จองแล้ว", "walk": 18, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "3", "floorRange": "3", "deposit": null, "lastVerified": "2026-12-11", "posted": "2026-11-23", "blurb": "ห้อง 1 ห้องนอน ขนาด 37.25 ตร.ม. ที่ Kawa Haus ย่านอ่อนนุช วิวสระว่ายน้ำ วิวสวน หันทิศเหนือ จองแล้ว", "amenities": ["วิวสระว่ายน้ำ", "วิวสวน", "หันทิศเหนือ"]}, {"id": "MC-350", "project": "Noble Form Thonglor", "area": "ทองหล่อ", "price": 35000, "size": 32.6, "sizeLabel": "32.6 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "11", "floorRange": "11", "deposit": null, "lastVerified": "2026-11-28", "posted": "2026-11-27", "blurb": "ห้อง 1 ห้องนอน ขนาด 32.6 ตร.ม. ที่ Noble Form Thonglor ย่านทองหล่อ วิวเมือง หันทิศตะวันตก", "amenities": ["วิวเมือง", "หันทิศตะวันตก"]}, {"id": "MC-351", "project": "Kawa Haus", "area": "อ่อนนุช", "price": 25000, "size": 37, "sizeLabel": "37 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 18, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "6", "floorRange": "6", "deposit": null, "lastVerified": "2026-11-28", "posted": "2026-11-27", "blurb": "ห้อง 1 ห้องนอน ขนาด 37 ตร.ม. ที่ Kawa Haus ย่านอ่อนนุช หันทิศเหนือ", "amenities": ["หันทิศเหนือ"]}, {"id": "MC-352", "project": "Life Asoke", "area": "พระราม 9", "price": 17000, "size": 28, "sizeLabel": "28 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "MRT พระราม 9", "shuttle": false, "floor": "33", "floorRange": "33", "deposit": null, "lastVerified": "2026-11-28", "posted": "2026-11-27", "blurb": "ห้อง 1 ห้องนอน ขนาด 28 ตร.ม. ที่ Life Asoke ย่านพระราม 9", "amenities": []}, {"id": "MC-353", "project": "Whizdom Inspire Sukhumvit", "area": "บางนา", "price": 20000, "size": 34, "sizeLabel": "34 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 8, "transit": "BTS ปุณณวิถี", "shuttle": false, "floor": null, "floorRange": null, "deposit": null, "lastVerified": "2026-11-28", "posted": "2026-11-27", "blurb": "ห้อง 1 ห้องนอน ขนาด 34 ตร.ม. ที่ Whizdom Inspire Sukhumvit ย่านบางนา", "amenities": []}, {"id": "MC-354", "project": "28 Chidlom", "area": "ชิดลม", "price": 80000, "size": 74, "sizeLabel": "74 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "BTS ชิดลม", "shuttle": false, "floor": "12A", "floorRange": "12A", "deposit": null, "lastVerified": "2026-11-28", "posted": "2026-11-27", "blurb": "ห้อง 2 ห้องนอน ขนาด 74 ตร.ม. ที่ 28 Chidlom ย่านชิดลม", "amenities": []}, {"id": "MC-355", "project": "Supalai Oriental Sukhumvit 39", "area": "พร้อมพงษ์", "price": 34000, "size": 47, "sizeLabel": "47 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "MRT เพชรบุรี", "shuttle": false, "floor": "16", "floorRange": "16", "deposit": null, "lastVerified": "2026-11-28", "posted": "2026-11-27", "blurb": "ห้อง 1 ห้องนอน ขนาด 47 ตร.ม. ที่ Supalai Oriental Sukhumvit 39 ย่านพร้อมพงษ์ วิวเมือง", "amenities": ["วิวเมือง"]}, {"id": "MC-356", "project": "Oka Haus", "area": "ทองหล่อ", "price": 19000, "size": 35.05, "sizeLabel": "35.05 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 15, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "37", "floorRange": "37", "deposit": null, "lastVerified": "2026-11-28", "posted": "2026-11-27", "blurb": "ห้อง 1 ห้องนอน ขนาด 35.05 ตร.ม. ที่ Oka Haus ย่านทองหล่อ หันทิศตะวันออก", "amenities": ["หันทิศตะวันออก"]}, {"id": "MC-357", "project": "The Base Sukhumvit 77", "area": "อ่อนนุช", "price": 14000, "size": 30, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "16", "floorRange": "16", "deposit": null, "lastVerified": "2026-11-28", "posted": "2026-11-27", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ The Base Sukhumvit 77 ย่านอ่อนนุช", "amenities": []}, {"id": "MC-358", "project": "Edge Sukhumvit 23", "area": "อโศก", "price": 25000, "size": 34, "sizeLabel": "34 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS อโศก", "shuttle": false, "floor": null, "floorRange": null, "deposit": null, "lastVerified": "2026-12-03", "posted": "2026-11-28", "blurb": "ห้อง 1 ห้องนอน ขนาด 34 ตร.ม. ที่ Edge Sukhumvit 23 ย่านอโศก", "amenities": []}, {"id": "MC-360", "project": "Rhythm Sukhumvit 42", "area": "เอกมัย", "price": 50000, "size": 56, "sizeLabel": "56 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS เอกมัย", "shuttle": false, "floor": "25", "floorRange": "25", "deposit": null, "lastVerified": "2026-11-28", "posted": "2026-11-28", "blurb": "ห้อง 2 ห้องนอน ขนาด 56 ตร.ม. ที่ Rhythm Sukhumvit 42 ย่านเอกมัย", "amenities": []}, {"id": "MC-361", "project": "Ideo Q36 Thonglor", "area": "ทองหล่อ", "price": 40000, "size": 45, "sizeLabel": "45 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "20", "floorRange": "20", "deposit": null, "lastVerified": "2026-11-28", "posted": "2026-11-28", "blurb": "ห้อง 1 ห้องนอน ขนาด 45 ตร.ม. ที่ Ideo Q36 Thonglor ย่านทองหล่อ", "amenities": []}, {"id": "MC-362", "project": "Wyne By Sansiri", "area": "พระโขนง", "price": 16000, "size": 30, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS พระโขนง", "shuttle": false, "floor": "17", "floorRange": "17", "deposit": null, "lastVerified": "2026-11-28", "posted": "2026-11-28", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ Wyne By Sansiri ย่านพระโขนง", "amenities": []}, {"id": "MC-363", "project": "Rhythm Asoke", "area": "พระราม 9", "price": 14000, "size": 35, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "RESERVED", "statusLabel": "จองแล้ว", "walk": 4, "transit": "MRT พระราม 9", "shuttle": false, "floor": "11", "floorRange": "11", "deposit": null, "lastVerified": "2026-11-28", "posted": "2026-10-25", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Rhythm Asoke ย่านพระราม 9 วิวเมือง จองแล้ว", "amenities": ["วิวเมือง"]}, {"id": "MC-364", "project": "Kawa Haus", "area": "อ่อนนุช", "price": 23000, "size": 35, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "RESERVED", "statusLabel": "จองแล้ว", "walk": 14, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "6", "floorRange": "6", "deposit": null, "lastVerified": "2026-11-28", "posted": "2026-09-09", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Kawa Haus ย่านอ่อนนุช จองแล้ว", "amenities": []}, {"id": "MC-365", "project": "XT Ekkamai", "area": "เอกมัย", "price": 19500, "size": 30.3, "sizeLabel": "30.3 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "RESERVED", "statusLabel": "จองแล้ว", "walk": null, "transit": "BTS เอกมัย", "shuttle": false, "floor": "11", "floorRange": "11", "deposit": null, "lastVerified": "2026-11-28", "posted": "2026-09-09", "blurb": "ห้อง 1 ห้องนอน ขนาด 30.3 ตร.ม. ที่ XT Ekkamai ย่านเอกมัย วิวสระ จองแล้ว", "amenities": ["วิวสระ"]}, {"id": "MC-366", "project": "Mori Haus", "area": "อ่อนนุช", "price": 25000, "size": 46, "sizeLabel": "46 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "RESERVED", "statusLabel": "จองแล้ว", "walk": 18, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "6", "floorRange": "6", "deposit": null, "lastVerified": "2026-11-28", "posted": "2026-09-09", "blurb": "ห้อง 1 ห้องนอน ขนาด 46 ตร.ม. ที่ Mori Haus ย่านอ่อนนุช จองแล้ว", "amenities": []}, {"id": "MC-367", "project": "Noble Form Thonglor", "area": "ทองหล่อ", "price": 34000, "size": 34, "sizeLabel": "34 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "37", "floorRange": "37", "deposit": null, "lastVerified": "2026-12-03", "posted": "2026-11-28", "blurb": "ห้อง 1 ห้องนอน ขนาด 34 ตร.ม. ที่ Noble Form Thonglor ย่านทองหล่อ", "amenities": []}, {"id": "MC-368", "project": "Rhythm Sukhumvit 42", "area": "เอกมัย", "price": 45000, "size": 57, "sizeLabel": "57 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS เอกมัย", "shuttle": false, "floor": "12", "floorRange": "12", "deposit": null, "lastVerified": "2026-11-29", "posted": "2026-11-28", "blurb": "ห้อง 2 ห้องนอน ขนาด 57 ตร.ม. ที่ Rhythm Sukhumvit 42 ย่านเอกมัย", "amenities": []}, {"id": "MC-369", "project": "Noble Around Ari", "area": "อารีย์", "price": 33000, "size": 35, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS อารีย์", "shuttle": false, "floor": "11", "floorRange": "11", "deposit": null, "lastVerified": "2026-12-03", "posted": "2026-11-28", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Noble Around Ari ย่านอารีย์", "amenities": []}, {"id": "MC-370", "project": "Hive Sukhumvit 65", "area": "เอกมัย", "price": 16500, "size": 40.44, "sizeLabel": "40.44 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS เอกมัย", "shuttle": false, "floor": "2", "floorRange": "2", "deposit": null, "lastVerified": "2026-11-30", "posted": "2026-11-29", "blurb": "ห้อง 1 ห้องนอน ขนาด 40.44 ตร.ม. ที่ Hive Sukhumvit 65 ย่านเอกมัย", "amenities": []}, {"id": "MC-371", "project": "Whizdom Connect Sukhumvit", "area": "บางนา", "price": 17000, "size": 30, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 8, "transit": "BTS ปุณณวิถี", "shuttle": false, "floor": "35", "floorRange": "35", "deposit": null, "lastVerified": "2026-12-03", "posted": "2026-11-29", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ Whizdom Connect Sukhumvit ย่านบางนา", "amenities": []}, {"id": "MC-372", "project": "IDEO Mobi Sukhumvit 81", "area": "อ่อนนุช", "price": 14000, "size": 22, "sizeLabel": "22 ตร.ม.", "beds": "สตูดิโอ", "type": "สตูดิโอ", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "7", "floorRange": "7", "deposit": null, "lastVerified": "2026-11-30", "posted": "2026-11-29", "blurb": "ห้อง สตูดิโอ ขนาด 22 ตร.ม. ที่ IDEO Mobi Sukhumvit 81 ย่านอ่อนนุช", "amenities": []}, {"id": "MC-374", "project": "VIA 61", "area": "เอกมัย", "price": 65000, "size": 52.5, "sizeLabel": "52.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 7, "transit": "BTS เอกมัย", "shuttle": false, "floor": "2", "floorRange": "2", "deposit": null, "lastVerified": "2026-12-03", "posted": "2026-11-30", "blurb": "ห้อง 1 ห้องนอน ขนาด 52.5 ตร.ม. ที่ VIA 61 ย่านเอกมัย", "amenities": []}, {"id": "MC-376", "project": "The President Sukhumvit 81", "area": "อ่อนนุช", "price": 18000, "size": 35, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "8", "floorRange": "8", "deposit": null, "lastVerified": "2026-12-01", "posted": "2026-11-30", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ The President Sukhumvit 81 ย่านอ่อนนุช", "amenities": []}, {"id": "MC-377", "project": "The Niche Pride Thonglor-Petchaburi", "area": "ทองหล่อ", "price": 14500, "size": 35, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 28, "transit": "MRT เพชรบุรี", "shuttle": false, "floor": "6", "floorRange": "6", "deposit": null, "lastVerified": "2026-12-02", "posted": "2026-12-01", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ The Niche Pride Thonglor-Petchaburi ย่านทองหล่อ", "amenities": []}, {"id": "MC-378", "project": "XT Ekkamai", "area": "เอกมัย", "price": 39000, "size": 57.0, "sizeLabel": "57 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS เอกมัย", "shuttle": false, "floor": "11", "floorRange": "11", "deposit": null, "lastVerified": "2026-12-03", "posted": "2026-12-02", "blurb": "ห้อง 2 ห้องนอน ขนาด 57 ตร.ม. ที่ XT Ekkamai ย่านเอกมัย", "amenities": []}, {"id": "MC-379", "project": "Kawa Haus", "area": "อ่อนนุช", "price": 22000, "size": 37.0, "sizeLabel": "37 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "RESERVED", "statusLabel": "จองแล้ว", "walk": 18, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "3", "floorRange": "3", "deposit": null, "lastVerified": "2026-12-16", "posted": "2026-12-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 37 ตร.ม. ที่ Kawa Haus ย่านอ่อนนุช จองแล้ว", "amenities": []}, {"id": "MC-380", "project": "59 Heritage", "area": "ทองหล่อ", "price": 18000, "size": 36.0, "sizeLabel": "36 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "15", "floorRange": "15", "deposit": null, "lastVerified": "2026-12-03", "posted": "2026-12-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 36 ตร.ม. ที่ 59 Heritage ย่านทองหล่อ", "amenities": []}, {"id": "MC-381", "project": "Kawa Haus", "area": "อ่อนนุช", "price": 20000, "size": 37.0, "sizeLabel": "37 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 18, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "3", "floorRange": "3", "deposit": null, "lastVerified": "2026-12-03", "posted": "2026-12-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 37 ตร.ม. ที่ Kawa Haus ย่านอ่อนนุช", "amenities": []}, {"id": "MC-382", "project": "The Reserve Sukhumvit 61", "area": "เอกมัย", "price": 110000, "size": 125.0, "sizeLabel": "125 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 15, "transit": "BTS เอกมัย", "shuttle": false, "floor": "7", "floorRange": "7", "deposit": "2 months", "lastVerified": "2026-12-03", "posted": "2026-12-03", "blurb": "ห้อง 2 ห้องนอน ขนาด 125 ตร.ม. ที่ The Reserve Sukhumvit 61 ย่านเอกมัย", "amenities": ["สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า", "ที่จอดรถ"]}, {"id": "MC-383", "project": "Aspire Sukhumvit 48", "area": "พระโขนง", "price": 15000, "size": 38.33, "sizeLabel": "38.33 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 8, "transit": "BTS พระโขนง", "shuttle": false, "floor": "21", "floorRange": "21", "deposit": "2 months", "lastVerified": "2026-12-07", "posted": "2026-12-03", "blurb": "ห้อง 1 ห้องนอน ขนาด 38.33 ตร.ม. ที่ Aspire Sukhumvit 48 ย่านพระโขนง เฟอร์นิเจอร์ครบ", "amenities": ["เฟอร์นิเจอร์ครบ"]}, {"id": "MC-386", "project": "Beatniq Sukhumvit 32", "area": "ทองหล่อ", "price": 61000, "size": 57.0, "sizeLabel": "57 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "22", "floorRange": "22", "deposit": "2 months", "lastVerified": "2026-12-03", "posted": "2026-12-03", "blurb": "ห้อง 1 ห้องนอน ขนาด 57 ตร.ม. ที่ Beatniq Sukhumvit 32 ย่านทองหล่อ เฟอร์นิเจอร์ครบ", "amenities": ["เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-387", "project": "IDEO Rama 9-Asoke", "area": "พระราม 9", "price": 23000, "size": 36.0, "sizeLabel": "36 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "MRT พระราม 9", "shuttle": false, "floor": "24", "floorRange": "24", "deposit": "2 months", "lastVerified": "2026-12-03", "posted": "2026-12-03", "blurb": "ห้อง 1 ห้องนอน ขนาด 36 ตร.ม. ที่ IDEO Rama 9-Asoke ย่านพระราม 9 เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-388", "project": "Rhythm Ekkamai Estate", "area": "เอกมัย", "price": 129000, "size": 110.0, "sizeLabel": "110 ตร.ม.", "beds": "2 ห้องนอน (ดูเพล็กซ์)", "type": "2 ห้องนอน (ดูเพล็กซ์)", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS เอกมัย", "shuttle": false, "floor": "29", "floorRange": "29", "deposit": null, "lastVerified": "2026-12-03", "posted": "2026-12-03", "blurb": "ห้อง 2 ห้องนอน (ดูเพล็กซ์) ขนาด 110 ตร.ม. ที่ Rhythm Ekkamai Estate ย่านเอกมัย ห้องมุม ห้องดูเพล็กซ์ วิวไม่มีตึกบัง เฟอร์นิเจอร์ครบ", "amenities": ["ห้องมุม", "ห้องดูเพล็กซ์", "วิวไม่มีตึกบัง", "วิวเมือง", "หันทิศเหนือ", "เฟอร์นิเจอร์ครบ", "ฟิตเนส", "ซาวน่า"]}, {"id": "MC-389", "project": "Rhythm Sukhumvit 42", "area": "เอกมัย", "price": 40000, "size": 48.0, "sizeLabel": "48 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS เอกมัย", "shuttle": false, "floor": "12", "floorRange": "12", "deposit": "2 months", "lastVerified": "2026-12-04", "posted": "2026-12-03", "blurb": "ห้อง 1 ห้องนอน ขนาด 48 ตร.ม. ที่ Rhythm Sukhumvit 42 ย่านเอกมัย ห้องมุม", "amenities": ["ห้องมุม"]}, {"id": "MC-390", "project": "The Line Sukhumvit 101", "area": "บางนา", "price": 17000, "size": 28.0, "sizeLabel": "28 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS ปุณณวิถี", "shuttle": false, "floor": "6", "floorRange": "6", "deposit": "2 months", "lastVerified": "2026-12-04", "posted": "2026-12-03", "blurb": "ห้อง 1 ห้องนอน ขนาด 28 ตร.ม. ที่ The Line Sukhumvit 101 ย่านบางนา เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-391", "project": "The Icon III Thonglor", "area": "ทองหล่อ", "price": 37500, "size": 90.0, "sizeLabel": "90 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "18", "floorRange": "18", "deposit": "2 months", "lastVerified": "2026-12-05", "posted": "2026-12-04", "blurb": "ห้อง 1 ห้องนอน ขนาด 90 ตร.ม. ที่ The Icon III Thonglor ย่านทองหล่อ ห้องมุม เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ"]}, {"id": "MC-392", "project": "The Tree Sukhumvit 64", "area": "บางนา", "price": 15000, "size": 38.5, "sizeLabel": "38.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "BTS ปุณณวิถี", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-12-05", "posted": "2026-12-04", "blurb": "ห้อง 1 ห้องนอน ขนาด 38.5 ตร.ม. ที่ The Tree Sukhumvit 64 ย่านบางนา เฟอร์นิเจอร์ครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า"]}, {"id": "MC-394", "project": "Noble State 39", "area": "พร้อมพงษ์", "price": 27000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "35", "floorRange": "35", "deposit": "2 months", "lastVerified": "2026-12-07", "posted": "2026-12-06", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ Noble State 39 ย่านพร้อมพงษ์ เฟอร์นิเจอร์ครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า"]}, {"id": "MC-395", "project": "One9Five Asoke-Rama 9", "area": "พระราม 9", "price": 23000, "size": 27.0, "sizeLabel": "27 ตร.ม.", "beds": "สตูดิโอ", "type": "สตูดิโอ", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "MRT พระราม 9", "shuttle": false, "floor": "33", "floorRange": "33", "deposit": "2 months", "lastVerified": "2026-12-07", "posted": "2026-12-06", "blurb": "ห้อง สตูดิโอ ขนาด 27 ตร.ม. ที่ One9Five Asoke-Rama 9 ย่านพระราม 9 ห้องมุม เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ"]}, {"id": "MC-397", "project": "Blocs 77", "area": "อ่อนนุช", "price": 20000, "size": 40.0, "sizeLabel": "40 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 9, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-12-08", "posted": "2026-12-07", "blurb": "ห้อง 1 ห้องนอน ขนาด 40 ตร.ม. ที่ Blocs 77 ย่านอ่อนนุช เครื่องใช้ไฟฟ้าครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-398", "project": "The XXXIX Sukhumvit 39", "area": "พร้อมพงษ์", "price": 52000, "size": 51.0, "sizeLabel": "51 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "18", "floorRange": "18", "deposit": "2 months", "lastVerified": "2026-12-10", "posted": "2026-12-09", "blurb": "ห้อง 1 ห้องนอน ขนาด 51 ตร.ม. ที่ The XXXIX Sukhumvit 39 ย่านพร้อมพงษ์ หันทิศใต้ เฟอร์นิเจอร์ครบ อ่างอาบน้ำ พร้อมเข้าอยู่", "amenities": ["หันทิศใต้", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-399", "project": "Supalai Premier @ Asoke", "area": "พระราม 9", "price": 26000, "size": 50.5, "sizeLabel": "50.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "MRT เพชรบุรี", "shuttle": false, "floor": "31", "floorRange": "31", "deposit": "2 months", "lastVerified": "2026-12-10", "posted": "2026-12-09", "blurb": "ห้อง 1 ห้องนอน ขนาด 50.5 ตร.ม. ที่ Supalai Premier @ Asoke ย่านพระราม 9 เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-403", "project": "Kawa Haus", "area": "อ่อนนุช", "price": 55000, "size": 56.85, "sizeLabel": "56.85 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "RESERVED", "statusLabel": "จองแล้ว", "walk": 18, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "5", "floorRange": "5", "deposit": "2 months", "lastVerified": "2026-12-24", "posted": "2026-12-11", "blurb": "ห้อง 2 ห้องนอน ขนาด 56.85 ตร.ม. ที่ Kawa Haus ย่านอ่อนนุช ห้องมุม อ่างอาบน้ำ เครื่องซักผ้า จองแล้ว", "amenities": ["ห้องมุม", "พร้อมเข้าอยู่", "อ่างอาบน้ำ", "เครื่องซักผ้า"]}, {"id": "MC-404", "project": "The Fine Bangkok Thonglor-Ekamai", "area": "เอกมัย", "price": 70000, "size": 79.0, "sizeLabel": "79 ตร.ม.", "beds": "3 ห้องนอน", "type": "3 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS เอกมัย", "shuttle": true, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-12-11", "posted": "2026-12-11", "blurb": "ห้อง 3 ห้องนอน ขนาด 79 ตร.ม. ที่ The Fine Bangkok Thonglor-Ekamai ย่านเอกมัย เฟอร์นิเจอร์ครบ เครื่องใช้ไฟฟ้าครบ", "amenities": ["เฟอร์นิเจอร์ครบ", "เครื่องใช้ไฟฟ้าครบ", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ซาวน่า"]}, {"id": "MC-406", "project": "Taka Haus", "area": "เอกมัย", "price": 23000, "size": 34.75, "sizeLabel": "34.75 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS เอกมัย", "shuttle": true, "floor": "4", "floorRange": "4", "deposit": "2 months", "lastVerified": "2026-12-13", "posted": "2026-12-12", "blurb": "ห้อง 1 ห้องนอน ขนาด 34.75 ตร.ม. ที่ Taka Haus ย่านเอกมัย", "amenities": []}, {"id": "MC-407", "project": "The Alcove Thonglor 10", "area": "เอกมัย", "price": 35000, "size": 70.0, "sizeLabel": "70 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 16, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "12", "floorRange": "12", "deposit": "2 months", "lastVerified": "2026-12-13", "posted": "2026-12-12", "blurb": "ห้อง 2 ห้องนอน ขนาด 70 ตร.ม. ที่ The Alcove Thonglor 10 ย่านเอกมัย พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "ที่จอดรถ"]}, {"id": "MC-408", "project": "15 Sukhumvit Residences", "area": "อโศก", "price": 32000, "size": 54.0, "sizeLabel": "54 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "BTS นานา", "shuttle": false, "floor": "14", "floorRange": "14", "deposit": "2 months", "lastVerified": "2026-12-14", "posted": "2026-12-13", "blurb": "ห้อง 1 ห้องนอน ขนาด 54 ตร.ม. ที่ 15 Sukhumvit Residences ย่านอโศก เฟอร์นิเจอร์ครบ อ่างอาบน้ำ", "amenities": ["เฟอร์นิเจอร์ครบ", "อ่างอาบน้ำ", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-409", "project": "Q House Sukhumvit 79", "area": "อ่อนนุช", "price": 28000, "size": 45.0, "sizeLabel": "45 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "12", "floorRange": "12", "deposit": "2 months", "lastVerified": "2026-12-14", "posted": "2026-12-13", "blurb": "ห้อง 2 ห้องนอน ขนาด 45 ตร.ม. ที่ Q House Sukhumvit 79 ย่านอ่อนนุช วิวสระว่ายน้ำ เฟอร์นิเจอร์ครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["วิวสระว่ายน้ำ", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ที่จอดรถ"]}, {"id": "MC-410", "project": "Q House Sukhumvit 79", "area": "อ่อนนุช", "price": 38000, "size": 60.0, "sizeLabel": "60 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 3, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "15", "floorRange": "15", "deposit": "2 months", "lastVerified": "2026-12-16", "posted": "2026-12-15", "blurb": "ห้อง 2 ห้องนอน ขนาด 60 ตร.ม. ที่ Q House Sukhumvit 79 ย่านอ่อนนุช ห้องมุม เครื่องซักผ้า", "amenities": ["ห้องมุม", "เครื่องซักผ้า"]}, {"id": "MC-411", "project": "Siamese Exclusive Sukhumvit 42", "area": "เอกมัย", "price": 32000, "size": 37.0, "sizeLabel": "37 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 4, "transit": "BTS เอกมัย", "shuttle": false, "floor": "19", "floorRange": "19", "deposit": "2 months", "lastVerified": "2026-12-16", "posted": "2026-12-15", "blurb": "ห้อง 1 ห้องนอน ขนาด 37 ตร.ม. ที่ Siamese Exclusive Sukhumvit 42 ย่านเอกมัย เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ"]}, {"id": "MC-414", "project": "Aspire Onnut Station", "area": "อ่อนนุช", "price": 17000, "size": 31.0, "sizeLabel": "31 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-12-17", "posted": "2026-12-16", "blurb": "ห้อง 1 ห้องนอน ขนาด 31 ตร.ม. ที่ Aspire Onnut Station ย่านอ่อนนุช เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space"]}, {"id": "MC-415", "project": "IDEO Sukhumvit 93", "area": "อ่อนนุช", "price": 15000, "size": 26.5, "sizeLabel": "26.5 ตร.ม.", "beds": "สตูดิโอ", "type": "สตูดิโอ", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 1, "transit": "BTS บางจาก", "shuttle": false, "floor": "17", "floorRange": "17", "deposit": "2 months", "lastVerified": "2026-12-17", "posted": "2026-12-03", "blurb": "ห้อง สตูดิโอ ขนาด 26.5 ตร.ม. ที่ IDEO Sukhumvit 93 ย่านอ่อนนุช เครื่องใช้ไฟฟ้าครบ เครื่องซักผ้า", "amenities": ["เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า", "ที่จอดรถ"]}, {"id": "MC-416", "project": "Q House Sukhumvit 79", "area": "อ่อนนุช", "price": 17500, "size": null, "sizeLabel": null, "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-12-17", "posted": "2026-12-16", "blurb": "ห้อง 1 ห้องนอน ที่ Q House Sukhumvit 79 ย่านอ่อนนุช เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-418", "project": "Keyne by Sansiri", "area": "ทองหล่อ", "price": 25000, "size": 36.0, "sizeLabel": "36 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-12-18", "posted": "2026-12-17", "blurb": "ห้อง 1 ห้องนอน ขนาด 36 ตร.ม. ที่ Keyne by Sansiri ย่านทองหล่อ เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า"]}, {"id": "MC-419", "project": "IDEO Sukhumvit Rama 4", "area": "พระโขนง", "price": 26000, "size": 34.73, "sizeLabel": "34.73 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS พระโขนง", "shuttle": false, "floor": "22", "floorRange": "22", "deposit": "2 months", "lastVerified": "2026-12-18", "posted": "2026-12-17", "blurb": "ห้อง 1 ห้องนอน ขนาด 34.73 ตร.ม. ที่ IDEO Sukhumvit Rama 4 ย่านพระโขนง เฟอร์นิเจอร์ครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ที่จอดรถ"]}, {"id": "MC-421", "project": "Park Origin Phrom Phong", "area": "พร้อมพงษ์", "price": 32000, "size": 33.0, "sizeLabel": "33 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS พร้อมพงษ์", "shuttle": true, "floor": "16", "floorRange": "16", "deposit": "2 months", "lastVerified": "2027-01-02", "posted": "2026-12-17", "blurb": "ห้อง 1 ห้องนอน ขนาด 33 ตร.ม. ที่ Park Origin Phrom Phong ย่านพร้อมพงษ์ เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "ที่จอดรถ"]}, {"id": "MC-423", "project": "Nue District R9", "area": "พระราม 9", "price": 20000, "size": 27.0, "sizeLabel": "27 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 2, "transit": "MRT พระราม 9", "shuttle": false, "floor": "19", "floorRange": "19", "deposit": "2 months", "lastVerified": "2026-12-18", "posted": "2026-12-17", "blurb": "ห้อง 1 ห้องนอน ขนาด 27 ตร.ม. ที่ Nue District R9 ย่านพระราม 9 เฟอร์นิเจอร์ครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ซาวน่า", "ที่จอดรถ"]}, {"id": "MC-424", "project": "Ideo Q36 Thonglor", "area": "ทองหล่อ", "price": 28000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "36", "floorRange": "36", "deposit": "2 months", "lastVerified": "2026-12-18", "posted": "2026-12-17", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ Ideo Q36 Thonglor ย่านทองหล่อ วิวเมือง เฟอร์นิเจอร์ครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["วิวเมือง", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ซาวน่า", "ที่จอดรถ"]}, {"id": "MC-425", "project": "The Base Park West", "area": "อ่อนนุช", "price": 15000, "size": 28.0, "sizeLabel": "28 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 13, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "28", "floorRange": "28", "deposit": "2 months", "lastVerified": "2026-12-18", "posted": "2026-12-17", "blurb": "ห้อง 1 ห้องนอน ขนาด 28 ตร.ม. ที่ The Base Park West ย่านอ่อนนุช", "amenities": []}, {"id": "MC-426", "project": "Hasu Haus", "area": "อ่อนนุช", "price": 17000, "size": 36.5, "sizeLabel": "36.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 15, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "5", "floorRange": "5", "deposit": "2 months", "lastVerified": "2026-12-18", "posted": "2026-12-17", "blurb": "ห้อง 1 ห้องนอน ขนาด 36.5 ตร.ม. ที่ Hasu Haus ย่านอ่อนนุช วิวสระว่ายน้ำ เครื่องใช้ไฟฟ้าครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["วิวสระว่ายน้ำ", "พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-427", "project": "The Line Sukhumvit 71", "area": "พระโขนง", "price": 27000, "size": 45.0, "sizeLabel": "45 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS พระโขนง", "shuttle": false, "floor": "12", "floorRange": "12", "deposit": "2 months", "lastVerified": "2026-12-29", "posted": "2026-12-06", "blurb": "ห้อง 1 ห้องนอน ขนาด 45 ตร.ม. ที่ The Line Sukhumvit 71 ย่านพระโขนง ห้องมุม วิวเมือง เฟอร์นิเจอร์ครบ เครื่องซักผ้า", "amenities": ["ห้องมุม", "วิวเมือง", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า"]}, {"id": "MC-428", "project": "The Base Park West", "area": "อ่อนนุช", "price": 15000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 13, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "28", "floorRange": "28", "deposit": "2 months", "lastVerified": "2026-12-19", "posted": "2026-12-18", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ The Base Park West ย่านอ่อนนุช เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-429", "project": "Noble Form Thonglor", "area": "ทองหล่อ", "price": 55000, "size": 53.0, "sizeLabel": "53 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "28", "floorRange": "28", "deposit": "2 months", "lastVerified": "2026-12-19", "posted": "2026-12-18", "blurb": "ห้อง 1 ห้องนอน ขนาด 53 ตร.ม. ที่ Noble Form Thonglor ย่านทองหล่อ หันทิศตะวันออก เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["หันทิศตะวันออก", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-430", "project": "Siamese 39", "area": "พร้อมพงษ์", "price": 37000, "size": 67, "sizeLabel": "67 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS พร้อมพงษ์", "shuttle": false, "floor": "3", "floorRange": "3", "deposit": "2 months", "lastVerified": "2026-12-19", "posted": "2026-12-19", "blurb": "ห้อง 2 ห้องนอน ขนาด 67 ตร.ม. ที่ Siamese 39 ย่านพร้อมพงษ์ เครื่องใช้ไฟฟ้าครบ อ่างอาบน้ำ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "อ่างอาบน้ำ", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-431", "project": "Hasu Haus", "area": "อ่อนนุช", "price": 52000, "size": 74, "sizeLabel": "74 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "RESERVED", "statusLabel": "จองแล้ว", "walk": 15, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-12-24", "posted": "2026-12-19", "blurb": "ห้อง 2 ห้องนอน ขนาด 74 ตร.ม. ที่ Hasu Haus ย่านอ่อนนุช ห้องมุม อ่างอาบน้ำ เครื่องซักผ้า พร้อมเข้าอยู่ จองแล้ว", "amenities": ["ห้องมุม", "พร้อมเข้าอยู่", "อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-432", "project": "The Fine Bangkok Thonglor-Ekamai", "area": "เอกมัย", "price": 26000, "size": 35, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS เอกมัย", "shuttle": true, "floor": "22", "floorRange": "22", "deposit": "2 months", "lastVerified": "2027-01-02", "posted": "2026-12-21", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ The Fine Bangkok Thonglor-Ekamai ย่านเอกมัย วิวไม่มีตึกบัง หันทิศตะวันออก เฟอร์นิเจอร์ครบ เครื่องใช้ไฟฟ้าครบ", "amenities": ["วิวไม่มีตึกบัง", "หันทิศตะวันออก", "เฟอร์นิเจอร์ครบ", "เครื่องใช้ไฟฟ้าครบ", "อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-433", "project": "Chapter Thonglor 25", "area": "ทองหล่อ", "price": 48000, "size": 58.0, "sizeLabel": "58 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "3", "floorRange": "3", "deposit": "2 months", "lastVerified": "2026-12-24", "posted": "2026-12-21", "blurb": "ห้อง 2 ห้องนอน ขนาด 58 ตร.ม. ที่ Chapter Thonglor 25 ย่านทองหล่อ ห้องมุม วิวสระว่ายน้ำ เฟอร์นิเจอร์ครบ เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "วิวสระว่ายน้ำ", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องใช้ไฟฟ้าครบ", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า", "ที่จอดรถ"]}, {"id": "MC-434", "project": "Edge Sukhumvit 23", "area": "อโศก", "price": 29000, "size": 34.0, "sizeLabel": "34 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 1, "transit": "MRT สุขุมวิท", "shuttle": false, "floor": "33", "floorRange": "33", "deposit": "2 months", "lastVerified": "2026-12-24", "posted": "2026-12-21", "blurb": "ห้อง 1 ห้องนอน ขนาด 34 ตร.ม. ที่ Edge Sukhumvit 23 ย่านอโศก หันทิศตะวันออก เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["หันทิศตะวันออก", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ"]}, {"id": "MC-435", "project": "The Base Park West", "area": "อ่อนนุช", "price": 13000, "size": 26.0, "sizeLabel": "26 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 13, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "21", "floorRange": "21", "deposit": "2 months", "lastVerified": "2026-12-24", "posted": "2026-12-24", "blurb": "ห้อง 1 ห้องนอน ขนาด 26 ตร.ม. ที่ The Base Park West ย่านอ่อนนุช เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ"]}, {"id": "MC-437", "project": "The Base Sukhumvit 50", "area": "อ่อนนุช", "price": 13000, "size": 25.0, "sizeLabel": "25 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "RESERVED", "statusLabel": "จองแล้ว", "walk": 16, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "7", "floorRange": "7", "deposit": "2 months", "lastVerified": "2026-12-28", "posted": "2026-12-24", "blurb": "ห้อง 1 ห้องนอน ขนาด 25 ตร.ม. ที่ The Base Sukhumvit 50 ย่านอ่อนนุช เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่ จองแล้ว", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-438", "project": "The Base Sukhumvit 77", "area": "อ่อนนุช", "price": 15000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 6, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "19", "floorRange": "19", "deposit": "2 months", "lastVerified": "2026-12-24", "posted": "2026-12-03", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ The Base Sukhumvit 77 ย่านอ่อนนุช วิวเมือง เครื่องใช้ไฟฟ้าครบ เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["วิวเมือง", "พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า", "สระว่ายน้ำ"]}, {"id": "MC-439", "project": "The Fine Bangkok Thonglor-Ekamai", "area": "เอกมัย", "price": 28000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS เอกมัย", "shuttle": true, "floor": "16", "floorRange": "16", "deposit": "2 months", "lastVerified": "2026-12-24", "posted": "2026-12-21", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ The Fine Bangkok Thonglor-Ekamai ย่านเอกมัย อ่างอาบน้ำ เครื่องซักผ้า", "amenities": ["อ่างอาบน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ที่จอดรถ"]}, {"id": "MC-440", "project": "The Line Sukhumvit 101", "area": "บางนา", "price": 15500, "size": 28.0, "sizeLabel": "28 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ปุณณวิถี", "shuttle": false, "floor": "9", "floorRange": "9", "deposit": "2 months", "lastVerified": "2026-12-24", "posted": "2026-12-22", "blurb": "ห้อง 1 ห้องนอน ขนาด 28 ตร.ม. ที่ The Line Sukhumvit 101 ย่านบางนา เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "ที่จอดรถ"]}, {"id": "MC-441", "project": "The Room Sukhumvit 38", "area": "ทองหล่อ", "price": 36000, "size": 45.5, "sizeLabel": "45.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 9, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "15", "floorRange": "15", "deposit": "2 months", "lastVerified": "2026-12-24", "posted": "2026-12-21", "blurb": "ห้อง 1 ห้องนอน ขนาด 45.5 ตร.ม. ที่ The Room Sukhumvit 38 ย่านทองหล่อ วิวสวน เฟอร์นิเจอร์บิลต์อิน เครื่องซักผ้า พร้อมเข้าอยู่", "amenities": ["วิวสวน", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์บิลต์อิน", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space", "ที่จอดรถ"]}, {"id": "MC-442", "project": "Wind Sukhumvit 23", "area": "อโศก", "price": 50000, "size": 77.0, "sizeLabel": "77 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS อโศก", "shuttle": false, "floor": "7", "floorRange": "7", "deposit": "2 months", "lastVerified": "2026-12-24", "posted": "2026-12-21", "blurb": "ห้อง 2 ห้องนอน ขนาด 77 ตร.ม. ที่ Wind Sukhumvit 23 ย่านอโศก เครื่องใช้ไฟฟ้าครบ เครื่องซักผ้า", "amenities": ["เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า"]}, {"id": "MC-443", "project": "Life Sukhumvit 48", "area": "พระโขนง", "price": 25000, "size": 40.0, "sizeLabel": "40 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 9, "transit": "BTS พระโขนง", "shuttle": false, "floor": "14", "floorRange": "14", "deposit": "2 months", "lastVerified": "2026-12-28", "posted": "2026-12-21", "blurb": "ห้อง 2 ห้องนอน ขนาด 40 ตร.ม. ที่ Life Sukhumvit 48 ย่านพระโขนง หันทิศใต้ เครื่องใช้ไฟฟ้าครบ เครื่องซักผ้า", "amenities": ["หันทิศใต้", "พร้อมเข้าอยู่", "เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า", "ที่จอดรถ"]}, {"id": "MC-444", "project": "The Base Park West", "area": "อ่อนนุช", "price": 16000, "size": 29.6, "sizeLabel": "29.6 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 13, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "21", "floorRange": "21", "deposit": "2 months", "lastVerified": "2026-12-28", "posted": "2026-12-24", "blurb": "ห้อง 1 ห้องนอน ขนาด 29.6 ตร.ม. ที่ The Base Park West ย่านอ่อนนุช วิวเมือง เครื่องซักผ้า", "amenities": ["วิวเมือง", "พร้อมเข้าอยู่", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "Co-working space"]}, {"id": "MC-445", "project": "The ACE Ekamai", "area": "เอกมัย", "price": 16000, "size": 32.0, "sizeLabel": "32 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS เอกมัย", "shuttle": false, "floor": "4", "floorRange": "4", "deposit": "2 months", "lastVerified": "2026-12-28", "posted": "2026-12-25", "blurb": "ห้อง 1 ห้องนอน ขนาด 32 ตร.ม. ที่ The ACE Ekamai ย่านเอกมัย ตกแต่งครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "ตกแต่งครบ", "สระว่ายน้ำ", "ฟิตเนส", "สวนดาดฟ้า"]}, {"id": "MC-447", "project": "Valles Haus", "area": "อ่อนนุช", "price": 100000, "size": 91.0, "sizeLabel": "91 ตร.ม.", "beds": "3 ห้องนอน", "type": "3 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "3", "floorRange": "3", "deposit": "2 months", "lastVerified": "2026-12-28", "posted": "2026-12-27", "blurb": "ห้อง 3 ห้องนอน ขนาด 91 ตร.ม. ที่ Valles Haus ย่านอ่อนนุช ห้องมุม เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["ห้องมุม", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "สระว่ายน้ำ", "ฟิตเนส", "ที่จอดรถ"]}, {"id": "MC-448", "project": "Noble State 39", "area": "พร้อมพงษ์", "price": 29000, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS พร้อมพงษ์", "shuttle": true, "floor": "33", "floorRange": "33", "deposit": "2 months", "lastVerified": "2026-12-30", "posted": "2026-12-28", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ Noble State 39 ย่านพร้อมพงษ์ เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ"]}, {"id": "MC-449", "project": "Valles Haus", "area": "อ่อนนุช", "price": 30000, "size": 48.25, "sizeLabel": "48.25 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "4", "floorRange": "4", "deposit": "2 months", "lastVerified": "2026-12-30", "posted": "2026-12-29", "blurb": "ห้อง 1 ห้องนอน ขนาด 48.25 ตร.ม. ที่ Valles Haus ย่านอ่อนนุช เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ"]}, {"id": "MC-450", "project": "MODE Sukhumvit 61", "area": "เอกมัย", "price": 45000, "size": 63.0, "sizeLabel": "63 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS เอกมัย", "shuttle": false, "floor": "2", "floorRange": "2", "deposit": "2 months", "lastVerified": "2027-01-01", "posted": "2026-12-30", "blurb": "ห้อง 1 ห้องนอน ขนาด 63 ตร.ม. ที่ MODE Sukhumvit 61 ย่านเอกมัย เฟอร์นิเจอร์ครบ", "amenities": ["เฟอร์นิเจอร์ครบ"]}, {"id": "MC-451", "project": "Ideo Q36 Thonglor", "area": "ทองหล่อ", "price": 62000, "size": 63.0, "sizeLabel": "63 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "31", "floorRange": "31", "deposit": "2 months", "lastVerified": "2026-12-31", "posted": "2026-12-30", "blurb": "ห้อง 2 ห้องนอน ขนาด 63 ตร.ม. ที่ Ideo Q36 Thonglor ย่านทองหล่อ เฟอร์นิเจอร์ครบ พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ"]}, {"id": "MC-452", "project": "Valles Haus", "area": "อ่อนนุช", "price": 66000, "size": 62.8, "sizeLabel": "62.8 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "4", "floorRange": "4", "deposit": "2 months", "lastVerified": "2026-12-31", "posted": "2026-12-30", "blurb": "ห้อง 2 ห้องนอน ขนาด 62.8 ตร.ม. ที่ Valles Haus ย่านอ่อนนุช พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่"]}, {"id": "MC-453", "project": "Ramada Plaza by Wyndham Bangkok Sukhumvit 48", "area": "อ่อนนุช", "price": 20000, "size": null, "sizeLabel": null, "beds": "1 ห้องนอน (ดูเพล็กซ์)", "type": "1 ห้องนอน (ดูเพล็กซ์)", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "15", "floorRange": "15", "deposit": "2 months", "lastVerified": "2026-12-31", "posted": "2026-12-30", "blurb": "ห้อง 1 ห้องนอน (ดูเพล็กซ์) ที่ Ramada Plaza by Wyndham Bangkok Sukhumvit 48 ย่านอ่อนนุช พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่"]}, {"id": "MC-454", "project": "Ceil By Sansiri", "area": "เอกมัย", "price": 28000, "size": 47, "sizeLabel": "47 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 20, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "8", "floorRange": "8", "deposit": "2 months", "lastVerified": "2027-01-01", "posted": "2026-12-31", "blurb": "ห้อง 1 ห้องนอน ขนาด 47 ตร.ม. ที่ Ceil By Sansiri ย่านเอกมัย ห้องมุม วิวสระว่ายน้ำ เฟอร์นิเจอร์ครบ โซฟาตัวแอล", "amenities": ["ห้องมุม", "วิวสระว่ายน้ำ", "เฟอร์นิเจอร์ครบ", "โซฟาตัวแอล", "โต๊ะอาหาร", "ทีวี", "ตู้เย็น", "ไมโครเวฟ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-455", "project": "Belle Grand Rama 9", "area": "พระราม 9", "price": 25000, "size": 43, "sizeLabel": "43 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "MRT พระราม 9", "shuttle": false, "floor": "12A", "floorRange": "12A", "deposit": "2 months", "lastVerified": "2027-01-01", "posted": "2026-12-31", "blurb": "ห้อง 1 ห้องนอน ขนาด 43 ตร.ม. ที่ Belle Grand Rama 9 ย่านพระราม 9 มีระเบียง เฟอร์นิเจอร์ครบ โซฟา", "amenities": ["มีระเบียง", "เฟอร์นิเจอร์ครบ", "โซฟา", "โต๊ะอาหาร", "ตู้เสื้อผ้าบิวท์อิน", "ทีวี", "ตู้เย็น", "ไมโครเวฟ", "เครื่องซักผ้า"]}, {"id": "MC-456", "project": "One9Five Asoke-Rama 9", "area": "พระราม 9", "price": 89000, "size": 110, "sizeLabel": "110 ตร.ม.", "beds": "3 ห้องนอน", "type": "3 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 5, "transit": "MRT พระราม 9", "shuttle": false, "floor": "7", "floorRange": "7", "deposit": "2 months", "lastVerified": "2027-01-01", "posted": "2026-12-31", "blurb": "ห้อง 3 ห้องนอน ขนาด 110 ตร.ม. ที่ One9Five Asoke-Rama 9 ย่านพระราม 9 ห้องดูเพล็กซ์ 2 ชั้น ห้องนั่งเล่นเพดานสูง เฟอร์นิเจอร์ครบ ทีวี พร้อมเข้าอยู่", "amenities": ["ห้องดูเพล็กซ์ 2 ชั้น", "ห้องนั่งเล่นเพดานสูง", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "ทีวี", "ตู้เย็น", "เครื่องซักผ้า", "เครื่องอบผ้า"]}, {"id": "MC-457", "project": "Noble Form Thonglor", "area": "ทองหล่อ", "price": 58000, "size": 48, "sizeLabel": "48 ตร.ม.", "beds": "1 ห้องนอน (ดูเพล็กซ์)", "type": "1 ห้องนอน (ดูเพล็กซ์)", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "43", "floorRange": "43", "deposit": "2 months", "lastVerified": "2027-01-01", "posted": "2026-12-31", "blurb": "ห้อง 1 ห้องนอน (ดูเพล็กซ์) ขนาด 48 ตร.ม. ที่ Noble Form Thonglor ย่านทองหล่อ ห้องดูเพล็กซ์เพดานสูง 4.85 ม. ห้องใหม่ไม่เคยมีผู้พักอาศัย วิวเมืองพาโนรามา เฟอร์นิเจอร์ครบ ทีวี พร้อมเข้าอยู่", "amenities": ["ห้องดูเพล็กซ์เพดานสูง 4.85 ม.", "ห้องใหม่ไม่เคยมีผู้พักอาศัย", "วิวเมืองพาโนรามา", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "ทีวี", "โต๊ะอาหาร", "เครื่องปรับอากาศ", "สระว่ายน้ำ"]}, {"id": "MC-458", "project": "MARU Ekkamai 2", "area": "เอกมัย", "price": 25000, "size": 29, "sizeLabel": "29 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS เอกมัย", "shuttle": false, "floor": "24", "floorRange": "24", "deposit": "2 months", "lastVerified": "2027-01-01", "posted": "2026-12-31", "blurb": "ห้อง 1 ห้องนอน ขนาด 29 ตร.ม. ที่ MARU Ekkamai 2 ย่านเอกมัย ห้องใหม่พร้อมเข้าอยู่ วิวถนนเอกมัย เฟอร์นิเจอร์ครบ เตียงนอน", "amenities": ["ห้องใหม่พร้อมเข้าอยู่", "วิวถนนเอกมัย", "เฟอร์นิเจอร์ครบ", "เตียงนอน", "ตู้เสื้อผ้า", "โต๊ะอาหาร", "ครัวขนาดเล็ก", "ทีวี", "ตู้เย็น", "สระว่ายน้ำ", "Co-working space", "เลานจ์ส่วนกลาง"]}, {"id": "MC-459", "project": "Knightsbridge Prime Onnut", "area": "อ่อนนุช", "price": 18000, "size": 27, "sizeLabel": "27 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "33", "floorRange": "33", "deposit": "2 months", "lastVerified": "2027-01-01", "posted": "2026-12-31", "blurb": "ห้อง 1 ห้องนอน ขนาด 27 ตร.ม. ที่ Knightsbridge Prime Onnut ย่านอ่อนนุช พื้นที่นอนกั้นด้วยกระจก วิวเมือง เฟอร์นิเจอร์บิวท์อินครบ ทีวี", "amenities": ["พื้นที่นอนกั้นด้วยกระจก", "วิวเมือง", "เฟอร์นิเจอร์บิวท์อินครบ", "ทีวี", "ตู้เย็น", "ไมโครเวฟ", "เครื่องซักผ้า", "เครื่องปรับอากาศ", "ฟิตเนส"]}, {"id": "MC-461", "project": "Kawa Haus", "area": "อ่อนนุช", "price": 18000, "size": 34, "sizeLabel": "34 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": 14, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "5", "floorRange": "5", "deposit": "2 months", "lastVerified": "2027-01-02", "posted": "2027-01-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 34 ตร.ม. ที่ Kawa Haus ย่านอ่อนนุช เฟอร์นิเจอร์ครบ ครัวบิวท์อิน พร้อมเข้าอยู่", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "ครัวบิวท์อิน", "ทีวี", "ตู้เย็น", "ไมโครเวฟ", "สระว่ายน้ำ", "ฟิตเนส", "รถรับ–ส่ง"]}, {"id": "MC-463", "project": "Baan Klang Muang Rama 9", "area": "พระราม 9", "price": 30000, "size": null, "sizeLabel": null, "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": null, "status": "AVAILABLE", "statusLabel": "ว่าง", "walk": null, "transit": "รถไฟฟ้าสายสีเหลือง", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2027-01-02", "posted": "2027-01-02", "blurb": "ห้อง 2 ห้องนอน ที่ Baan Klang Muang Rama 9 ย่านพระราม 9 ทาวน์โฮม 3 ชั้น หันหน้าทิศตะวันออกเฉียงเหนือ เฟอร์นิเจอร์ครบ เครื่องใช้ไฟฟ้าครบ พร้อมเข้าอยู่", "amenities": ["ทาวน์โฮม 3 ชั้น", "หันหน้าทิศตะวันออกเฉียงเหนือ", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องใช้ไฟฟ้าครบ", "ที่จอดรถ", "ฟิตเนส", "สระว่ายน้ำ"]}, {"id": "MC-412", "project": "The Address Sukhumvit 42", "area": "เอกมัย", "price": 20000, "size": 45.41, "sizeLabel": "45.41 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": "2027-01-01", "status": "OCCUPIED", "statusLabel": "กำลังจะว่าง · ว่าง 1 ม.ค. 2570", "walk": 2, "transit": "BTS เอกมัย", "shuttle": false, "floor": "5", "floorRange": "5", "deposit": "2 months", "lastVerified": "2026-12-16", "posted": "2026-12-15", "blurb": "ห้อง 1 ห้องนอน ขนาด 45.41 ตร.ม. ที่ The Address Sukhumvit 42 ย่านเอกมัย วิวสวน เฟอร์นิเจอร์ครบ เครื่องซักผ้า ว่างตั้งแต่ 1 ม.ค. 2570", "amenities": ["วิวสวน", "พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า"]}, {"id": "MC-417", "project": "The Base Sukhumvit 77", "area": "อ่อนนุช", "price": 14900, "size": 30.0, "sizeLabel": "30 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": "2027-01-05", "status": "OCCUPIED", "statusLabel": "กำลังจะว่าง · ว่าง 5 ม.ค. 2570", "walk": 6, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": "7", "floorRange": "7", "deposit": "2 months", "lastVerified": "2026-12-17", "posted": "2026-12-16", "blurb": "ห้อง 1 ห้องนอน ขนาด 30 ตร.ม. ที่ The Base Sukhumvit 77 ย่านอ่อนนุช วิวสระว่ายน้ำ เครื่องซักผ้า ว่างตั้งแต่ 5 ม.ค. 2570", "amenities": ["วิวสระว่ายน้ำ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส"]}, {"id": "MC-413", "project": "Wyne By Sansiri", "area": "พระโขนง", "price": 17000, "size": 35.0, "sizeLabel": "35 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": "2027-01-08", "status": "OCCUPIED", "statusLabel": "กำลังจะว่าง · ว่าง 8 ม.ค. 2570", "walk": 4, "transit": "BTS พระโขนง", "shuttle": false, "floor": "15", "floorRange": "15", "deposit": "2 months", "lastVerified": "2026-12-16", "posted": "2026-12-15", "blurb": "ห้อง 1 ห้องนอน ขนาด 35 ตร.ม. ที่ Wyne By Sansiri ย่านพระโขนง หันทิศใต้ เฟอร์นิเจอร์ครบ เครื่องซักผ้า ว่างตั้งแต่ 8 ม.ค. 2570", "amenities": ["หันทิศใต้", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า"]}, {"id": "MC-462", "project": "Mori Haus", "area": "อ่อนนุช", "price": 20000, "size": 36.5, "sizeLabel": "36.5 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": "2027-01-10", "status": "OCCUPIED", "statusLabel": "กำลังจะว่าง · ว่าง 10 ม.ค. 2570", "walk": 14, "transit": "BTS อ่อนนุช", "shuttle": true, "floor": "2", "floorRange": "2", "deposit": "2 months", "lastVerified": "2027-01-02", "posted": "2027-01-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 36.5 ตร.ม. ที่ Mori Haus ย่านอ่อนนุช Walk-in Closet ระเบียง โซฟา ทีวี ว่างตั้งแต่ 10 ม.ค. 2570", "amenities": ["Walk-in Closet", "ระเบียง", "โซฟา", "ทีวี", "ตู้เย็น", "ครัวบิวท์อิน", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "รถรับ–ส่ง"]}, {"id": "MC-422", "project": "Park Origin Thonglor", "area": "ทองหล่อ", "price": 69000, "size": 66.6, "sizeLabel": "66.6 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": "2027-01-14", "status": "OCCUPIED", "statusLabel": "กำลังจะว่าง · ว่าง 14 ม.ค. 2570", "walk": null, "transit": "BTS ทองหล่อ", "shuttle": false, "floor": "38", "floorRange": "38", "deposit": "2 months", "lastVerified": "2026-12-18", "posted": "2026-12-17", "blurb": "ห้อง 2 ห้องนอน ขนาด 66.6 ตร.ม. ที่ Park Origin Thonglor ย่านทองหล่อ เฟอร์นิเจอร์ครบ ว่างตั้งแต่ 14 ม.ค. 2570", "amenities": ["พร้อมเข้าอยู่", "เฟอร์นิเจอร์ครบ"]}, {"id": "MC-420", "project": "Artemis Sukhumvit 77", "area": "อ่อนนุช", "price": 15000, "size": 32.0, "sizeLabel": "32 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": "2027-01-15", "status": "OCCUPIED", "statusLabel": "กำลังจะว่าง · ว่าง 15 ม.ค. 2570", "walk": 9, "transit": "BTS อ่อนนุช", "shuttle": false, "floor": null, "floorRange": null, "deposit": "2 months", "lastVerified": "2026-12-18", "posted": "2026-12-17", "blurb": "ห้อง 1 ห้องนอน ขนาด 32 ตร.ม. ที่ Artemis Sukhumvit 77 ย่านอ่อนนุช หันทิศตะวันออก เฟอร์นิเจอร์ครบ เครื่องซักผ้า ว่างตั้งแต่ 15 ม.ค. 2570", "amenities": ["หันทิศตะวันออก", "เฟอร์นิเจอร์ครบ", "เครื่องซักผ้า"]}, {"id": "MC-460", "project": "Ceil By Sansiri", "area": "เอกมัย", "price": 24000, "size": 47, "sizeLabel": "47 ตร.ม.", "beds": "1 ห้องนอน", "type": "1 ห้องนอน", "pets": false, "available": "2027-01-20", "status": "OCCUPIED", "statusLabel": "กำลังจะว่าง · ว่าง 20 ม.ค. 2570", "walk": 20, "transit": "BTS ทองหล่อ", "shuttle": true, "floor": "5", "floorRange": "5", "deposit": "2 months", "lastVerified": "2027-01-02", "posted": "2027-01-02", "blurb": "ห้อง 1 ห้องนอน ขนาด 47 ตร.ม. ที่ Ceil By Sansiri ย่านเอกมัย ห้องมุม วิวโล่ง ไม่บล็อก เฟอร์นิเจอร์ครบ ทีวี ว่างตั้งแต่ 20 ม.ค. 2570", "amenities": ["ห้องมุม", "วิวโล่ง ไม่บล็อก", "เฟอร์นิเจอร์ครบ", "ทีวี", "ตู้เย็น", "เครื่องซักผ้า", "รถกอล์ฟ Shuttle รับ–ส่ง"]}, {"id": "MC-446", "project": "Life Sukhumvit 48", "area": "พระโขนง", "price": 28000, "size": 50.0, "sizeLabel": "50 ตร.ม.", "beds": "2 ห้องนอน", "type": "2 ห้องนอน", "pets": false, "available": "2027-01-22", "status": "OCCUPIED", "statusLabel": "กำลังจะว่าง · ว่าง 22 ม.ค. 2570", "walk": 9, "transit": "BTS พระโขนง", "shuttle": false, "floor": "29", "floorRange": "29", "deposit": "2 months", "lastVerified": "2026-12-28", "posted": "2026-12-26", "blurb": "ห้อง 2 ห้องนอน ขนาด 50 ตร.ม. ที่ Life Sukhumvit 48 ย่านพระโขนง ห้องมุม วิวเมือง เฟอร์นิเจอร์บิวท์อิน เครื่องใช้ไฟฟ้าครบ ว่างตั้งแต่ 22 ม.ค. 2570", "amenities": ["ห้องมุม", "วิวเมือง", "เฟอร์นิเจอร์บิวท์อิน", "เครื่องใช้ไฟฟ้าครบ", "เครื่องซักผ้า", "สระว่ายน้ำ", "ฟิตเนส", "ซาวน่า", "ที่จอดรถ"]}];
const PHOTOS = {"MC-001": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}], "MC-002": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}], "MC-003": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}], "MC-005": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}], "MC-006": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 810}], "MC-012": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}], "MC-013": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}], "MC-014": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}], "MC-018": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 810}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 810}], "MC-020": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 810, "h": 1080}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 810, "h": 1080}], "MC-021": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 810}], "MC-022": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-023": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-025": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 608}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}], "MC-027": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-029": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}], "MC-030": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}], "MC-031": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}], "MC-032": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 800, "h": 600}], "MC-033": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 718}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 706}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 704}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 874, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 694}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 709}], "MC-034": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}], "MC-035": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}], "MC-036": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-037": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-038": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-039": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}], "MC-040": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 793}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 817}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 801}], "MC-041": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-043": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 1080}], "MC-044": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-046": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 608, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-047": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-048": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 720}], "MC-049": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 791}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 790}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 799}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 791}], "MC-050": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 821}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 790}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 796}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 795}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 838}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 795}], "MC-051": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}], "MC-052": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}], "MC-053": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 999, "h": 666}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1000, "h": 666}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 999, "h": 666}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1000, "h": 666}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1000, "h": 666}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1000, "h": 1000}], "MC-054": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 733}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 796, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 895, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 733}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 895, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 895, "h": 1080}], "MC-055": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-056": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-057": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}], "MC-058": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-059": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 608, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 608, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 608, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 608, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 608, "h": 1080}], "MC-060": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 608, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 608, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 608, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-061": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 780}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 777}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 779}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-062": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 581, "h": 774}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-063": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-064": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 1080}], "MC-065": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 822}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 719}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 847}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 895}], "MC-066": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1000, "h": 750}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1000, "h": 750}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1000, "h": 750}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 750, "h": 1000}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1000, "h": 750}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1000, "h": 750}], "MC-067": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-068": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-069": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 608, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 608, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 608, "h": 1080}], "MC-070": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}], "MC-071": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-072": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-073": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 721}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-074": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1000, "h": 750}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 827, "h": 699}], "MC-075": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 608}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 608, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 608, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 608, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 608, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 608}], "MC-076": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-077": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}], "MC-078": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}], "MC-079": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-081": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 505}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 505}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 505}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 505}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 504, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 505}], "MC-082": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 721}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 721}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 721}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 721}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 721}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 721}], "MC-083": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 608}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 608}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 608}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 608}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 611, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 608}], "MC-084": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 721, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 721, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 721, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 721, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 721, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 721, "h": 1080}], "MC-085": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 811}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 811}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 811, "h": 1080}], "MC-086": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 1080}], "MC-087": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 736}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 736}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 736}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 736}], "MC-088": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-089": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-090": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}], "MC-091": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-092": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 608}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 608}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 608}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 608}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-093": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1054, "h": 896}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-094": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 797}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 608, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 570}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 758}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 845}], "MC-095": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-096": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-097": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}], "MC-098": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-099": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-100": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-101": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-102": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 721}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 721, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 721, "h": 960}], "MC-103": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 1080}], "MC-104": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-105": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 420, "h": 600}], "MC-106": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-107": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-108": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 813}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 801}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 796}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 816, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 821, "h": 1080}], "MC-109": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 720}], "MC-110": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 723}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 723}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 723}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 723}], "MC-111": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 864, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 864, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 864, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 1080}], "MC-112": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 587}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 646, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 643}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 640}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 635}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 625}], "MC-113": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}], "MC-114": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 805, "h": 1080}], "MC-115": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 811}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 811}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 811}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 811}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 811, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 811, "h": 1080}], "MC-116": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-117": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-118": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 800, "h": 533}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 800, "h": 533}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 800, "h": 533}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 800, "h": 533}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 800, "h": 533}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 800, "h": 533}], "MC-119": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-120": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-121": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}], "MC-122": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}], "MC-123": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}], "MC-124": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 716, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 755, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 716, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 716, "h": 960}], "MC-125": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 641}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 774, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}], "MC-126": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}], "MC-127": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}], "MC-128": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 641}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 540}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 540}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 540}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 540, "h": 960}], "MC-129": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}], "MC-130": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-131": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-132": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 487}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 640, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 640, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 769, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 640, "h": 960}], "MC-133": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 820}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}], "MC-134": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-135": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 540}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 540}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 540, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 540}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 540}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 540}], "MC-136": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-137": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-138": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 721, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}], "MC-139": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 600, "h": 450}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}], "MC-140": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-141": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}], "MC-142": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-143": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-144": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-145": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 636}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-146": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}], "MC-147": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}], "MC-148": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-149": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-150": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 659}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 867}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 669}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 798}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-151": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 707, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 707, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 707, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 707, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 707, "h": 960}], "MC-152": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-153": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-154": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-155": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}], "MC-156": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 777, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 697, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}], "MC-159": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}], "MC-161": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-162": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}], "MC-163": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-164": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-165": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 600, "h": 800}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1030, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-166": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-167": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}], "MC-169": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 801, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 486, "h": 1080}], "MC-170": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 540, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 763}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 432, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 432, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 540, "h": 960}], "MC-171": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}], "MC-172": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}], "MC-173": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-174": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-175": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-176": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 783}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 832, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-177": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-178": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 720}], "MC-179": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-180": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-181": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 608}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 608}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 608}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 608}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 608}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 608}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 608}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 608}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 608}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 608}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 608}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 960, "h": 722}], "MC-182": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 608, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 608, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 608, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 608, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 608, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 608, "h": 1080}], "MC-183": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-184": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 721}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 721}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 721}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 721}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 719}], "MC-185": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}], "MC-186": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 735, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 807, "h": 1080}], "MC-187": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 540}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 432}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 721}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 721}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 721}], "MC-188": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}], "MC-189": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 802}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-190": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 400, "h": 600}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 800, "h": 600}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 450, "h": 600}], "MC-191": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-192": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-193": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 720}], "MC-194": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 721}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 721}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 719}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 719}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 721}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 719}], "MC-195": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 641}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 641}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 641}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 641}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 641}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 641}], "MC-196": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}], "MC-197": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-198": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 811}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}], "MC-199": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}], "MC-200": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 732}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 722, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 729, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 727}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 733}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 727, "h": 960}], "MC-202": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 640}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 640}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 640}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 640}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 640}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 640}], "MC-203": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-204": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-205": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 442, "h": 590}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-207": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 636}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 636}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 636}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 636}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 636}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 636}], "MC-208": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-209": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-210": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-211": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}], "MC-212": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-214": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-215": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 811}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 811}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 811}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 811}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 811}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 811}], "MC-216": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-217": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 864, "h": 1080}], "MC-218": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-219": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}], "MC-220": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-221": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 721}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 721}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 721}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 721}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 721}], "MC-222": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 649, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 1080}], "MC-223": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 720}], "MC-224": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-225": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-226": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-227": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}], "MC-228": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-229": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-230": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 800, "h": 533}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 683, "h": 1024}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1024, "h": 683}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 813, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-231": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 774}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 860, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 899, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 841, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 835, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 823, "h": 1080}], "MC-232": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 600, "h": 450}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 600, "h": 450}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 600, "h": 450}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 600, "h": 450}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 600, "h": 450}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 600, "h": 450}], "MC-233": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}], "MC-234": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-235": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-236": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 719}], "MC-237": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-252": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 713}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 721, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 713}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 710}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 710}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 692, "h": 960}], "MC-253": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 713}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 721, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 713}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 710}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 710}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 692, "h": 960}], "MC-262": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-254": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}], "MC-258": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-255": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1079, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1079, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 1079}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 1079}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 865}], "MC-256": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 1080}], "MC-257": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-260": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-261": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-263": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-264": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-265": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 842, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}], "MC-266": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}], "MC-269": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 796}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 770}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 790}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 806}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 758}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 730}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 766}], "MC-270": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 930}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 905}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 789}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 843, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 720, "h": 960}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 720}], "MC-271": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-272": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}], "MC-273": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 720}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 639}], "MC-274": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 720}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 720}], "MC-275": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 608}], "MC-276": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 608, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 608, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 608, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 824}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 740}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 657}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 770}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}], "MC-277": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}], "MC-278": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 720}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 720, "h": 960}], "MC-279": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 603, "h": 450}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 603, "h": 450}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 603, "h": 450}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 721}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 721}], "MC-280": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 639}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 639}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 639}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 639}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 593}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 639}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 720, "h": 960}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 720, "h": 960}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 720, "h": 960}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 720, "h": 960}], "MC-281": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 720}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 725}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 720}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 720}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 841}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 720}], "MC-282": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 640}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 640}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 720}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 720}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 720, "h": 960}], "MC-283": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 941, "h": 553}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 941, "h": 553}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 941, "h": 553}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}], "MC-284": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 720}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 720}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 720}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 960, "h": 720}], "MC-285": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 720}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 540, "h": 960}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 720}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 540, "h": 960}], "MC-286": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 809}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 810}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 911}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 665}], "MC-287": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 855, "h": 523}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 916, "h": 504}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 835, "h": 572}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 540}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 427, "h": 290}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 540}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 540}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 960, "h": 540}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 960, "h": 640}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 960, "h": 600}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 960, "h": 720}], "MC-289": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 719}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 721}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 721}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 721}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 721}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 721}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 720}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 720}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 960, "h": 721}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 960, "h": 720}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 960, "h": 720}], "MC-290": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 720, "h": 960}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 720, "h": 960}], "MC-291": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 798}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 825}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 803}], "MC-292": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 810}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 810}], "MC-294": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 583}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 958, "h": 718}], "MC-295": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 720}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 720}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 720}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 960, "h": 720}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 960, "h": 720}], "MC-296": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 632}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 720}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 720, "h": 960}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 720, "h": 960}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 960, "h": 720}], "MC-297": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 699, "h": 439}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 750, "h": 575}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 540}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 548, "h": 559}], "MC-298": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}], "MC-299": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 965}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 833, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 608, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}], "MC-300": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 780}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 863, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 722}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 808, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 673}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 809}], "MC-301": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 720, "h": 960}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 720, "h": 960}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 720, "h": 960}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 720, "h": 960}], "MC-302": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 720, "h": 960}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 720}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 720}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 960, "h": 720}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 720, "h": 960}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 720, "h": 960}], "MC-303": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 540}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 540}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 540}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 540}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 540, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 720, "h": 960}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 540, "h": 960}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 540, "h": 960}], "MC-304": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}], "MC-305": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 699}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 806}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 733}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 743}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 537}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 806}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 806}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 810}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 806}], "MC-306": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 640}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 640}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 640}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-307": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 606}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 713}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 537}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 809}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 811, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 960, "h": 646}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 698}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 778, "h": 1080}], "MC-308": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 569, "h": 853}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 900}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 720}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 720}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 720}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 961, "h": 640}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 720}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 720}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 569, "h": 853}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 1080, "h": 720}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 1080, "h": 720}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 1080, "h": 720}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 1080, "h": 720}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 1080, "h": 720}, {"file": "19.webp", "label": "ภาพที่ 19", "w": 1080, "h": 720}, {"file": "20.webp", "label": "ภาพที่ 20", "w": 569, "h": 853}, {"file": "21.webp", "label": "ภาพที่ 21", "w": 1080, "h": 720}, {"file": "22.webp", "label": "ภาพที่ 22", "w": 1080, "h": 720}, {"file": "23.webp", "label": "ภาพที่ 23", "w": 960, "h": 422}, {"file": "24.webp", "label": "ภาพที่ 24", "w": 960, "h": 421}], "MC-309": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 811}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 811}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 811, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 643}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 716}], "MC-310": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-311": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 795}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 798}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 818, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 815, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 820, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 818, "h": 1080}], "MC-312": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 720, "h": 960}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 720, "h": 960}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 720, "h": 960}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 720, "h": 960}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 720, "h": 960}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 720, "h": 960}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 720, "h": 960}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 720, "h": 960}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 960, "h": 720}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 960, "h": 720}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 720, "h": 960}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 960, "h": 540}, {"file": "19.webp", "label": "ภาพที่ 19", "w": 960, "h": 720}, {"file": "20.webp", "label": "ภาพที่ 20", "w": 960, "h": 640}], "MC-313": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 920, "h": 613}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 500, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 810, "h": 1080}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 810, "h": 1080}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 810, "h": 1080}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 810, "h": 1080}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 810, "h": 1080}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 810, "h": 1080}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 810, "h": 1080}, {"file": "19.webp", "label": "ภาพที่ 19", "w": 810, "h": 1080}, {"file": "20.webp", "label": "ภาพที่ 20", "w": 810, "h": 1080}, {"file": "21.webp", "label": "ภาพที่ 21", "w": 810, "h": 1080}], "MC-314": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}], "MC-315": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}], "MC-316": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}], "MC-317": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 640}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 639}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 640}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 640}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 639}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 640}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 639}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 639}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 640}], "MC-318": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}], "MC-319": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 810}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 810}], "MC-320": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 721}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 721, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 721}], "MC-321": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 640}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 640}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 640}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 640}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 640}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 640}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 640}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 640}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 640}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 960, "h": 640}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 960, "h": 640}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 960, "h": 640}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 960, "h": 640}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 960, "h": 640}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 960, "h": 640}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 960, "h": 640}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 960, "h": 640}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 960, "h": 640}], "MC-322": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 540, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 720}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 720}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 720}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 750, "h": 346}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 960, "h": 720}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 747, "h": 350}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 749, "h": 497}], "MC-323": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}], "MC-324": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 785}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 751}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 835, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 758}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 850, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 692}], "MC-325": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 600, "h": 375}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 720, "h": 960}], "MC-327": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}], "MC-328": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}], "MC-329": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 811}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 811}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 811}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 811}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 811}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 811}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 811}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 811}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 811}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 811, "h": 1080}], "MC-332": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}], "MC-333": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 728, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 734, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 724, "h": 960}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 716, "h": 960}], "MC-334": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 864, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 864, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 864, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 864, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}], "MC-335": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 720, "h": 960}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 720, "h": 960}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 720, "h": 960}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 960, "h": 720}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 720, "h": 960}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 960, "h": 720}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 960, "h": 720}], "MC-336": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-337": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 443, "h": 590}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}], "MC-338": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}], "MC-339": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}], "MC-340": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}], "MC-341": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 810, "h": 1080}], "MC-342": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-349": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 800, "h": 600}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-350": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 810, "h": 1080}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 810, "h": 1080}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 810, "h": 1080}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 810, "h": 1080}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 810, "h": 1080}], "MC-351": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 719}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 719}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 719}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 768, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 768, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 768, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 719}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 719}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 719}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 960, "h": 719}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 960, "h": 719}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 960, "h": 719}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 720, "h": 960}], "MC-352": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}], "MC-353": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}], "MC-354": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}], "MC-355": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-356": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 720}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 720}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 720}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 1080, "h": 720}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 1080, "h": 720}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 1080, "h": 720}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 1080, "h": 720}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 830, "h": 1080}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 810, "h": 1080}, {"file": "19.webp", "label": "ภาพที่ 19", "w": 810, "h": 1080}, {"file": "20.webp", "label": "ภาพที่ 20", "w": 810, "h": 1080}, {"file": "21.webp", "label": "ภาพที่ 21", "w": 1080, "h": 720}], "MC-357": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 811, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 811, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 811, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 811, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 811, "h": 1080}], "MC-358": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-360": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 540}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 540}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 540}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 540}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 540}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 540, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 540}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 540, "h": 960}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 540, "h": 960}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 540, "h": 960}], "MC-361": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}], "MC-362": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}], "MC-009": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}], "MC-363": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}], "MC-364": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 719}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 719}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 719}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 719}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 719}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 722, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 711}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 715}], "MC-365": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-366": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}], "MC-368": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 394, "h": 296}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 394, "h": 296}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 394, "h": 296}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 394, "h": 296}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 394, "h": 296}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 296, "h": 394}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 296, "h": 394}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 296, "h": 394}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 296, "h": 394}], "MC-369": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 810}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 810}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 810, "h": 1080}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 810, "h": 1080}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 810, "h": 1080}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 810, "h": 1080}], "MC-367": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 608}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 720, "h": 960}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 720, "h": 960}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 720}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 720, "h": 960}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 720, "h": 960}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 960, "h": 640}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 960, "h": 640}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 751, "h": 960}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 960, "h": 627}], "MC-370": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 810, "h": 1080}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 810, "h": 1080}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 810, "h": 1080}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 810, "h": 1080}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 810, "h": 1080}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 810, "h": 1080}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 1080, "h": 810}, {"file": "19.webp", "label": "ภาพที่ 19", "w": 1080, "h": 810}, {"file": "20.webp", "label": "ภาพที่ 20", "w": 1080, "h": 810}, {"file": "21.webp", "label": "ภาพที่ 21", "w": 1080, "h": 810}, {"file": "22.webp", "label": "ภาพที่ 22", "w": 1080, "h": 810}], "MC-371": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}], "MC-372": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}], "MC-374": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 810}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 810}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 810}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 1080, "h": 661}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 1080, "h": 921}], "MC-376": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 642}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 642}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 642}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 720, "h": 960}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 720, "h": 960}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 642, "h": 960}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 960, "h": 642}], "MC-377": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 720, "h": 960}], "MC-378": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 720}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 810}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 720}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 720}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 1080, "h": 810}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 1080, "h": 810}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 1080, "h": 810}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 1080, "h": 810}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 1080, "h": 810}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 1080, "h": 810}], "MC-379": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}], "MC-380": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 810}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 1080, "h": 810}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 810, "h": 1080}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 1080, "h": 810}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 810, "h": 1080}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 810, "h": 1080}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 1080, "h": 810}, {"file": "19.webp", "label": "ภาพที่ 19", "w": 1080, "h": 810}], "MC-381": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}], "MC-383": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 721}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 721}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 721}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 720}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 720, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 721}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 720}], "MC-386": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 720}], "MC-387": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 707, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}], "MC-388": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 810}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 810, "h": 1080}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 810, "h": 1080}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 1080, "h": 810}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 810, "h": 1080}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 810, "h": 1080}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 810, "h": 1080}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 1080, "h": 810}, {"file": "19.webp", "label": "ภาพที่ 19", "w": 810, "h": 1080}, {"file": "20.webp", "label": "ภาพที่ 20", "w": 1080, "h": 810}, {"file": "21.webp", "label": "ภาพที่ 21", "w": 1080, "h": 810}, {"file": "22.webp", "label": "ภาพที่ 22", "w": 810, "h": 1080}, {"file": "23.webp", "label": "ภาพที่ 23", "w": 1080, "h": 810}, {"file": "24.webp", "label": "ภาพที่ 24", "w": 1080, "h": 810}, {"file": "25.webp", "label": "ภาพที่ 25", "w": 810, "h": 1080}, {"file": "26.webp", "label": "ภาพที่ 26", "w": 1080, "h": 810}, {"file": "27.webp", "label": "ภาพที่ 27", "w": 1080, "h": 810}, {"file": "28.webp", "label": "ภาพที่ 28", "w": 1080, "h": 810}, {"file": "29.webp", "label": "ภาพที่ 29", "w": 810, "h": 1080}, {"file": "30.webp", "label": "ภาพที่ 30", "w": 1080, "h": 810}, {"file": "31.webp", "label": "ภาพที่ 31", "w": 1080, "h": 810}, {"file": "32.webp", "label": "ภาพที่ 32", "w": 810, "h": 1080}, {"file": "33.webp", "label": "ภาพที่ 33", "w": 1080, "h": 810}, {"file": "34.webp", "label": "ภาพที่ 34", "w": 1080, "h": 810}, {"file": "35.webp", "label": "ภาพที่ 35", "w": 400, "h": 330}, {"file": "36.webp", "label": "ภาพที่ 36", "w": 400, "h": 330}, {"file": "37.webp", "label": "ภาพที่ 37", "w": 1080, "h": 720}, {"file": "38.webp", "label": "ภาพที่ 38", "w": 1080, "h": 720}, {"file": "39.webp", "label": "ภาพที่ 39", "w": 678, "h": 452}], "MC-382": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}], "MC-389": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 720}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 720}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 720}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 720, "h": 960}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 720, "h": 960}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 720, "h": 960}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 960, "h": 720}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 960, "h": 720}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 960, "h": 720}], "MC-390": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1023, "h": 767}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1023, "h": 767}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1023, "h": 767}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1023, "h": 767}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1023, "h": 767}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1023, "h": 767}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1023, "h": 767}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1023, "h": 767}], "MC-391": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 788}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 770}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 809, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 833, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 789}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 613, "h": 800}], "MC-392": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 703}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}], "MC-394": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-395": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 600, "h": 800}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-397": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 1080}], "MC-399": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 719}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 719}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 719}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 719}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 719}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 719}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 719}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 719}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 719}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 719}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 719}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 719}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 1080, "h": 719}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 1080, "h": 719}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 1080, "h": 719}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 1080, "h": 719}], "MC-398": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 811}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 811}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 811}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 811}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 811}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 811}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 811}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 811}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 811}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}], "MC-404": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}], "MC-403": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 784}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 719}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 811}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 960, "h": 720}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 960, "h": 640}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 960, "h": 766}], "MC-406": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 718, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 718, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 718, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 718}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 718}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 718, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 718, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}], "MC-407": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}], "MC-408": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 720}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 960, "h": 720}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 810, "h": 1080}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 1080, "h": 810}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 1080, "h": 810}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 1080, "h": 810}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 1080, "h": 810}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 1080, "h": 810}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 1080, "h": 810}, {"file": "19.webp", "label": "ภาพที่ 19", "w": 1080, "h": 810}], "MC-409": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 720, "h": 960}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 720, "h": 960}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 720, "h": 960}], "MC-410": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 813}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 813}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 813}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 813}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 813}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 813}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 813}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 813}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 813}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 813}], "MC-411": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 810}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 810, "h": 1080}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 810, "h": 1080}], "MC-412": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1000, "h": 666}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1000, "h": 666}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1000, "h": 666}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1000, "h": 666}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1000, "h": 666}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1000, "h": 666}], "MC-413": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 450, "h": 300}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 450, "h": 300}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 450, "h": 300}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 233, "h": 350}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 450, "h": 300}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 233, "h": 350}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 450, "h": 300}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 450, "h": 300}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 233, "h": 350}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 450, "h": 300}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 450, "h": 300}], "MC-414": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}], "MC-415": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}], "MC-416": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}], "MC-417": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 720}], "MC-426": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}], "MC-424": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}], "MC-419": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}], "MC-418": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 540, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 540, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 540, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 540, "h": 720}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 540, "h": 720}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 540, "h": 720}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 540, "h": 720}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 960, "h": 720}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 960, "h": 641}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 960, "h": 641}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 960, "h": 641}], "MC-423": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 810, "h": 1080}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 810, "h": 1080}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 810, "h": 1080}], "MC-421": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 608}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 540, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 608}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 607, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 540, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1069, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 1014}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 600, "h": 400}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 726}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 761}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 607}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1016, "h": 643}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 1080, "h": 608}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 608, "h": 1080}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 608, "h": 1080}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 1080, "h": 608}], "MC-425": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 720}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 720}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 720, "h": 960}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 960, "h": 720}], "MC-420": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 663, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 688, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 672, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 675, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 663, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 690, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 666, "h": 1080}], "MC-422": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}], "MC-429": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 811}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 811}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 810}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 810, "h": 1080}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 1080, "h": 810}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 1080, "h": 811}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 1080, "h": 812}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 810, "h": 1080}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 810, "h": 1080}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 810, "h": 1080}, {"file": "19.webp", "label": "ภาพที่ 19", "w": 1080, "h": 810}, {"file": "20.webp", "label": "ภาพที่ 20", "w": 1080, "h": 810}, {"file": "21.webp", "label": "ภาพที่ 21", "w": 1080, "h": 810}, {"file": "22.webp", "label": "ภาพที่ 22", "w": 1080, "h": 810}, {"file": "23.webp", "label": "ภาพที่ 23", "w": 1080, "h": 810}, {"file": "24.webp", "label": "ภาพที่ 24", "w": 1080, "h": 810}, {"file": "25.webp", "label": "ภาพที่ 25", "w": 1080, "h": 810}, {"file": "26.webp", "label": "ภาพที่ 26", "w": 1080, "h": 810}, {"file": "27.webp", "label": "ภาพที่ 27", "w": 1080, "h": 810}, {"file": "28.webp", "label": "ภาพที่ 28", "w": 1080, "h": 810}, {"file": "29.webp", "label": "ภาพที่ 29", "w": 1080, "h": 810}, {"file": "30.webp", "label": "ภาพที่ 30", "w": 810, "h": 1080}, {"file": "31.webp", "label": "ภาพที่ 31", "w": 810, "h": 1080}], "MC-428": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}], "MC-430": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 811}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}], "MC-431": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 865}], "MC-432": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 720, "h": 960}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 720, "h": 960}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 720, "h": 960}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 960, "h": 720}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 720, "h": 960}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 720, "h": 960}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 960, "h": 720}], "MC-433": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 810, "h": 1080}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 810, "h": 1080}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 810, "h": 1080}], "MC-434": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 810, "h": 1080}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 810, "h": 1080}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 1080, "h": 810}], "MC-435": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}], "MC-437": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}], "MC-438": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 722, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 737, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 701}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 712}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 710}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 720, "h": 960}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 720, "h": 960}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 720, "h": 960}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 720, "h": 960}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 960, "h": 720}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 720, "h": 960}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 720, "h": 960}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 720, "h": 960}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 720, "h": 960}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 720, "h": 960}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 656, "h": 960}], "MC-439": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 885, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}], "MC-440": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 919, "h": 1080}], "MC-441": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 810, "h": 1080}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 810, "h": 1080}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 1080, "h": 810}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 810, "h": 1080}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 810, "h": 1080}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 1080, "h": 810}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 810, "h": 1080}, {"file": "19.webp", "label": "ภาพที่ 19", "w": 810, "h": 1080}, {"file": "20.webp", "label": "ภาพที่ 20", "w": 1080, "h": 810}, {"file": "21.webp", "label": "ภาพที่ 21", "w": 810, "h": 1080}], "MC-442": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 792}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 785}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 785}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 788}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 796}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 821, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 807}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 806}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 819, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 794}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 798}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 815, "h": 1080}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 820, "h": 1080}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 1080, "h": 799}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 1080, "h": 775}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 823, "h": 1080}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 838, "h": 1080}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 827, "h": 1080}], "MC-443": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 540}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 540}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 540}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 540}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 540, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 540}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 540, "h": 960}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 540}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 540}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 960, "h": 540}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 960, "h": 540}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 960, "h": 566}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 540, "h": 960}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 960, "h": 540}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 540, "h": 960}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 960, "h": 540}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 540, "h": 960}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 960, "h": 580}, {"file": "19.webp", "label": "ภาพที่ 19", "w": 810, "h": 1080}, {"file": "20.webp", "label": "ภาพที่ 20", "w": 540, "h": 960}], "MC-444": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}], "MC-445": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 530, "h": 453}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 532, "h": 452}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 531, "h": 454}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 810}], "MC-446": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 607, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 810}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 810}], "MC-447": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 720}], "MC-250": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}], "MC-267": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}], "MC-343": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 720, "h": 960}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 720, "h": 960}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 720, "h": 960}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 720, "h": 960}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 720, "h": 960}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 720, "h": 960}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 720, "h": 960}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 720}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 960, "h": 720}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 960, "h": 720}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 720, "h": 960}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 960, "h": 720}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 720, "h": 960}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 720, "h": 960}], "MC-344": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}], "MC-345": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 810}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 810}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 810, "h": 1080}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 1080, "h": 810}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 810, "h": 1080}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 1080, "h": 810}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 1080, "h": 720}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 940, "h": 560}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 1080, "h": 720}], "MC-346": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 800, "h": 600}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 800, "h": 600}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 800, "h": 600}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 800, "h": 600}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 800, "h": 600}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 800, "h": 600}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 800, "h": 600}], "MC-347": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 960, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 721}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 721}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 720, "h": 960}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 720}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 763, "h": 960}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 960, "h": 718}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 727, "h": 960}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 884, "h": 960}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 542, "h": 960}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 688, "h": 406}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 812, "h": 960}], "MC-348": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 604}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 608}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 608, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 610, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 605}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 622}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 608}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 603}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 607}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 1080, "h": 608}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 1080, "h": 608}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 1080, "h": 607}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 1080, "h": 600}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 1080, "h": 810}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 1080, "h": 648}, {"file": "19.webp", "label": "ภาพที่ 19", "w": 1080, "h": 648}], "MC-427": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 960, "h": 723}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 960, "h": 723}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 960, "h": 723}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 720, "h": 960}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 960, "h": 723}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 960, "h": 723}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 960, "h": 540}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 960, "h": 540}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 960, "h": 540}], "MC-448": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}], "MC-449": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 918, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 811, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 928, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 977, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1050, "h": 1032}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 982, "h": 1043}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1041, "h": 1080}], "MC-450": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 803, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 720}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 720}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 720}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 720}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 720}], "MC-451": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 720}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 720}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 720}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 720}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 720}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 720}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 720}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 720}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 720}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 720}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 720}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 720}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 1080, "h": 720}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 621, "h": 494}], "MC-452": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 810}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 1080, "h": 810}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 1080, "h": 725}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 1080, "h": 952}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 608, "h": 1080}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 609, "h": 1080}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 1080, "h": 609}, {"file": "19.webp", "label": "ภาพที่ 19", "w": 609, "h": 1080}, {"file": "20.webp", "label": "ภาพที่ 20", "w": 609, "h": 1080}, {"file": "21.webp", "label": "ภาพที่ 21", "w": 609, "h": 1080}, {"file": "22.webp", "label": "ภาพที่ 22", "w": 609, "h": 1080}, {"file": "23.webp", "label": "ภาพที่ 23", "w": 609, "h": 1080}, {"file": "24.webp", "label": "ภาพที่ 24", "w": 609, "h": 1080}, {"file": "25.webp", "label": "ภาพที่ 25", "w": 609, "h": 1080}, {"file": "26.webp", "label": "ภาพที่ 26", "w": 609, "h": 1080}], "MC-453": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}], "MC-007": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}], "MC-011": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}], "MC-454": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 801}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 806}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 810}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 814}], "MC-455": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 811, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 811}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 811}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 811}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 811}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 811, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 811, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 811, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 811, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 811}], "MC-456": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 721}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 721}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 721}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 721}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 721}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 721}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 721}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 721}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 721}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 1080, "h": 721}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 721}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 721}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 1080, "h": 721}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 1080, "h": 721}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 1080, "h": 721}], "MC-457": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 828}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 810}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 540}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 810, "h": 1080}], "MC-458": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 608, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 608}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 608, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 608, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 608, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 608, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 608, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 1080, "h": 608}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 1080, "h": 608}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 608, "h": 1080}], "MC-459": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 608}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}], "MC-460": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 810, "h": 1080}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}], "MC-461": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 810}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 1080, "h": 810}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 1080, "h": 810}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}], "MC-462": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 810, "h": 1080}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 810, "h": 1080}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 1080, "h": 810}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 1080, "h": 810}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 1080, "h": 810}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 1080, "h": 810}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 810, "h": 1080}, {"file": "14.webp", "label": "ภาพที่ 14", "w": 810, "h": 1080}, {"file": "15.webp", "label": "ภาพที่ 15", "w": 810, "h": 1080}, {"file": "16.webp", "label": "ภาพที่ 16", "w": 810, "h": 1080}, {"file": "17.webp", "label": "ภาพที่ 17", "w": 810, "h": 1080}, {"file": "18.webp", "label": "ภาพที่ 18", "w": 810, "h": 1080}], "MC-463": [{"file": "1.webp", "label": "ภาพที่ 1", "w": 1080, "h": 809}, {"file": "2.webp", "label": "ภาพที่ 2", "w": 810, "h": 1080}, {"file": "3.webp", "label": "ภาพที่ 3", "w": 1080, "h": 810}, {"file": "4.webp", "label": "ภาพที่ 4", "w": 810, "h": 1080}, {"file": "5.webp", "label": "ภาพที่ 5", "w": 1080, "h": 810}, {"file": "6.webp", "label": "ภาพที่ 6", "w": 810, "h": 1080}, {"file": "7.webp", "label": "ภาพที่ 7", "w": 810, "h": 1080}, {"file": "8.webp", "label": "ภาพที่ 8", "w": 810, "h": 1080}, {"file": "9.webp", "label": "ภาพที่ 9", "w": 810, "h": 1080}, {"file": "10.webp", "label": "ภาพที่ 10", "w": 810, "h": 1080}, {"file": "11.webp", "label": "ภาพที่ 11", "w": 810, "h": 1080}, {"file": "12.webp", "label": "ภาพที่ 12", "w": 686, "h": 1080}, {"file": "13.webp", "label": "ภาพที่ 13", "w": 600, "h": 450}]};
/* Coming-soon rooms are listed only when free within SOON_WINDOW_DAYS; older static data is trimmed here too. */
for(let i=LISTINGS.length-1;i>=0;i--){ const a=soonFrom(LISTINGS[i]); if(a && a>soonLimitISO()) LISTINGS.splice(i,1); }


const NEARBY = {
  "ทองหล่อ": {
    "station": "BTS ทองหล่อ",
    "places": [
      {
        "name": "theCOMMONS",
        "category": "ช็อปปิ้ง",
        "station": "BTS ทองหล่อ",
        "mode": "รถ",
        "minutes": 8,
        "mapsQuery": "theCOMMONS Thonglor Bangkok",
        "x": 42,
        "y": 38
      },
      {
        "name": "CPS Coffee Sukhumvit 53",
        "category": "คาเฟ่",
        "station": "BTS ทองหล่อ",
        "mode": "เดิน",
        "minutes": 5,
        "mapsQuery": "CPS Coffee Sukhumvit 53 Thonglor Bangkok",
        "x": 72,
        "y": 32
      },
      {
        "name": "Baan Ice",
        "category": "ร้านอาหาร",
        "station": "BTS ทองหล่อ",
        "mode": "เดิน",
        "minutes": 10,
        "mapsQuery": "Baan Ice Thonglor Bangkok",
        "x": 30,
        "y": 70
      },
      {
        "name": "Rabbit Hole",
        "category": "บาร์",
        "station": "BTS ทองหล่อ",
        "mode": "เดิน",
        "minutes": 8,
        "mapsQuery": "Rabbit Hole Thonglor Bangkok",
        "x": 70,
        "y": 66
      },
      {
        "name": "Folk Lane",
        "category": "คาเฟ่",
        "station": "BTS ทองหล่อ",
        "mode": "เดิน",
        "minutes": 12,
        "mapsQuery": "Folk Lane Sukhumvit 38 Bangkok",
        "x": 52,
        "y": 56
      }
    ]
  },
  "พร้อมพงษ์": {
    "station": "BTS พร้อมพงษ์",
    "places": [
      {
        "name": "EmQuartier",
        "category": "ช็อปปิ้ง",
        "station": "BTS พร้อมพงษ์",
        "mode": "เดิน",
        "minutes": 3,
        "mapsQuery": "EmQuartier Phrom Phong Bangkok",
        "x": 42,
        "y": 38
      },
      {
        "name": "EmSphere",
        "category": "ช็อปปิ้ง",
        "station": "BTS พร้อมพงษ์",
        "mode": "เดิน",
        "minutes": 5,
        "mapsQuery": "EmSphere Phrom Phong Bangkok",
        "x": 72,
        "y": 32
      },
      {
        "name": "Audrey Cafe EmQuartier",
        "category": "คาเฟ่",
        "station": "BTS พร้อมพงษ์",
        "mode": "เดิน",
        "minutes": 4,
        "mapsQuery": "Audrey Cafe EmQuartier Bangkok",
        "x": 30,
        "y": 70
      },
      {
        "name": "สวนเบญจสิริ",
        "category": "สวน",
        "station": "BTS พร้อมพงษ์",
        "mode": "เดิน",
        "minutes": 5,
        "mapsQuery": "Benjasiri Park พร้อมพงษ์",
        "x": 70,
        "y": 66
      },
      {
        "name": "Err Urban Rustic Thai",
        "category": "ร้านอาหาร",
        "station": "BTS พร้อมพงษ์",
        "mode": "เดิน",
        "minutes": 8,
        "mapsQuery": "Err Urban Rustic Thai Sukhumvit 32 Bangkok",
        "x": 52,
        "y": 56
      }
    ]
  },
  "เอกมัย": {
    "station": "BTS เอกมัย",
    "places": [
      {
        "name": "Gateway Ekkamai",
        "category": "ช็อปปิ้ง",
        "station": "BTS เอกมัย",
        "mode": "เดิน",
        "minutes": 2,
        "mapsQuery": "Gateway Ekkamai Bangkok",
        "x": 42,
        "y": 38
      },
      {
        "name": "Donki Mall Ekkamai",
        "category": "ช็อปปิ้ง",
        "station": "BTS เอกมัย",
        "mode": "เดิน",
        "minutes": 5,
        "mapsQuery": "Donki Mall Ekkamai Bangkok",
        "x": 72,
        "y": 32
      },
      {
        "name": "Kaizen Coffee",
        "category": "คาเฟ่",
        "station": "BTS เอกมัย",
        "mode": "รถ",
        "minutes": 6,
        "mapsQuery": "Kaizen Coffee Ekkamai Bangkok",
        "x": 30,
        "y": 70
      },
      {
        "name": "Wattana Panich",
        "category": "ร้านอาหาร",
        "station": "BTS เอกมัย",
        "mode": "รถ",
        "minutes": 8,
        "mapsQuery": "Wattana Panich Ekkamai Bangkok",
        "x": 70,
        "y": 66
      },
      {
        "name": "Iron Balls Distillery & Bar",
        "category": "บาร์",
        "station": "BTS เอกมัย",
        "mode": "เดิน",
        "minutes": 10,
        "mapsQuery": "Iron Balls Ekkamai Bangkok",
        "x": 52,
        "y": 56
      }
    ]
  },
  "พระโขนง": {
    "station": "BTS พระโขนง",
    "places": [
      {
        "name": "W District",
        "category": "ช็อปปิ้ง",
        "station": "BTS พระโขนง",
        "mode": "เดิน",
        "minutes": 5,
        "mapsQuery": "W District Phra Khanong Bangkok",
        "x": 42,
        "y": 38
      },
      {
        "name": "Hands and Heart Coffee Roasters",
        "category": "คาเฟ่",
        "station": "BTS พระโขนง",
        "mode": "เดิน",
        "minutes": 10,
        "mapsQuery": "Hands and Heart Coffee Roasters Sukhumvit 67 Bangkok",
        "x": 72,
        "y": 32
      },
      {
        "name": "Épicurien French Bakery",
        "category": "คาเฟ่",
        "station": "BTS พระโขนง",
        "mode": "เดิน",
        "minutes": 5,
        "mapsQuery": "Epicurien French Bakery W District Phra Khanong",
        "x": 30,
        "y": 70
      },
      {
        "name": "Shakariki432",
        "category": "ร้านอาหาร",
        "station": "BTS พระโขนง",
        "mode": "เดิน",
        "minutes": 8,
        "mapsQuery": "Shakariki432 Phra Khanong Bangkok",
        "x": 70,
        "y": 66
      }
    ]
  },
  "อ่อนนุช": {
    "station": "BTS อ่อนนุช",
    "places": [
      {
        "name": "Lotus's อ่อนนุช",
        "category": "ช็อปปิ้ง",
        "station": "BTS อ่อนนุช",
        "mode": "เดิน",
        "minutes": 3,
        "mapsQuery": "Lotus's On Nut Bangkok",
        "x": 42,
        "y": 38
      },
      {
        "name": "ตลาดอ่อนนุช",
        "category": "ช็อปปิ้ง",
        "station": "BTS อ่อนนุช",
        "mode": "เดิน",
        "minutes": 10,
        "mapsQuery": "ตลาดอ่อนนุช On Nut Market Bangkok",
        "x": 72,
        "y": 32
      },
      {
        "name": "THE WOOD LAND",
        "category": "คาเฟ่",
        "station": "BTS อ่อนนุช",
        "mode": "เดิน",
        "minutes": 8,
        "mapsQuery": "THE WOOD LAND cafe Sukhumvit 52 On Nut Bangkok",
        "x": 30,
        "y": 70
      },
      {
        "name": "THE NEIGHBORWOOD",
        "category": "คาเฟ่",
        "station": "BTS อ่อนนุช",
        "mode": "เดิน",
        "minutes": 10,
        "mapsQuery": "THE NEIGHBORWOOD T77 On Nut Bangkok",
        "x": 70,
        "y": 66
      },
      {
        "name": "สวนหลวง ร.9",
        "category": "สวน",
        "station": "BTS อ่อนนุช",
        "mode": "รถ",
        "minutes": 20,
        "mapsQuery": "สวนหลวง ร.9 Suan Luang Rama IX Park Bangkok",
        "x": 52,
        "y": 56
      }
    ]
  },
  "อารีย์": {
    "station": "BTS อารีย์",
    "places": [
      {
        "name": "NANA Coffee Roasters",
        "category": "คาเฟ่",
        "station": "BTS อารีย์",
        "mode": "เดิน",
        "minutes": 6,
        "mapsQuery": "NANA Coffee Roasters Ari Bangkok",
        "x": 42,
        "y": 38
      },
      {
        "name": "Ongtong Khaosoi",
        "category": "ร้านอาหาร",
        "station": "BTS อารีย์",
        "mode": "เดิน",
        "minutes": 2,
        "mapsQuery": "Ongtong Khaosoi Ari Bangkok",
        "x": 72,
        "y": 32
      },
      {
        "name": "Lay Lao",
        "category": "ร้านอาหาร",
        "station": "BTS อารีย์",
        "mode": "เดิน",
        "minutes": 8,
        "mapsQuery": "Lay Lao Ari Bangkok",
        "x": 30,
        "y": 70
      },
      {
        "name": "After You Dessert Cafe La Villa Aree",
        "category": "คาเฟ่",
        "station": "BTS อารีย์",
        "mode": "เดิน",
        "minutes": 8,
        "mapsQuery": "After You La Villa Aree Bangkok",
        "x": 70,
        "y": 66
      },
      {
        "name": "GUMP'S Ari",
        "category": "ช็อปปิ้ง",
        "station": "BTS อารีย์",
        "mode": "เดิน",
        "minutes": 10,
        "mapsQuery": "GUMP'S Ari Bangkok",
        "x": 52,
        "y": 56
      }
    ]
  },
  "เจริญนคร": {
    "station": "BTS กรุงธนบุรี",
    "places": [
      {
        "name": "ICONSIAM",
        "category": "ช็อปปิ้ง",
        "station": "BTS เจริญนคร (สายสีทอง)",
        "mode": "รถไฟฟ้า",
        "minutes": 5,
        "mapsQuery": "ICONSIAM Bangkok",
        "x": 42,
        "y": 38
      },
      {
        "name": "SookSiam",
        "category": "ช็อปปิ้ง",
        "station": "BTS เจริญนคร (สายสีทอง)",
        "mode": "รถไฟฟ้า",
        "minutes": 5,
        "mapsQuery": "SookSiam ICONSIAM Bangkok",
        "x": 72,
        "y": 32
      },
      {
        "name": "After You Dessert Cafe ICONSIAM",
        "category": "คาเฟ่",
        "station": "BTS เจริญนคร (สายสีทอง)",
        "mode": "รถไฟฟ้า",
        "minutes": 5,
        "mapsQuery": "After You ICONSIAM Bangkok",
        "x": 30,
        "y": 70
      },
      {
        "name": "Nara Thai Cuisine ICONSIAM",
        "category": "ร้านอาหาร",
        "station": "BTS เจริญนคร (สายสีทอง)",
        "mode": "รถไฟฟ้า",
        "minutes": 5,
        "mapsQuery": "Nara Thai Cuisine ICONSIAM Bangkok",
        "x": 70,
        "y": 66
      },
      {
        "name": "Lhong 1919",
        "category": "ช็อปปิ้ง",
        "station": "BTS กรุงธนบุรี",
        "mode": "รถ",
        "minutes": 10,
        "mapsQuery": "Lhong 1919 Bangkok",
        "x": 52,
        "y": 56
      }
    ]
  },
  "อโศก": {
    "station": "BTS อโศก / MRT สุขุมวิท",
    "places": [
      {
        "name": "Terminal 21 Asok",
        "category": "ช็อปปิ้ง",
        "station": "BTS อโศก / MRT สุขุมวิท",
        "mode": "เดิน",
        "minutes": 2,
        "mapsQuery": "Terminal 21 Asok Bangkok",
        "x": 42,
        "y": 38
      },
      {
        "name": "After You Dessert Cafe Terminal 21 Asok",
        "category": "คาเฟ่",
        "station": "BTS อโศก / MRT สุขุมวิท",
        "mode": "เดิน",
        "minutes": 3,
        "mapsQuery": "After You Terminal 21 Asok Bangkok",
        "x": 72,
        "y": 32
      },
      {
        "name": "Cabbages & Condoms",
        "category": "ร้านอาหาร",
        "station": "BTS อโศก",
        "mode": "เดิน",
        "minutes": 8,
        "mapsQuery": "Cabbages and Condoms Sukhumvit 12 Bangkok",
        "x": 30,
        "y": 70
      },
      {
        "name": "Bartels Asok",
        "category": "คาเฟ่",
        "station": "BTS อโศก",
        "mode": "เดิน",
        "minutes": 8,
        "mapsQuery": "Bartels Asok Bangkok",
        "x": 70,
        "y": 66
      },
      {
        "name": "สวนเบญจกิติ",
        "category": "สวน",
        "station": "MRT ศูนย์การประชุมแห่งชาติสิริกิติ์",
        "mode": "รถไฟฟ้า",
        "minutes": 5,
        "mapsQuery": "Benjakitti Forest Park Bangkok",
        "x": 52,
        "y": 56
      }
    ]
  },
  "พระราม 9": {
    "station": "MRT พระราม 9",
    "places": [
      {
        "name": "เซ็นทรัลพระราม 9",
        "category": "ช็อปปิ้ง",
        "station": "MRT พระราม 9",
        "mode": "เดิน",
        "minutes": 4,
        "mapsQuery": "Central Rama 9 Bangkok",
        "x": 42,
        "y": 38
      },
      {
        "name": "ฮั่วเซ่งฮง เซ็นทรัลพระราม 9",
        "category": "ร้านอาหาร",
        "station": "MRT พระราม 9",
        "mode": "เดิน",
        "minutes": 5,
        "mapsQuery": "Hua Seng Hong Central Rama 9 Bangkok",
        "x": 72,
        "y": 32
      },
      {
        "name": "ฟอร์จูนทาวน์",
        "category": "ช็อปปิ้ง",
        "station": "MRT พระราม 9",
        "mode": "เดิน",
        "minutes": 8,
        "mapsQuery": "Fortune Town Rama 9 Bangkok",
        "x": 30,
        "y": 70
      },
      {
        "name": "After You Dessert Cafe Esplanade Ratchadapisek",
        "category": "คาเฟ่",
        "station": "MRT ศูนย์วัฒนธรรมแห่งประเทศไทย",
        "mode": "รถไฟฟ้า",
        "minutes": 5,
        "mapsQuery": "After You Esplanade Ratchadapisek Bangkok",
        "x": 70,
        "y": 66
      }
    ]
  },
  "บางนา": {
    "station": "BTS บางนา",
    "places": [
      {
        "name": "เซ็นทรัล บางนา",
        "category": "ช็อปปิ้ง",
        "station": "BTS บางนา",
        "mode": "เดิน",
        "minutes": 8,
        "mapsQuery": "Central Bangna Bangkok",
        "x": 42,
        "y": 38
      },
      {
        "name": "BITEC",
        "category": "ช็อปปิ้ง",
        "station": "BTS บางนา",
        "mode": "เดิน",
        "minutes": 5,
        "mapsQuery": "BITEC Bang Na Bangkok",
        "x": 72,
        "y": 32
      },
      {
        "name": "SAMA Garden",
        "category": "สวน",
        "station": "BTS บางนา",
        "mode": "เดิน",
        "minutes": 8,
        "mapsQuery": "SAMA Garden BITEC Bang Na Bangkok",
        "x": 30,
        "y": 70
      },
      {
        "name": "เมกาบางนา",
        "category": "ช็อปปิ้ง",
        "station": "BTS อุดมสุข",
        "mode": "รถ",
        "minutes": 15,
        "mapsQuery": "Mega Bangna Bangkok",
        "x": 70,
        "y": 66
      },
      {
        "name": "After You Dessert Cafe Megabangna",
        "category": "คาเฟ่",
        "station": "BTS อุดมสุข",
        "mode": "รถ",
        "minutes": 15,
        "mapsQuery": "After You Mega Bangna Bangkok",
        "x": 52,
        "y": 56
      }
    ]
  }
};
const NEARBY_NOTE = "ระยะเวลาโดยประมาณ คำนวณจากสถานีรถไฟฟ้า";

const AREAS = ["ทองหล่อ", "พร้อมพงษ์", "เอกมัย", "พระโขนง", "อ่อนนุช", "อโศก", "อารีย์", "พระราม 9", "เจริญนคร", "บางนา"];
const ALL_AREAS = AREAS.concat(["ชิดลม", "พระราม 4", "สามย่าน-สีลม", "ห้วยขวาง"]);

const AREA_PROFILES = {
  "ทองหล่อ": { line:"BTS สายสุขุมวิท", station:"BTS ทองหล่อ", walkTypical:5, vibe:"ย่านไลฟ์สไตล์บนเส้นสุขุมวิท ร้านอาหารรอบสถานีคึกคักยามเย็น", travel:"ขึ้นรถไฟฟ้าสายสีเขียวได้ที่สถานีทองหล่อ ต่อสถานีใกล้เคียงได้โดยไม่ต้องเปลี่ยนสาย", lifestyle:"บรรยากาศย่านเน้นร้านอาหารและพื้นที่นั่งเล่นในซอย เหมาะกับคนที่อยากได้ทั้งความสะดวกและการออกไปหาอะไรกินใกล้บ้าน", nearby:[
    {name:"สถานี BTS ทองหล่อ", kind:"รถไฟฟ้า", walk:5, mode:"เดิน", x:34, y:74},
    {name:"ลานอาหารชุมชน", kind:"อาหาร", walk:6, mode:"เดิน", x:68, y:40},
    {name:"สวนสาธารณะในซอย", kind:"สวน", walk:9, mode:"เดิน", x:28, y:36},
    {name:"คลินิกใกล้สถานี", kind:"สุขภาพ", walk:7, mode:"เดิน", x:72, y:68},
    {name:"ศูนย์การค้าในย่าน", kind:"ช้อปปิ้ง", walk:11, mode:"เดิน", x:30, y:72}
  ]},
  "เอกมัย": { line:"BTS สายสุขุมวิท", station:"BTS เอกมัย", walkTypical:4, vibe:"บรรยากาศอยู่อาศัยสงบกว่าย่านข้างเคียง แต่ยังเดินทางต่อบนเส้นเดียวกันได้สะดวก", travel:"สถานี BTS เอกมัยอยู่บนสายสีเขียว ต่อเข้ากลางเมืองหรือลงไปย่านอื่นบนเส้นสุขุมวิทได้ตรงๆ", lifestyle:"ซอยค่อนข้างเงียบ มีร้านกาแฟและพื้นที่สีเขียวขนาดย่อม เหมาะกับคนที่อยู่อาศัยยาว", nearby:[
    {name:"สถานี BTS เอกมัย", kind:"รถไฟฟ้า", walk:4, mode:"เดิน", x:34, y:74},
    {name:"สวนออกกำลังกาย", kind:"สวน", walk:7, mode:"เดิน", x:26, y:38},
    {name:"ตลาดเช้าชุมชน", kind:"ตลาด", walk:8, mode:"เดิน", x:70, y:34},
    {name:"คลินิกใกล้สถานี", kind:"สุขภาพ", walk:6, mode:"เดิน", x:74, y:70},
    {name:"ร้านหนังสือชุมชน", kind:"ไลฟ์สไตล์", walk:10, mode:"เดิน", x:32, y:74}
  ]},
  "พระโขนง": { line:"BTS สายสุขุมวิท", station:"BTS พระโขนง", walkTypical:5, vibe:"ย่านที่กำลังเติบโตบนเส้นเดียวกับอ่อนนุชและเอกมัย ตัวเลือกห้องในช่วงงบกลางค่อนข้างหลากหลาย", travel:"ขึ้น BTS พระโขนง แล้วเลื่อนบนสายสีเขียวได้ทั้งขึ้นเหนือและลงใต้โดยไม่เปลี่ยนสาย", lifestyle:"รอบสถานีมีตลาดและร้านอาหารท้องถิ่น บรรยากาศเป็นย่านอยู่อาศัยมากกว่าย่านเที่ยวกลางคืน", nearby:[
    {name:"สถานี BTS พระโขนง", kind:"รถไฟฟ้า", walk:4, mode:"เดิน", x:34, y:74},
    {name:"ตลาดเช้าชุมชน", kind:"ตลาด", walk:6, mode:"เดิน", x:68, y:36},
    {name:"สวนสาธารณะในซอย", kind:"สวน", walk:9, mode:"เดิน", x:26, y:40},
    {name:"คลินิกใกล้สถานี", kind:"สุขภาพ", walk:7, mode:"เดิน", x:76, y:66},
    {name:"ลานอาหารชุมชน", kind:"อาหาร", walk:8, mode:"เดิน", x:30, y:74}
  ]},
  "อ่อนนุช": { line:"BTS สายสุขุมวิท", station:"BTS อ่อนนุช", walkTypical:5, vibe:"ย่านอยู่อาศัยที่ใช้ชีวิตประจำวันได้ครบ รอบสถานีมีตลาดและร้านค้า", travel:"สถานี BTS อ่อนนุชอยู่บนสายสีเขียว เดินทางเข้ากลางเมืองได้โดยตรง และต่อลงใต้ได้ต่อเนื่อง", lifestyle:"รอบสถานีมีตลาดเช้า ร้านอาหารในซอย และสวนชุมชน เหมาะกับคนที่อยากได้ความสะดวกแบบไม่ต้องอยู่ใจกลางที่สุด", nearby:[
    {name:"สถานี BTS อ่อนนุช", kind:"รถไฟฟ้า", walk:3, mode:"เดิน", x:34, y:74},
    {name:"ตลาดเช้าชุมชน", kind:"ตลาด", walk:6, mode:"เดิน", x:70, y:34},
    {name:"สวนสาธารณะในซอย", kind:"สวน", walk:8, mode:"เดิน", x:26, y:38},
    {name:"คลินิกใกล้สถานี", kind:"สุขภาพ", walk:7, mode:"เดิน", x:76, y:68},
    {name:"ศูนย์การค้าในย่าน", kind:"ช้อปปิ้ง", walk:12, mode:"เดิน", x:30, y:74}
  ]},
  "อโศก": { line:"BTS สายสุขุมวิท", station:"BTS อโศก", walkTypical:5, vibe:"ใจกลางเมือง เชื่อมต่อได้หลายเส้นทาง เน้นความสะดวกในการเดินทางเป็นหลัก", travel:"สถานี BTS อโศกเชื่อมต่อพื้นที่กลางสุขุมวิทได้เร็ว และต่อรถไฟฟ้าสายอื่นในระยะเดินได้", lifestyle:"รอบสถานีหนาแน่นด้วยอาคารสำนักงานและร้านอาหาร เหมาะกับคนที่อยากอยู่ใกล้ที่ทำงาน", nearby:[
    {name:"สถานี BTS อโศก", kind:"รถไฟฟ้า", walk:4, mode:"เดิน", x:34, y:74},
    {name:"ลานอาหารชุมชน", kind:"อาหาร", walk:5, mode:"เดิน", x:70, y:36},
    {name:"สวนสาธารณะในซอย", kind:"สวน", walk:10, mode:"เดิน", x:24, y:40},
    {name:"คลินิกใกล้สถานี", kind:"สุขภาพ", walk:6, mode:"เดิน", x:76, y:70},
    {name:"ศูนย์การค้าในย่าน", kind:"ช้อปปิ้ง", walk:8, mode:"เดิน", x:28, y:74}
  ]},
  "อารีย์": { line:"BTS สายสุขุมวิท", station:"BTS อารีย์", walkTypical:4, vibe:"บรรยากาศย่านคาเฟ่และที่อยู่อาศัยระยะยาว", travel:"ขึ้น BTS อารีย์ บนสายสีเขียว เดินทางเข้าสยามและต่อลงใต้ได้โดยไม่ต้องย้ายสาย", lifestyle:"ซอยเดินเล่นได้ มีร้านกาแฟและพื้นที่สีเขียวขนาดย่อม เหมาะกับคนที่อยากได้จังหวะช้ากว่าย่านธุรกิจ", nearby:[
    {name:"สถานี BTS อารีย์", kind:"รถไฟฟ้า", walk:4, mode:"เดิน", x:34, y:74},
    {name:"ร้านหนังสือชุมชน", kind:"ไลฟ์สไตล์", walk:6, mode:"เดิน", x:68, y:34},
    {name:"สวนออกกำลังกาย", kind:"สวน", walk:8, mode:"เดิน", x:26, y:38},
    {name:"คลินิกใกล้สถานี", kind:"สุขภาพ", walk:7, mode:"เดิน", x:74, y:68},
    {name:"ลานอาหารชุมชน", kind:"อาหาร", walk:5, mode:"เดิน", x:30, y:74}
  ]},
  "พระราม 9": { line:"MRT สายสีน้ำเงิน", station:"MRT พระราม 9", walkTypical:6, vibe:"ย่านธุรกิจฝั่งตะวันออก โทนสงบ ใกล้สถานีใต้ดินมากกว่าสายสีเขียว", travel:"ใช้ MRT พระราม 9 เป็นหลัก แล้วต่อสายสีน้ำเงินเข้ากลางเมืองหรือออกนอกได้", lifestyle:"รอบสถานีมีอาคารสำนักงานและพื้นที่พักรับประทานอาหาร เหมาะกับคนที่ทำงานในย่านนี้", nearby:[
    {name:"สถานี MRT พระราม 9", kind:"รถไฟฟ้า", walk:6, mode:"เดิน", x:34, y:74},
    {name:"ศูนย์การค้าในย่าน", kind:"ช้อปปิ้ง", walk:8, mode:"เดิน", x:70, y:34},
    {name:"สวนสาธารณะในซอย", kind:"สวน", walk:11, mode:"เดิน", x:24, y:40},
    {name:"คลินิกใกล้สถานี", kind:"สุขภาพ", walk:7, mode:"เดิน", x:76, y:68},
    {name:"ลานอาหารชุมชน", kind:"อาหาร", walk:6, mode:"เดิน", x:30, y:74}
  ]},
  "เจริญนคร": { line:"BTS สายสีทอง", station:"BTS กรุงธนบุรี", walkTypical:10, vibe:"ย่านริมแม่น้ำฝั่งธนบุรี บรรยากาศอยู่อาศัยริมน้ำและเดินทางเข้าสาทรได้", travel:"ใช้ BTS กรุงธนบุรีเป็นสถานีหลัก แล้วต่อเข้าสายอื่นหรือเดินทางต่อเข้าเมืองได้", lifestyle:"รอบย่านมีทางเดินริมน้ำ ร้านอาหาร และพื้นที่พักผ่อน เหมาะกับคนที่อยากได้อากาศโล่งกว่าย่านกลาง", nearby:[
    {name:"สถานี BTS กรุงธนบุรี", kind:"รถไฟฟ้า", walk:10, mode:"เดิน", x:34, y:74},
    {name:"ทางเดินริมน้ำชุมชน", kind:"ไลฟ์สไตล์", walk:8, mode:"เดิน", x:70, y:36},
    {name:"สวนสาธารณะในซอย", kind:"สวน", walk:9, mode:"เดิน", x:26, y:40},
    {name:"คลินิกใกล้สถานี", kind:"สุขภาพ", walk:11, mode:"เดิน", x:76, y:68},
    {name:"ลานอาหารชุมชน", kind:"อาหาร", walk:7, mode:"เดิน", x:30, y:74}
  ]},
  "บางนา": { line:"BTS สายสุขุมวิท", station:"BTS บางนา", walkTypical:7, vibe:"ย่านตะวันออกใกล้ทางขึ้นลงเมืองและรถไฟฟ้าสายสีเขียว", travel:"ขึ้น BTS บางนา แล้วย้อนเข้ากลางเมืองบนสายสีเขียวได้ตลอดเส้น", lifestyle:"พื้นที่กว้างกว่าย่านในเมือง มีตลาดและร้านอาหารครอบครัวในระยะเดินหรือต่อรถสั้นๆ", nearby:[
    {name:"สถานี BTS บางนา", kind:"รถไฟฟ้า", walk:7, mode:"เดิน", x:34, y:74},
    {name:"ตลาดเช้าชุมชน", kind:"ตลาด", walk:8, mode:"เดิน", x:70, y:34},
    {name:"สวนออกกำลังกาย", kind:"สวน", walk:9, mode:"เดิน", x:26, y:40},
    {name:"คลินิกใกล้สถานี", kind:"สุขภาพ", walk:8, mode:"เดิน", x:76, y:68},
    {name:"ลานอาหารชุมชน", kind:"อาหาร", walk:6, mode:"เดิน", x:30, y:74}
  ]},
  "พร้อมพงษ์": { line:"BTS สายสุขุมวิท", station:"BTS พร้อมพงษ์", walkTypical:6, vibe:"ย่านกลางสุขุมวิท เดินทางต่อบนสายสีเขียวได้สะดวก", travel:"สถานี BTS พร้อมพงษ์อยู่บนสายสีเขียว ต่อขึ้นเหนือหรือลงใต้ได้โดยไม่ต้องเปลี่ยนสาย", lifestyle:"รอบสถานีมีสวน ร้านอาหาร และแหล่งไลฟ์สไตล์ในระยะเดิน เหมาะกับครอบครัวหรือคนที่อยากได้พื้นที่มากขึ้น", nearby:[
    {name:"สถานี BTS พร้อมพงษ์", kind:"รถไฟฟ้า", walk:6, mode:"เดิน", x:34, y:74},
    {name:"สวนสาธารณะในซอย", kind:"สวน", walk:8, mode:"เดิน", x:26, y:38},
    {name:"ลานอาหารชุมชน", kind:"อาหาร", walk:5, mode:"เดิน", x:70, y:34},
    {name:"คลินิกใกล้สถานี", kind:"สุขภาพ", walk:7, mode:"เดิน", x:76, y:68},
    {name:"ศูนย์การค้าในย่าน", kind:"ช้อปปิ้ง", walk:9, mode:"เดิน", x:30, y:74}
  ]}
};

const GALLERY_SCENES = [
  { id:"living", label:"ห้องนั่งเล่น" },
  { id:"kitchen", label:"ครัว" },
  { id:"bedroom", label:"ห้องนอน" },
  { id:"balcony", label:"ระเบียง" }
];

let homeArea = "อ่อนนุช";
let hoodPin = 0;
let galleryIdx = 0;

const TH_MONTHS = ["ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];
function thDate(iso){
  const [y,m,d] = iso.split("-").map(Number);
  return `${d} ${TH_MONTHS[m-1]} ${y+543}`;
}
function money(n){ return n.toLocaleString("th-TH"); }
function vsMarket(l){
  const pct = Math.round(((l.avg - l.price) / l.avg) * 100);
  if (pct >= 2) return { kind:"good", text:`ถูกกว่าค่าเฉลี่ยในโครงการ ${pct}%`, pct };
  if (pct <= -2) return { kind:"high", text:`สูงกว่าค่าเฉลี่ยในโครงการ ${Math.abs(pct)}%`, pct };
  return { kind:"mid", text:"ใกล้เคียงค่าเฉลี่ยในโครงการ", pct };
}
function pos(price, min, max){
  const p = (price - min) / (max - min);
  return Math.min(92, Math.max(8, p * 100));
}
function artHTML(art, scene){
  const sc = scene || "living";
  return `<div class="art c${art%6} scene-${sc}" aria-hidden="true">
    <div class="sky"></div><div class="wall"></div><div class="floor"></div>
    <div class="win"></div><div class="sill"></div>
    <div class="sofa"></div><div class="plant"></div>
    <div class="counter"></div><div class="cabinet"></div>
    <div class="bed"></div><div class="pillow"></div>
    <div class="rail"></div><div class="city"></div>
  </div>`;
}
function tagsHTML(l){
  return `<div class="tags">
    ${l.transit && l.walk!=null ? `<span class="tag bts">${l.walk} นาทีถึง ${l.transit}</span>` : (l.transit?`<span class="tag bts">${l.transit}</span>`:"")}
    <span class="tag">${[l.sizeLabel || (l.size ? l.size+" ตร.ม." : ""), l.beds].filter(Boolean).join(" · ")}</span>
  </div>`;
}
function mktHTML(l, wide){
  const v = vsMarket(l);
  const now = pos(l.price, l.min, l.max);
  const avg = pos(l.avg, l.min, l.max);
  return `<div class="${wide?"mkt-box":"mkt-mini"}">
    <div class="mkt-caption ${v.kind}">${v.text} <span class="ex">ตัวเลขตัวอย่าง</span></div>
    <div class="bar" title="ช่วงราคาจำลองในโครงการเดียวกัน">
      <i class="rng"></i>
      <i class="avg" style="left:${avg}%"></i>
      <i class="now" style="left:${now}%"></i>
    </div>
    ${wide ? `<div class="mkt-scale"><span>ต่ำสุด ${money(l.min)}</span><span>เฉลี่ย ${money(l.avg)}</span><span>สูงสุด ${money(l.max)}</span></div>` : ``}
  </div>`;
}
/* Airbnb-style map-pin tile on the card photo. Hidden by CSS until map-fab.js knows the project has verified coordinates. */
function mapTileHTML(l){
  return `<button type="button" class="card-map" data-map-project="${escapeHtml(l.project)}" aria-label="ดูตำแหน่งบนแผนที่" title="ดูตำแหน่งบนแผนที่"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-10.2A7 7 0 1 0 5 10.8C5 14.8 12 21 12 21z"/><circle cx="12" cy="11" r="2.4"/></svg></button>`;
}
function cardHTML(l, score, breakdown){
  const href = roomHref(l.id);
  const alt = `ห้อง ${l.project} ย่าน${l.area}`;
  const files = (PHOTOS[l.id]||[]).slice(0,5);
  const soon = soonFrom(l);
  const dual = saleForRoom(l.id);
  const statusBadge = verifiedBadgeHTML(l);
  const badgeTag = dual ? dualBadgeHTML() + statusBadge : statusBadge;
  let media;
  const isMobCard = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(max-width: 1023px)").matches;
  const cardSrc = (file) => {
    const u = photoUrl(l.id, file);
    return u; // m4: full-size images on mobile (owner request); memory bounded by the mobile image window below
  };
  if(files.length>1 && !isMobCard){
    const figs = files.map((p,i)=>{
      const src = cardSrc(p.file);
      const imgAttr = i===0 ? `src="${src}"` : `data-src="${src}"`;
      return `<figure class="card-slide"><img ${imgAttr} alt="${alt} ภาพที่ ${i+1}" width="800" height="450" loading="lazy" decoding="async" draggable="false"></figure>`;
    }).join("");
    const dots = files.map((_,i)=>`<button type="button" class="card-dot${i===0?" on":""}" aria-label="ภาพที่ ${i+1}" aria-current="${i===0?"true":"false"}"></button>`).join("");
    media = `<div class="card-slider" data-card-slider data-listing="${l.id}">
      <a class="card-track" draggable="false" href="${href}" aria-label="ดูห้อง ${l.project}">${figs}</a>
      ${score!=null?`<span class="score-pill"><span>เข้ากัน</span>${score}%</span>`:""}
      ${badgeTag}
      ${mapTileHTML(l)}
      <div class="card-dots">${dots}</div>
    </div>`;
  } else {
    const src = files[0] ? cardSrc(files[0].file) : coverSrc(l.id);
    media = `<div class="cover" data-listing="${l.id}">
      ${src?`<a href="${href}"><img class="cover-photo" src="${src}" alt="${alt}" width="800" height="450" loading="lazy" decoding="async"></a>`:""}
      ${score!=null?`<span class="score-pill"><span>เข้ากัน</span>${score}%</span>`:""}
      ${badgeTag}
      ${mapTileHTML(l)}
    </div>`;
  }
  const bits = [l.area, l.type||l.beds, l.sizeLabel || (l.size?`${l.size} ตร.ม.`:null)];
  const shuttleIds = new Set(["MC-004","MC-007","MC-008","MC-009","MC-011","MC-012","MC-019"]);
  const sh = shuttleIds.has(l.id) || l.shuttle;
  if(l.walk!=null && l.transit) bits.push(`${l.walk} นาทีถึง ${l.transit}` + (sh ? " · มีรถ shuttle" : ""));
  else if(l.transit) bits.push("ใกล้ " + l.transit + (sh ? " · มีรถ shuttle" : ""));
  const meta = bits.filter(Boolean).join(" · ");
  let matchBits = "";
  if(score!=null && breakdown && breakdown.length){
    const ok = breakdown.filter(i=>i.ok);
    matchBits = `<div class="match-meta"><span class="match-frac">ตรง ${ok.length} จาก ${breakdown.length} ข้อ</span></div>`
      + (ok.length ? `<div class="match-tags">${ok.map(i=>`<span class="match-tag">✓ ${i.label}</span>`).join("")}</div>` : "");
  }
  return `<article class="card">
    ${media}
    <a class="card-body" href="${href}">
      <h3>${l.project}</h3>
      ${dual ? dualPriceHTML(dual.salePrice, l.price) : `<div class="price">${money(l.price)} บาท/เดือน${l.price && l.size ? ` <span class="mc-psm mc-psm-card" data-i18n-skip>฿${money(Math.round(l.price/l.size))}/ตร.ม.</span>` : ""}</div>`}
      <div class="meta">${meta}</div>
      ${matchBits}
    </a>
  </article>`;
}
function nearbyPlaces(area){
  const block = NEARBY[area];
  return block ? block.places.slice() : [];
}
function areaNearby(area){
  return nearbyPlaces(area).map(n => Object.assign({ kind:n.category, walk:n.minutes }, n));
}
function mapsUrl(p){
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(p.mapsQuery || (p.name + " Bangkok"));
}
function placeTime(p){
  const verb = p.mode || "เดิน";
  return verb + "ประมาณ " + p.minutes + " นาที";
}
const PLACE_PHOTOS = [
  {
    "slug": "benchasiri-park",
    "file": "images/places/benchasiri-park.webp",
    "names": [
      "Benchasiri Park",
      "สวนเบญจสิริ"
    ],
    "author": "Slyronit",
    "license": "CC BY-SA 4.0",
    "credit": "Slyronit / CC BY-SA 4.0",
    "w": 1200,
    "h": 900
  },
  {
    "slug": "emquartier",
    "file": "images/places/emquartier.webp",
    "names": [
      "EmQuartier"
    ],
    "author": "กสิณธร ราชโอรส",
    "license": "CC BY-SA 4.0",
    "credit": "กสิณธร ราชโอรส / CC BY-SA 4.0",
    "w": 1200,
    "h": 901
  },
  {
    "slug": "emsphere",
    "file": "images/places/emsphere.webp",
    "names": [
      "EmSphere"
    ],
    "author": "Dharmadana",
    "license": "CC BY 4.0",
    "credit": "Dharmadana / CC BY 4.0",
    "w": 1200,
    "h": 900
  },
  {
    "slug": "terminal-21-asok",
    "file": "images/places/terminal-21-asok.webp",
    "names": [
      "Terminal 21 Asok"
    ],
    "author": "Sry85",
    "license": "CC BY-SA 3.0",
    "credit": "Sry85 / CC BY-SA 3.0",
    "w": 1200,
    "h": 900
  },
  {
    "slug": "gateway-ekkamai",
    "file": "images/places/gateway-ekkamai.webp",
    "names": [
      "Gateway Ekamai",
      "Gateway Ekkamai"
    ],
    "author": "Amin",
    "license": "CC BY-SA 4.0",
    "credit": "Amin / CC BY-SA 4.0",
    "w": 1200,
    "h": 1600
  },
  {
    "slug": "iconsiam",
    "file": "images/places/iconsiam.webp",
    "names": [
      "ICONSIAM"
    ],
    "author": "Slyronit",
    "license": "CC BY-SA 4.0",
    "credit": "Slyronit / CC BY-SA 4.0",
    "w": 1200,
    "h": 900
  },
  {
    "slug": "lhong-1919",
    "file": "images/places/lhong-1919.webp",
    "names": [
      "Lhong 1919"
    ],
    "author": "Supanut Arunoprayote",
    "license": "CC BY 4.0",
    "credit": "Supanut Arunoprayote / CC BY 4.0",
    "w": 1200,
    "h": 650
  },
  {
    "slug": "central-bangna",
    "file": "images/places/central-bangna.webp",
    "names": [
      "เซ็นทรัล บางนา"
    ],
    "author": "กสิณธร ราชโอรส",
    "license": "CC BY-SA 4.0",
    "credit": "กสิณธร ราชโอรส / CC BY-SA 4.0",
    "w": 1200,
    "h": 901
  },
  {
    "slug": "benjakitti-park",
    "file": "images/places/benjakitti-park.webp",
    "names": [
      "สวนเบญจกิติ"
    ],
    "author": "Slyronit",
    "license": "CC BY-SA 4.0",
    "credit": "Slyronit / CC BY-SA 4.0",
    "w": 1200,
    "h": 900
  },
  {
    "slug": "suan-luang-rama-9",
    "file": "images/places/suan-luang-rama-9.webp",
    "names": [
      "สวนหลวง ร.9"
    ],
    "author": "Boonlert",
    "license": "CC0",
    "credit": "Boonlert / CC0",
    "w": 1200,
    "h": 865
  },
  {
    "slug": "central-rama-9",
    "file": "images/places/central-rama-9.webp",
    "names": [
      "เซ็นทรัลพระราม 9"
    ],
    "author": "Magnamonkun",
    "license": "CC BY 3.0",
    "credit": "Magnamonkun / CC BY 3.0",
    "w": 1200,
    "h": 717
  },
  {
    "slug": "bitec",
    "file": "images/places/bitec.webp",
    "names": [
      "BITEC"
    ],
    "author": "Pescov",
    "license": "CC BY-SA 4.0",
    "credit": "Pescov / CC BY-SA 4.0",
    "w": 600,
    "h": 450
  },
  {
    "slug": "mega-bangna",
    "file": "images/places/mega-bangna.webp",
    "names": [
      "เมกาบางนา",
      "Mega Bangna"
    ],
    "author": "Sry85",
    "license": "CC BY-SA 4.0",
    "credit": "Sry85 / CC BY-SA 4.0",
    "w": 600,
    "h": 450
  }
];
function placePhotoFor(name){
  const key = String(name||"").trim().toLowerCase();
  return PLACE_PHOTOS.find(p => (p.names||[]).some(n => String(n).trim().toLowerCase()===key)) || null;
}
function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
}
let famousFilter = { hood:"all", detail:"all" };
const FAMOUS_CHIPS = [
  ["all","ทั้งหมด"],
  ["ร้านอาหาร","ร้านอาหาร"],
  ["คาเฟ่","คาเฟ่"],
  ["บาร์","บาร์"],
  ["ช็อปปิ้ง","ช็อปปิ้ง"],
  ["สวน","สวน"]
];
function iconCafe(){ return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8.5h11.5v6.2A4.3 4.3 0 0 1 12.2 19H9.3A4.3 4.3 0 0 1 5 14.7V8.5z"/><path d="M16.5 10h2.2a2.4 2.4 0 1 1 0 4.8h-2.2"/><path d="M8.2 3.2c.2 1.1-.3 1.8-.3 2.7M11.5 3.2c.2 1.1-.3 1.8-.3 2.7M14.8 3.2c.2 1.1-.3 1.8-.3 2.7"/><path d="M5 20.5h11.5"/></svg>`; }
function iconFork(){ return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3v7M4.6 3v5.2A1.4 1.4 0 0 0 6 9.6h0A1.4 1.4 0 0 0 7.4 8.2V3M7.4 3v7M6 9.6V21M15.5 3v18M15.5 3c3.2 1.4 4.4 4.2 4.4 7.4h-4.4"/></svg>`; }
function iconGlass(){ return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12L12 13 6 4z"/><path d="M12 13v6.2"/><path d="M8 21h8"/></svg>`; }
function iconBag(){ return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.3 11.2c0-4.3 2.4-6.4 3.7-6.4s2.4 2.1 2.4 4.2"/><path d="M11.7 11.2c0-4.3 2.4-6.4 3.7-6.4s2.4 2.1 2.4 4.2"/><path d="M5.6 11.2h12.8l-1.2 10.3H6.8L5.6 11.2z"/></svg>`; }
function placeKindIcon(kind){
  if(kind==="รถไฟฟ้า") return iconTransit();
  if(kind==="สวน") return iconLeaf();
  if(kind==="คาเฟ่") return iconCafe();
  if(kind==="ร้านอาหาร") return iconFork();
  if(kind==="บาร์") return iconGlass();
  if(kind==="ช็อปปิ้ง") return iconBag();
  return iconPin();
}
function famousHTML(area, scope){
  const all = areaNearby(area);
  const filt = famousFilter[scope] || "all";
  const rows = filt==="all" ? all : all.filter(p => p.category===filt);
  const chips = FAMOUS_CHIPS.map(([id,label])=>{
    const n = id==="all" ? all.length : all.filter(p=>p.category===id).length;
    if (id!=="all" && n===0) return "";
    return `<button type="button" class="chip ${filt===id?"on":""}" data-famous-filter="${id}" data-famous-scope="${scope}" aria-pressed="${filt===id?"true":"false"}">${label} (${n})</button>`;
  }).join("");
  const withPhoto = rows.filter(p => placePhotoFor(p.name));
  const withoutPhoto = rows.filter(p => !placePhotoFor(p.name));
  const ordered = withPhoto.concat(withoutPhoto);
  const usedPhotos = [];
  withPhoto.forEach(p => {
    const ph = placePhotoFor(p.name);
    if (ph && !usedPhotos.some(u => u.slug===ph.slug)) usedPhotos.push(ph);
  });
  const cards = ordered.length ? ordered.map(p => {
    const photo = placePhotoFor(p.name);
    const body = `<div class="famous-body"><div class="cat">${escapeHtml(p.category)}</div><h3>${escapeHtml(p.name)}</h3><div class="time">${escapeHtml(placeTime(p))} · จาก ${escapeHtml(p.station||"")}</div><a class="maps" href="${mapsUrl(p)}" target="_blank" rel="noopener noreferrer">เปิดใน Google Maps</a></div>`;
    if (photo) {
      return `<article class="famous-card has-photo"><div class="famous-media"><img src="${SITE_BASE}${photo.file}" alt="${escapeHtml(p.name)}" width="${photo.w}" height="${photo.h}" loading="lazy" decoding="async"><span class="place-photo-credit">${escapeHtml(photo.credit)}</span></div>${body}</article>`;
    }
    return `<article class="famous-card is-text">${body}</article>`;
  }).join("") : `<div class="famous-empty">ยังไม่มีรายการในหมวดนี้สำหรับย่าน${area}</div>`;
  const photoNotes = usedPhotos.length ? `<details class="place-photo-notes"><summary>เครดิตภาพ</summary><p>ภาพ: ${usedPhotos.map(ph => `${escapeHtml(ph.author)} (${escapeHtml(ph.names[0])}), ${escapeHtml(ph.license)}, Wikimedia Commons`).join(" · ")}</p></details>` : "";
  return `
  <section class="famous" id="famous-${scope}">
    <div class="eyebrow">ร้านดังใกล้คอนโด</div>
    <h2>ร้านอาหาร คาเฟ่ และจุดฮิตใกล้สถานี</h2>
    <p class="lead-note">สถานที่เหล่านี้เป็นร้านและสถานที่จริงที่เปิดให้บริการ ${NEARBY_NOTE}</p>
    <div class="famous-filters" aria-label="กรองประเภทร้าน">${chips}</div>
    <div class="famous-grid">${cards}</div>
    <p class="famous-disclaimer">${NEARBY_NOTE} ระยะทางคิดจากสถานีรถไฟฟ้า ไม่ใช่จากอาคารคอนโด และไม่มีคะแนนหรือจำนวนรีวิวสมมติ</p>
    ${photoNotes}
  </section>`;
}
function iconTransit(){ return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11h16M6 11V8a4 4 0 014-4h4a4 4 0 014 4v3"/><path d="M6 16h.01M18 16h.01M5 11v5h14v-5"/><path d="M3 20h3M18 20h3"/></svg>`; }
function iconWalk(){ return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="2"/><path d="M9 22l3-7 3 7M8 13l4-2 2 3 3 1"/></svg>`; }
function iconPin(){ return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.2"/></svg>`; }
function iconCal(){ return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4M16 4v4M4 11h16"/></svg>`; }
function iconPaw(){ return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7" cy="8" r="1.6"/><circle cx="12" cy="6" r="1.6"/><circle cx="17" cy="8" r="1.6"/><path d="M12 11c-2.8 0-5 2-5 4.2 0 1.8 1.6 2.8 5 2.8s5-1 5-2.8c0-2.2-2.2-4.2-5-4.2z"/></svg>`; }
function iconLeaf(){ return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.8 19.5c7.2-1.2 13.4-8.2 14.6-15.7C12.2 5 6 11.8 4.8 19.5z"/><path d="M4.8 19.5C8.2 14 13 9.4 19.4 5.5"/></svg>`; }
function miniMapHTML(places, homeLabel, active, prefix){
  const roads = `<i class="road-h" style="top:46%"></i><i class="road-h" style="top:72%"></i><i class="road-v" style="left:42%"></i><i class="road-v" style="left:66%"></i>`;
  const pins = [`<button type="button" class="map-pin home" style="left:58%;top:48%" disabled aria-label="ตำแหน่งย่าน"><span class="dot"></span></button>`].concat(
    places.map((n,i)=>`<button type="button" class="map-pin ${i===active?"on":""}" style="left:${n.x}%;top:${n.y}%" data-pin="${i}" data-pin-scope="${prefix}" aria-pressed="${i===active?"true":"false"}" aria-label="${n.name} ${n.mode} ${n.walk} นาที"><span class="lbl">${n.name}</span><span class="dot"></span></button>`)
  ).join("");
  return `<div class="mini-map" aria-hidden="true"><div class="grid-lines"></div>${roads}${pins}<div class="map-note">แผนที่ประกอบ · ไม่ได้เชื่อมแผนที่จริง</div></div>`;
}
function placesHTML(places, active, prefix){
  return `<div class="places">${places.map((n,i)=>`<button type="button" class="place-item ${i===active?"on":""}" data-pin="${i}" data-pin-scope="${prefix}" aria-pressed="${i===active?"true":"false"}"><span class="ico">${placeKindIcon(n.kind)}</span><span>${n.name}<small>${n.mode} ${n.walk} นาที · ${n.kind}</small></span></button>`).join("")}</div>`;
}
function hoodHTML(){
  const area = homeArea;
  const prof = AREA_PROFILES[area];
  const chips = AREAS.map(a=>`<button type="button" class="chip ${a===area?"on":""}" data-area="${a}" aria-pressed="${a===area?"true":"false"}">${a}</button>`).join("");
  return `
  <div class="hood" id="hood">
    <div class="eyebrow">สำรวจทำเล</div>
    <h2>ย่านที่อยากอยู่ ใกล้รถไฟฟ้า</h2>
    <p class="lead" style="color:var(--muted);max-width:54ch;margin-top:8px">เลือกย่านแล้วอ่านบรรยากาศ การเดินทาง และร้านดังใกล้สถานี ร้านอาหาร คาเฟ่ และสถานที่ในหมวดร้านดังเป็นสถานที่จริงที่เปิดให้บริการ</p>
    <div class="hood-chips" aria-label="เลือกย่าน">${chips}</div>
    <div class="hood-layout">
      <div class="hood-copy">
        <div class="eyebrow">${prof.line}</div>
        <h2>${area}</h2>
        <p class="lead">${prof.vibe}</p>
        <div class="hood-points">
          <div class="hood-point"><div class="ic">${iconTransit()}</div><div><h3>เดินทางด้วยรถไฟฟ้า</h3><p>${prof.travel}</p></div></div>
          <div class="hood-point"><div class="ic">${iconLeaf()}</div><div><h3>ไลฟ์สไตล์รอบย่าน</h3><p>${prof.lifestyle}</p></div></div>
          <div class="hood-point"><div class="ic">${iconWalk()}</div><div><h3>เดินถึง ${prof.station}</h3><p>ย่านนี้อยู่ใกล้ ${prof.station} โดยทั่วไปเดินถึงสถานีได้ประมาณ ${prof.walkTypical} นาที</p></div></div>
        </div>
        <a class="btn btn-md btn-primary" href="${LINE_HREF}" target="_blank" rel="noopener noreferrer">ทัก LINE เรื่องย่าน${area}</a>
        <a class="btn btn-md btn-ghost" href="${areaHref(area)}">อ่านหน้าย่าน${area}</a>
      </div>
      <div class="hood-visual-wrap">
        ${areaIlloHTML(area)}
        <p class="vis-cap">ภาพประกอบ ไม่ใช่แผนที่จริง</p>
      </div>
    </div>
    ${famousHTML(area, "hood")}
    <div class="hood-rooms">
      
    </div>
  </div>`;
}
function paintHood(){
  const el = document.getElementById("hood");
  if(!el) return;
  const y = window.scrollY;
  el.outerHTML = hoodHTML();
  window.scrollTo(0, y);
}
function faqHTML(){
  return `<div class="faq-wrap">
        <div class="eyebrow">คำถามที่พบบ่อย</div>
        <h2>ก่อนเริ่มหาห้อง</h2>
        <details class="faq"><summary>สนใจห้องไหน ติดต่ออย่างไร</summary><p>ทัก <a href="${LINE_HREF}" target="_blank" rel="noopener noreferrer">LINE</a> แล้วบอกชื่อโครงการหรือห้องที่สนใจได้เลย</p></details>
        <details class="faq"><summary>ร้านดังในแต่ละย่านเป็นสถานที่จริงหรือไม่</summary><p>ใช่ ร้านอาหาร คาเฟ่ บาร์ และสถานที่ในหมวดร้านดังเป็นสถานที่จริงที่เปิดให้บริการ ระยะทางเป็นค่าประมาณจากสถานีหรือจากโครงการเมื่อมีพิกัด</p></details>
        <details class="faq"><summary>ติดต่อ MoveCondo ได้อย่างไร</summary><p>ทัก <a href="${LINE_HREF}" target="_blank" rel="noopener noreferrer">LINE</a> ได้เลย</p></details>
    </div>`;
}
function comingSoonHTML(){
  return `<div class="coming-soon" role="status">
      <div class="eyebrow">ประกาศเช่า</div>
      <h2>กำลังเพิ่มห้องจริงเร็ว ๆ นี้</h2>
      <p>ขณะนี้เรากำลังเตรียมประกาศคอนโดเช่าจริง ในระหว่างนี้สำรวจย่าน ร้านอาหาร และคาเฟ่ใกล้สถานีได้เลย หรือทัก LINE เพื่อบอกความต้องการ</p>
      <div class="hero-actions" style="justify-content:center">
        <a class="btn btn-md btn-primary" href="${LINE_HREF}" target="_blank" rel="noopener noreferrer">ทัก LINE</a>
      </div>
    </div>`;
}
function areaChipsHTML(prefix){
  prefix = prefix || "";
  return ALL_AREAS.map(a=>`<a class="chip" href="${areaHref(a)}">${a}</a>`).join(" ");
}

let homeSearchQuery = "";
let homeSearchScroll = false;
let heroSearchDocBound = false;
function intentFromURL(){
  try {
    if ((new URLSearchParams(location.search).get("intent") || "").toLowerCase() === "buy") return "buy";
    const h = location.hash || "";
    if (h === "#buy" || h.startsWith("#buy?") || h.startsWith("#buy&")) return "buy";
    if (/(?:[?#&]|^#?)intent=buy(?:&|$)/.test(h)) return "buy";
  } catch (e) {}
  return "rent";
}
function writeIntentToURL(intent){
  try {
    if (/^#\/.+/.test(location.hash) && location.hash !== "#/") return;
    const url = new URL(location.href);
    if (intent === "buy") url.searchParams.set("intent", "buy");
    else url.searchParams.delete("intent");
    const next = url.pathname + url.search + url.hash;
    if (next !== location.pathname + location.search + location.hash) history.replaceState(null, "", next);
  } catch (e) {}
}
let homeIntent = intentFromURL();

const TYPE_CATS = [
  { id: "condo", th: "คอนโด" },
  { id: "house", th: "บ้าน" },
  { id: "land", th: "ที่ดิน" },
  { id: "office", th: "ออฟฟิศ" },
  { id: "warehouse", th: "โกดัง" },
  { id: "other", th: "อื่น ๆ" }
];
const TYPE_ICONS = {
  condo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="3.5" width="12" height="17" rx="1.2"/><path d="M10 20.5v-4h4v4"/><path d="M9 8h1.6M13.4 8H15M9 11.5h1.6M13.4 11.5H15M9 15h1.6M13.4 15H15"/></svg>',
  house: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11.5L12 4l8 7.5"/><path d="M6.5 10.2V20h11V10.2"/><path d="M10 20v-5.5h4V20"/></svg>',
  land: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 19h18"/><path d="M4.5 19l3.2-8.2 3.3 4.2 3.6-7.5L20 19"/><path d="M8 11.2c0-1.4.9-2.5 1.6-2.5S11.2 9.8 11.2 11.2c0 1.5-1.6 3.3-1.6 3.3S8 12.7 8 11.2z"/></svg>',
  office: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="1.2"/><path d="M11 21v-3.2h2V21"/><path d="M8.3 7.2h1.5M14.2 7.2h1.5M8.3 10.8h1.5M14.2 10.8h1.5M8.3 14.4h1.5M14.2 14.4h1.5"/></svg>',
  warehouse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 4l9 6.5V20H3V10.5z"/><path d="M3 10.5h18"/><path d="M9.5 20v-6h5v6"/></svg>',
  other: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.4"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.4"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.4"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.4"/></svg>'
};
function isBuyIntent(){ return homeIntent === "buy"; }
function typeCatHref(id, intent){
  const buy = intent === "buy";
  if(buy && id === "condo") return SITE_BASE + "buy/";
  if(buy) return SITE_BASE + "type/" + id + "/?intent=buy";
  if(id === "condo") return "#listings";
  return SITE_BASE + "type/" + id + "/";
}
function buyPageHref(q){
  const next = String(q || "").trim();
  return SITE_BASE + "buy/" + (next ? "?q=" + encodeURIComponent(next) : "");
}
function saleList(){ return (typeof SALE_LISTINGS !== "undefined" && Array.isArray(SALE_LISTINGS)) ? SALE_LISTINGS : []; }
function saleHref(slug){ return SITE_BASE + "buy/" + slug + "/"; }
function salePriceTxt(n){ return "฿" + money(n); }
function saleMatchesQuery(l, q){
  const n = normSearch(q);
  if(!n) return true;
  const bits = [l.project, l.area, l.station, l.propertyType, l.floor, l.size, l.bedrooms];
  if(l.station) bits.push(String(l.station).replace(/^(BTS|MRT)\s+/i, ""));
  if(normSearch(bits.join(" ")).includes(n)) return true;
  if(l.area && areasMatchingQuery(q).includes(l.area)) return true;
  return false;
}

function rentSlugOf(id){ return String(id || "").toLowerCase(); }
function isDualSale(s){ return !!(s && s.rentRoomSlug && s.salePrice && s.rentPrice); }
function saleForRoom(id){
  const slug = rentSlugOf(id);
  if(!slug) return null;
  return saleList().find(s => isDualSale(s) && rentSlugOf(s.rentRoomSlug) === slug) || null;
}
function dualBadgeHTML(){ return `<span class="badge-vacant badge-sale-rent">ขาย / เช่า</span>`; }
function dualPriceHTML(salePrice, rentPrice){
  return `<div class="price price-dual"><div class="price-sale">${salePriceTxt(salePrice)} <small>ขาย</small></div><div class="price-rent">${money(rentPrice)} บาท/เดือน</div></div>`;
}
function dualCrossHTML(href, label){
  return `<a class="dual-cross" href="${href}">${label}</a>`;
}

function searchPlaceholder(){ return isBuyIntent() ? "ค้นหาคอนโด บ้าน ที่ดินที่ขาย" : "ค้นหาคอนโดที่ใช่สำหรับคุณ"; }
function searchPlaceholderEn(){ return isBuyIntent() ? "Search condos, houses or land for sale" : "Find the right condo for you"; }
function searchAria(){ return isBuyIntent() ? "ค้นหาประกาศขาย" : "ค้นหาคอนโด"; }
function searchAriaEn(){ return isBuyIntent() ? "Search sale listings" : "Search condos"; }
function intentTabsHTML(){
  const rentOn = !isBuyIntent();
  return `<div class="intent-tabs" role="tablist" aria-label="เช่าหรือซื้อ">
      <a class="intent-tab${rentOn?" on":""}" href="${SITE_BASE}" role="tab" id="intent-tab-rent" aria-selected="${rentOn?"true":"false"}" data-intent="rent">
        <span class="intent-tab-title">เช่า</span>
        <span class="intent-tab-sub">คอนโด บ้าน ที่ดิน และอื่น ๆ</span>
      </a>
      <a class="intent-tab${rentOn?"":" on"}" href="${SITE_BASE}buy/" role="tab" id="intent-tab-buy" aria-selected="${rentOn?"false":"true"}" data-intent="buy">
        <span class="intent-tab-title">ซื้อ</span>
        <span class="intent-tab-sub">คอนโด บ้าน ที่ดิน และอื่น ๆ</span>
      </a>
    </div>`;
}
function typeCatsHTML(){
  const intent = isBuyIntent() ? "buy" : "rent";
  return `<nav class="type-cats" aria-label="ประเภทอสังหาริมทรัพย์">` +
    TYPE_CATS.map(c => {
      const on = intent === "rent" && c.id === "condo" ? " on" : "";
      return `<a class="type-cat${on}" href="${typeCatHref(c.id, intent)}" data-type="${c.id}"><span class="type-cat-icon">${TYPE_ICONS[c.id]}</span><span class="type-cat-label">${c.th}</span></a>`;
    }).join("") +
  `</nav>`;
}
function setHomeIntent(intent){
  homeIntent = intent === "buy" ? "buy" : "rent";
  document.querySelectorAll(".hero-search").forEach(box => box.setAttribute("data-intent", homeIntent));
  document.querySelectorAll(".intent-tab").forEach(t => {
    const on = t.getAttribute("data-intent") === homeIntent;
    t.classList.toggle("on", on);
    t.setAttribute("aria-selected", on ? "true" : "false");
  });
  document.querySelectorAll(".type-cat").forEach(a => {
    const id = a.getAttribute("data-type");
    a.setAttribute("href", typeCatHref(id, homeIntent));
    a.classList.toggle("on", id === "condo");
  });
  const ph = searchPlaceholder(), phEn = searchPlaceholderEn(), aria = searchAria(), ariaEn = searchAriaEn();
  document.querySelectorAll(".hero-search-form").forEach(f => { f.setAttribute("action", isBuyIntent() ? (SITE_BASE + "buy/") : "#listings"); });
  document.querySelectorAll(".hero-search-placeholder").forEach(el => { el.textContent = ph; });
  document.querySelectorAll(".hero-search-input").forEach(inp => {
    inp.setAttribute("placeholder", ph);
    inp.setAttribute("data-i18n-placeholder", phEn);
    inp.setAttribute("aria-label", aria);
    inp.setAttribute("data-i18n-aria-label", ariaEn);
  });
  document.querySelectorAll(".hero-search").forEach(box => {
    const input = box.querySelector(".hero-search-input");
    const suggest = box.querySelector(".hero-search-suggest");
    if(input && suggest && !suggest.hidden) paintSearchSuggest(box, input.value);
  });
  writeIntentToURL(homeIntent);
  paintHomeIntent();
}


function normSearch(s){
  return String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
}
function areaAliases(area){
  const row = (typeof AREA_ALIASES !== "undefined" ? AREA_ALIASES : []).find(a => a[0] === area);
  return row ? row[1] : [area];
}
function areasMatchingQuery(q){
  const n = normSearch(q);
  if(!n) return [];
  return ALL_AREAS.filter(area => {
    if(normSearch(area).includes(n) || n.includes(normSearch(area))) return true;
    return areaAliases(area).some(a => {
      const an = normSearch(a);
      return an.includes(n) || n.includes(an);
    });
  });
}
function listingMatchesQuery(l, q){
  const n = normSearch(q);
  if(!n) return true;
  const bits = [l.project, l.area, l.transit, l.type, l.beds, ...(areaAliases(l.area))];
  if(l.transit) bits.push(String(l.transit).replace(/^(BTS|MRT)\s+/i, ""));
  if(normSearch(bits.join(" ")).includes(n)) return true;
  if(areasMatchingQuery(q).includes(l.area)) return true;
  if(/(1\s*bed|1br|1\s*นอน|หนึ่งห้อง)/i.test(q) && /1/.test(l.type || "") && !/2/.test(l.type || "")) return true;
  if(/(2\s*bed|2br|2\s*นอน|สองห้อง)/i.test(q) && /2/.test(l.type || "")) return true;
  return false;
}
/* ===================== Search v2: project suggestions + advanced search ===================== */
const ICON_SLIDERS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>`;
function projectSlug(name){
  const map = (typeof PROJECT_SLUGS !== "undefined") ? PROJECT_SLUGS : {};
  return map[name] || String(name||"").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function projectHref(name){ return SITE_BASE + "condo/" + projectSlug(name) + "/"; }
function priceRangeTxt(a, b){ return a === b ? money(a) : `${money(a)}–${money(b)}`; }
function projectInfo(name){
  const rs = LISTINGS.filter(l => l.project === name);
  const areas = {}; rs.forEach(l => { areas[l.area] = (areas[l.area]||0) + 1; });
  const area = Object.keys(areas).sort((a,b)=>areas[b]-areas[a])[0] || "";
  const ps = rs.map(l => l.price);
  return { name, area, count: rs.length, min: Math.min(...ps), max: Math.max(...ps) };
}
function stationName(t){ return String(t||"").replace(/^(BTS|MRT)\s+/i, ""); }
function stationsInData(){
  const m = {};
  LISTINGS.forEach(l => { if(l.transit) m[l.transit] = (m[l.transit]||0) + 1; });
  return Object.keys(m).sort((a,b)=> (a.slice(0,3)===b.slice(0,3) ? (m[b]-m[a]) || a.localeCompare(b,"th") : a.localeCompare(b))).map(s => ({ name: s, n: m[s] }));
}
function stationsMatchingQuery(q){
  const n = normSearch(q).replace(/^(bts|mrt)\s*/, "");
  if(!n || n.length < 2) return [];
  return stationsInData().filter(s => normSearch(stationName(s.name)).includes(n) || normSearch(s.name).includes(normSearch(q)));
}
/* ---- filter state <-> URL ---- */
const SEARCH_SORTS = [["rec","แนะนำ"],["price-asc","ราคาต่ำไปสูง"],["price-desc","ราคาสูงไปต่ำ"],["size-desc","ขนาดใหญ่ไปเล็ก"],["new","ลงประกาศล่าสุด"],["walk","ใกล้สถานีที่สุด"]];
const TYPE_OPTS = [["studio","สตูดิโอ"],["1","1 ห้องนอน"],["2","2 ห้องนอน"],["3","3 ห้องนอนขึ้นไป / ทาวน์โฮม"]];
const PRICE_STEPS = [10000,15000,20000,25000,30000,40000,50000,70000,100000];
const SIZE_STEPS = [25,30,35,40,50,60,80,100,150];
const PRICE_PRESETS = [["","15000","ไม่เกิน 15,000"],["15000","25000","15,000–25,000"],["25000","40000","25,000–40,000"],["40000","","40,000 ขึ้นไป"]];
const AMENITY_OPTS = [
  ["pool", "สระว่ายน้ำ", "Pool", /สระว่ายน้ำ/i],
  ["gym", "ฟิตเนส", "Gym", /ฟิตเนส|ห้องออกกำลังกาย/i],
  ["washer", "เครื่องซักผ้า", "Washing machine", /เครื่องซักผ้า/i],
  ["furnished", "เฟอร์นิเจอร์ครบ", "Fully furnished", /เฟอร์นิเจอร์ครบ/i],
  ["parking", "ที่จอดรถ", "Parking", /ที่จอดรถ/i],
  ["corner", "ห้องมุม", "Corner unit", /ห้องมุม/i],
  ["coworking", "Co-working space", "Co-working space", /co-?working/i],
  ["sauna", "ซาวน่า", "Sauna", /ซาวน่า/i],
  ["bathtub", "อ่างอาบน้ำ", "Bathtub", /อ่างอาบน้ำ/i]
];
function listingHasAmenity(l, key){
  const opt = AMENITY_OPTS.find(o => o[0] === key);
  if(!opt || !Array.isArray(l.amenities) || !l.amenities.length) return false;
  return l.amenities.some(a => opt[3].test(String(a||"")));
}
function amenitiesInData(){
  return AMENITY_OPTS.map(o => ({ key: o[0], th: o[1], en: o[2], n: LISTINGS.filter(l => l.status === "AVAILABLE" && listingHasAmenity(l, o[0])).length })).filter(x => x.n > 0);
}
function emptySearchState(){ return { q:"", pmin:null, pmax:null, smin:null, smax:null, walk:null, type:[], st:[], am:[], sort:"rec", project:"", searcharea:"" }; }
function readSearchState(params){
  const s = emptySearchState();
  const num = k => { const v = parseInt(params.get(k)||"", 10); return isFinite(v) && v > 0 ? v : null; };
  s.q = (params.get("q")||"").trim().slice(0,80);
  s.project = (params.get("project")||"").trim().slice(0,160);
  s.searcharea = (params.get("searcharea")||"").trim().slice(0,80);
  s.pmin = num("pmin"); s.pmax = num("pmax"); s.smin = num("smin"); s.smax = num("smax");
  s.walk = num("walk"); if(s.walk && s.walk > 30) s.walk = null;
  s.type = (params.get("type")||"").split(",").filter(t => TYPE_OPTS.some(o => o[0]===t));
  const known = new Set(stationsInData().map(x => x.name));
  s.st = (params.get("st")||"").split(",").map(x => x.trim()).filter(x => known.has(x));
  s.am = (params.get("am")||"").split(",").map(x => x.trim()).filter(k => AMENITY_OPTS.some(o => o[0]===k));
  const so = params.get("sort"); if(SEARCH_SORTS.some(o => o[0]===so)) s.sort = so;
  return s;
}
function searchQS(s){
  const p = new URLSearchParams();
  if(s.q) p.set("q", s.q);
  if(s.project) p.set("project", s.project);
  if(s.searcharea) p.set("searcharea", s.searcharea);
  ["pmin","pmax","smin","smax","walk"].forEach(k => { if(s[k]) p.set(k, String(s[k])); });
  if(s.type.length) p.set("type", s.type.join(","));
  if(s.st.length) p.set("st", s.st.join(","));
  if(s.am && s.am.length) p.set("am", s.am.join(","));
  if(s.sort && s.sort !== "rec") p.set("sort", s.sort);
  return p.toString();
}
function filterCount(s){ return (s.pmin||s.pmax?1:0) + (s.smin||s.smax?1:0) + (s.walk?1:0) + (s.type.length?1:0) + (s.st.length?1:0) + ((s.am&&s.am.length)?1:0); }
function typeKeys(l){
  const t = listingType(l), out = [];
  if(/สตูดิโอ|studio/i.test(t)) out.push("studio");
  const m = /^(\d)/.exec(t);
  if(m) out.push(+m[1] >= 3 ? "3" : m[1]);
  if(/townhome|ทาวน์โฮม|บ้านเดี่ยว/i.test(l.project||"")) out.push("3");
  return out;
}
function searchFilter(s){
  return LISTINGS.filter(l => {
    if(s.project || s.searcharea){
      if(l.status !== "AVAILABLE" || l.id === "MC-080" || l.id === "MC-372" || soonFrom(l)) return false;
      if(s.project && l.project !== s.project) return false;
      if(s.searcharea && l.area !== s.searcharea) return false;
    }
    if(s.q && !listingMatchesQuery(l, s.q)) return false;
    if(s.pmin && l.price < s.pmin) return false;
    if(s.pmax && l.price > s.pmax) return false;
    if((s.smin || s.smax) && !l.size) return false;
    if(s.smin && l.size < s.smin) return false;
    if(s.smax && l.size > s.smax) return false;
    if(s.walk && !(l.walk!=null && l.walk <= s.walk)) return false;
    if(s.type.length){ const k = typeKeys(l); if(!s.type.some(t => k.includes(t))) return false; }
    if(s.st.length && !s.st.includes(l.transit)) return false;
    if(s.am && s.am.length && !s.am.every(k => listingHasAmenity(l, k))) return false;
    return true;
  });
}
function searchSort(rows, sort){
  const r = rows.slice();
  const idn = l => parseInt(String(l.id).slice(3), 10);
  if(sort === "price-asc") r.sort((a,b)=> a.price-b.price || idn(a)-idn(b));
  else if(sort === "price-desc") r.sort((a,b)=> b.price-a.price || idn(a)-idn(b));
  else if(sort === "size-desc") r.sort((a,b)=> (b.size||0)-(a.size||0) || a.price-b.price);
  else if(sort === "walk") r.sort((a,b)=> (a.walk==null?999:a.walk)-(b.walk==null?999:b.walk) || a.price-b.price);
  else if(sort === "new") r.sort((a,b)=> String(b.posted||"").localeCompare(String(a.posted||"")) || idn(b)-idn(a));
  return r;
}
/* ---- filter form (sheet + desktop sidebar share it) ---- */
function optList(steps, cur, fmt, anyLabel){
  return `<option value="">${anyLabel}</option>` + steps.map(v => `<option value="${v}"${cur===v?" selected":""}>${fmt(v)}</option>`).join("");
}
function filterFormHTML(s){
  const chip = (field, val, label, on, extra) => `<button type="button" class="sel-chip${on?" on":""}" data-ff="${field}" data-val="${escapeHtml(val)}" aria-pressed="${on?"true":"false"}">${label}${extra||""}</button>`;
  const presets = PRICE_PRESETS.map(([a,b,label]) => {
    const on = String(s.pmin||"")===a && String(s.pmax||"")===b;
    return `<button type="button" class="sel-chip${on?" on":""}" data-preset="${a}-${b}" aria-pressed="${on?"true":"false"}">${label}</button>`;
  }).join("");
  const st = stationsInData();
  const stGroup = sys => {
    const rows = st.filter(x => x.name.indexOf(sys+" ")===0);
    return rows.length ? `<div class="ff-sub">${sys}</div><div class="chip-select">${rows.map(x => chip("st", x.name, escapeHtml(x.name), s.st.includes(x.name), ` <span class="ff-n">${x.n}</span>`)).join("")}</div>` : "";
  };
  return `<form class="ff" data-filter-form novalidate>
    <div class="ff-block">
      <label class="ff-label" for="ff-q-${++FF_UID}">คำค้นหา</label>
      <input class="ff-input" id="ff-q-${FF_UID}" type="search" name="q" value="${escapeHtml(s.q)}" maxlength="80" autocomplete="off" placeholder="ชื่อโครงการ ย่าน หรือสถานี" enterkeyhint="search">
    </div>
    <fieldset class="ff-block"><legend class="ff-label">ค่าเช่าต่อเดือน (บาท)</legend>
      <div class="chip-select ff-presets">${presets}</div>
      <div class="ff-range">
        <label><span class="sr-only">ค่าเช่าต่ำสุด</span><select class="ff-select" name="pmin" aria-label="ค่าเช่าต่ำสุด">${optList(PRICE_STEPS, s.pmin, money, "ต่ำสุด")}</select></label>
        <span class="ff-dash" aria-hidden="true">–</span>
        <label><span class="sr-only">ค่าเช่าสูงสุด</span><select class="ff-select" name="pmax" aria-label="ค่าเช่าสูงสุด">${optList(PRICE_STEPS, s.pmax, money, "สูงสุด")}</select></label>
      </div>
    </fieldset>
    <fieldset class="ff-block"><legend class="ff-label">ขนาดห้อง (ตร.ม.)</legend>
      <div class="ff-range">
        <label><span class="sr-only">ขนาดเล็กสุด</span><select class="ff-select" name="smin" aria-label="ขนาดเล็กสุด">${optList(SIZE_STEPS, s.smin, v => v + " ตร.ม.", "เล็กสุด")}</select></label>
        <span class="ff-dash" aria-hidden="true">–</span>
        <label><span class="sr-only">ขนาดใหญ่สุด</span><select class="ff-select" name="smax" aria-label="ขนาดใหญ่สุด">${optList(SIZE_STEPS, s.smax, v => v + " ตร.ม.", "ใหญ่สุด")}</select></label>
      </div>
    </fieldset>
    <fieldset class="ff-block"><legend class="ff-label">แบบห้อง</legend>
      <div class="chip-select">${TYPE_OPTS.map(([v,label]) => chip("type", v, label, s.type.includes(v))).join("")}</div>
    </fieldset>
    <fieldset class="ff-block"><legend class="ff-label">สิ่งอำนวยความสะดวก</legend>
      <div class="chip-select">${amenitiesInData().map(x => chip("am", x.key, escapeHtml(x.th), (s.am||[]).includes(x.key), ` <span class="ff-n">${x.n}</span>`)).join("")}</div>
      <p class="ff-note">แสดงเฉพาะห้องที่มีข้อมูลระบุไว้</p>
    </fieldset>
    <fieldset class="ff-block"><legend class="ff-label">สถานีรถไฟฟ้า BTS/MRT</legend>
      ${stGroup("BTS")}${stGroup("MRT")}
    </fieldset>
    <input type="hidden" name="sort" value="${escapeHtml(s.sort)}">
  </form>`;
}
let FF_UID = 0;
function readFilterForm(form){
  const s = emptySearchState();
  const v = n => { const el = form.querySelector(`[name="${n}"]`); return el ? el.value : ""; };
  s.q = v("q").trim().slice(0,80);
  ["pmin","pmax","smin","smax"].forEach(k => { const n = parseInt(v(k),10); s[k] = n > 0 ? n : null; });
  if(s.pmin && s.pmax && s.pmin > s.pmax){ const t = s.pmin; s.pmin = s.pmax; s.pmax = t; }
  if(s.smin && s.smax && s.smin > s.smax){ const t = s.smin; s.smin = s.smax; s.smax = t; }
  s.type = [...form.querySelectorAll('[data-ff="type"].on')].map(b => b.dataset.val);
  s.st = [...form.querySelectorAll('[data-ff="st"].on')].map(b => b.dataset.val);
  s.am = [...form.querySelectorAll('[data-ff="am"].on')].map(b => b.dataset.val);
  s.sort = v("sort") || "rec";
  s.walk = (typeof SEARCH_STATE !== "undefined" && SEARCH_STATE && SEARCH_STATE.walk) || null;
  if(typeof SEARCH_STATE !== "undefined" && SEARCH_STATE && location.hash.indexOf("#/search") === 0){
    s.project = SEARCH_STATE.project || "";
    s.searcharea = SEARCH_STATE.searcharea || "";
  }
  return s;
}
function syncPresets(form){
  const a = form.querySelector('[name="pmin"]').value, b = form.querySelector('[name="pmax"]').value;
  form.querySelectorAll("[data-preset]").forEach(p => { const on = p.dataset.preset === `${a}-${b}`; p.classList.toggle("on", on); p.setAttribute("aria-pressed", on?"true":"false"); });
}
/* ---- bottom sheet ---- */
function filterSheetEl(){
  let el = document.getElementById("filterSheet");
  if(!el){
    el = document.createElement("div");
    el.id = "filterSheet"; el.className = "filter-sheet"; el.hidden = true;
    el.setAttribute("role","dialog"); el.setAttribute("aria-modal","true"); el.setAttribute("aria-labelledby","fsTitle");
    document.body.appendChild(el);
  }
  return el;
}
let sheetReturnFocus = null;
function openFilterSheet(state){
  const el = filterSheetEl();
  const n = searchFilter(state).length;
  el.innerHTML = `<div class="fs-backdrop" data-close-filters></div>
    <div class="fs-panel">
      <div class="fs-grab" aria-hidden="true"></div>
      <div class="fs-head"><h2 id="fsTitle">ค้นหาแบบละเอียด</h2>
        <button type="button" class="fs-x" data-close-filters aria-label="ปิด">${iconClose}</button></div>
      <div class="fs-body">${filterFormHTML(state)}</div>
      <div class="fs-foot">
        <button type="button" class="btn btn-md btn-ghost" data-ff-clear>ล้างทั้งหมด</button>
        <button type="button" class="btn btn-md btn-primary" data-ff-apply>${n ? `ดู ${n} ห้อง` : "ไม่พบห้อง"}</button>
      </div>
    </div>`;
  sheetReturnFocus = document.activeElement;
  el.hidden = false;
  document.documentElement.classList.add("fs-open");
  requestAnimationFrame(() => { el.classList.add("on"); const x = el.querySelector(".fs-x"); if(x) x.focus({ preventScroll: true }); });
}
function closeFilterSheet(){
  const el = document.getElementById("filterSheet");
  if(!el || el.hidden) return;
  el.classList.remove("on"); el.hidden = true; el.innerHTML = "";
  document.documentElement.classList.remove("fs-open");
  if(sheetReturnFocus && sheetReturnFocus.focus) try { sheetReturnFocus.focus({ preventScroll: true }); } catch(e) {}
}
function liveCount(form){
  const s = readFilterForm(form), n = searchFilter(s).length;
  const btn = document.querySelector("#filterSheet [data-ff-apply]");
  if(btn && form.closest("#filterSheet")) btn.textContent = n ? `ดู ${n} ห้อง` : "ไม่พบห้อง";
  return s;
}
function emitFilters(s, n, via){
  try {
    document.dispatchEvent(new CustomEvent("mc:search-filters", { detail: {
      q: s.q || "", pmin: s.pmin||0, pmax: s.pmax||0, smin: s.smin||0, smax: s.smax||0, type: s.type.slice(0,4), st: s.st.slice(0,8), sort: s.sort, n: n, via: via } }));
  } catch(e) {}
}
function goSearch(s, via){
  const qs = searchQS(s);
  const hash = "#/search" + (qs ? "?" + qs : "");
  if(currentRoute() === "search"){
    history.replaceState(null, "", location.pathname + location.search + hash);
    paintSearchResults(s);
  } else {
    location.hash = hash;
  }
  emitFilters(s, searchFilter(s).length, via || "apply");
  if (window.MoveCondoMapFab) window.MoveCondoMapFab.refresh();
}
function currentRoute(){ return (parseHash().parts[0] || "home"); }
/* ---- search results page (#/search) ---- */
let SEARCH_STATE = emptySearchState();
function activeChipsHTML(s){
  const chips = [];
  const x = (k, v, label) => chips.push(`<button type="button" class="act-chip" data-unset="${k}" data-val="${escapeHtml(v)}">${label}<span aria-hidden="true">×</span></button>`);
  if(s.project) x("project", "", escapeHtml(s.project));
  if(s.searcharea) x("searcharea", "", escapeHtml(s.searcharea));
  if(s.q) x("q", "", escapeHtml(`“${s.q}”`));
  if(s.pmin || s.pmax) x("price", "", s.pmin && s.pmax ? `${money(s.pmin)}–${money(s.pmax)} บาท` : s.pmin ? `ตั้งแต่ ${money(s.pmin)} บาท` : `ไม่เกิน ${money(s.pmax)} บาท`);
  if(s.smin || s.smax) x("size", "", s.smin && s.smax ? `${s.smin}–${s.smax} ตร.ม.` : s.smin ? `ตั้งแต่ ${s.smin} ตร.ม.` : `ไม่เกิน ${s.smax} ตร.ม.`);
  if(s.walk) x("walk", "", `เดินถึงสถานีไม่เกิน ${s.walk} นาที`);
  s.type.forEach(t => x("type", t, (TYPE_OPTS.find(o => o[0]===t)||[])[1]));
  s.st.forEach(t => x("st", t, escapeHtml(t)));
  (s.am||[]).forEach(k => { const o = AMENITY_OPTS.find(a => a[0]===k); if(o) x("am", k, escapeHtml(o[1])); });
  if(!chips.length) return "";
  return `<div class="act-chips">${chips.join("")}<button type="button" class="act-clear" data-ff-clear>ล้างทั้งหมด</button></div>`;
}
function searchResultsInner(s){
  const rows = searchSort(searchFilter(s), s.sort);
  const k = filterCount(s);
  const body = rows.length ? pagedGrid(rows, l => cardHTML(l)) : searchEmptyHTML();
  return `<div class="search-bar">
      <div><h1 class="search-h">${s.project ? escapeHtml(s.project) : "ผลการค้นหา"}</h1><div class="mc-search-meta-row"><p class="search-count" role="status">พบ ${rows.length} ห้อง</p><button type="button" class="mc-sv-search-btn${(window.MoveCondoSavedSearches && window.MoveCondoSavedSearches.isSavedQS(searchQS(s))) ? " on" : ""}" data-save-search aria-pressed="${(window.MoveCondoSavedSearches && window.MoveCondoSavedSearches.isSavedQS(searchQS(s))) ? "true" : "false"}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M6.5 3.5h11v17l-5.5-3.8-5.5 3.8z"/></svg><span class="mc-sv-lbl">${(window.MoveCondoSavedSearches && window.MoveCondoSavedSearches.isSavedQS(searchQS(s))) ? "บันทึกการค้นหาแล้ว" : "บันทึกการค้นหา"}</span></button></div>${searchStationHubHTML(s)}</div>
      <div class="search-tools">
        <button type="button" class="btn-filter" data-open-filters aria-haspopup="dialog">${ICON_SLIDERS}<span>ตัวกรอง</span>${k ? `<b class="btn-filter-n">${k}</b>` : ""}</button>
        <label class="sort-wrap"><span>เรียงตาม</span><select class="ff-select sort-select" data-sort aria-label="เรียงตาม">${SEARCH_SORTS.map(([v,l]) => `<option value="${v}"${s.sort===v?" selected":""}>${l}</option>`).join("")}</select></label>
      </div>
    </div>
    ${activeChipsHTML(s)}
    ${body}`;
}
function searchStationHubHTML(s){
  let name = "";
  if(s.st && s.st.length===1) name = s.st[0];
  else {
    const hits = s.q ? stationsMatchingQuery(s.q) : [];
    if(hits.length===1) name = hits[0].name;
  }
  const href = stationHubHref(name);
  if(!href) return "";
  return `<p class="search-station-hub"><a href="${href}">ดูห้องว่างจริงใกล้ ${escapeHtml(name)}</a></p>`;
}
function searchView(s){
  return `<div class="search-page">
    <div class="search-top">${heroSearchHTML()}</div>
    <div class="search-layout">
      <aside class="search-side" aria-label="ค้นหาแบบละเอียด"><h2 class="search-side-h">ค้นหาแบบละเอียด</h2>${filterFormHTML(s)}
        <button type="button" class="btn btn-md btn-ghost search-side-clear" data-ff-clear>ล้างทั้งหมด</button></aside>
      <section class="search-results" id="listings">${searchResultsInner(s)}</section>
    </div>
  </div>`;
}
function paintSearchResults(s){
  SEARCH_STATE = s;
  homeSearchQuery = s.q;
  const box = document.querySelector("#view-home .search-results");
  if(box) box.innerHTML = searchResultsInner(s);
  const side = document.querySelector("#view-home .search-side");
  if(side){ const f = side.querySelector("[data-filter-form]"); if(f){ const nf = document.createElement("div"); nf.innerHTML = filterFormHTML(s); f.replaceWith(nf.firstElementChild); } }
  const inp = document.querySelector("#view-home .hero-search-input");
  if(inp && inp.value !== s.q && document.activeElement !== inp){ inp.value = s.q; const c = inp.closest(".hero-search"); if(c){ const cl = c.querySelector(".hero-search-clear"); if(cl) cl.hidden = !s.q; const pill = c.querySelector(".hero-search-pill"); if(pill) pill.classList.toggle("is-filled", !!s.q); } }
  if (window.MoveCondoCarousel) window.MoveCondoCarousel.scan();
  refreshSoonBadges();
}
let searchV2Bound = false;
function bindSearchV2(){
  if(searchV2Bound) return; searchV2Bound = true;
  document.addEventListener("click", (e) => {
    const t = e.target;
    const open = t.closest("[data-open-filters]");
    if(open){
      e.preventDefault();
      let s = currentRoute()==="search" ? Object.assign({}, SEARCH_STATE) : emptySearchState();
      const inp = open.closest(".hero-search") && open.closest(".hero-search").querySelector(".hero-search-input");
      if(inp && inp.value.trim()) s.q = inp.value.trim();
      openFilterSheet(s); return;
    }
    if(t.closest("[data-close-filters]")){ e.preventDefault(); closeFilterSheet(); return; }
    const scope = t.closest(".filter-sheet, .search-side");
    const form = scope ? scope.querySelector("[data-filter-form]") : null;
    const chip = t.closest("[data-ff]");
    if(chip && form){
      e.preventDefault();
      const on = !chip.classList.contains("on");
      chip.classList.toggle("on", on); chip.setAttribute("aria-pressed", on?"true":"false");
      sideOrLive(form); return;
    }
    const preset = t.closest("[data-preset]");
    if(preset && form){
      e.preventDefault();
      const [a,b] = preset.dataset.preset.split("-");
      const wasOn = preset.classList.contains("on");
      form.querySelector('[name="pmin"]').value = wasOn ? "" : a; form.querySelector('[name="pmax"]').value = wasOn ? "" : b;
      syncPresets(form); sideOrLive(form); return;
    }
    if(t.closest("[data-ff-apply]") && form){
      e.preventDefault();
      const s = readFilterForm(form); closeFilterSheet(); goSearch(s, "sheet"); return;
    }
    if(t.closest("[data-ff-clear]")){
      e.preventDefault();
      if(t.closest("#filterSheet")){ const el = filterSheetEl(); el.querySelector(".fs-body").innerHTML = filterFormHTML(Object.assign(emptySearchState(), { sort: SEARCH_STATE.sort })); liveCount(el.querySelector("[data-filter-form]")); return; }
      goSearch(Object.assign(emptySearchState(), { sort: SEARCH_STATE.sort }), "clear"); return;
    }
    const un = t.closest("[data-unset]");
    if(un){
      e.preventDefault();
      const s = Object.assign({}, SEARCH_STATE, { type: SEARCH_STATE.type.slice(), st: SEARCH_STATE.st.slice(), am: (SEARCH_STATE.am||[]).slice() });
      const k = un.dataset.unset, v = un.dataset.val;
      if(k==="project") s.project = ""; else if(k==="searcharea") s.searcharea = ""; else if(k==="q") s.q = ""; else if(k==="price"){ s.pmin = s.pmax = null; } else if(k==="size"){ s.smin = s.smax = null; } else if(k==="walk"){ s.walk = null; }
      else if(k==="type") s.type = s.type.filter(x => x!==v); else if(k==="st") s.st = s.st.filter(x => x!==v); else if(k==="am") s.am = s.am.filter(x => x!==v);
      goSearch(s, "chip"); return;
    }
    const stBtn = t.closest("[data-search-station]");
    if(stBtn){ e.preventDefault(); goSearch(Object.assign(emptySearchState(), { st: [stBtn.dataset.searchStation] }), "station"); return; }
  });
  document.addEventListener("change", (e) => {
    const sel = e.target.closest && e.target.closest("[data-sort]");
    if(sel){ goSearch(Object.assign({}, SEARCH_STATE, { sort: sel.value }), "sort"); return; }
    const form = e.target.closest && e.target.closest("[data-filter-form]");
    if(form){ if(e.target.name==="pmin" || e.target.name==="pmax") syncPresets(form); sideOrLive(form); }
  });
  document.addEventListener("input", (e) => {
    const form = e.target.closest && e.target.closest("#filterSheet [data-filter-form]");
    if(form) liveCount(form);
  });
  document.addEventListener("submit", (e) => {
    const form = e.target.closest && e.target.closest("[data-filter-form]");
    if(!form) return;
    e.preventDefault();
    const s = readFilterForm(form);
    if(form.closest("#filterSheet")) closeFilterSheet();
    goSearch(s, "keyword");
  });
  document.addEventListener("keydown", (e) => {
    if(e.key === "Escape") closeFilterSheet();
    if(e.key === "Tab"){
      const el = document.getElementById("filterSheet");
      if(!el || el.hidden) return;
      const f = [...el.querySelectorAll("button, input, select, a[href]")].filter(x => !x.disabled && x.offsetParent !== null);
      if(!f.length) return;
      if(e.shiftKey && document.activeElement === f[0]){ e.preventDefault(); f[f.length-1].focus(); }
      else if(!e.shiftKey && document.activeElement === f[f.length-1]){ e.preventDefault(); f[0].focus(); }
    }
  });
}
function sideOrLive(form){
  if(form.closest("#filterSheet")){ liveCount(form); return; }
  if(form.closest(".search-side")) goSearch(readFilterForm(form), "side");
}

function heroSearchHTML(){
  const q = escapeHtml(homeSearchQuery || "");
  const hideClear = homeSearchQuery ? "" : " hidden";
  const filled = homeSearchQuery ? " is-filled" : "";
  const ph = searchPlaceholder(), phEn = searchPlaceholderEn(), aria = searchAria(), ariaEn = searchAriaEn();
  return `<div class="hero-search" data-intent="${homeIntent}">
      ${intentTabsHTML()}
      <form class="hero-search-form" role="search" action="${isBuyIntent() ? SITE_BASE + "buy/" : "#listings"}" id="hero-search-panel">
        <div class="hero-search-pill${filled}">
          <span class="hero-search-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg></span>
          <span class="hero-search-placeholder" aria-hidden="true">${ph}</span>
          <input class="hero-search-input" type="search" name="q" value="${q}"
            placeholder="${ph}"
            data-i18n-placeholder="${phEn}"
            maxlength="80" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"
            enterkeyhint="search" aria-label="${aria}" data-i18n-aria-label="${ariaEn}"
            aria-autocomplete="list" aria-controls="hero-search-suggest" aria-expanded="false" />
          <button type="button" class="hero-search-clear"${hideClear} aria-label="ล้างคำค้นหา" data-i18n="search.clear" data-i18n-aria-label="Clear search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
          <button type="button" class="hero-search-filters" data-open-filters aria-haspopup="dialog" aria-label="ค้นหาแบบละเอียด" title="ค้นหาแบบละเอียด">
            ${ICON_SLIDERS}
          </button>
          <button type="submit" class="hero-search-submit" aria-label="ค้นหา" data-i18n="search.submit" data-i18n-aria-label="Search">
            <svg class="hero-search-submit-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
            <span class="hero-search-submit-label">ค้นหา</span>
          </button>
        </div>
        <div class="hero-search-suggest" id="hero-search-suggest" role="listbox" hidden></div>
      </form>
    </div>`;
}
function searchEmptyHTML(){
  return `<div class="search-empty" role="status">
      <p data-i18n="search.empty">ไม่พบห้องที่ตรงกับคำค้นหา</p>
      <div class="search-empty-actions">
        <a class="btn btn-md btn-primary" href="#/match" data-i18n="nav.match">จับคู่ห้อง</a>
        <button type="button" class="btn btn-md btn-ghost" data-clear-search data-i18n="search.clear">ล้างคำค้นหา</button>
      </div>
    </div>`;
}
function applyHomeSearch(raw, scroll){
  const next = String(raw || "").trim();
  if(isBuyIntent()){
    location.href = buyPageHref(next);
    return;
  }
  homeSearchQuery = next;
  homeSearchScroll = !!scroll;
  const hash = next ? "#/search?" + searchQS(Object.assign({}, currentRoute()==="search" ? SEARCH_STATE : emptySearchState(), { q: next, project:"", searcharea:"" })) : (currentRoute()==="search" ? "#/search" : "#/");
  const cur = location.hash || "#/";
  const same = cur === hash || (next === "" && (cur === "" || cur === "#" || cur === "#/"));
  if(same) render();
  else location.hash = hash;
}
function paintSearchSuggest(box, q){
  const suggest = box.querySelector(".hero-search-suggest");
  const input = box.querySelector(".hero-search-input");
  if(!suggest || !input) return;
  const n = normSearch(q);
  if(!n){ suggest.hidden = true; input.setAttribute("aria-expanded", "false"); return; }
  if(isBuyIntent()){
    const sales = saleList().filter(l => saleMatchesQuery(l, q));
    if(!sales.length){
      suggest.innerHTML = `<div class="hero-suggest-group"><div class="hero-suggest-label">ประกาศขาย</div>
        <a class="hero-suggest-item" href="${buyPageHref(q)}" role="option"><b>ยังไม่มีประกาศขาย</b><span>ทัก LINE เพื่อลงประกาศ</span></a></div>`;
    } else {
      suggest.innerHTML = `<div class="hero-suggest-group"><div class="hero-suggest-label">ประกาศขาย</div>` +
        sales.slice(0, 6).map(l => `<a class="hero-suggest-item" role="option" href="${saleHref(l.slug)}"><b>${escapeHtml(l.project)}</b><span>${escapeHtml(l.area || "")} · ${salePriceTxt(l.salePrice)}${isDualSale(l) ? " · " + money(l.rentPrice) + " บาท/เดือน" : ""}</span></a>`).join("") +
        `</div><a class="hero-suggest-all" href="${buyPageHref(q)}">พบ ${sales.length} ประกาศขาย</a>`;
    }
    suggest.hidden = false;
    input.setAttribute("aria-expanded", "true");
    return;
  }
  const areas = areasMatchingQuery(q);
  const rooms = LISTINGS.filter(l => listingMatchesQuery(l, q));
  const stations = stationsMatchingQuery(q);
  if(!areas.length && !rooms.length && !stations.length){
    suggest.innerHTML = `<div class="hero-suggest-group"><div class="hero-suggest-label" data-i18n="search.empty">ไม่พบห้องที่ตรงกับคำค้นหา</div>
      <a class="hero-suggest-item" href="#/match" role="option" data-i18n="nav.match">จับคู่ห้อง</a></div>`;
    suggest.hidden = false;
    input.setAttribute("aria-expanded", "true");
    return;
  }
  let html = "";
  if(areas.length){
    html += `<div class="hero-suggest-group"><div class="hero-suggest-label" data-i18n="search.areas">ย่าน</div>` +
      areas.map(a => `<button type="button" class="hero-suggest-item" role="option" data-search-area="${escapeHtml(a)}"><b>ย่าน${escapeHtml(a)}</b><span>${LISTINGS.filter(l=>l.area===a).length} ห้อง</span></button>`).join("") +
      `</div>`;
  }
  if(stations.length){
    html += `<div class="hero-suggest-group"><div class="hero-suggest-label">สถานี</div>` +
      stations.slice(0, 3).map(st => `<button type="button" class="hero-suggest-item" role="option" data-search-station="${escapeHtml(st.name)}"><b>${escapeHtml(st.name)}</b><span>${st.n} ห้อง</span></button>`).join("") +
      `</div>`;
  }
  if(rooms.length){
    /* one row per condo project (never one row per room) */
    const nq = normSearch(q), seen = new Map();
    rooms.forEach(l => { if(!seen.has(l.project)) seen.set(l.project, 0); seen.set(l.project, seen.get(l.project) + 1); });
    const rank = name => { const n = normSearch(name); return n.indexOf(nq) === 0 ? 0 : new RegExp("(^|\\s)" + nq.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(n) ? 1 : n.includes(nq) ? 2 : 3; };
    const projects = [...seen.keys()].map(projectInfo).sort((a, b) => rank(a.name) - rank(b.name) || b.count - a.count || a.name.localeCompare(b.name));
    html += `<div class="hero-suggest-group"><div class="hero-suggest-label">โครงการ</div>` +
      projects.slice(0, 6).map(p => `<a class="hero-suggest-item hero-suggest-project" role="option" href="${projectHref(p.name)}"><b>${escapeHtml(p.name)}</b><span>${escapeHtml(p.area)} · ${p.count} ห้อง · ${priceRangeTxt(p.min, p.max)}</span></a>`).join("") +
      `</div>`;
    html += `<button type="button" class="hero-suggest-all" data-search-apply="${escapeHtml(q)}">พบ ${rooms.length} ห้องที่ตรง</button>`;
  }
  suggest.innerHTML = html;
  suggest.hidden = false;
  input.setAttribute("aria-expanded", "true");
}
function bindHeroSearch(){
  const box = document.querySelector("#view-home.on .hero-search") || document.querySelector(".hero-search");
  if(!box || box.dataset.bound === "1") return;
  box.dataset.bound = "1";
  const form = box.querySelector(".hero-search-form");
  const input = box.querySelector(".hero-search-input");
  const clear = box.querySelector(".hero-search-clear");
  const suggest = box.querySelector(".hero-search-suggest");
  if(!form || !input) return;
  const pill = box.querySelector(".hero-search-pill");
  const syncClear = () => {
    const filled = !!input.value.trim();
    if(clear) clear.hidden = !filled;
    if(pill) pill.classList.toggle("is-filled", filled);
  };
  syncClear();
  input.addEventListener("input", () => {
    syncClear();
    paintSearchSuggest(box, input.value);
  });
  input.addEventListener("focus", () => { if(input.value.trim()) paintSearchSuggest(box, input.value); });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if(suggest) suggest.hidden = true;
    input.setAttribute("aria-expanded", "false");
    applyHomeSearch(input.value, true);
  });
  if(clear){
    clear.addEventListener("click", (e) => {
      e.preventDefault();
      input.value = "";
      syncClear();
      if(suggest) suggest.hidden = true;
      applyHomeSearch("", false);
      input.focus();
    });
  }
  box.addEventListener("click", (e) => {
    const tab = e.target.closest(".intent-tab[data-intent]");
    if(tab){
      e.preventDefault();
      setHomeIntent(tab.getAttribute("data-intent"));
      return;
    }
    const areaBtn = e.target.closest("[data-search-area]");
    if(areaBtn){
      e.preventDefault();
      applyHomeSearch(areaBtn.dataset.searchArea, true);
      return;
    }
    const allBtn = e.target.closest("[data-search-apply]");
    if(allBtn){
      e.preventDefault();
      applyHomeSearch(allBtn.dataset.searchApply, true);
    }
  });
  if(!heroSearchDocBound){
    heroSearchDocBound = true;
    document.addEventListener("click", (e) => {
      document.querySelectorAll(".hero-search").forEach(b => {
        const s = b.querySelector(".hero-search-suggest");
        const i = b.querySelector(".hero-search-input");
        if(s && !b.contains(e.target)){
          s.hidden = true;
          if(i) i.setAttribute("aria-expanded", "false");
        }
      });
    });
    document.addEventListener("keydown", (e) => {
      if(e.key !== "Escape") return;
      document.querySelectorAll(".hero-search-suggest").forEach(s => { s.hidden = true; });
      document.querySelectorAll(".hero-search-input").forEach(i => i.setAttribute("aria-expanded", "false"));
    });
  }
}

/* ---- Home: categorized browse rows (replaces the flat all-rooms grid) ---- */
const CAT_ROW_MAX = 10, CAT_ROW_MIN = 4;
function catRowDefs(){
  const S = o => Object.assign(emptySearchState(), o);
  return [
    { id:"near", group:"near", title:"ใกล้รถไฟฟ้า เดินไม่เกิน 5 นาที", sub:"ออกจากห้องแล้วถึงสถานีได้เร็ว", state: S({ walk:5, sort:"walk" }) },
    { id:"new", group:"new", title:"ลงใหม่ล่าสุด", sub:"ห้องที่เพิ่งลงประกาศ", state: S({ sort:"new" }) },
    { id:"soon", group:"soon", title:"กำลังจะว่างเร็ว ๆ นี้", sub:"ห้องที่จะว่างภายใน 30 วัน", rows: () => LISTINGS.filter(l => soonFrom(l)).sort((a,b)=> soonFrom(a).localeCompare(soonFrom(b))), min: 1 },
    { id:"reserved", group:"reserved", title:"จองแล้ว", sub:"ห้องที่ถูกจองแล้ว ยังเปิดดูได้", rows: () => LISTINGS.filter(l => l.status==="RESERVED"), min: 1 },
    { id:"b15", group:"budget", title:"งบไม่เกิน 15,000", sub:"ค่าเช่าไม่เกิน 15,000 บาท/เดือน", state: S({ pmax:15000, sort:"price-asc" }) },
    { id:"b25", group:"budget", title:"ราคา 15,000–25,000", sub:"ช่วงราคายอดนิยม", state: S({ pmin:15000, pmax:25000 }) },
    { id:"b40", group:"budget", title:"ราคา 25,000–40,000", sub:"ห้องกว้างขึ้นในทำเลกลางเมือง", state: S({ pmin:25000, pmax:40000 }) },
    { id:"prem", group:"budget", title:"ห้องพรีเมียม 40,000 ขึ้นไป", sub:"ห้องใหญ่ วิวดี ในโครงการระดับบน", state: S({ pmin:40000, sort:"price-desc" }) },
    { id:"t1", group:"type", title:"สตูดิโอและ 1 ห้องนอน", sub:"เหมาะกับอยู่คนเดียวหรืออยู่สองคน", state: S({ type:["studio","1"] }) },
    { id:"t2", group:"type", title:"2 ห้องนอนขึ้นไป เหมาะกับครอบครัว", sub:"มีพื้นที่สำหรับครอบครัวหรือแชร์กับเพื่อน", state: S({ type:["2","3"], sort:"size-desc" }) }
  ];
}
function catPick(rows, used){
  const out = [], seenProj = new Set(), take = l => { out.push(l); used.add(l.id); seenProj.add(l.project); };
  for(const l of rows){ if(out.length >= CAT_ROW_MAX) break; if(!used.has(l.id) && !seenProj.has(l.project)) take(l); }
  for(const l of rows){ if(out.length >= CAT_ROW_MAX) break; if(!used.has(l.id) && !out.includes(l)) take(l); }
  for(const l of rows){ if(out.length >= CAT_ROW_MAX) break; if(!out.includes(l)) take(l); }
  return out;
}
function catCardHTML(l, eager){
  let h = cardHTML(l);
  if(!eager) h = h.replace(/fetchpriority="high"/g, 'loading="lazy" decoding="async"');
  return h.replace('<article class="card">', '<article class="card cat-card">');
}
const ICON_CHEV_L = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`;
const ICON_CHEV_R = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;
function catRowHTML(def, picks, total, href, eagerFirst){
  const all = href ? `<a class="cat-all" href="${href}" data-cat-all="${def.id}">ดูทั้งหมด (${total})</a>` : "";
  return `<section class="cat-row" id="row-${def.id}" data-cat-row="${def.id}" data-cat-group="${def.group}" aria-labelledby="row-${def.id}-h">
    <div class="cat-head">
      <div class="cat-titles"><h3 id="row-${def.id}-h">${def.title}</h3><p>${def.sub}</p></div>
      <div class="cat-tools">${all}<span class="cat-nav"><button type="button" class="cat-arrow" data-cat-scroll="-1" aria-label="เลื่อนไปทางซ้าย" disabled>${ICON_CHEV_L}</button><button type="button" class="cat-arrow" data-cat-scroll="1" aria-label="เลื่อนไปทางขวา">${ICON_CHEV_R}</button></span></div>
    </div>
    <div class="cat-track" data-cat-track>${picks.map((l,i) => catCardHTML(l, eagerFirst && i < 4)).join("")}</div>
  </section>`;
}
function areaTilesHTML(){
  const counts = {};
  LISTINGS.forEach(l => { counts[l.area] = (counts[l.area]||0) + 1; });
  const areas = Object.keys(counts).filter(a => AREA_SLUGS[a]).sort((a,b)=> counts[b]-counts[a] || a.localeCompare(b, "th"));
  const tiles = areas.map(a => {
    const l = LISTINGS.find(x => x.area===a && (PHOTOS[x.id]||[]).length);
    const _au = l ? photoUrl(l.id, PHOTOS[l.id][0].file) : ""; const _asrc = _au; const img = _asrc ? `<img src="${_asrc}" alt="" width="400" height="300" loading="lazy" decoding="async">` : "";
    return `<a class="area-tile" href="${areaHref(a)}" data-cat-all="area">${img}<span class="area-tile-txt"><b>${a}</b><small>${counts[a]} ห้อง</small></span></a>`;
  }).join("");
  return `<section class="cat-row cat-areas" id="row-areas" data-cat-row="areas" aria-labelledby="row-areas-h">
    <div class="cat-head">
      <div class="cat-titles"><h3 id="row-areas-h">เลือกตามทำเล</h3><p>ดูห้องว่างทั้งหมดในแต่ละย่าน</p></div>
      <div class="cat-tools"><span class="cat-nav"><button type="button" class="cat-arrow" data-cat-scroll="-1" aria-label="เลื่อนไปทางซ้าย" disabled>${ICON_CHEV_L}</button><button type="button" class="cat-arrow" data-cat-scroll="1" aria-label="เลื่อนไปทางขวา">${ICON_CHEV_R}</button></span></div>
    </div>
    <div class="cat-track area-track" data-cat-track>${tiles}</div>
  </section>`;
}

function isSaleWithTenant(l){ return !!(l && l.saleWithTenant); }
function saleCover(l){
  const p = (l && l.photos && l.photos[0]) || (l && l.slug ? ("images/sale/" + l.slug + "/1.webp") : "");
  if(!p) return "";
  return p.indexOf("http") === 0 ? p : (SITE_BASE + String(p).replace(/^\//, ""));
}
function saleBadgeHTML(l){
  if(isSaleWithTenant(l)) return `<span class="badge-vacant badge-sale-tenant">ขายพร้อมผู้เช่า</span>`;
  if(l.saleType === "down") return `<span class="badge-vacant badge-sale badge-sale-down">ขายดาวน์</span>`;
  if(l.saleType === "reservation") return `<span class="badge-vacant badge-sale badge-sale-reservation">ขายใบจอง</span>`;
  if(isDualSale(l)) return dualBadgeHTML();
  return `<span class="badge-vacant badge-sale">ขาย</span>`;
}
function saleMetaBits(l){
  const bits = [l.propertyType === "house" ? "บ้าน" : null, l.area];
  if(l.bedrooms === 0) bits.push("สตูดิโอ");
  else if(l.bedrooms === 1) bits.push("1 ห้องนอน");
  else if(l.bedrooms) bits.push(l.bedrooms + " ห้องนอน");
  if(l.size) bits.push((Number(l.size) === parseInt(l.size, 10) ? parseInt(l.size, 10) : l.size) + " ตร.ม.");
  if(l.stationDistanceM != null && l.station) bits.push(l.stationDistanceM.toLocaleString("th-TH") + " ม. ถึง " + l.station);
  return bits.filter(Boolean).join(" · ");
}
function saleCardHTML(l){
  const href = saleHref(l.slug);
  const src = saleCover(l);
  const dual = isDualSale(l);
  const tenant = isSaleWithTenant(l);
  let price;
  if(dual) price = dualPriceHTML(l.salePrice, l.rentPrice);
  else if(tenant && l.currentRentPerMonth){
    price = `<div class="price price-dual"><div class="price-sale">${salePriceTxt(l.salePrice)} <small>ขาย</small></div><div class="price-rent">ค่าเช่าปัจจุบัน ${money(l.currentRentPerMonth)} บาท/เดือน</div></div>`;
  } else price = `<div class="price">${salePriceTxt(l.salePrice)}</div>`;
  const cross = dual ? dualCrossHTML(SITE_BASE + "rooms/" + l.rentRoomSlug + "/", "ดูประกาศเช่า") : "";
  return `<article class="card">
    <div class="cover">
      ${src ? `<a href="${href}"><img class="cover-photo" src="${src}" alt="ประกาศขาย ${escapeHtml(l.project)} ย่าน${escapeHtml(l.area || "")}" width="800" height="450" loading="lazy" decoding="async"></a>` : ""}
      ${saleBadgeHTML(l)}
    </div>
    <a class="card-body" href="${href}">
      <h3>${escapeHtml(l.project)}</h3>
      ${price}
      <div class="meta">${escapeHtml(saleMetaBits(l))}</div>
    </a>
    ${cross}
  </article>`;
}
function saleTypeChipsHTML(sales){
  const cnt = (t) => sales.filter(x => (x.saleType || "outright") === t).length;
  const chip = (q, label, n) => `<a class="chip" href="${SITE_BASE}buy/${q}">${label} <span class="chip-n">${n}</span></a>`;
  return `<div class="home-sale-types" aria-label="ประเภทการขาย">${chip("", "ขายขาด", cnt("outright"))}${chip("?saleType=down", "ขายดาวน์", cnt("down"))}${chip("?saleType=reservation", "ขายใบจอง", cnt("reservation"))}${chip("?ptype=house", "บ้าน", sales.filter(x => x.propertyType === "house").length)}</div>`;
}
function homeBrowseBuyHTML(){
  const sales = saleList();
  const n = sales.length;
  if(!n){
    return `<div class="section home-browse" id="listings" data-intent="buy">
      <div class="section-head"><div><div class="eyebrow">ประกาศขาย</div><h2>อสังหาริมทรัพย์ขาย</h2><p>ยังไม่มีประกาศขาย</p></div></div>
      <div class="empty-listing">
        <p class="lead">มีทรัพย์ที่อยากลงขาย หรือขายพร้อมผู้เช่า ทัก LINE มาได้เลย</p>
        <div class="empty-listing-actions">
          <a class="btn btn-lg btn-line" href="${LINE_HREF}" target="_blank" rel="noopener noreferrer">ทัก LINE เพื่อลงประกาศ</a>
          <a class="btn btn-lg btn-ghost" href="${SITE_BASE}buy/">ดูหน้าประกาศขาย</a>
        </div>
      </div>
    </div>`;
  }
  return `<div class="section home-browse home-browse-sales" id="listings" data-intent="buy">
    <div class="section-head"><div><div class="eyebrow">ประกาศขาย</div><h2>อสังหาริมทรัพย์ขาย</h2><p>${n} ประกาศขาย</p></div>
      <a class="btn btn-md btn-ghost see-all-rooms" href="${SITE_BASE}buy/">ดูประกาศขายทั้งหมด</a></div>
    ${saleTypeChipsHTML(sales)}
    ${pagedGrid(sales, saleCardHTML)}
    <div class="browse-foot"><a class="btn btn-lg btn-primary" href="${SITE_BASE}buy/">ดูประกาศขายทั้งหมด</a></div>
  </div>`;
}

function heroCopyHTML(){
  if(isBuyIntent()){
    return `<h1><span class="t-th">ขายคอนโดและบ้าน ใกล้ <span class="hero-transit">BTS / MRT</span></span><span class="t-en">Condos &amp; houses for sale near <span class="hero-transit">BTS / MRT</span></span><br><em class="hero-phrase"><span class="t-th">ขายขาด ขายดาวน์ ขายใบจอง</span><span class="t-en">Resale, down-payment and reservation sales</span></em></h1>
      <p class="lead"><span class="t-th">ประกาศขายคอนโดและบ้านในกรุงเทพฯ ทั้งขายขาด ขายดาวน์ และขายใบจอง บอกค่าโอนชัดเจน ทักไลน์ได้เลย</span><span class="t-en">Condo and house listings in Bangkok: outright resale, down-payment sales and reservation sales, with clear transfer costs.</span></p>`;
  }
  return `<h1><span class="t-th">คอนโดให้เช่า ใกล้ <span class="hero-transit">BTS / MRT</span></span><span class="t-en">Condos for rent near <span class="hero-transit">BTS / MRT</span></span><br><em class="hero-phrase"><span class="t-th">ห้องว่างจริง พร้อมเข้าอยู่</span><span class="t-en">Verified available, ready to move in</span></em></h1>
      <p class="lead"><span class="t-th">เช่าคอนโด อ่อนนุช พระโขนง เอกมัย ทองหล่อ ทักไลน์ได้เลย</span><span class="t-en">Rent condos in On Nut, Phra Khanong, Ekkamai, Thong Lo…</span></p>`;
}
function paintHomeIntent(){
  const root = document.getElementById("view-home");
  if(!root || (root.classList && !root.classList.contains("on") && document.getElementById("view-results"))){
    /* still update if home is visible */
  }
  if(!root) return;
  const copy = root.querySelector(".hero-copy");
  if(copy){
    const tmp = document.createElement("div");
    tmp.innerHTML = heroCopyHTML();
    const h1 = copy.querySelector("h1");
    const lead = copy.querySelector(".lead");
    const nextH = tmp.querySelector("h1");
    const nextL = tmp.querySelector(".lead");
    if(h1 && nextH) h1.replaceWith(nextH);
    if(lead && nextL) lead.replaceWith(nextL);
  }
  const browse = root.querySelector(".home-browse") || root.querySelector("#listings");
  if(browse){
    browse.outerHTML = isBuyIntent() ? homeBrowseBuyHTML() : homeBrowseHTML();
    bindHomeBrowse();
  }
}
let _mobLazyRows = [], _mobRowIO = null;
function _hydrateLazyRow(el){
  if(!el || !el.hasAttribute("data-lazy-row")) return el;
  const idx = Number(el.getAttribute("data-lazy-row"));
  const fn = _mobLazyRows[idx];
  if(!fn) return el;
  _mobLazyRows[idx] = null;
  const wrap = document.createElement("div");
  wrap.innerHTML = fn();
  const node = wrap.firstElementChild;
  if(node && el.parentNode){
    el.parentNode.replaceChild(node, el);
    const tr = node.querySelector("[data-cat-track]");
    if(tr && !tr.__catBound){
      tr.__catBound = true;
      tr.addEventListener("scroll", () => catArrowSync(tr), { passive: true });
      catArrowSync(tr);
    }
    return node;
  }
  return el;
}
function homeBrowseHTML(){
  const isMob = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(max-width: 1023px)").matches;
  const used = new Set(), items = [], made = [];
  let first = true;
  catRowDefs().forEach(def => {
    const all = def.state ? searchSort(searchFilter(def.state), def.state.sort) : def.rows();
    if(all.length < (def.min || CAT_ROW_MIN)) return;
    const picks = catPick(all, used);
    const href = def.state ? "#/search?" + searchQS(def.state) : null;
    const isFirst = first;
    items.push({ id: def.id, group: def.group, render: () => catRowHTML(def, picks, all.length, href, isFirst) });
    made.push(def.group); first = false;
  });
  items.splice(Math.min(2, items.length), 0, { id: "areas", group: "areas", render: () => areaTilesHTML() });
  _mobLazyRows = [];
  const html = items.map((item, i) => {
    if (!isMob || i < 2) return item.render();
    const li = _mobLazyRows.length;
    _mobLazyRows.push(item.render);
    return `<section class="cat-row cat-row-lazy" id="row-${item.id}" data-cat-row="${item.id}" data-cat-group="${item.group}" data-lazy-row="${li}" style="min-height:320px"></section>`;
  });
  const has = g => made.includes(g);
  const chips = [
    ["areas", "ทำเล", true], ["budget", "งบ", has("budget")], ["type", "ประเภทห้อง", has("type")],
    ["near", "ใกล้ BTS/MRT", has("near")], ["new", "ลงใหม่", has("new")], ["soon", "กำลังจะว่าง", has("soon")], ["reserved", "จองแล้ว", has("reserved")]
  ].filter(c => c[2]).map(([g, label]) => `<button type="button" class="cat-chip" data-cat-jump="${g}">${label}</button>`).join("");
  return `<div class="section home-browse" id="listings">
    <div class="section-head"><div><div class="eyebrow">ประกาศเช่า</div><h2>เลือกดูตามหมวด</h2><p>${LISTINGS.length} ห้องจากโครงการใกล้รถไฟฟ้า</p></div>
      <a class="btn btn-md btn-ghost see-all-rooms" href="#/search" data-cat-all="all">ดูห้องทั้งหมด</a></div>
    <nav class="cat-chips" aria-label="หมวดหมู่">${chips}<a class="cat-chip cat-chip-all" href="#/search" data-cat-all="all">ดูห้องทั้งหมด (${LISTINGS.length})</a></nav>
    ${html.join("")}
    <div class="browse-foot"><a class="btn btn-lg btn-primary" href="#/search" data-cat-all="all">ดูห้องทั้งหมด ${LISTINGS.length} ห้อง</a></div>
  </div>`;
}
function catArrowSync(track){
  const row = track.closest(".cat-row"); if(!row) return;
  const [prev, next] = row.querySelectorAll(".cat-arrow");
  const max = track.scrollWidth - track.clientWidth - 2;
  if(prev) prev.disabled = track.scrollLeft <= 2;
  if(next) next.disabled = track.scrollLeft >= max;
  row.classList.toggle("cat-fits", max <= 0);
}
function bindHomeBrowse(){
  document.querySelectorAll("#view-home [data-cat-track]").forEach(t => {
    if(t.__catBound) return; t.__catBound = true;
    t.addEventListener("scroll", () => catArrowSync(t), { passive: true });
    catArrowSync(t);
  });
  const lazies = document.querySelectorAll("#view-home [data-lazy-row]");
  if(_mobRowIO){ try { _mobRowIO.disconnect(); } catch(e){} _mobRowIO = null; }
  if(lazies.length && typeof IntersectionObserver !== "undefined"){
    _mobRowIO = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if(en.isIntersecting){
          _mobRowIO.unobserve(en.target);
          _hydrateLazyRow(en.target);
        }
      });
    }, { rootMargin: "700px 0px" });
    lazies.forEach(el => _mobRowIO.observe(el));
  } else {
    lazies.forEach(el => _hydrateLazyRow(el));
  }
}
document.addEventListener("click", (e) => {
  const t = e.target.closest ? e.target : null; if(!t) return;
  const arrow = t.closest("[data-cat-scroll]");
  if(arrow){
    e.preventDefault();
    const track = arrow.closest(".cat-row").querySelector("[data-cat-track]");
    const card = track.firstElementChild, gap = 16;
    const step = card ? Math.max(card.getBoundingClientRect().width + gap, Math.floor((track.clientWidth + gap) / (card.getBoundingClientRect().width + gap)) * (card.getBoundingClientRect().width + gap)) : track.clientWidth;
    track.scrollBy({ left: Number(arrow.dataset.catScroll) * step, behavior: "smooth" });
    return;
  }
  const jump = t.closest("[data-cat-jump]");
  if(jump){
    e.preventDefault();
    const g = jump.dataset.catJump;
    let target = g === "areas" ? document.getElementById("row-areas") : document.querySelector(`#view-home .cat-row[data-cat-group="${g}"]`);
    if(target && target.hasAttribute("data-lazy-row")) target = _hydrateLazyRow(target);
    if(target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    catTrack(jump.textContent.trim());
    return;
  }
  const all = t.closest("[data-cat-all]");
  if(all){
    const row = all.closest(".cat-row");
    const label = all.dataset.catAll === "area" ? (all.querySelector("b")||all).textContent.trim()
      : row ? (row.querySelector("h3")||{}).textContent : all.textContent.trim();
    catTrack(label);
  }
});
window.addEventListener("resize", () => document.querySelectorAll("#view-home [data-cat-track]").forEach(catArrowSync));
function catTrack(label){
  // Stats only accept existing event names, so category clicks ride on a "search" event with a "หมวด" prefix.
  try { document.dispatchEvent(new CustomEvent("mc:category", { detail: { label: String(label||"").slice(0, 50) } })); } catch(e) {}
}

function homeView(){
  return `
  <div class="hero">
    <div class="hero-copy">
      <div class="hero-kicker">MoveCondo · ย้ายคอนโด</div>
      ${heroCopyHTML()}
      ${heroSearchHTML()}
      ${typeCatsHTML()}
    </div>
    <div class="hero-visual">
      <img
        src="images/hero-home-sm.webp?v=20261112ac"
        srcset="images/hero-home-sm.webp?v=20261112ac 700w, images/hero-home.webp?v=20261112ac 1200w"
        sizes="(min-width: 1024px) 50vw, 100vw"
        width="1200"
        height="900"
        alt="บ้านไม้กรอบกระจกใต้ต้นไม้ใหญ่"
        decoding="async"
      />
    </div>
  </div>
  ${isBuyIntent() ? homeBrowseBuyHTML() : homeBrowseHTML()}
  <div class="band">${hoodHTML()}</div>
  ${faqHTML()}
  <div class="contact-cta" id="contact"><h2>สนใจห้องไหน ทักมาได้เลย</h2><p>บอกรหัสห้องในแชท เราจะช่วยตอบเรื่องห้องนั้น</p><a class="btn btn-lg btn-line" href="${LINE_HREF}" target="_blank" rel="noopener noreferrer">ทัก LINE</a></div>`;
}

const MUST_OPTS = [
  { id:"pool", label:"สระว่ายน้ำ", re:/สระว่ายน้ำ/ },
  { id:"fitness", label:"ฟิตเนส", re:/ฟิตเนส/ },
  { id:"washer", label:"เครื่องซักผ้า", re:/เครื่องซักผ้า/ },
  { id:"corner", label:"ห้องมุม", re:/ห้องมุม/ },
  { id:"shuttle", label:"รถรับส่ง/shuttle", re:/รถรับ|shuttle/i },
  { id:"garden", label:"สวน", re:/สวน/ },
  { id:"tub", label:"อ่างอาบน้ำ", re:/อ่างอาบน้ำ/ },
  { id:"parking", label:"ที่จอดรถ", re:/ที่จอดรถ/ },
  { id:"cowork", label:"Co-working space", re:/Co-working/i }
];
function listingHasMust(l, id){
  const opt = MUST_OPTS.find(o=>o.id===id);
  if(!opt) return false;
  return (l.amenities||[]).some(a=>opt.re.test(a));
}
function listingType(l){
  return l.type || l.beds || "";
}
function isTwoBed(l){
  return /^[2-9]/.test(listingType(l));
}
function isOneBed(l){
  return /1 ห้องนอน/.test(listingType(l));
}
function normPrefs(p){
  p = p || {};
  const areas = Array.isArray(p.areas) ? p.areas.slice() : (p.area && p.area!=="any" ? [p.area] : []);
  return {
    areas,
    type: p.type || "any",
    budgetMin: p.budgetMin != null ? Number(p.budgetMin) : 10000,
    budgetMax: p.budgetMax != null ? Number(p.budgetMax) : (p.budget != null ? Number(p.budget) : 120000),
    size: p.size != null ? Number(p.size) : 0,
    walk: p.walk != null ? Number(p.walk) : 0,
    contract: p.contract || "any",
    moveIn: p.moveIn || "2026-12-01",
    must: Array.isArray(p.must) ? p.must.slice() : [],
    pets: p.pets || "no"
  };
}
function listingAvailable(l){
  if(l && l.status==="RESERVED") return "9999-12-31";
  if(/^\d{4}-\d{2}-\d{2}$/.test(l.available||"")) return l.available;
  return l.status==="AVAILABLE" ? todayISO() : "9999-12-31";
}
function typeMatches(l, type){
  if(!type || type==="any") return true;
  if(type==="1 ห้องนอน") return isOneBed(l);
  if(type==="2 ห้องนอน+") return isTwoBed(l);
  return listingType(l)===type;
}
function listingPasses(l, p){
  p = normPrefs(p);
  if(p.areas.length && !p.areas.includes(l.area)) return false;
  if(!typeMatches(l, p.type)) return false;
  if(l.price < p.budgetMin || l.price > p.budgetMax) return false;
  if(p.size && l.size < p.size) return false;
  if(p.walk && (l.walk==null || l.walk > p.walk)) return false;
  for(let i=0;i<p.must.length;i++){ if(!listingHasMust(l, p.must[i])) return false; }
  return true;
}
function matchBreakdown(l, p){
  p = normPrefs(p);
  const items = [];
  if(p.areas.length) items.push({ key:"area", label:l.area, ok:p.areas.includes(l.area) });
  if(p.type && p.type!=="any") items.push({ key:"type", label:listingType(l), ok:typeMatches(l, p.type) });
  items.push({ key:"budget", label:money(l.price)+" บาท", ok:l.price>=p.budgetMin && l.price<=p.budgetMax });
  if(p.size) items.push({ key:"size", label:l.size+" ตร.ม.", ok:l.size>=p.size });
  if(p.walk) items.push({ key:"walk", label:"เดิน "+l.walk+" นาที", ok:l.walk!=null && l.walk<=p.walk });
  if(p.contract==="1y") items.push({ key:"contract", label:"สัญญา 1 ปี", ok:true });
  if(p.moveIn) items.push({ key:"move", label:"ย้ายเข้าได้", ok:listingAvailable(l)<=p.moveIn });
  p.must.forEach(id=>{
    const opt = MUST_OPTS.find(o=>o.id===id);
    if(opt) items.push({ key:id, label:opt.label, ok:listingHasMust(l, id) });
  });
  return items;
}
function iconStep(name){
  const common = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  if(name==="pin") return `<svg ${common}><path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>`;
  if(name==="bed") return `<svg ${common}><path d="M3 11.5V19"/><path d="M21 19V11.5"/><path d="M3 16h18"/><path d="M3 11.5h18"/><path d="M6 11.5V8.5A2.5 2.5 0 0 1 8.5 6h3A2.5 2.5 0 0 1 14 8.5V11.5"/></svg>`;
  if(name==="wallet") return `<svg ${common}><rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><circle cx="16.5" cy="14.2" r="1.2"/></svg>`;
  if(name==="ruler") return `<svg ${common}><rect x="3.5" y="7" width="17" height="10" rx="1.8"/><path d="M7 7v4M11 7v3M15 7v4M19 7v3"/></svg>`;
  if(name==="walk") return `<svg ${common}><circle cx="13" cy="5" r="2"/><path d="M8 21l3.2-6.2 2.2 2.2V21"/><path d="M9 12.5l4-3 3.2 2.4 3.3-1.4"/></svg>`;
  if(name==="cal") return `<svg ${common}><rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>`;
  if(name==="doc") return `<svg ${common}><path d="M7 3.5h7.5L20 9v11.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5z"/><path d="M14.5 3.5V9H20"/><path d="M9 13h7M9 16.5h5"/></svg>`;
  return `<svg ${common}><path d="M12 3.8l2.2 4.5 5 .7-3.6 3.5.8 5-4.4-2.3-4.4 2.3.8-5L4.8 9l5-.7L12 3.8z"/></svg>`;
}
function selChip(value, label, on){
  return `<button type="button" class="sel-chip${on?" on":""}" data-chip-val="${value}" aria-pressed="${on?"true":"false"}">${label}</button>`;
}
function moneyPlain(n){
  return Number(n).toLocaleString("th-TH");
}
function matchView(prefs){
  const p = normPrefs(prefs);
  const areaChips = ALL_AREAS.map(a=>selChip(a, a, p.areas.includes(a))).join("");
  const typeChips = [
    selChip("any", "ไม่จำกัด", !p.type || p.type==="any"),
    selChip("สตูดิโอ", "สตูดิโอ", p.type==="สตูดิโอ"),
    selChip("1 ห้องนอน", "1 ห้องนอน", p.type==="1 ห้องนอน"),
    selChip("2 ห้องนอน+", "2 ห้องนอน+", p.type==="2 ห้องนอน+")
  ].join("");
  const sizeChips = [
    [0,"ไม่จำกัด"],[30,"30 ตร.ม."],[35,"35 ตร.ม."],[40,"40 ตร.ม."],[50,"50 ตร.ม."],[70,"70 ตร.ม."]
  ].map(([v,lb])=>selChip(String(v), lb, Number(p.size)===Number(v))).join("");
  const walkChips = [
    [0,"ไม่จำกัด"],[5,"≤ 5 นาที"],[10,"≤ 10 นาที"],[15,"≤ 15 นาที"]
  ].map(([v,lb])=>selChip(String(v), lb, Number(p.walk)===Number(v))).join("");
  const contractChips = [
    selChip("any", "ไม่จำกัด", p.contract!=="1y"),
    selChip("1y", "1 ปี", p.contract==="1y")
  ].join("");
  const mustChips = MUST_OPTS.map(o=>selChip(o.id, o.label, p.must.includes(o.id))).join("");
  const matched = LISTINGS.filter(l=>listingPasses(l, p)).length;
  return `
  <div class="page-hero match-hero">
    <a class="back" href="#/">${iconBack} กลับหน้าแรก</a>
    <div class="eyebrow">จับคู่ห้อง</div>
    <h1>หาห้องที่ใช่ใน 30 วินาที</h1>
    <p>เลือกทำเล งบ และสิ่งที่ขาดไม่ได้ แล้วดูห้องที่เข้ากันจากประกาศจริง</p>
  </div>
  <form class="form-card match-form" id="matchForm">
    <div class="match-step">
      <div class="match-step-h">${iconStep("pin")}<span>ทำเลที่ต้องการ</span><em>เลือกได้หลายย่าน</em></div>
      <div class="chip-select" data-chip-field="areas" data-multi="true">${areaChips}</div>
    </div>
    <div class="match-step">
      <div class="match-step-h">${iconStep("bed")}<span>แบบห้อง</span></div>
      <div class="chip-select" data-chip-field="type">${typeChips}</div>
    </div>
    <div class="match-step">
      <div class="match-step-h">${iconStep("wallet")}<span>งบค่าเช่า</span><strong id="budgetLabel">${moneyPlain(p.budgetMin)} – ${moneyPlain(p.budgetMax)} บาท/เดือน</strong></div>
      <div class="range-dual">
        <div class="range-rail" aria-hidden="true"><div class="range-fill" id="budgetFill"></div></div>
        <input type="range" id="budgetMin" name="budgetMin" min="10000" max="120000" step="1000" value="${p.budgetMin}" aria-label="งบต่ำสุด">
        <input type="range" id="budgetMax" name="budgetMax" min="10000" max="120000" step="1000" value="${p.budgetMax}" aria-label="งบสูงสุด">
      </div>
    </div>
    <div class="match-step">
      <div class="match-step-h">${iconStep("ruler")}<span>ขนาดห้องขั้นต่ำ</span></div>
      <div class="chip-select" data-chip-field="size">${sizeChips}</div>
    </div>
    <div class="match-step">
      <div class="match-step-h">${iconStep("walk")}<span>เดินถึงสถานี</span></div>
      <div class="chip-select" data-chip-field="walk">${walkChips}</div>
    </div>
    <div class="match-step">
      <div class="match-step-h">${iconStep("doc")}<span>สัญญาขั้นต่ำ</span></div>
      <div class="chip-select" data-chip-field="contract">${contractChips}</div>
    </div>
    <div class="match-step">
      <div class="match-step-h">${iconStep("cal")}<span>วันที่ย้ายเข้าได้</span></div>
      <input class="inp" id="moveIn" name="moveIn" type="date" value="${p.moveIn}" min="2026-11-12" />
    </div>
    <div class="match-step">
      <div class="match-step-h">${iconStep("star")}<span>สิ่งที่ขาดไม่ได้</span><em>เลือกได้หลายข้อ</em></div>
      <div class="chip-select" data-chip-field="must" data-multi="true">${mustChips}</div>
    </div>
    <div class="match-foot">
      <div class="match-count" id="matchCount" aria-live="polite">พบ ${matched} ห้องที่ตรง</div>
      <button class="btn btn-lg btn-primary" type="submit">ดูห้องที่ตรงที่สุด</button>
    </div>
  </form>`;
}

function readMatchForm(form){
  if(!form) return normPrefs(prefs);
  const onOf = (field)=>[...form.querySelectorAll(`[data-chip-field="${field}"] .sel-chip.on`)].map(b=>b.getAttribute("data-chip-val"));
  const areas = onOf("areas");
  const type = onOf("type")[0] || "any";
  const size = Number(onOf("size")[0] || 0);
  const walk = Number(onOf("walk")[0] || 0);
  const contract = onOf("contract")[0] || "any";
  let min = Number((form.querySelector("#budgetMin")||{}).value || 10000);
  let max = Number((form.querySelector("#budgetMax")||{}).value || 120000);
  if(min>max){ const t=min; min=max; max=t; }
  return normPrefs({
    areas, type, size, walk, contract,
    budgetMin:min, budgetMax:max,
    moveIn: (form.querySelector("#moveIn")||{}).value || "2026-12-01",
    must: onOf("must"),
    pets: "no"
  });
}
function paintBudgetSlider(form){
  if(!form) return;
  const a = form.querySelector("#budgetMin");
  const b = form.querySelector("#budgetMax");
  const fill = form.querySelector("#budgetFill");
  const lab = form.querySelector("#budgetLabel");
  if(!a || !b) return;
  let min = Number(a.value), max = Number(b.value);
  if(min>max){ const t=min; min=max; max=t; }
  const lo=10000, hi=120000, span=hi-lo;
  if(fill){
    fill.style.left = ((min-lo)/span*100)+"%" ;
    fill.style.width = ((max-min)/span*100)+"%";
  }
  if(lab) lab.textContent = moneyPlain(min)+" – "+moneyPlain(max)+" บาท/เดือน";
}
function refreshMatchCount(form){
  const p = readMatchForm(form);
  const n = LISTINGS.filter(l=>listingPasses(l, p)).length;
  const el = form.querySelector("#matchCount");
  if(el) el.textContent = "พบ "+n+" ห้องที่ตรง";
  paintBudgetSlider(form);
}
function bindMatchForm(){
  const form = document.getElementById("matchForm");
  if(!form || form.dataset.bound==="1") return;
  form.dataset.bound = "1";
  paintBudgetSlider(form);
  form.addEventListener("click", (e)=>{
    const chip = e.target.closest(".sel-chip");
    if(!chip) return;
    e.preventDefault();
    const group = chip.closest(".chip-select");
    if(!group) return;
    if(group.dataset.multi==="true"){
      chip.classList.toggle("on");
      chip.setAttribute("aria-pressed", chip.classList.contains("on") ? "true" : "false");
    } else {
      group.querySelectorAll(".sel-chip").forEach(b=>{
        const on = b===chip;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on?"true":"false");
      });
    }
    refreshMatchCount(form);
  });
  form.addEventListener("input", (e)=>{
    if(e.target.id==="budgetMin" || e.target.id==="budgetMax"){
      const a = form.querySelector("#budgetMin");
      const b = form.querySelector("#budgetMax");
      if(a && b && Number(a.value)>Number(b.value)){
        if(e.target.id==="budgetMin") b.value = a.value;
        else a.value = b.value;
      }
    }
    refreshMatchCount(form);
  });
}

let prefs = null;
let filters = { seg:false, pets:false, walk5:false, area:null };

function scoreListing(l, p){
  if(!p) return null;
  p = normPrefs(p);
  const bits = matchBreakdown(l, p);
  const hit = bits.filter(b=>b.ok).length;
  const total = bits.length || 1;
  let s = Math.round(20 + (hit/total)*70);
  if(p.areas.length && p.areas.includes(l.area)) s += 6;
  else if(p.areas.length) s -= 8;
  if(l.price>=p.budgetMin && l.price<=p.budgetMax){
    const mid = (p.budgetMin+p.budgetMax)/2;
    const slack = Math.abs(l.price-mid) / Math.max(p.budgetMax-p.budgetMin, 1);
    if(slack>0.7) s -= 2;
  } else if(l.price <= p.budgetMax*1.08 && l.price >= p.budgetMin*0.92) s -= 4;
  else s -= 18;
  if(p.pets==="yes"){ s += l.pets ? 18 : -26; }
  return Math.max(24, Math.min(98, Math.round(s)));
}

function resultsView(){
  const p = normPrefs(prefs || {});
  const rows = LISTINGS.map(l => ({ l, score: scoreListing(l, p), bits: matchBreakdown(l, p) })).sort((a,b)=>b.score-a.score);

  return `
  <div class="page-hero">
    <a class="back" href="#/match">${iconBack} ปรับความต้องการ</a>
    <h1>ห้องที่เข้ากันกับคุณ</h1>
    <p>เรียงตามความเหมาะสมจากงบ ทำเล ขนาด และสิ่งที่คุณเลือก</p>
  </div>
  <div class="section" id="listings">${pagedGrid(rows, r => cardHTML(r.l, r.score, r.bits), "grid-results")}</div>
  <div class="section" id="areas">
    <div class="section-head"><div><div class="eyebrow">สำรวจทำเล</div><h2>ย่านใกล้รถไฟฟ้า</h2></div></div>
    <nav class="hood-chips" aria-label="ย่านทั้งหมด">${areaChipsHTML()}</nav>
  </div>`;
}


function setGallery(idx){
  const stage = document.getElementById("galleryStage");
  if(!stage) return;
  if(stage.querySelector(".gallery-track") && window.MoveCondoCarousel){
    const api = (stage.closest(".gallery-hero")||stage).__mcCarousel;
    if(api && api.go) {
      const photos = listingPhotos(stage.dataset.listing);
      const len = (api.count != null ? api.count : (photos && photos.length)) || 1;
      galleryIdx = ((idx % len) + len) % len;
      api.go(galleryIdx, true);
      return;
    }
  }
  const photos = listingPhotos(stage.dataset.listing);
  if(!photos.length) return;
  galleryIdx = (idx + photos.length) % photos.length;
  const sc = photos[galleryIdx];
  const artBox = stage.querySelector(".gallery-art");
  if(artBox){
    const alt = `ภาพตัวอย่าง${sc.label} — ไม่ใช่ห้องจริง`;
    artBox.innerHTML = photoImg(sc.gallery, alt, "gallery-photo", 1400, 788, true);
  }
  const root = stage.closest(".gallery-hero") || stage.parentElement;
  const lab = stage.querySelector(".scene-label");
  if(lab) lab.innerHTML = `<span>${PHOTO_AI_LABEL}</span><b>${sc.label}</b>`;
  const count = root.querySelector(".gal-count");
  if(count) count.textContent = `${String(galleryIdx+1).padStart(2,"0")} / ${String(photos.length).padStart(2,"0")}`;
  root.querySelectorAll(".thumb").forEach((th,i)=>{
    const on = i===galleryIdx;
    th.classList.toggle("on", on);
    th.setAttribute("aria-pressed", on ? "true" : "false");
  });
}
function paintNearby(scope, idx){
  const places = document.querySelectorAll(`[data-pin-scope="${scope}"]`);
  places.forEach(el=>{
    const on = Number(el.dataset.pin)===idx;
    el.classList.toggle("on", on);
    el.setAttribute("aria-pressed", on ? "true" : "false");
  });
  if(scope==="hood") hoodPin = idx;
}
function detailView(id){
  const l = LISTINGS.find(x=>x.id===id) || LISTINGS[0];
  const sc = scoreListing(l, prefs);
  galleryIdx = 0;
  const photos = listingPhotos(l.id);
  const scene = photos[galleryIdx] || photos[0] || { label:"ภาพตัวอย่าง" };
  const places = areaNearby(l.area, l.walk);
  const prof = AREA_PROFILES[l.area];
  const thumbs = photos.map((s,i)=>`<button type="button" class="thumb ${i===galleryIdx?"on":""}" data-gal="${i}" aria-label="ดูภาพ${s.label}" aria-pressed="${i===galleryIdx?"true":"false"}">${photoImg(s.thumb, s.label, "", 320, 180, false)}</button>`).join("");
  const heroAlt = scene ? `ภาพตัวอย่าง${scene.label} — ไม่ใช่ห้องจริง` : "ภาพตัวอย่างห้อง";
  const heroSrc = scene ? scene.gallery : "";
  return `
  <div class="page-hero" style="margin-bottom:0">
    <a class="back" href="#/results">${iconBack} กลับผลการจับคู่</a>
  </div>
  <div class="gallery-hero" id="gallery">
    <div class="gallery-stage" id="galleryStage" data-listing="${l.id}" aria-roledescription="carousel" aria-label="ภาพตัวอย่างห้อง">
      <div class="gallery-art">${heroSrc ? photoImg(heroSrc, heroAlt, "gallery-photo", 1400, 788, true) : ""}</div>
      
      ${sc!=null?`<span class="score-pill"><span>เข้ากัน</span>${sc}%</span>`:""}
      <div class="scene-label"><span>${PHOTO_AI_LABEL}</span><b>${scene.label}</b></div>
    </div>
    <div class="gallery-nav">
      <div class="thumbs">${thumbs}</div>
      <div class="gal-ctrl">
        <span class="gal-count">${String(galleryIdx+1).padStart(2,"0")} / ${String(photos.length).padStart(2,"0")}</span>
        <button type="button" class="gal-btn" data-gal="prev" aria-label="ภาพก่อนหน้า">${iconBack}</button>
        <button type="button" class="gal-btn" data-gal="next" aria-label="ภาพถัดไป"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg></button>
      </div>
    </div>
  </div>
  <nav class="detail-subnav" aria-label="ในหน้านี้">
    <a href="#gallery">ภาพห้อง</a>
    <a href="#highlights">จุดเด่น</a>
    <a href="#nearby">ร้านดัง</a>
    <a href="#details">รายละเอียด</a>
  </nav>
  <div class="detail">
    <div class="detail-main">
      <section class="nearby-box" id="highlights" style="padding:18px">
        <div class="eyebrow">จุดเด่นห้อง</div>
        <h2 style="font-size:22px;letter-spacing:-.02em;margin-bottom:12px">สิ่งที่ควรรู้ก่อนนัดชม</h2>
        <div class="hl-row">
          <div class="hl"><div class="ic">${iconWalk()}</div><div><h3>เดินถึงรถไฟฟ้า</h3><b>เดิน ${l.walk} นาทีถึง ${l.transit}</b></div></div>
          <div class="hl"><div class="ic">${iconPin()}</div><div><h3>ขนาดและแบบห้อง</h3><b>${l.size} ตร.ม. · ${l.beds}${l.floor?" · ชั้น "+l.floor:(l.floorRange?" · ช่วงชั้น "+l.floorRange:"")}</b></div></div>
          <div class="hl"><div class="ic">${iconCal()}</div><div><h3>ย้ายเข้าได้</h3><b>${thDate(l.available)}</b></div></div>
        </div>
      </section>
      <section class="nearby-box" id="nearby">
        <div class="hd">
          <div class="eyebrow">ทำเลย่าน${l.area}</div>
          <h2>ใกล้สถานีและร้านดังในย่าน</h2>
          <p>${prof ? prof.vibe : ""} แผนที่ด้านล่างเป็นภาพประกอบ ไม่ได้เชื่อมแผนที่จริง · ระยะทางในรายการร้านดังเป็นค่าประมาณจากสถานี</p>
        </div>
        ${miniMapHTML(places, l.project, 0, "detail")}
        <div style="padding:0 18px 8px">${famousHTML(l.area, "detail")}</div>
        <div style="padding:0 18px 18px"><a class="btn btn-sm btn-ghost" href="#/" data-jump-area="${l.area}">อ่านเรื่องย่าน${l.area}</a></div>
      </section>
      <section class="detail-more" id="details">
        <div class="eyebrow">รายละเอียด</div>
        <h2>ห้องชุดตัวอย่างนี้</h2>
        <p class="desc">${l.blurb} ชื่อโครงการและตัวเลขเป็นตัวอย่างสำหรับนำเสนอแนวทาง ไม่ใช่ห้องที่มีอยู่จริง ส่วนร้านดังในย่านเป็นสถานที่จริงที่เปิดให้บริการ</p>
        <div class="facts">
          <div class="fact">เงินมัดจำ<b>${money(l.deposit)} บาท</b></div>
          <div class="fact">ชั้นที่<b>${l.floor}</b></div>
          <div class="fact">ขนาดและแบบห้อง<b>${l.size} ตร.ม. · ${l.beds}</b></div>
          <div class="fact">ทำเล<b>${l.area} · ${l.transit}</b></div>
          <div class="fact">ย้ายเข้าได้<b>${thDate(l.available)}</b></div>
          <div class="fact">ยืนยันว่าว่างล่าสุด<b>${thDate(l.confirmed)}</b></div>
        </div>
        <div class="amen-label">สิ่งอำนวยความสะดวกในโครงการ (ตัวอย่าง)</div>
        <div class="amen-list">${(l.amenities||[]).map(a=>`<span class="amen-chip">${a}</span>`).join("")}</div>
      </section>
    </div>
    <aside class="detail-panel">
      <h1>${l.project}</h1>
      <div class="meta">${l.area} · ${l.size} ตร.ม. · ${l.beds}</div>
      <div class="detail-price">${money(l.price)} <small>บาท/เดือน</small></div>
      <div class="vacant-row">ยืนยันว่าว่างล่าสุดเมื่อ ${thDate(l.confirmed)}</div>
      ${tagsHTML(l)}
      ${mktHTML(l,true)}
      <p class="desc">นัดชมผ่านปุ่มด้านล่าง หรือทัก LINE ไม่มีเบอร์โทรหรือชื่อเจ้าของในหน้านี้</p>
      <div class="cta-row">
        <button class="btn btn-lg btn-primary" type="button" data-book="${l.id}">นัดชมห้อง</button>
        <a class="btn btn-lg btn-line" href="${LINE_HREF}" target="_blank" rel="noopener noreferrer">ติดต่อ LINE</a>
      </div>
    </aside>
  </div>`;
}

function stickyFor(id){
  const l = LISTINGS.find(x=>x.id===id);
  if(!l) return "";
  return `<button class="btn btn-md btn-primary" type="button" data-book="${l.id}">นัดชมห้อง</button>
          <a class="btn btn-md btn-line" href="${LINE_HREF}" target="_blank" rel="noopener noreferrer">ติดต่อ LINE</a>`;
}

function lineModalHTML(id){
  const code = "";
  return `<div class="modal">
    <h3 id="lineTitle">ติดต่อผ่าน LINE</h3>
    <p>ทัก MoveCondo ได้ที่ LINE${code} ปุ่มนี้ไม่ได้ใส่ข้อความล่วงหน้า</p>
    <a class="btn btn-md btn-primary btn-full" href="${LINE_HREF}" target="_blank" rel="noopener noreferrer">ทัก LINE</a>
    <button class="btn btn-md btn-ghost btn-full" type="button" data-close="line" style="margin-top:8px">ปิด</button>
  </div>`;
}

function viewModalHTML(id, done){
  const l = LISTINGS.find(x=>x.id===id) || LISTINGS[0];
  if(done){
    return `<div class="modal"><div class="ok-box">
      <div class="icon-tile">${iconCheck}</div>
      <h3 id="viewTitle">รับคำขอนัดชมแล้ว</h3>
      <p>ทัก LINE เพื่อบอกห้องที่สนใจได้เลยค่ะ</p>
      <button class="btn btn-md btn-primary" type="button" data-close="view">ปิด</button>
    </div></div>`;
  }
  return `<div class="modal">
    <h3 id="viewTitle">นัดชมห้อง</h3>
    <p>${l ? (l.project+" · "+l.area) : "MoveCondo"} · นัดชมผ่าน LINE ได้เลย</p>
    <form id="bookForm" data-book-id="${l.id}">
      <div class="fields">
        <div class="field"><label for="bn">ชื่อผู้เข้าชม</label><input class="inp" id="bn" name="name" placeholder="ใช้ชื่อสมมติได้" required /></div>
        <div class="field"><label for="bd">วันที่นัด</label><input class="inp" id="bd" name="date" type="date" min="2026-11-13" value="2026-11-20" required /></div>
        <div class="field"><label for="bt">ช่วงเวลา</label>
          <select class="inp" id="bt" name="time">
            <option>10:00–11:00</option>
            <option selected>13:00–14:00</option>
            <option>16:00–17:00</option>
            <option>18:00–19:00</option>
          </select>
        </div>
      </div>
      <div class="form-actions">
        <button class="btn btn-md btn-primary btn-full" type="submit">ยืนยันนัดชม</button>
        <button class="btn btn-md btn-ghost btn-full" type="button" data-close="view">ยกเลิก</button>
      </div>
    </form>
  </div>`;
}

function parseHash(){
  const raw = (location.hash || "#/").replace(/^#/, "") || "/";
  const [path, qs] = raw.split("?");
  const q = new URLSearchParams(qs||"");
  const parts = path.split("/").filter(Boolean);
  return { parts, q };
}

function setNav(name){
  document.querySelectorAll("nav.main a").forEach(a=>{
    a.classList.toggle("on", a.dataset.nav===name);
  });
}


function enhanceDualListings(){
  if(document.body && (document.body.classList.contains("room-rented") || document.body.classList.contains("room-sold"))) return;
  document.querySelectorAll("[data-listing]").forEach(el => {
    const sale = saleForRoom(el.getAttribute("data-listing"));
    if(!sale) return;
    const card = el.closest(".card") || el;
    if(!card.querySelector(".badge-sale-rent")){
      const host = el.classList.contains("card-slider") || el.classList.contains("cover") || el.classList.contains("gallery-stage") ? el : (card.querySelector(".card-slider, .cover, .gallery-stage") || el);
      const status = host.querySelector(".badge-vacant:not(.badge-sale-rent)");
      const wrap = document.createElement("div");
      wrap.innerHTML = dualBadgeHTML();
      const badge = wrap.firstElementChild;
      if(status) status.parentNode.insertBefore(badge, status);
      else host.appendChild(badge);
    }
    const price = card.querySelector(".card-body .price");
    if(price && !price.classList.contains("price-dual") && sale.rentPrice){
      price.insertAdjacentHTML("beforebegin", dualPriceHTML(sale.salePrice, sale.rentPrice));
      price.remove();
    }
  });
  const m = (location.pathname || "").match(/\/rooms\/(mc-\d+)\//i);
  if(!m) return;
  const sale = saleForRoom(m[1]);
  if(!sale) return;
  const stage = document.querySelector(".gallery-stage, #galleryStage");
  if(stage && !stage.querySelector(".badge-sale-rent")){
    const status = stage.querySelector(".badge-vacant:not(.badge-sale-rent)");
    const wrap = document.createElement("div");
    wrap.innerHTML = dualBadgeHTML();
    const badge = wrap.firstElementChild;
    if(status) status.parentNode.insertBefore(badge, status);
    else stage.appendChild(badge);
  }
  const intro = document.querySelector(".room-intro .room-price");
  if(intro && !document.querySelector(".room-intro .price-dual, .room-intro .dual-block")){
    const rentTxt = intro.textContent.trim();
    const block = document.createElement("div");
    block.className = "price price-dual";
    block.innerHTML = `<div class="price-sale">${salePriceTxt(sale.salePrice)} <small>ขาย</small></div><div class="price-rent">${escapeHtml(rentTxt)}</div>`;
    intro.replaceWith(block);
    if(!document.querySelector(".room-intro .dual-cross")){
      block.insertAdjacentHTML("afterend", dualCrossHTML(saleHref(sale.slug), "ดูประกาศขาย"));
    }
  }
  const book = document.querySelector(".book-card .price");
  if(book && !book.classList.contains("price-dual") && !book.parentNode.querySelector(".dual-block")){
    const rentTxt = book.textContent.trim();
    book.classList.add("price-dual");
    book.innerHTML = `<div class="price-sale">${salePriceTxt(sale.salePrice)} <small>ขาย</small></div><div class="price-rent">${escapeHtml(rentTxt)}</div>`;
    if(!book.parentNode.querySelector(".dual-cross")){
      book.insertAdjacentHTML("afterend", dualCrossHTML(saleHref(sale.slug), "ดูประกาศขาย"));
    }
  }
  const bar = document.querySelector(".room-bar-price:not(.dual-block)");
  if(bar && !bar.classList.contains("price-dual") && !document.querySelector(".room-bar .dual-block")){
    const rentTxt = bar.textContent.trim();
    bar.classList.add("price-dual");
    bar.innerHTML = `<div class="price-sale">${salePriceTxt(sale.salePrice)} <small>ขาย</small></div><div class="price-rent">${escapeHtml(rentTxt)}</div>`;
  }
}

function render(){
  const { parts, q } = parseHash();
  const home = document.getElementById("view-home");
  const match = document.getElementById("view-match");
  const results = document.getElementById("view-results");
  const detail = document.getElementById("view-detail");
  const sticky = document.getElementById("stickyCta");
  const lineModal = document.getElementById("lineModal");
  if(lineModal) lineModal.innerHTML = lineModalHTML();
  if(!home || !match || !results){
    // Static room/area pages: keep server-rendered content, only refresh modals.
    enhanceDualListings();
    return;
  }
  [home,match,results,detail].forEach(v=>{ if(v) v.classList.remove("on"); });
  if(sticky){ sticky.classList.remove("show"); sticky.innerHTML = ""; }

  if(q.get("seg")==="20-40") filters.seg = true;
  if(q.get("area") && ALL_AREAS.includes(q.get("area"))) filters.area = q.get("area");
  galleryIdx = 0;
  if(q.get("demo")==="1" && !prefs){
    prefs = { areas:["อ่อนนุช"], budgetMin:13500, budgetMax:35000, size:30, moveIn:"2026-12-01", pets:"no" };
  }

  const top = parts[0] || "home";
  document.body.classList.toggle("match-view", top==="match");
  if(top==="match"){
    match.classList.add("on"); match.innerHTML = matchView(prefs); setNav("match"); bindMatchForm();
  } else if(top==="results"){
    results.classList.add("on"); results.innerHTML = resultsView(); setNav((q.get("seg")==="20-40" || filters.seg) ? "results" : "match");
  } else if(top==="search"){
    const st = readSearchState(q);
    SEARCH_STATE = st; homeSearchQuery = st.q;
    home.classList.add("on"); home.innerHTML = searchView(st); setNav("home");
    bindHeroSearch(); enhanceDualListings();
  } else if(top==="listing"){
    document.body.classList.remove("match-view");
    location.replace(SITE_BASE);
    return;
  } else {
    const qq = (q.get("q") || "").trim();
    if(qq){ location.replace(location.pathname + location.search + "#/search?" + searchQS(Object.assign(emptySearchState(), { q: qq }))); return; }
    homeSearchQuery = "";
    home.classList.add("on"); home.innerHTML = homeView(); setNav("home");
    bindHeroSearch(); bindHomeBrowse();
  }
  const scrollListings = homeSearchScroll;
  homeSearchScroll = false;
  if(scrollListings){
    requestAnimationFrame(() => {
      const el = document.getElementById("listings");
      if(el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  } else {
    window.scrollTo(0,0);
  }
  if (window.MoveCondoCarousel) window.MoveCondoCarousel.scan();
  refreshSoonBadges();
  if (window.MoveCondoAds) window.MoveCondoAds.mount();
  if (window.MoveCondoMapFab) window.MoveCondoMapFab.sync();
}

/* Data bridge for the home/search map (assets/map-fab.js). Rented rooms are never in LISTINGS. */
window.MCMapBridge = {
  route: function(){ return currentRoute(); },
  rows: function(){ return currentRoute()==="search" ? searchFilter(SEARCH_STATE) : LISTINGS; },
  all: function(){ return LISTINGS; },
  href: function(name){ return projectHref(name); },
  photo: function(l){ const f = (PHOTOS[l.id]||[])[0]; return f ? photoUrl(l.id, f.file, "thumb") : (coverSrc(l.id) || ""); },
  base: SITE_BASE,
  fcount: function(){ return currentRoute()==="search" ? filterCount(SEARCH_STATE) : 0; },
  openFilters: function(){
    const st = currentRoute()==="search" ? Object.assign({}, SEARCH_STATE) : emptySearchState();
    openFilterSheet(st);
  },
  card: function(l){
    const bits = [l.sizeLabel || (l.size ? l.size + " ตร.ม." : null), l.type || l.beds].filter(Boolean);
    const dual = saleForRoom(l.id);
    return { href: roomHref(l.id), photo: window.MCMapBridge.photo(l), project: l.project, meta: bits.join(" · "),
      badge: verifiedBadgeHTML(l), price: money(l.price), salePrice: dual ? money(dual.salePrice) : "" };
  }
};

/* ---- Area name aliases (used by home search) ---- */
const AREA_ALIASES = [
  ["พระราม 9", ["พระราม 9","พระรามเก้า","rama 9","rama9"]],
  ["พระโขนง", ["พระโขนง","phra khanong","phrakhanong"]],
  ["อ่อนนุช", ["อ่อนนุช","on nut","onnut"]],
  ["ทองหล่อ", ["ทองหล่อ","ทองหลอ","thonglor","thong lo"]],
  ["เอกมัย", ["เอกมัย","ekkamai","ekamai"]],
  ["อารีย์", ["อารีย์","อารี"]],
  ["บางนา", ["บางนา","bangna","bang na"]],
  ["อโศก", ["อโศก","asoke","asok"]],
  ["พร้อมพงษ์", ["พร้อมพงษ์","พร้อมพง","phrom phong","prompong"]],
  ["เจริญนคร", ["เจริญนคร","charoen nakhon","charoennakhon","กรุงธนบุรี"]],
  ["ชิดลม", ["ชิดลม","chidlom","chit lom","เพลินจิต","ploenchit","phloen chit","หลังสวน","lang suan","ราชดำริ"]],
  ["พระราม 4", ["พระราม 4","พระรามสี่","rama 4","rama4","คลองเตย","khlong toei","ศูนย์การประชุม","qsncc"]],
  ["สามย่าน-สีลม", ["สามย่าน","sam yan","samyan","สีลม","silom","สุรศักดิ์","surasak","ช่องนนทรี","สาทร","sathorn"]],
  ["ห้วยขวาง", ["ห้วยขวาง","huai khwang","huaykwang","รัชดา","ratchada","สุทธิสาร","sutthisan"]]
];


window.addEventListener("hashchange", () => { closeFilterSheet(); render(); });
bindSearchV2();


function layoutDesktopGallery(){
  const main = document.querySelector(".room-page main");
  if(main) main.style.removeProperty("--room-gallery-cell");
}

function enhanceRoomBookCard(){
  if(document.body && (document.body.classList.contains("room-rented") || document.body.classList.contains("room-sold"))) return;
  const card = document.querySelector(".room-page .book-card");
  if(!card || card.querySelector(".book-facts")) return;
  const factsRoot = document.querySelector(".room-facts");
  const depositLabels = {"เงินมัดจำ":1, "Deposit":1};
  const advanceLabels = {"ล่วงหน้า":1, "ค่าเช่าล่วงหน้า":1, "Advance rent":1};
  const canShowMoveIn = (() => {
    if(document.body.classList.contains("sale-page")) return false;
    const depositTxt = factValueByLabels(["เงินมัดจำ", "Deposit"]);
    const advanceTxt = factValueByLabels(["ล่วงหน้า", "ค่าเช่าล่วงหน้า", "Advance rent"]);
    const listing = (typeof LISTINGS !== "undefined" ? LISTINGS : []).find((l) => {
      const raw = (document.querySelector("[data-listing]") || {}).dataset?.listing || (location.pathname.match(/\/rooms\/(mc-\d+)/i) || [])[1] || "";
      return l.id === raw || l.id.toLowerCase() === String(raw).toLowerCase();
    });
    const rent = listing && listing.price;
    return parseMonths(depositTxt || (listing && listing.deposit) || "") != null
      && parseMonths(advanceTxt) != null && !!rent;
  })();
  if(canShowMoveIn && factsRoot){
    // Deposit + advance rent belong only in the move-in block, including on mobile.
    factsRoot.querySelectorAll(":scope > div").forEach((div) => {
      const labEl = div.querySelector(":scope > span");
      if(!labEl) return;
      const label = (labEl.querySelector(":scope > .t-th, .t-th")?.textContent || labEl.textContent || "").replace(/\s+/g, " ").trim();
      if(depositLabels[label] || advanceLabels[label]) div.classList.add("room-fact-in-movein");
    });
  }
  const visibleText = (el) => {
    if(!el) return "";
    const th = el.querySelector(":scope > .t-th") || el.querySelector(".t-th");
    if(th) return (th.textContent || "").trim();
    return (el.textContent || "").replace(/\s+/g, " ").trim();
  };
  // Facts stay in the details card (desktop and mobile). Do not clone them into the price card.
  if(factsRoot){
    const badge = document.querySelector(".gallery-stage .badge-vacant, .badge-vacant");
    const badgeText = badge ? (badge.textContent || "").trim() : "";
    if(/กำลังจะว่าง/.test(badgeText)){
      factsRoot.querySelectorAll(":scope > div").forEach((div) => {
        const labEl = div.querySelector(":scope > span");
        const valEl = div.querySelector(":scope > b");
        if(!labEl || !valEl) return;
        const label = visibleText(labEl);
        if(label !== "วันเข้าอยู่" && label !== "Move-in") return;
        if(/กำลังจะว่าง/.test(visibleText(valEl))) return;
        const prefix = document.createElement("span");
        prefix.className = "t-th";
        prefix.textContent = "กำลังจะว่าง · ";
        const prefixEn = document.createElement("span");
        prefixEn.className = "t-en";
        prefixEn.textContent = "Available soon · ";
        valEl.insertBefore(prefixEn, valEl.firstChild);
        valEl.insertBefore(prefix, valEl.firstChild);
      });
    }
  }
  enhanceRoomExtras(card);
  layoutRoomPageSections();
  layoutDesktopGallery();
  if(!window.__mcGalLayout){
    window.__mcGalLayout = true;
    window.addEventListener("resize", layoutDesktopGallery);
  }
}
function escHtml(s){
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;" }[c]));
}
function enFor(th){
  if(th == null || th === "") return "";
  const s = String(th);
  if(typeof MC_I18N === "undefined") return s;
  if(MC_I18N.dict && MC_I18N.dict[s]) return MC_I18N.dict[s];
  if(MC_I18N.names && MC_I18N.names[s]) return MC_I18N.names[s];
  return s;
}
function bilingualHtml(th){
  const s = String(th == null ? "" : th);
  const en = enFor(s);
  if(!en || en === s) return escHtml(s);
  return `<span class="t-th">${escHtml(s)}</span><span class="t-en">${escHtml(en)}</span>`;
}
function baht(n){ return "฿" + money(Math.round(Number(n))); }
function parseMonths(text){
  const s = String(text || "").trim();
  if(!s || /สอบถาม/i.test(s)) return null;
  const m = s.match(/(\d+)\s*(เดือน|months?)/i);
  return m ? parseInt(m[1], 10) : null;
}
function currentRoomContext(){
  const salePage = document.body.classList.contains("sale-page");
  if(salePage){
    const slug = (location.pathname.match(/\/buy\/([^/]+)/) || [])[1] || "";
    const sale = (typeof SALE_LISTINGS !== "undefined" ? SALE_LISTINGS : []).find((x) => x.slug === slug) || null;
    return { kind: "sale", sale, listing: null, id: null, slug, project: sale && sale.project };
  }
  const fromPath = (location.pathname.match(/\/rooms\/(mc-\d+)/i) || [])[1];
  const fromDom = (document.querySelector("[data-listing]") || {}).dataset?.listing;
  const raw = fromDom || fromPath || "";
  const listing = (typeof LISTINGS !== "undefined" ? LISTINGS : []).find((l) => l.id === raw || l.id.toLowerCase() === String(raw).toLowerCase()) || null;
  return { kind: "rent", sale: null, listing, id: listing ? listing.id : (raw ? raw.toUpperCase() : null), slug: raw ? String(raw).toLowerCase() : null, project: listing && listing.project };
}
function factValueByLabels(labels){
  const want = new Set(labels);
  const root = document.querySelector(".room-facts");
  if(!root) return "";
  for(const div of root.querySelectorAll(":scope > div")){
    const lab = div.querySelector(":scope > span");
    const val = div.querySelector(":scope > b");
    const label = (lab && (lab.querySelector(".t-th") || lab).textContent || "").replace(/\s+/g, " ").trim();
    if(want.has(label)) return (val && (val.querySelector(".t-th") || val).textContent || "").replace(/\s+/g, " ").trim();
  }
  return "";
}
function buildMoveInBlock(ctx){
  if(ctx.kind !== "rent") return null;
  const depositTxt = factValueByLabels(["เงินมัดจำ", "Deposit"]) || (ctx.listing && ctx.listing.deposit) || "";
  const advanceTxt = factValueByLabels(["ล่วงหน้า", "Advance rent"]) || "";
  const depositM = parseMonths(depositTxt);
  const advanceM = parseMonths(advanceTxt);
  const rent = ctx.listing && ctx.listing.price;
  if(depositM == null || advanceM == null || !rent) return null;
  const depositBaht = rent * depositM;
  const advanceBaht = rent * advanceM;
  const total = depositBaht + advanceBaht;
  const el = document.createElement("section");
  el.className = "room-extra room-movein";
  el.innerHTML = `
    <h3><span class="t-th">ค่าใช้จ่ายวันเข้าอยู่</span><span class="t-en">Move-in cost</span></h3>
    <div class="movein-row"><span><span class="t-th">เงินมัดจำ</span><span class="t-en">Deposit</span> · ${depositM} <span class="t-th">เดือน</span><span class="t-en">${depositM===1?"month":"months"}</span></span><b>${baht(depositBaht)}</b></div>
    <div class="movein-row"><span><span class="t-th">ค่าเช่าล่วงหน้า</span><span class="t-en">Advance rent</span> · ${advanceM} <span class="t-th">เดือน</span><span class="t-en">${advanceM===1?"month":"months"}</span></span><b>${baht(advanceBaht)}</b></div>
    <div class="movein-row movein-total"><span><span class="t-th">รวม</span><span class="t-en">Total</span></span><b>${baht(total)}</b></div>`;
  return el;
}
function osmEmbedUrl(lat, lng){
  const dLat = 0.0055, dLng = 0.007;
  const bbox = [lng - dLng, lat - dLat, lng + dLng, lat + dLat].join("%2C");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
}
async function loadNearbyMap(ctx){
  const urls = [];
  if(ctx.slug) urls.push(SITE_BASE + "data/maps/rooms/" + ctx.slug + ".json");
  if(ctx.kind === "sale" && ctx.project){
    (LISTINGS || []).filter((l) => l.project === ctx.project).forEach((l) => {
      urls.push(SITE_BASE + "data/maps/rooms/" + l.id.toLowerCase() + ".json");
    });
  } else if(ctx.project){
    (LISTINGS || []).filter((l) => l.project === ctx.project && l.id !== ctx.id).some((l) => {
      urls.push(SITE_BASE + "data/maps/rooms/" + l.id.toLowerCase() + ".json");
      return urls.length > 8;
    });
  }
  const seen = new Set();
  for(const u of urls){
    const abs = u;
    if(!abs || seen.has(abs)) continue;
    seen.add(abs);
    try {
      const res = await fetch(abs);
      if(res.ok) return await res.json();
    } catch (err) {}
  }
  return null;
}
function placesFromPage(){
  return [...document.querySelectorAll(".place-card")].map((card) => {
    const name = (card.querySelector("h3")?.textContent || "").trim();
    const cat = (card.querySelector(".place-chip")?.textContent || "").trim();
    const walk = [...card.querySelectorAll(".place-meta span")].map((s) => s.textContent.trim()).find((s) => /นาที|min/i.test(s)) || "";
    const maps = card.querySelector("a.place-maps, a[href*='google.com/maps']")?.getAttribute("href") || "";
    return name ? { name, category: cat, walk, maps } : null;
  }).filter(Boolean);
}
function buildMapBlock(ctx, map){
  const condo = map && (map.condo || map.center);
  const lat = condo && condo.lat, lng = condo && condo.lng;
  const stationName = (ctx.listing && ctx.listing.transit) || (ctx.sale && ctx.sale.station) || factValueByLabels(["สถานีใกล้ที่สุด", "Nearest station"]) || (map && map.stations && map.stations[0] && map.stations[0].name) || "";
  const stationEn = (map && map.stations && map.stations[0] && map.stations[0].name_en) || "";
  const walkMin = ctx.listing && ctx.listing.walk;
  const walkFact = factValueByLabels(["ระยะเดิน", "Walking time"]);
  const distM = ctx.sale && ctx.sale.stationDistanceM;
  const el = document.createElement("section");
  el.className = "room-extra room-side-map";
  let html = `<h3><span class="t-th">แผนที่และที่เที่ยวใกล้ ๆ</span><span class="t-en">Map and nearby</span></h3>`;
  if(lat != null && lng != null){
    html += `<div class="side-map-frame"><iframe title="แผนที่ตั้งคอนโด" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="${osmEmbedUrl(lat, lng)}"></iframe></div>
      <a class="side-map-link" href="https://www.openstreetmap.org/?mlat=${lat}&amp;mlon=${lng}#map=17/${lat}/${lng}" target="_blank" rel="noopener noreferrer"><span class="t-th">เปิดแผนที่</span><span class="t-en">Open map</span></a>`;
  }
  if(stationName){
    let walk = "";
    if(walkMin != null) walk = `<span class="t-th">ประมาณ ${walkMin} นาที</span><span class="t-en">About ${walkMin} min</span>`;
    else if(distM != null) walk = `<span class="t-th">${money(distM)} ม.</span><span class="t-en">${money(distM)} m</span>`;
    else if(walkFact) walk = bilingualHtml(walkFact);
    const nameHtml = stationEn && stationEn !== stationName
      ? `<span class="t-th">${escHtml(stationName)}</span><span class="t-en">${escHtml(stationEn)}</span>`
      : bilingualHtml(stationName);
    html += `<p class="side-station"><b>${nameHtml}</b>${walk ? ` · ${walk}` : ""}</p>`;
  }
  let places = [];
  if(map && Array.isArray(map.places) && map.places.length){
    places = map.places.slice(0, 4).map((p) => ({
      name: p.name,
      category: p.category || "",
      walk: p.walkMinEst != null ? Math.max(1, Math.round(p.walkMinEst)) : null,
      href: p.mapsQuery ? `https://www.google.com/maps?q=${encodeURIComponent(p.mapsQuery)}` : (p.lat != null ? `https://www.google.com/maps?q=${p.lat},${p.lng}` : "")
    }));
  } else {
    places = placesFromPage().slice(0, 4).map((p) => ({ name: p.name, category: p.category, walk: null, walkText: p.walk, href: p.maps }));
  }
  if(places.length){
    html += `<ul class="side-nearby">` + places.map((p) => {
      const walk = p.walk != null ? `<span class="t-th">ประมาณ ${p.walk} นาที</span><span class="t-en">About ${p.walk} min</span>` : escHtml(p.walkText || "");
      const inner = `<span class="side-nearby-name">${escHtml(p.name)}${p.category ? ` <small>${bilingualHtml(p.category)}</small>` : ""}</span><span class="side-nearby-walk">${walk}</span>`;
      return p.href ? `<li><a href="${escHtml(p.href)}" target="_blank" rel="noopener noreferrer">${inner}</a></li>` : `<li>${inner}</li>`;
    }).join("") + `</ul>`;
  }
  if(!lat && !stationName && !places.length) return null;
  el.innerHTML = html;
  el.dataset.mapSource = map ? (map.nearbySource || "map-json") : (places.length ? "page-nearby" : "station-only");
  return el;
}

function layoutRoomPageSections(){
  // Keep the details card under the gallery. Inside it: heading, description,
  // facts, then amenities / transport, then the small LINE button.
  const card = document.querySelector(".room-page .detail-more");
  if(!card) return;
  const facts = card.querySelector(":scope > .room-facts");
  const updated = card.querySelector(":scope > .room-facts-updated");
  const transfer = card.querySelector(":scope > .transfer-costs");
  const feats = card.querySelector(":scope > .feature-groups");
  const line = card.querySelector(":scope > .room-line-cta");
  const afterFacts = transfer || updated || facts;
  if(feats && afterFacts) afterFacts.after(feats);
  if(line) card.appendChild(line);
}

async function enhanceRoomExtras(card){
  const side = card && card.closest(".detail-side");
  if(!side || side.querySelector(".room-extras") || side.dataset.extrasInit) return;
  side.dataset.extrasInit = "1";
  const ctx = currentRoomContext();
  const extras = document.createElement("div");
  extras.className = "room-extras";
  const movein = buildMoveInBlock(ctx);
  if(movein) extras.appendChild(movein);
  const hasLowerMap = document.body.hasAttribute("data-no-side-map") || !!document.querySelector(".nearby-box, #nearby, #map");
  if(!hasLowerMap){
    let map = null;
    try { map = await loadNearbyMap(ctx); } catch (err) { map = null; }
    const mapBlock = buildMapBlock(ctx, map);
    if(mapBlock) extras.appendChild(mapBlock);
  }
  if(!extras.children.length) return;
  side.appendChild(extras);
}


function initRelatedRoomStrip(){
  const tracks = document.querySelectorAll(".room-page .section-related .grid");
  if(!tracks.length) return;
  const mq = window.matchMedia("(max-width: 1023px)");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  tracks.forEach((track) => {
    if(track.dataset.relatedStripInit) return;
    track.dataset.relatedStripInit = "1";
    const cards = () => [...track.children].filter((el) => el.classList && el.classList.contains("card"));
    let timer = null;
    let stopped = false;
    let auto = false;
    let autoClear = 0;
    const stop = () => {
      stopped = true;
      if(timer){ clearInterval(timer); timer = null; }
    };
    const paddingLeft = () => parseFloat(getComputedStyle(track).paddingLeft) || 0;
    const scrollToCard = (card, smooth) => {
      const left = card.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft - paddingLeft();
      auto = true;
      if(autoClear) clearTimeout(autoClear);
      autoClear = setTimeout(() => { auto = false; }, 700);
      track.scrollTo({ left: Math.max(0, left), behavior: smooth ? "smooth" : "auto" });
    };
    const advance = () => {
      if(stopped || !mq.matches || reduce.matches) return;
      const list = cards();
      if(list.length < 2) return;
      const pad = paddingLeft();
      let idx = 0, best = Infinity;
      list.forEach((c, i) => {
        const d = Math.abs((c.getBoundingClientRect().left - track.getBoundingClientRect().left) - pad);
        if(d < best){ best = d; idx = i; }
      });
      scrollToCard(list[(idx + 1) % list.length], true);
    };
    const start = () => {
      if(timer){ clearInterval(timer); timer = null; }
      if(stopped || !mq.matches || reduce.matches || cards().length < 2) return;
      timer = setInterval(advance, 4000);
    };
    const onUser = () => { stop(); };
    track.addEventListener("pointerdown", onUser, { passive: true });
    track.addEventListener("touchstart", onUser, { passive: true });
    track.addEventListener("wheel", onUser, { passive: true });
    track.addEventListener("keydown", onUser);
    track.addEventListener("scroll", () => { if(!auto) stop(); }, { passive: true });
    if(typeof mq.addEventListener === "function") mq.addEventListener("change", start);
    else if(mq.addListener) mq.addListener(start);
    start();
  });
}

document.addEventListener("DOMContentLoaded", ()=>{ enhanceVerifiedBadges(); refreshSoonBadges(); enhanceRoomBookCard(); initRelatedRoomStrip(); });
if(document.readyState !== "loading"){ enhanceRoomBookCard(); initRelatedRoomStrip(); }

document.addEventListener("click", (e) => {
  const jsMore = e.target.closest("[data-load-more-js]");
  if(jsMore){
    e.preventDefault();
    const sec = jsMore.closest(".section") || document;
    const grid = sec.querySelector("[data-js-grid]");
    if(!grid || !MORE_RENDER) return;
    const next = MORE_LIST.slice(MORE_SHOWN, MORE_SHOWN + MORE_STEP);
    MORE_SHOWN += next.length;
    grid.insertAdjacentHTML("beforeend", next.map(MORE_RENDER).join(""));
    if(MORE_SHOWN >= MORE_LIST.length && jsMore.parentNode) jsMore.parentNode.remove();
    if(window.MoveCondoCarousel) window.MoveCondoCarousel.scan();
    refreshSoonBadges(grid);
    return;
  }
  const stMore = e.target.closest("[data-load-more]");
  if(stMore){
    e.preventDefault();
    const sec = stMore.closest("section, .section") || document;
    const step = Number(stMore.getAttribute("data-step")) || 12;
    const hid = [...sec.querySelectorAll("[data-more-card][hidden]")];
    hid.slice(0, step).forEach(c => { c.hidden = false; });
    if(hid.length <= step && stMore.parentNode) stMore.parentNode.remove();
    if(window.MoveCondoCarousel) window.MoveCondoCarousel.scan();
  }
});

window.addEventListener("popstate", () => {
  const next = intentFromURL();
  if(next !== homeIntent) setHomeIntent(next);
});
window.__mcAppWillRender = true;
window.addEventListener("DOMContentLoaded", ()=>{
  try { render(); }
  finally {
    window.__mcAppRendered = true;
    if (typeof window.MCDesktopGInitial === "function") window.MCDesktopGInitial();
  }
});
document.addEventListener("click", (e) => {
  const clearBtn = e.target.closest("[data-clear-search]");
  if(clearBtn){
    e.preventDefault();
    applyHomeSearch("", false);
  }
});

document.addEventListener("click", (e)=>{
  const listing = e.target.closest("[data-open-listing]");
  if(listing && !e.target.closest(".acts, [data-book]")){
      if(listing.tagName==="A") return;
      location.href = roomHref(listing.dataset.openListing);
      return;
    }
  const areaBtn = e.target.closest("[data-area]");
  if(areaBtn){
    homeArea = areaBtn.dataset.area;
    hoodPin = 0;
    famousFilter.hood = "all";
    paintHood();
    return;
  }
  if (e.target.closest("a.maps")) return;
  const fam = e.target.closest("[data-famous-filter]");
  if(fam){
    famousFilter[fam.dataset.famousScope] = fam.dataset.famousFilter;
    if (fam.dataset.famousScope==="hood") paintHood();
    else {
      const el = document.getElementById("famous-detail");
      const { parts } = parseHash();
      const listing = LISTINGS.find(x=>x.id===parts[1]) || LISTINGS[0];
      if (el && listing) el.outerHTML = famousHTML(listing.area, "detail");
    }
    return;
  }
  const jump = e.target.closest("[data-jump-area]");
  if(jump){
    e.preventDefault();
    homeArea = jump.dataset.jumpArea;
    hoodPin = 0;
    location.hash = "#/";
    requestAnimationFrame(()=> {
      const el = document.getElementById("hood");
      if(el) el.scrollIntoView({behavior:"smooth", block:"start"});
    });
    return;
  }
  const gal = e.target.closest("[data-gal]");
  if(gal){
    // Static room/sale galleries are owned by carousel.js. A second handler
    // here used a stale galleryIdx and sent the track back to slide 1.
    const hero = gal.closest(".gallery-hero");
    if (hero && hero.querySelector(".gallery-track") && (hero.__mcCarousel || (window.MoveCondoCarousel && hero.querySelector(".gallery-track")))) {
      return;
    }
    const v = gal.dataset.gal;
    if(v==="prev") setGallery(galleryIdx-1);
    else if(v==="next") setGallery(galleryIdx+1);
    else setGallery(Number(v));
    return;
  }
  const pin = e.target.closest("[data-pin]");
  if(pin){
    const scope = pin.dataset.pinScope || "detail";
    if(scope==="hood"){ hoodPin = Number(pin.dataset.pin); paintHood(); }
    else paintNearby(scope, Number(pin.dataset.pin));
    return;
  }
  const petsBtn = e.target.closest("[data-pets]");
  if(petsBtn){
    document.querySelectorAll("[data-pets]").forEach(b=>b.classList.toggle("on", b===petsBtn));
    const hidden = document.getElementById("pets");
    if(hidden) hidden.value = petsBtn.dataset.pets;
    return;
  }
  const filterBtn = e.target.closest("[data-filter]");
  if(filterBtn){
    const k = filterBtn.dataset.filter;
    if(k==="area") filters.area = filters.area ? null : filters.area;
    else filters[k] = !filters[k];
    document.getElementById("view-results").innerHTML = resultsView();
    return;
  }
  if(e.target.closest("[data-open='line']")){
    const btn = e.target.closest("[data-open='line']");
    const lineId = btn.dataset.listing || null;
    const modal = document.getElementById("lineModal");
    modal.innerHTML = lineModalHTML(lineId);
    modal.classList.add("on");
    return;
  }
  if(e.target.closest("[data-copy-line]")){
    const ta = document.getElementById("lineMsg");
    const btn = e.target.closest("[data-copy-line]");
    if(ta){
      const done = () => { btn.textContent = "คัดลอกแล้ว"; };
      if(navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(ta.value).then(done).catch(()=>{ ta.select(); document.execCommand("copy"); done(); });
      } else { ta.select(); document.execCommand("copy"); done(); }
    }
    return;
  }
  if(e.target.closest("[data-close='line']")){
    document.getElementById("lineModal").classList.remove("on");
    return;
  }
  const book = e.target.closest("[data-book]");
  if(book){
    const modal = document.getElementById("viewModal");
    modal.innerHTML = viewModalHTML(book.dataset.book, false);
    modal.classList.add("on");
    return;
  }
  if(e.target.closest("[data-close='view']")){
    document.getElementById("viewModal").classList.remove("on");
    return;
  }
});

document.addEventListener("submit", (e)=>{
  if(e.target.id==="matchForm"){
    e.preventDefault();
    const fd = new FormData(e.target);
    prefs = readMatchForm(e.target);
    filters = { seg:false, pets:false, walk5:false, area: prefs.areas[0] || null };
    location.hash = "#/results";
    if((location.hash||"")==="#/results") render();
    return;
  }
  if(e.target.id==="bookForm"){
    e.preventDefault();
    const id = e.target.dataset.bookId;
    const modal = document.getElementById("viewModal");
    modal.innerHTML = viewModalHTML(id, true);
    return;
  }
});

document.addEventListener("click", (e)=>{
  if(e.target.classList.contains("overlay")) e.target.classList.remove("on");
});


  let galPointerX = null, galPointerY = null, galTracking = false;
  function galStart(x, y, fromStage){
    if(!fromStage) return;
    if(document.querySelector("#galleryStage .gallery-track")) return;
    galPointerX = x; galPointerY = y; galTracking = true;
  }
  function galEnd(x, y){
    if(!galTracking || galPointerX == null) { galTracking = false; return; }
    const dx = x - galPointerX, dy = y - galPointerY;
    galPointerX = galPointerY = null; galTracking = false;
    if(Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy)) return;
    setGallery(galleryIdx + (dx < 0 ? 1 : -1));
  }
  document.addEventListener("pointerdown", e => {
    galStart(e.clientX, e.clientY, !!e.target.closest("#galleryStage"));
  }, {passive:true});
  document.addEventListener("pointerup", e => galEnd(e.clientX, e.clientY));
  document.addEventListener("pointercancel", () => { galTracking = false; galPointerX = galPointerY = null; });
  document.addEventListener("touchstart", e => {
    const st = e.target.closest("#galleryStage");
    if(!st || !e.changedTouches[0]) return;
    galStart(e.changedTouches[0].clientX, e.changedTouches[0].clientY, true);
  }, {passive:true});
  document.addEventListener("touchend", e => {
    const t = e.changedTouches[0];
    if(t) galEnd(t.clientX, t.clientY);
  }, {passive:true});

document.addEventListener("keydown", (e)=>{
  if (e.key === "Escape"){
    document.querySelectorAll(".overlay.on").forEach(o => o.classList.remove("on"));
    return;
  }
  if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && document.getElementById("galleryStage") && !/INPUT|TEXTAREA|SELECT/.test((e.target.tagName||""))){
    e.preventDefault();
    setGallery(galleryIdx + (e.key==="ArrowRight" ? 1 : -1));
    return;
  }
  if (e.key !== "Tab") return;
  const trap = document.querySelector(".overlay.on .modal");
  if (!trap) return;
  const els = [...trap.querySelectorAll("button, a, input, select, textarea, [href]")].filter(el => !el.disabled && el.getAttribute("aria-hidden")!=="true");
  if (!els.length) return;
  const first = els[0], last = els[els.length-1];
  if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
});





// Lazy-hydrate secondary card-slider photos on interaction (prevents iOS WebKit bitmap RAM spikes)
(function(){
  function hydrate(t){
    var sl = t && t.closest ? t.closest("[data-card-slider]") : null;
    if (!sl || sl.__mcHydrated) return;
    sl.__mcHydrated = true;
    sl.querySelectorAll("img[data-src]").forEach(function(im){
      im.src = im.getAttribute("data-src");
      im.removeAttribute("data-src");
    });
  }
  document.addEventListener("pointerdown", function(e){ hydrate(e.target); }, { passive: true });
  document.addEventListener("touchstart", function(e){ hydrate(e.target); }, { passive: true });
  document.addEventListener("mouseenter", function(e){ hydrate(e.target); }, { passive: true, capture: true });
})();

// m4: mobile full-image memory window. Full-size photos load when within ~1 viewport and are
// released (src removed, box kept by CSS) when more than ~2.5 viewports away; at most 16 stay loaded.
(function(){
  if (typeof window === 'undefined' || !window.matchMedia || !window.matchMedia('(max-width: 1023px)').matches) return;
  var CAP = 12, LOAD_VP = 1, DROP_VP = 2, queued = false;
  function managed(im){
    if (im.closest('.dg-ph, .dghs-media, .gallery-stage, .gallery-track, .thumbs')) return false;
    var s = im.getAttribute('src') || im.getAttribute('data-mc-src') || '';
    return /images\/(rooms|sale|places)\//.test(s);
  }
  function gap(r, vw, vh){
    var dy = r.bottom < 0 ? -r.bottom : (r.top > vh ? r.top - vh : 0);
    var dx = r.right < 0 ? -r.right : (r.left > vw ? r.left - vw : 0);
    return Math.max(dy / vh, dx / vw) + (dx > 0 ? 0.001 : 0);
  }
  function release(im){
    var s = im.getAttribute('src');
    if (!s) return;
    im.setAttribute('data-mc-src', s);
    im.removeAttribute('src');
  }
  function sweep(){
    queued = false;
    var vw = window.innerWidth || 390, vh = window.innerHeight || 844;
    var list = [], loaded = [];
    document.querySelectorAll('img').forEach(function(im){
      if (!managed(im)) return;
      var r = im.getBoundingClientRect();
      if (!r.width && !r.height) return; // hidden (e.g. display:none hero image): leave as is
      var d = gap(r, vw, vh);
      list.push({ im: im, d: d });
    });
    list.forEach(function(o){
      var has = !!o.im.getAttribute('src');
      if (o.d <= LOAD_VP && !has && o.im.getAttribute('data-mc-src')) {
        if (o.im.getAttribute('loading') === 'lazy') o.im.setAttribute('loading', 'eager');
        o.im.setAttribute('decoding', 'async');
        o.im.setAttribute('src', o.im.getAttribute('data-mc-src'));
        has = true;
      } else if (o.d > DROP_VP && has) { release(o.im); has = false; }
      if (has) loaded.push(o);
    });
    if (loaded.length > CAP) {
      loaded.sort(function(a, b){ return b.d - a.d; });
      for (var i = 0; i < loaded.length && loaded.length - i > CAP; i++) {
        if (loaded[i].d > 0.05) release(loaded[i].im);
      }
    }
  }
  function schedule(){ if (queued) return; queued = true; requestAnimationFrame(sweep); }
  window.addEventListener('scroll', schedule, { passive: true });
  document.addEventListener('scroll', schedule, { passive: true, capture: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('hashchange', function(){ setTimeout(schedule, 80); });
  window.addEventListener('pageshow', schedule);
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(function(muts){
      for (var i = 0; i < muts.length; i++) { if (muts[i].addedNodes && muts[i].addedNodes.length) { schedule(); return; } }
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule); else schedule();
  window.addEventListener('load', schedule);
})();

// Editorial Style G loader (desktop and mobile)
(function(){
  if (document.querySelector('script[src*="desktop-g.js"]')) return;
  var s = document.createElement("script");
  s.src = (typeof SITE_BASE !== "undefined" ? SITE_BASE : "/") + "assets/desktop-g.js?v=20270102m19";
  s.defer = true;
  s.onerror = function(){ if (window.__mcDgShow) window.__mcDgShow(); };
  document.head.appendChild(s);
})();

// Expose search API for saved searches & features
window.MoveCondoSearch = {
  AMENITY_OPTS: AMENITY_OPTS,
  TYPE_OPTS: TYPE_OPTS,
  emptySearchState: emptySearchState,
  readSearchState: readSearchState,
  searchQS: searchQS,
  searchFilter: searchFilter,
  getState: function(){ return SEARCH_STATE; }
};

// MoveCondo Features loader (m14)
(function(){
  if (document.querySelector('script[src*="features.js"]')) return;
  var s = document.createElement("script");
  s.src = (typeof SITE_BASE !== "undefined" ? SITE_BASE : "/") + "assets/features.js?v=20270102m19";
  s.defer = true;
  document.head.appendChild(s);
})();
