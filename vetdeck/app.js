/* ==========================================================================
   ONMARU VetDeck — 수의학 용어 음성 단어장
   Curated by Yongmin Lee, DVM · ONMARU Animal Medical Center
   © 2026 ONMARU Animal Medical Center. Designed & Curated by Yongmin Lee, DVM.
   ========================================================================== */
(function(){
"use strict";

var VERSION = "7.0";

/* ============================ 데이터 정의 ============================ */
var BOOKS = [
  { id:"softtissue", file:"books/tobias_2nd.json",
    label:"Manual of Small Animal Soft Tissue Surgery (2판)" }
];

var WORDS = [];          /* {en, ko, st, gl, tp[2]} */

var K = {
  star:"vet_vocab_star_v1",
  wrong:"vet_vocab_wrong_v1",
  prefs:"vet_vocab_prefs_v1",
  theme:"vet_vocab_theme_v1",
  stats:"vet_vocab_quizstats_v1",
  sound:"vet_vocab_sound_v1",
  rpg:"vet_vocab_rpg_v1",
  plan:"vet_vocab_plan_v1",
  lock:"vetdeck_unlocked_v1"
};
var PASSCODE = "7749";

var SAFE_KO_DELAY = 320;
var NEXT_GAP      = 900;
var AFTER_CANCEL  = 160;
var LIST_PAGE     = 80;

var $ = function(id){ return document.getElementById(id); };
var enEl=$("en"), koEl=$("ko"), glEl=$("gl"), badgeEl=$("badge"), counterEl=$("counter"),
    barEl=$("bar"), starEl=$("star"), mascotEl=$("mascot"), cardEl=$("card"),
    playBtn=$("play"), playLabel=$("playLabel"), prevBtn=$("prev"), nextBtn=$("next"),
    hideBtn=$("hideBtn"), settingsBtn=$("settingsBtn"), settingsEl=$("settings"),
    rateSel=$("rate"), gapSel=$("gap"), meaningChk=$("meaning"),
    voiceSel=$("voice"), voiceTest=$("voiceTest"), koNote=$("koNote"),
    listEl=$("list"), listMsg=$("listMsg"), listTitle=$("listTitle"), listCount=$("listCount"),
    moreBtn=$("moreBtn"), moreCount=$("moreCount"),
    chipsEl=$("chips"), qInput=$("q"), searchbox=$("searchbox"), qClear=$("qClear"), warnEl=$("warn"),
    tabAll=$("tabAll"), tabStar=$("tabStar"), tabWrong=$("tabWrong"), tabQuiz=$("tabQuiz"),
    listPanel=$("listPanel"), quizPanel=$("quizPanel"), bookSel=$("book"), playerEl=$("player"),
    reactImg=$("reactImg"), reactTitle=$("reactTitle"), reactSub=$("reactSub"), scorePill=$("scorePill"),
    quizListEl=$("quizList"), quizEmptyEl=$("quizEmpty"), quizMeta=$("quizMeta"), quizDoneEl=$("quizDone"),
    quizFootEl=$("quizFoot"), newQuizBtn=$("newQuizBtn"), gradeBtn=$("gradeBtn"),
    rangeChips=$("rangeChips"), unfairBtn=$("unfairBtn"), soundBtn=$("soundBtn"), autoSayBtn=$("autoSayBtn"),
    speedBtn=$("speedBtn"), feverBar=$("feverBar"), fbTag=$("fbTag"), fbFill=$("fbFill"), fbCombo=$("fbCombo"),
    toastEl=$("toast"),
    petBar=$("petBar"), petCard=$("petCard"), pbLv=$("pbLv"), pbName=$("pbName"), pbFill=$("pbFill"),
    pbXp=$("pbXp"), pbStreak=$("pbStreak"),
    pcAvatar=$("pcAvatar"), pcImg=$("pcImg"), pcName=$("pcName"), pcLv=$("pcLv"), pcBadgeIcon=$("pcBadgeIcon"),
    pcXpFill=$("pcXpFill"), pcXpTxt=$("pcXpTxt"), pcHeartsFill=$("pcHeartsFill"), pcHeartsLb=$("pcHeartsLb"),
    pcIntim=$("pcIntim"), pcDays=$("pcDays"), pcWords=$("pcWords"), pcQuizN=$("pcQuizN"),
    pcBadges=$("pcBadges"), pcMiss=$("pcMiss"), pcMissCount=$("pcMissCount"), chestBtn=$("chestBtn"),
    petBtn=$("petBtn"), snackBtn=$("snackBtn"), colBtn=$("colBtn"), colCountEl=$("colCount"),
    fxEl=$("fx"), popEl=$("pop"), popImg=$("popImg"), popTxt=$("popTxt"),
    lvModal=$("lvModal"), lvIcon=$("lvIcon"), lvTitle=$("lvTitle"), lvDesc=$("lvDesc"), lvImg=$("lvImg"), lvOk=$("lvOk"), lvWide=$("lvWide"),
    colModal=$("colModal"), colGrid=$("colGrid"), colSub=$("colSub"), colClose=$("colClose"),
    lockEl=$("lock"), lockDots=$("lockDots"), keypad=$("keypad"), lockMsg=$("lockMsg"), lockSub=$("lockSub"),
    appEl=$("app"), loadingEl=$("loading"), brandTag=$("brandTag"),
    backupBtn=$("backupBtn"), restoreBtn=$("restoreBtn"), restoreFile=$("restoreFile"),
    backupNote=$("backupNote"), relockBtn=$("relockBtn"),
    starAllBtn=$("starAllBtn"), repeatBtn=$("repeatBtn"), shufBtn=$("shufBtn"),
    planSel=$("planSel"), planReset=$("planReset"), sleepSel=$("sleepSel"),
    chaseClose=$("chaseClose");

function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){
  return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]; }); }

/* ko_stress: "포-[바]이트 [수]처" → 포-<b>바</b>이트 <b>수</b>처 */
function stressHTML(st, fallback){
  var s = String(st || "").trim();
  if(!s) return esc(fallback || "");
  return esc(s).replace(/\[([^\]]*)\]/g, "<b>$1</b>").replace(/\s+/g, " ").trim();
}

/* ============================ 저장소 ============================ */
function readSet(key){
  var out = {};
  try{
    var arr = JSON.parse(localStorage.getItem(key) || "[]");
    if(Object.prototype.toString.call(arr) === "[object Array]"){
      for(var i=0;i<arr.length;i++) if(typeof arr[i] === "string") out[arr[i]] = 1;
    }
  }catch(e){ out = {}; }
  return out;
}
function writeSet(key, obj){
  var arr = [];
  for(var k in obj) if(Object.prototype.hasOwnProperty.call(obj,k)) arr.push(k);
  try{ localStorage.setItem(key, JSON.stringify(arr)); }catch(e){}
}
function readJSON(key, def){
  try{
    var v = JSON.parse(localStorage.getItem(key) || "null");
    return (v && typeof v === "object") ? v : def;
  }catch(e){ return def; }
}

var star  = readSet(K.star);
var wrong = readSet(K.wrong);

var stats = readJSON(K.stats, {});
function statOf(en){ if(!stats[en]) stats[en] = {r:0,w:0}; return stats[en]; }
function saveStats(){ try{ localStorage.setItem(K.stats, JSON.stringify(stats)); }catch(e){} }

var prefs = readJSON(K.prefs, {});

/* ============================ 상태 ============================ */
var S = {
  tab:"all", cur:0, letter:"ALL", q:"", hide:false, shown:LIST_PAGE,
  mode:"three", gap:800, meaning:true, rate:0.85, theme:"cream",
  sound:true, autoSay:true, repeatAll:false, shuf:false,
  quizRange:"all", gradeMode:"immediate", unfairFirst:true, speed:false,
  combo:0, wrongStreak:0, bestCombo:0, mood:"love", fever:0,
  quiz:null, quizXP:0, qStart:0, qTimer:null, fastEligible:false,
  booted:false, unlocked:false
};
if(prefs.mode === "once" || prefs.mode === "three" || prefs.mode === "loop") S.mode = prefs.mode;
if(prefs.rate) S.rate = parseFloat(prefs.rate) || S.rate;
if(prefs.gap) S.gap = parseInt(prefs.gap,10) || S.gap;
if(typeof prefs.meaning === "boolean") S.meaning = prefs.meaning;
if(typeof prefs.hide === "boolean") S.hide = prefs.hide;
if(prefs.quizRange) S.quizRange = prefs.quizRange;
if(prefs.gradeMode === "batch" || prefs.gradeMode === "immediate") S.gradeMode = prefs.gradeMode;
if(typeof prefs.unfairFirst === "boolean") S.unfairFirst = prefs.unfairFirst;
if(typeof prefs.autoSay === "boolean") S.autoSay = prefs.autoSay;
if(typeof prefs.speed === "boolean") S.speed = prefs.speed;
if(typeof prefs.repeatAll === "boolean") S.repeatAll = prefs.repeatAll;
if(typeof prefs.shuf === "boolean") S.shuf = prefs.shuf;
try{
  if(localStorage.getItem(K.sound) === "off") S.sound = false;
  var th = localStorage.getItem(K.theme);
  if(th === "green" || th === "cream") S.theme = th;
}catch(e){}

function savePrefs(){
  try{
    localStorage.setItem(K.prefs, JSON.stringify({
      mode:S.mode, rate:S.rate, gap:S.gap, meaning:S.meaning, hide:S.hide,
      quizRange:S.quizRange, gradeMode:S.gradeMode, unfairFirst:S.unfairFirst,
      autoSay:S.autoSay, speed:S.speed, repeatAll:S.repeatAll, shuf:S.shuf,
      enV: (typeof enVoice !== "undefined" && enVoice) ? (enVoice.name + "|" + enVoice.lang) : null,
      koV: (typeof koVoice !== "undefined" && koVoice) ? (koVoice.name + "|" + koVoice.lang) : null
    }));
  }catch(e){}
}

/* ============================ 테마 ============================ */
function setTheme(t){
  S.theme = (t === "green") ? "green" : "cream";
  document.documentElement.setAttribute("data-theme", S.theme);
  try{ localStorage.setItem(K.theme, S.theme); }catch(e){}
  var meta = document.querySelector('meta[name="theme-color"]');
  if(meta) meta.setAttribute("content", S.theme === "green" ? "#133422" : "#FAF3E3");
  var bs = document.querySelectorAll(".themes button");
  for(var i=0;i<bs.length;i++)
    bs[i].setAttribute("aria-pressed", bs[i].getAttribute("data-theme") === S.theme ? "true" : "false");
}

/* ============================ 스티커 · 기분 ============================ */
var MOOD_SRC = {
  love:"stickers/love.webp", yum:"stickers/yum.webp", moved:"stickers/moved.webp",
  joy:"stickers/joy.webp", oops:"stickers/oops.webp", judging:"stickers/judging.webp",
  angry:"stickers/angry.webp", cry:"stickers/cry.webp", sulk:"stickers/sulk.webp",
  panic:"stickers/panic.webp", glare:"stickers/w_glare.webp", spark:"stickers/w_spark.webp"
};
var WIDE = {
  hmph:"stickers/w_hmph.webp", treat:"stickers/w_treat.webp", yum:"stickers/w_yum.webp",
  judge:"stickers/w_judge.webp", angry:"stickers/w_angry.webp", steam:"stickers/w_steam.webp",
  fever:"stickers/w_fever.webp", laugh:"stickers/w_laugh.webp", party:"stickers/w_party.webp",
  sos:"stickers/w_sos.webp", no:"stickers/w_no.webp", cry:"stickers/w_cry.webp",
  pout:"stickers/w_pout.webp", glare:"stickers/w_glare.webp", spark:"stickers/w_spark.webp"
};
var MOOD_COPY = {
  love:{t:"준비됐어요", s:"발음과 뜻을 둘 다 맞혀야 정답"},
  yum:{t:"천천히 가요",  s:"틀린 단어는 오답노트에 자동 저장"},
  sulk:{t:"오답노트",    s:"퀴즈에서 맞히면 자동으로 졸업해요"},
  joy:{t:"정답!",        s:"좋아요, 리듬 타볼까요"},
  moved:{t:"미쳤다 👏",  s:"이 기세면 오늘 다 외우겠는데요"},
  oops:{t:"아차!",       s:"정답은 초록색으로 표시됩니다"},
  judging:{t:"HIHI가 지켜보고 있어요", s:"두 번 연속 오답 — 발음부터 다시"},
  angry:{t:"불타오른다 🔥", s:"세 번 연속 오답 — 한 번 쉬어갈까요"},
  cry:{t:"같이 울어요 😭", s:"이 단어는 오답노트에 확실히 담았어요"},
  panic:{t:"출제할 단어가 없어요", s:"오답노트나 암기장에 단어를 담아 주세요"}
};
var appliedMood = null;
function setMood(name){
  if(!MOOD_SRC[name]) return;
  S.mood = name;
  if(appliedMood === name) return;
  appliedMood = name;
  if(mascotEl) mascotEl.src = MOOD_SRC[name];
  if(mascotEl && mascotEl.parentNode && mascotEl.parentNode.classList)
    mascotEl.parentNode.classList.toggle("wide", name === "glare");
  if(reactImg) reactImg.src = MOOD_SRC[name];
}
function tabMood(){
  if(S.tab === "star") return "yum";
  if(S.tab === "wrong") return "glare";
  return "love";
}

/* 2단 피버: 0=없음, 1=FEVER ×1.5, 2=SUPER FEVER ×2 */
function setFever(lv){
  S.fever = Math.max(0, Math.min(2, lv | 0));
  document.body.classList.toggle("fever", S.fever >= 1);
  document.body.classList.toggle("fever2", S.fever >= 2);
  if(feverBar){
    feverBar.hidden = S.fever === 0;
    feverBar.classList.toggle("super", S.fever === 2);
  }
  if(fbTag){
    fbTag.textContent = S.fever === 2 ? "⚡ SUPER FEVER ×2" : "🔥 FEVER ×1.5";
    fbCombo.textContent = S.combo + "콤보";
    var pct = S.fever === 2 ? Math.min(100, ((S.combo - 6) / 6) * 100) : Math.min(100, ((S.combo - 3) / 3) * 100);
    fbFill.style.width = Math.max(4, pct) + "%";
  }
}
function feverOf(combo){ return combo >= 6 ? 2 : (combo >= 3 ? 1 : 0); }
function feverMult(){ return S.fever === 2 ? 2 : (S.fever === 1 ? 1.5 : 1); }

/* ============================ RPG ============================ */
var LEVELS = [
  {n:1, name:"인턴 수의사",  short:"인턴",   min:0,    next:100,  pet:"아기냥",         img:"stickers/love.webp",    icon:"🌱", desc:"첫 출근! HIHI가 아직 아기예요."},
  {n:2, name:"레지던트",    short:"레지던트", min:100,  next:300,  pet:"쑥쑥이",         img:"stickers/joy.webp",     icon:"🍪", desc:"간식을 받아먹고 쑥쑥 자랐어요."},
  {n:3, name:"전문의",      short:"전문의",   min:300,  next:700,  pet:"청진기 냥",      img:"stickers/oops.webp",    icon:"🩺", desc:"청진기를 걸친 냥이 전문의!"},
  {n:4, name:"수석 외과의",  short:"수석",    min:700,  next:1500, pet:"수석 냥",        img:"stickers/judging.webp", icon:"🎖", desc:"수술실을 지휘하는 당당한 수석 냥이."},
  {n:5, name:"온마루 마스터", short:"마스터",  min:1500, next:0,    pet:"온마루 마스터 냥", img:"stickers/judging.webp", icon:"👑", desc:"전설의 온마루 마스터. HIHI가 감동했어요."}
];

function newDay(){ return { d:"", attend:false, words:0, quiz:0, correct:0, sets:0, grad:0, chest:false, xpGiven:false }; }
var RPG = {
  xp:0, days:[], today:newDay(), tot:{words:0, quiz:0, correct:0, sets:0},
  best:0, hearts:20, intim:1, fed:"", pets:0, snacks:0,
  col:{}, flags:{}
};

function pad2(n){ return (n < 10 ? "0" : "") + n; }
function dateStr(off){
  var d = new Date();
  if(off) d.setDate(d.getDate() + off);
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}

(function loadRPG(){
  var raw = readJSON(K.rpg, null);
  if(raw){
    if(typeof raw.xp === "number" && isFinite(raw.xp)) RPG.xp = Math.max(0, Math.round(raw.xp));
    if(Object.prototype.toString.call(raw.days) === "[object Array]")
      RPG.days = raw.days.filter(function(x){ return typeof x === "string"; });
    if(raw.today && raw.today.d){
      var t = newDay();
      for(var k in t) if(Object.prototype.hasOwnProperty.call(t,k) && raw.today[k] !== undefined) t[k] = raw.today[k];
      t.d = String(raw.today.d);
      RPG.today = t;
    }
    if(raw.tot) for(var k2 in RPG.tot) if(raw.tot[k2] !== undefined) RPG.tot[k2] = +raw.tot[k2] || 0;
    if(typeof raw.best === "number") RPG.best = raw.best;
    if(typeof raw.hearts === "number") RPG.hearts = Math.max(0, Math.min(100, raw.hearts));
    if(typeof raw.intim === "number") RPG.intim = Math.max(1, raw.intim);
    if(typeof raw.fed === "string") RPG.fed = raw.fed;
    if(typeof raw.pets === "number") RPG.pets = raw.pets;
    if(typeof raw.snacks === "number") RPG.snacks = raw.snacks;
    if(raw.col && typeof raw.col === "object") RPG.col = raw.col;
    if(raw.flags && typeof raw.flags === "object") RPG.flags = raw.flags;
  }

  var today = dateStr();
  if(RPG.today.d !== today) RPG.today = newDay();
  RPG.today.d = today;
  var firstToday = !RPG.today.attend;
  RPG.today.attend = true;
  if(RPG.days.indexOf(today) < 0) RPG.days.push(today);
  RPG.days.sort();
  if(RPG.days.length > 400) RPG.days = RPG.days.slice(-400);
  RPG._firstToday = firstToday;
})();

function saveRPG(){ try{ localStorage.setItem(K.rpg, JSON.stringify(RPG)); }catch(e){} }

function levelOf(xp){
  var lv = LEVELS[0];
  for(var i=0;i<LEVELS.length;i++) if(xp >= LEVELS[i].min) lv = LEVELS[i];
  return lv;
}
function levelProgress(xp){
  var lv = levelOf(xp);
  if(!lv.next) return {pct:100, left:0, need:0};
  var span = lv.next - lv.min;
  return { pct:Math.max(0, Math.min(100, ((xp - lv.min) / span) * 100)), left:lv.next - xp, need:lv.next };
}
function streakDays(){
  var set = {}, n = 0, i = 0;
  for(var k=0;k<RPG.days.length;k++) set[RPG.days[k]] = 1;
  while(set[dateStr(-i)]){ n++; i++; if(i > 500) break; }
  return n;
}

/* ---------- 📅 오늘의 단어 플랜 (고정 시드 결정론 분배) ---------- */
var PLAN = { days:100, start:dateStr() };
(function loadPlan(){
  var raw = readJSON(K.plan, null);
  if(raw){
    if(raw.days === 30 || raw.days === 100) PLAN.days = raw.days;
    if(typeof raw.start === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.start)) PLAN.start = raw.start;
  } else {
    try{ localStorage.setItem(K.plan, JSON.stringify(PLAN)); }catch(e){}
  }
})();
function savePlan(){ try{ localStorage.setItem(K.plan, JSON.stringify(PLAN)); }catch(e){} }
function planSeed(s){ var h = 2166136261; for(var i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mulberry32(a){
  return function(){
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
var PLAN_ORDER = null, PLAN_SLICE = null, TODAY_MAP = null, TODAY_KEY = "";
function resetPlanCache(){ PLAN_ORDER = null; PLAN_SLICE = null; TODAY_MAP = null; TODAY_KEY = ""; }
function planOrder(){
  /* 단어 로드 전(WORDS 빈 배열)에 캐시된 빈 순열을 재사용하지 않도록 길이까지 확인 */
  if(PLAN_ORDER && PLAN_ORDER.length === WORDS.length) return PLAN_ORDER;
  var idx = []; for(var i=0;i<WORDS.length;i++) idx.push(i);
  var rnd = mulberry32(planSeed("ONMARU-VetDeck-plan-v7"));
  for(var j=idx.length-1;j>0;j--){ var k = Math.floor(rnd() * (j + 1)); var t = idx[j]; idx[j] = idx[k]; idx[k] = t; }
  PLAN_ORDER = idx;
  return idx;
}
function dayNumber(){
  var s = new Date(PLAN.start + "T00:00:00");
  var t = new Date(dateStr() + "T00:00:00");
  var d = Math.round((t - s) / 86400000) + 1;
  if(!isFinite(d) || d < 1) d = 1;
  return Math.min(PLAN.days, d);
}
function planSlice(){
  if(PLAN_SLICE && PLAN_SLICE.days === PLAN.days && PLAN_SLICE.n === WORDS.length) return PLAN_SLICE;
  var order = planOrder(), n = order.length, days = PLAN.days;
  var base = Math.floor(n / days), rem = n % days, pos = 0, ranges = [];
  for(var d=0; d<days; d++){
    var cnt = base + (d < rem ? 1 : 0);
    ranges.push({ from:pos, to:pos + cnt }); pos += cnt;
  }
  PLAN_SLICE = { days:days, n:n, ranges:ranges, order:order };
  return PLAN_SLICE;
}
function todayIdx(){
  var sl = planSlice(), r = sl.ranges[dayNumber() - 1];
  if(!r) return [];
  return sl.order.slice(r.from, r.to);
}
function todayCount(){ return todayIdx().length; }
function todaySet(){
  var key = PLAN.days + "|" + PLAN.start + "|" + dateStr() + "|" + WORDS.length;
  if(TODAY_MAP && TODAY_KEY === key) return TODAY_MAP;
  var m = {}, ids = todayIdx();
  for(var i=0;i<ids.length;i++) m[ids[i]] = 1;
  TODAY_MAP = m; TODAY_KEY = key;
  return m;
}

/* ---------- 🔀 셔플 순열 ---------- */
var SHUF = null, SHUF_POS = null;
function newShuffle(){
  var r = []; for(var i=0;i<WORDS.length;i++) r.push(i);
  for(var j=r.length-1;j>0;j--){ var k = Math.floor(Math.random()*(j+1)); var t = r[j]; r[j] = r[k]; r[k] = t; }
  SHUF = r; SHUF_POS = new Array(WORDS.length);
  for(var p=0;p<r.length;p++) SHUF_POS[r[p]] = p;
}
function shufPos(){ if(!SHUF_POS) newShuffle(); return SHUF_POS; }

/* ---------- 일일 미션 ---------- */
var MISSIONS = [
  { id:"listen", label:"🎧 단어 10개 듣기", goal:10, val:function(){ return RPG.today.words; } },
  { id:"set",    label:"🧠 퀴즈 1세트 완주", goal:1,  val:function(){ return RPG.today.sets; } },
  { id:"grad",   label:"🎓 오답 3개 졸업",  goal:3,  val:function(){ return RPG.today.grad; } }
];
function missionDone(m){ return m.val() >= m.goal; }
function missionsAll(){ return MISSIONS.every(missionDone); }

/* ---------- 스티커 도감 ---------- */
var STICKERS = [
  { id:"hmph",  img:WIDE.hmph,  name:"HMPF! 삐진 아기", how:"VetDeck 문을 열면",      cond:function(){ return true; } },
  { id:"treat", img:WIDE.treat, name:"간식 먹이기",       how:"간식 주기 1회",          cond:function(){ return RPG.snacks >= 1; } },
  { id:"pout",  img:WIDE.pout,  name:"POUTING! 영수증",   how:"호감도 100 달성(보은)",   cond:function(){ return RPG.intim >= 2; } },
  { id:"yum",   img:WIDE.yum,   name:"YUM! 쿠키",        how:"누적 50단어 듣기",        cond:function(){ return RPG.tot.words >= 50; } },
  { id:"judge", img:WIDE.judge, name:"JUDGING YOU",     how:"오답노트에 단어 담기",     cond:function(){ return countWrong() >= 1; } },
  { id:"glare", img:WIDE.glare, name:"GLARE! 식빵 째려보기", how:"오답노트 열기·1연속 오답", cond:function(){ return !!RPG.flags.glare || countWrong() >= 1; } },
  { id:"spark", img:WIDE.spark, name:"SPARK! HIHI 번개",  how:"시간 초과·2연속 오답",     cond:function(){ return !!RPG.flags.spark; } },
  { id:"sos",   img:WIDE.sos,   name:"WHY?? SOS!",      how:"오답노트 10개",           cond:function(){ return countWrong() >= 10; } },
  { id:"angry", img:WIDE.angry, name:"ANGRY! GRRR!",    how:"3연속 오답",              cond:function(){ return !!RPG.flags.angry; } },
  { id:"steam", img:WIDE.steam, name:"불끈 화난 원장",    how:"5연속 오답",              cond:function(){ return !!RPG.flags.steam; } },
  { id:"fever", img:WIDE.fever, name:"LAUGHTER 프레임",   how:"3콤보 FEVER",             cond:function(){ return RPG.best >= 3; } },
  { id:"laugh", img:WIDE.laugh, name:"LAUGHING! 눈밭",   how:"6콤보 SUPER FEVER",       cond:function(){ return RPG.best >= 6; } },
  { id:"party", img:WIDE.party, name:"가족 크리스마스",    how:"Lv.2 레지던트 승급",       cond:function(){ return RPG.xp >= 100; } },
  { id:"no",    img:WIDE.no,    name:"NO! 통곡",          how:"퀴즈 5세트 완주",          cond:function(){ return RPG.tot.sets >= 5; } },
  { id:"cry",   img:WIDE.cry,   name:"CRYING...",       how:"정답률 50% 이하 세트",     cond:function(){ return !!RPG.flags.cry; } }
];
function colCount(){ var n=0; for(var i=0;i<STICKERS.length;i++) if(RPG.col[STICKERS[i].id]) n++; return n; }
function unlockSticker(id, silent){
  if(!id || RPG.col[id]) return false;
  RPG.col[id] = dateStr();
  var st = null;
  for(var i=0;i<STICKERS.length;i++) if(STICKERS[i].id === id) st = STICKERS[i];
  if(st && !silent){
    toast("🏆 도감 해금 · " + st.name);
    popWide(st.img, "🏆 " + st.name);
    if(S.sound) sfxFanfare(false);
  }
  renderPetCard();
  return true;
}
function checkCol(){
  for(var i=0;i<STICKERS.length;i++)
    if(!RPG.col[STICKERS[i].id] && STICKERS[i].cond()) unlockSticker(STICKERS[i].id);
}
function renderCol(){
  if(!colGrid) return;
  colGrid.innerHTML = "";
  for(var i=0;i<STICKERS.length;i++){
    var s = STICKERS[i], on = !!RPG.col[s.id];
    var d = document.createElement("div");
    d.className = "colitem" + (on ? "" : " locked");
    d.innerHTML = '<div class="ci-img"><img src="' + s.img + '" alt="' + esc(s.name) + '" loading="lazy" decoding="async">' +
      (on ? "" : '<span class="ci-lock" aria-hidden="true">🔒</span>') + '</div>' +
      '<div class="ci-name">' + (on ? esc(s.name) : "???") + '</div>' +
      '<div class="ci-how">' + esc(s.how) + '</div>';
    colGrid.appendChild(d);
  }
  colSub.textContent = "해금 " + colCount() + " / " + STICKERS.length + " · 조건을 달성하면 HIHI의 컷이 열립니다";
}

/* ============================ XP · 승급 ============================ */
var lvQueue = [];
function awardXP(n, why){
  if(!n) return;
  var before = levelOf(RPG.xp).n;
  RPG.xp += n;
  saveRPG();
  renderPet();
  xpFly(n, why);
  var after = levelOf(RPG.xp).n;
  if(after > before){
    for(var i=before+1;i<=after;i++) lvQueue.push(LEVELS[i-1]);
    setTimeout(showNextLevel, 1100);
  }
  checkCol();
}
function xpFly(n, why){
  if(!petBar) return;
  try{
    var el = document.createElement("div");
    el.className = "xpfly";
    el.textContent = "+" + n + " XP" + (why ? " · " + why : "");
    var r = petBar.getBoundingClientRect();
    el.style.top = (r.bottom > 40 ? r.bottom + 6 : 92) + "px";
    document.body.appendChild(el);
    setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); }, 1400);
  }catch(e){}
  petBar.classList.remove("boost");
  void petBar.offsetWidth;
  petBar.classList.add("boost");
}

/* 선택한 요소 위로 떠오르는 +XP / COMBO 문구 */
function floatAt(el, text, cls){
  try{
    var r = (el && el.getBoundingClientRect) ? el.getBoundingClientRect() : {left:innerWidth/2, top:innerHeight/2, width:0, height:0};
    if(!r.width && !r.height) return;
    var d = document.createElement("div");
    d.className = "floatxp" + (cls ? " " + cls : "");
    d.textContent = text;
    d.style.left = (r.left + r.width / 2) + "px";
    d.style.top = (r.top + r.height / 2) + "px";
    document.body.appendChild(d);
    setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); }, 1050);
  }catch(e){}
}

var lvHold = false;
function showNextLevel(){
  if(!lvQueue.length || !lvModal.hidden) return;
  if(quizDoneEl && quizDoneEl.classList.contains("show")){ lvHold = true; return; }
  var lv = lvQueue.shift();
  lvIcon.textContent = lv.icon;
  lvTitle.textContent = "Lv." + lv.n + " " + lv.name;
  lvDesc.textContent = lv.desc;
  lvImg.src = lv.img;
  if(lvWide){ lvWide.src = WIDE.laugh; }
  lvModal.hidden = false;
  sfxFanfare(true);
  vib([40, 60, 40, 60, 110]);
  snowBurst(20, true);
  unlockSticker(lv.n >= 2 ? "party" : null, true);
}

/* ============================ HIHI 렌더 ============================ */
function renderPet(){
  if(!pbLv) return;
  var lv = levelOf(RPG.xp), pr = levelProgress(RPG.xp);
  pbLv.textContent = "Lv." + lv.n + " " + lv.short;
  pbName.textContent = "HIHI " + lv.pet;
  pbFill.style.width = pr.pct + "%";
  pbXp.textContent = pr.need ? (RPG.xp + "/" + pr.need + " XP") : ("MAX " + RPG.xp + " XP");
  if(pbStreak) pbStreak.textContent = "🔥" + streakDays() + "일";
  renderPetCard();
}

function renderPetCard(){
  if(!pcImg) return;
  var lv = levelOf(RPG.xp), pr = levelProgress(RPG.xp);
  /* 상단 1줄 바도 같은 값으로 맞춘다 */
  if(pbLv){
    pbLv.textContent = "Lv." + lv.n + " " + lv.short;
    pbName.textContent = "HIHI " + lv.pet;
    pbFill.style.width = pr.pct + "%";
    pbXp.textContent = pr.need ? (RPG.xp + "/" + pr.need + " XP") : ("MAX " + RPG.xp + " XP");
    if(pbStreak) pbStreak.textContent = "🔥" + streakDays() + "일";
  }
  pcImg.src = lv.img;
  pcAvatar.className = "pc-avatar lv" + lv.n;
  pcBadgeIcon.textContent = lv.icon;
  pcName.textContent = "HIHI " + lv.pet;
  pcLv.textContent = "Lv." + lv.n + " " + lv.name;
  pcXpFill.style.width = pr.pct + "%";
  pcXpTxt.textContent = pr.need
    ? (pr.left + " XP 남음 · 다음 Lv." + (lv.n + 1) + " " + LEVELS[lv.n].name)
    : ("최고 등급 달성 · 누적 " + RPG.xp + " XP");
  pcHeartsFill.style.width = Math.max(3, RPG.hearts) + "%";
  pcHeartsLb.textContent = RPG.hearts + "/100";
  pcIntim.textContent = "친밀도 Lv." + RPG.intim + " · 다음 보은까지 " + (100 - RPG.hearts);

  pcDays.textContent = streakDays() + "일";
  pcWords.textContent = RPG.today.words + "개";
  pcQuizN.textContent = RPG.today.quiz + "문제";

  /* 미션 */
  if(pcMiss){
    var rows = pcMiss.querySelectorAll(".missrow");
    for(var i=0;i<rows.length;i++){
      var m = MISSIONS[i];
      if(!m) continue;
      var v = Math.min(m.val(), m.goal);
      rows[i].className = "missrow" + (missionDone(m) ? " done" : "");
      rows[i].querySelector("i").textContent = v + "/" + m.goal;
    }
    var doneN = 0;
    for(var j=0;j<MISSIONS.length;j++) if(missionDone(MISSIONS[j])) doneN++;
    pcMissCount.textContent = doneN + "/" + MISSIONS.length;
    var ready = (doneN === MISSIONS.length) && !RPG.today.chest;
    chestBtn.disabled = !ready;
    chestBtn.classList.toggle("ready", ready);
    chestBtn.textContent = RPG.today.chest ? "🎁 오늘의 보물상자 · 수령 완료" : "🎁 오늘의 보물상자 · +50 XP";
  }

  /* 배지 */
  if(pcBadges){
    pcBadges.innerHTML = "";
    for(var b=0;b<LEVELS.length;b++){
      var el = document.createElement("div");
      el.className = "pc-badge" + (RPG.xp >= LEVELS[b].min ? " on" : "");
      el.title = "Lv." + LEVELS[b].n + " " + LEVELS[b].name + (RPG.xp >= LEVELS[b].min ? " · 획득" : " · " + LEVELS[b].min + " XP 필요");
      el.innerHTML = "<i>" + LEVELS[b].icon + "</i><span>" + LEVELS[b].short + "</span>";
      pcBadges.appendChild(el);
    }
  }
  if(colCountEl) colCountEl.textContent = colCount() + "/" + STICKERS.length;
}

/* ---------- 호감도 ---------- */
function addHearts(n, why){
  if(!n) return;
  RPG.hearts = Math.min(100, RPG.hearts + n);
  saveRPG();
  renderPetCard();
  if(RPG.hearts >= 100 && !chase){
    RPG.hearts = 0;
    RPG.intim++;
    saveRPG();
    renderPetCard();
    unlockSticker("pout", true);
    openChase();
  } else {
    checkCol();
  }
}

function heartsFx(){
  for(var i=0;i<9;i++){
    (function(){
      var s = document.createElement("span");
      s.className = "flake";
      s.textContent = i % 3 === 0 ? "💕" : (i % 3 === 1 ? "❤️" : "✨");
      s.style.left = (18 + Math.random() * 64).toFixed(1) + "%";
      s.style.fontSize = (14 + Math.random() * 12).toFixed(0) + "px";
      s.style.animationDuration = (1.4 + Math.random() * 0.9).toFixed(2) + "s";
      s.style.animationDelay = (Math.random() * 0.35).toFixed(2) + "s";
      fxEl.appendChild(s);
      setTimeout(function(){ if(s.parentNode) s.parentNode.removeChild(s); }, 3000);
    })();
  }
}

function petHIHI(){
  RPG.pets++;
  addHearts(4, "쓰다듬기");
  pcAvatar.classList.remove("happy");
  void pcAvatar.offsetWidth;
  pcAvatar.classList.add("happy");
  setMood(Math.random() < 0.5 ? "joy" : "love");
  heartsFx();
  popWide(MOOD_SRC.moved, "골골골~ 원장님 최고!", 1500);
  if(S.sound){ tone(880, 0, 0.12, "sine", 0.09); tone(1174.7, 0.1, 0.18, "sine", 0.08); }
  vib(15);
}

/* ---------- 🍪 10초 간식 쫓기 (호감도 100 보너스) ---------- */
var chase = null;
function placeCookie(nx, ny){
  var el = $("chaseCookie"); if(!el) return;
  el.style.left = (nx * 100).toFixed(2) + "%";
  el.style.top = (ny * 100).toFixed(2) + "%";
}
function chasePoint(ev){
  if(!chase || !chase.on) return;
  var f = $("chaseField"); if(!f) return;
  var r = f.getBoundingClientRect();
  chase.cx = Math.max(.08, Math.min(.92, (ev.clientX - r.left) / (r.width || 1)));
  chase.cy = Math.max(.10, Math.min(.92, (ev.clientY - r.top) / (r.height || 1)));
  placeCookie(chase.cx, chase.cy);
}
function openChase(){
  if(!$("chase") || chase) return;
  var ch = { on:true, x:.5, y:.26, cx:.5, cy:.62, eaten:0, until:Date.now() + 10000 };
  chase = ch;
  $("chase").hidden = false;
  document.body.classList.add("chasing");
  placeCookie(ch.cx, ch.cy);
  var cat = $("chaseCat");
  if(cat){ cat.style.left = "50%"; cat.style.top = "26%"; }
  var clock = $("chaseClock"); if(clock) clock.textContent = "10.0";
  if(S.sound) sfxFanfare(false);
  vib([25, 35, 25]);
  var step = function(){
    if(chase !== ch || !ch.on) return;
    var left = ch.until - Date.now();
    if(clock) clock.textContent = Math.max(0, left / 1000).toFixed(1);
    ch.x += (ch.cx - ch.x) * 0.085;
    ch.y += (ch.cy - ch.y) * 0.085;
    if(cat){
      cat.style.left = (ch.x * 100).toFixed(2) + "%";
      cat.style.top = (ch.y * 100).toFixed(2) + "%";
    }
    if(Math.abs(ch.cx - ch.x) < .035 && Math.abs(ch.cy - ch.y) < .045){
      ch.eaten++;
      var say = $("chaseSay");
      if(say){ say.classList.remove("show"); void say.offsetWidth; say.classList.add("show"); }
      if(S.sound){ tone(720, 0, 0.07, "triangle", 0.05); tone(980, 0.06, 0.09, "sine", 0.05); }
      ch.cx = 0.18 + Math.random() * 0.64;
      ch.cy = 0.16 + Math.random() * 0.70;
      placeCookie(ch.cx, ch.cy);
    }
    if(left <= 0){ endChase(); return; }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function endChase(){
  if(!chase) return;
  var ch = chase; chase = null;
  ch.on = false;
  var el = $("chase"); if(el) el.hidden = true;
  document.body.classList.remove("chasing");
  if(S.sound) sfxFanfare(true);
  vib([40, 50, 40, 60, 110]);
  snowBurst(20, true);
  toast("🎁 HIHI의 보은 — 친밀도 Lv." + RPG.intim + " · +25 XP");
  popWide(WIDE.pout, "🎁 HIHI의 보은! 친밀도 Lv." + RPG.intim, 1900);
  awardXP(25, "보은");
  renderPetCard();
}

/* ---------- 손가락으로 문질러 쓰다듬기 ---------- */
var rub = { last:0, purr:0, vib:0, count:0, zone:"", zoneAt:0 };
function rubFx(x, y){
  var s = document.createElement("span");
  s.className = "rubfx";
  s.textContent = ["💕", "✨", "💗", "💫"][Math.floor(Math.random() * 4)];
  s.style.left = x + "px";
  s.style.top = y + "px";
  s.style.fontSize = (13 + Math.random() * 11).toFixed(0) + "px";
  fxEl.appendChild(s);
  setTimeout(function(){ if(s.parentNode) s.parentNode.removeChild(s); }, 1500);
}
function purr(){
  if(!S.sound) return; audio();
  for(var i=0;i<3;i++) tone(86 + i * 3, i * 0.13, 0.12, "sine", 0.05);
  tone(172, 0.03, 0.34, "triangle", 0.018);
}
function rubHandler(ev){
  if(!pcAvatar || petCard.hidden) return;
  var now = Date.now();
  if(now - rub.last < 70) return;
  rub.last = now;
  var r = pcAvatar.getBoundingClientRect();
  var rel = (ev.clientY - r.top) / (r.height || 1);
  var zone = rel < 0.42 ? "head" : (rel > 0.64 ? "belly" : "mid");
  rub.count++;
  rubFx(ev.clientX, ev.clientY);
  if(now - rub.purr > 620){ purr(); rub.purr = now; }
  if(now - rub.vib > 520){ vib(10); rub.vib = now; }
  if(rub.count % 9 === 0) addHearts(1, "쓰다듬기");
  pcAvatar.classList.add("rubbing");
  clearTimeout(rub.offT);
  rub.offT = setTimeout(function(){ pcAvatar.classList.remove("rubbing"); }, 260);
  if(zone !== "mid" && now - rub.zoneAt > 1500){
    rub.zoneAt = now;
    rub.zone = zone;
    if(zone === "head"){
      setMood("love");
      popWide(MOOD_SRC.love, "LOVE! 머리 쓰다듬기 좋아 ♡", 1250);
    } else {
      setMood("yum");
      popWide(MOOD_SRC.yum, "YUM! 배 긁어 줘서 최고 🍪", 1250);
    }
  }
}

function feedHIHI(){
  var t = dateStr();
  var first = (RPG.fed !== t);
  if(first){ RPG.fed = t; RPG.snacks++; }
  addHearts(first ? 12 : 2, "간식");
  pcAvatar.classList.remove("happy");
  void pcAvatar.offsetWidth;
  pcAvatar.classList.add("happy");
  setMood("yum");
  popWide(WIDE.treat, first ? "냠냠! 간식 최고 🍪" : "또 줬어? 골골~", 1700);
  toast(first ? "간식 냠냠! 호감도 +12 (오늘 간식 완료)" : "오늘 간식은 이미 줬어요 · 호감도 +2");
  if(S.sound){ tone(659.3, 0, 0.1, "triangle", 0.09); tone(880, 0.09, 0.14, "triangle", 0.08); }
  vib(20);
}

/* ============================ 효과 ============================ */
function vib(p){ try{ if(navigator.vibrate) navigator.vibrate(p); }catch(e){} }

function bumpReaction(level){
  var r = $("reaction"); if(!r) return;
  r.classList.remove("bump1", "bump2", "bump3");
  void r.offsetWidth;
  if(level >= 3) r.classList.add("bump3");
  else if(level === 2) r.classList.add("bump2");
  else if(level === 1) r.classList.add("bump1");
}

function quakeQuiz(){
  if(!quizPanel) return;
  quizPanel.classList.remove("quake");
  void quizPanel.offsetWidth;
  quizPanel.classList.add("quake");
  setTimeout(function(){ quizPanel.classList.remove("quake"); }, 620);
}

var popTimer = null;
function popWide(src, txt, ms){
  if(!src) return;
  popImg.src = src;
  popTxt.textContent = txt || "";
  popEl.classList.add("show");
  if(popTimer) clearTimeout(popTimer);
  popTimer = setTimeout(function(){ popEl.classList.remove("show"); }, ms || 1500);
}
function popSticker(mood, txt){ popWide(MOOD_SRC[mood], txt, 1150); }

function snowBurst(n, gold){
  var glyphs = gold ? ["✦", "★", "✧", "✦", "✨"] : ["❄", "❅", "✦", "★", "❄", "✨"];
  var colors = ["#FFF8E8", "#F5D77A", "#DCEBFF", "#FFD9D8", "#FFFFFF", "#E2BE72"];
  for(var i=0;i<(n || 16);i++){
    (function(){
      var s = document.createElement("span");
      s.className = "flake";
      s.textContent = glyphs[i % glyphs.length];
      s.style.left = (Math.random() * 100).toFixed(1) + "%";
      s.style.fontSize = (10 + Math.random() * 15).toFixed(0) + "px";
      s.style.color = colors[i % colors.length];
      s.style.animationDuration = (1.15 + Math.random() * 1.2).toFixed(2) + "s";
      s.style.animationDelay = (Math.random() * 0.4).toFixed(2) + "s";
      s.style.opacity = (0.55 + Math.random() * 0.45).toFixed(2);
      s.style.textShadow = "0 0 6px rgba(255,240,200,.75)";
      fxEl.appendChild(s);
      setTimeout(function(){ if(s.parentNode) s.parentNode.removeChild(s); }, 3400);
    })();
  }
}

/* 콤보 연출 — 3콤보 FEVER, 6콤보 SUPER FEVER */
function comboFx(combo, anchor){
  var lv = feverOf(combo);
  var mult = lv === 2 ? "×2" : (lv === 1 ? "×1.5" : "");
  if(lv !== S.fever) setFever(lv);

  if(lv === 2 && combo === 6){
    sfxCombo("super");
    vib([60, 40, 90, 40, 120]);
    bumpReaction(3);
    popWide(WIDE.fever, "⚡ SUPER FEVER! XP ×2", 1700);
    snowBurst(26, true);
    floatAt(anchor, "⚡ SUPER FEVER!", "gold");
  } else if(lv >= 1 && combo === 3){
    sfxCombo("fever");
    vib([40, 30, 60]);
    bumpReaction(2);
    popWide(WIDE.fever, "🔥 FEVER! XP ×1.5", 1500);
    snowBurst(12);
    floatAt(anchor, "🔥 FEVER!", "gold");
  } else {
    sfxCombo(combo);
    vib(combo >= 5 ? [30, 20, 40] : 22);
    bumpReaction(combo >= 5 ? 2 : 1);
  }
}

function wrongFx(streak){
  if(streak >= 3){
    sfxWrongLv(3);
    vib([120, 50, 140]);
    bumpReaction(3);
    quakeQuiz();
    popWide(streak >= 5 ? WIDE.steam : WIDE.angry, "😤 연속 오답 " + streak, 1500);
  } else if(streak === 2){
    sfxWrongLv(2);
    vib([80, 40, 80]);
    bumpReaction(2);
    popWide(WIDE.spark, "😾 연속 오답 2", 1300);
    RPG.flags.spark = 1;
  } else {
    sfxWrongLv(1);
    vib(60);
    bumpReaction(1);
    popWide(WIDE.glare, "😼 HIHI가 째려봅니다", 1100);
    RPG.flags.glare = 1;
  }
  if(streak >= 3) RPG.flags.angry = 1;
  if(streak >= 5) RPG.flags.steam = 1;
  saveRPG();
  checkCol();
}

/* ============================ 효과음 (Web Audio) ============================ */
var actx = null;
function audio(){
  try{
    if(!actx){
      var C = window.AudioContext || window.webkitAudioContext;
      if(!C) return null;
      actx = new C();
    }
    if(actx.state === "suspended") actx.resume();
    return actx;
  }catch(e){ return null; }
}
function tone(freq, t0, dur, type, vol){
  var c = audio(); if(!c) return;
  try{
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.value = freq;
    var t = c.currentTime + t0;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.14, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.03);
  }catch(e){}
}

/* 도레미파솔라시도 — 콤보가 쌓일수록 한 음씩 올라간다 */
var SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 987.77, 1046.50];
function sfxCorrect(combo){
  if(!S.sound) return; audio();
  var step = Math.max(0, Math.min(SCALE.length - 1, (combo || 1) - 1));
  var f = SCALE[step];
  tone(f, 0, 0.16, "sine", 0.13);
  tone(f * 2, 0.02, 0.12, "triangle", 0.045);
  if(feverOf(combo) >= 1) tone(f * 1.5, 0.09, 0.2, "sine", 0.06);
}
function sfxWrong(){
  if(!S.sound) return; audio();
  tone(220, 0, 0.15, "square", 0.06);
  tone(164.8, 0.12, 0.24, "square", 0.06);
}
/* 콤보 단계 — 1~2: 도음 / 3~5: 상승 / 6+: 팡파레 */
function sfxCombo(lv){
  if(!S.sound) return; audio();
  if(lv === "super"){
    var chord = [523.3, 659.3, 784.0, 1046.5];
    for(var i=0;i<chord.length;i++) tone(chord[i], 0, 0.6, "triangle", 0.055);
    var seq = [1046.5, 1318.5, 1568.0, 2093.0, 2637.0];
    for(var j=0;j<seq.length;j++) tone(seq[j], 0.09 + j * 0.075, 0.3, "sine", 0.075);
  } else if(lv === "fever"){
    [783.99, 987.77, 1174.66, 1567.98].forEach(function(f, k){
      tone(f, k * 0.07, 0.24, "sine", 0.09);
    });
    tone(523.25, 0, 0.5, "triangle", 0.04);
  } else {
    var n = Math.max(1, Math.min(SCALE.length, lv | 0));
    tone(SCALE[n - 1], 0, 0.14, "sine", 0.11);
  }
}
function sfxWrongLv(lv){
  if(!S.sound) return; audio();
  if(lv >= 3){
    tone(146.8, 0, 0.30, "sawtooth", 0.065);
    tone(110.0, 0.04, 0.42, "square", 0.05);
    tone(98.0, 0.12, 0.46, "triangle", 0.07);
    tone(73.4, 0.18, 0.55, "sine", 0.08);
  } else if(lv === 2){
    tone(174.6, 0, 0.18, "square", 0.06);
    tone(146.8, 0.16, 0.26, "square", 0.065);
  } else {
    tone(196.0, 0, 0.20, "square", 0.055);
  }
}
function sfxFanfare(big){
  if(!S.sound) return; audio();
  var seq = big ? [523.3, 659.3, 784.0, 1046.5, 1318.5] : [523.3, 659.3, 784.0, 1046.5];
  for(var i=0;i<seq.length;i++) tone(seq[i], i * 0.085, 0.24, "triangle", 0.09);
}
function vibrate(ok){ vib(ok ? 30 : [60, 40, 60]); }

/* ============================ 타이머 · 토스트 ============================ */
var timers = [];
function later(fn, ms){
  var t = setTimeout(function(){
    var i = timers.indexOf(t); if(i > -1) timers.splice(i,1);
    fn();
  }, ms);
  timers.push(t);
  return t;
}
function clearTimers(){
  for(var i=0;i<timers.length;i++) clearTimeout(timers[i]);
  timers = [];
}

var toastTimer = null;
function toast(msg){
  toastEl.textContent = msg;
  toastEl.className = "show";
  if(toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ toastEl.className = ""; }, 2300);
}

/* ============================ 음성 (Web Speech) ============================ */
var synth = window.speechSynthesis || null;
var UtterCtor = window.SpeechSynthesisUtterance || null;
var supported = !!(synth && UtterCtor);
if(!supported && warnEl){
  warnEl.className = "show";
  if(playBtn) playBtn.disabled = true;
  if(prevBtn) prevBtn.disabled = true;
  if(nextBtn) nextBtn.disabled = true;
  if(voiceTest) voiceTest.disabled = true;
}

var enVoices = [], koVoices = [], enVoice = null, koVoice = null;
var gen = 0, playing = false, warmed = false, keep = [], wakeLock = null;

function isKo(v){ return /^ko([-_]|$)/i.test(v.lang || "") || /korean|한국/i.test(v.name || ""); }
function isEn(v){ return /^en([-_]|$)/i.test(v.lang || "") || /english|영어/i.test(v.name || ""); }
function nameBonus(name){ return /google/i.test(name || "") ? -0.4 : 0; }
function rank(v){
  var l = String(v.lang||"").toLowerCase().replace("_","-");
  var score;
  if(l === "en-us") score = 0;
  else if(l.indexOf("en-us") === 0) score = 1;
  else if(l === "en-gb") score = 2;
  else if(l.indexOf("en-gb") === 0) score = 3;
  else score = 4;
  return score + nameBonus(v.name);
}
function koRank(v){
  var l = String(v.lang||"").toLowerCase().replace("_","-");
  var score = (l.indexOf("ko-kr") === 0) ? 0 : (l.indexOf("ko") === 0 ? 1 : 2);
  return score + nameBonus(v.name);
}
function fillSelect(sel, list, defLabel){
  if(!sel) return;
  var prev = sel.value;
  sel.innerHTML = "";
  var d = document.createElement("option");
  d.value = "-1"; d.textContent = defLabel;
  sel.appendChild(d);
  for(var i=0;i<list.length;i++){
    var o = document.createElement("option");
    o.value = String(i);
    o.textContent = list[i].name + " (" + list[i].lang + ")";
    sel.appendChild(o);
  }
  if(prev !== null && prev !== "" && parseInt(prev,10) >= 0 && parseInt(prev,10) < list.length) sel.value = prev;
  else sel.value = "-1";
}
function matchByName(list, key){
  if(!key) return -1;
  for(var i=0;i<list.length;i++) if((list[i].name + "|" + list[i].lang) === key) return i;
  return -1;
}

function loadVoices(){
  if(!supported || !synth.getVoices) return;
  var all = synth.getVoices() || [];
  if(!all.length) return;

  var prevEn = enVoice ? (enVoice.name + "|" + enVoice.lang) : (prefs.enV || null);
  var prevKo = koVoice ? (koVoice.name + "|" + koVoice.lang) : (prefs.koV || null);

  enVoices = all.filter(isEn).sort(function(a,b){
    var d = rank(a) - rank(b);
    return d ? d : String(a.name).localeCompare(String(b.name));
  });
  koVoices = all.filter(isKo).sort(function(a,b){
    var d = koRank(a) - koRank(b);
    return d ? d : String(a.name).localeCompare(String(b.name));
  });

  fillSelect(voiceSel, enVoices, "기본 음성 (en-US)");

  var ei = matchByName(enVoices, prevEn);
  if(ei < 0){
    for(var i=0;i<enVoices.length;i++){
      if(String(enVoices[i].lang||"").toLowerCase().replace("_","-") === "en-us"){ ei = i; break; }
    }
  }
  if(ei < 0 && enVoices.length) ei = 0;
  voiceSel.value = ei >= 0 ? String(ei) : "-1";
  enVoice = ei >= 0 ? enVoices[ei] : null;

  var ki = matchByName(koVoices, prevKo);
  if(ki < 0){
    for(var j=0;j<koVoices.length;j++){
      if(String(koVoices[j].lang||"").toLowerCase().replace("_","-") === "ko-kr"){ ki = j; break; }
    }
  }
  if(ki < 0 && koVoices.length) ki = 0;
  koVoice = ki >= 0 ? koVoices[ki] : null;

  if(koVoices.length){
    koNote.className = "note";
    koNote.textContent = "";
  } else {
    koNote.className = "note show";
    koNote.textContent = "이 기기에 한국어 음성이 설치되어 있지 않아 뜻 읽기가 들리지 않을 수 있습니다. 폰 설정 → 일반 → 언어 및 입력 → 텍스트 음성 변환(Google TTS)에서 한국어 음성을 설치해 주세요.";
  }
  if(enVoice || koVoice) savePrefs();
}

function showVoiceFail(){
  fillSelect(voiceSel, [], "음성 없음");
  koNote.className = "note show";
  koNote.textContent = "음성 목록을 불러오지 못했습니다. 페이지를 새로고침하거나 Chrome 최신 버전에서 다시 열어 주세요.";
}

function pickEnVoice(){
  var ei = parseInt(voiceSel.value,10);
  enVoice = (ei >= 0 && ei < enVoices.length) ? enVoices[ei] : null;
  savePrefs();
}

function utter(text, kind, g, done){
  if(!supported){ if(done) done(); return null; }
  var u = new UtterCtor(text);
  var rate = S.rate;
  if(kind === "ko"){
    u.rate = Math.max(0.7, Math.min(1, rate));
    if(koVoice){ u.voice = koVoice; u.lang = koVoice.lang; }
    else { u.lang = "ko-KR"; }
  } else {
    u.rate = rate;
    if(enVoice){ u.voice = enVoice; u.lang = enVoice.lang; }
    else { u.lang = "en-US"; }
  }
  u.pitch = 1; u.volume = 1;

  var called = false, watchdog = 0;
  var finish = function(){
    if(called) return;
    called = true;
    if(watchdog) clearTimeout(watchdog);
    if(g === gen && done) done();
  };
  watchdog = setTimeout(finish, Math.max(2800, text.length * 430 + 1800));
  u.onend = finish;
  u.onerror = finish;

  keep.push(u);
  if(keep.length > 80) keep.splice(0, 40);

  try{
    if(synth.paused) synth.resume();
    synth.speak(u);
  }catch(e){ finish(); }
  return u;
}

function warmUp(cb){
  if(!supported){ cb(); return; }
  var fired = false;
  var go = function(){ if(fired) return; fired = true; cb(); };
  var u = new UtterCtor(" ");
  u.volume = 0; u.rate = 1;
  if(enVoice){ u.voice = enVoice; u.lang = enVoice.lang; }
  else { u.lang = "en-US"; }
  u.onend = go; u.onerror = go;
  keep.push(u);
  try{
    if(synth.paused) synth.resume();
    synth.speak(u);
  }catch(e){}
  later(go, 700);
}

function halt(){
  gen++;
  clearTimers();
  var wasSpeaking = false;
  if(supported){
    wasSpeaking = !!(synth.speaking || synth.pending);
    if(wasSpeaking){ try{ synth.cancel(); }catch(e){} }
  }
  playing = false;
  updatePlayBtn();
  return wasSpeaking;
}

function sayOnce(text){
  if(!supported || !text) return;
  var was = false;
  if(synth.speaking || synth.pending){ try{ synth.cancel(); }catch(e){} was = true; }
  clearTimers();
  gen++;
  var g = gen;
  later(function(){ utter(text, "en", g, null); }, was ? AFTER_CANCEL : 0);
}

/* 화면에는 영어 표기를, 소리에는 라틴어 TTS 보정 표기를 (w.tts 우선) */
function spokenText(w){ if(!w) return ""; return String(w.tts || w.en || ""); }
function sayWord(w){
  if(!supported || !w) return;
  sayOnce(spokenText(w));
}

/* ============================ 필터 ============================ */
function initialOf(w){
  var first = String(w.en || "").trim().charAt(0);
  if(!first) return "0-9";
  if(/[0-9]/.test(first)) return "0-9";
  if(/[A-Za-z]/.test(first)) return first.toUpperCase();
  return "0-9";
}
function tabOk(w){
  if(S.tab === "star" && !star[w.en]) return false;
  if(S.tab === "wrong" && !wrong[w.en]) return false;
  return true;
}
function passes(w){
  if(!tabOk(w)) return false;
  if(S.letter !== "ALL" && S.letter !== "TODAY" && initialOf(w) !== S.letter) return false;
  if(S.q){
    var q = S.q.toLowerCase();
    if((w.en + " " + w.ko + " " + w.gl + " " + (w.st||"")).toLowerCase().indexOf(q) < 0) return false;
  }
  return true;
}
var VIS = null;
function visList(){
  if(VIS) return VIS;
  var out = [];
  var td = (S.letter === "TODAY") ? todaySet() : null;
  for(var i=0;i<WORDS.length;i++){
    if(td && !td[i]) continue;
    if(passes(WORDS[i])) out.push(i);
  }
  if(S.shuf && out.length > 1){
    var pos = shufPos();
    out.sort(function(a,b){ return pos[a] - pos[b]; });
  }
  VIS = out;
  return out;
}
function invalidateVis(){ VIS = null; }
function countWhere(fn){ var n=0; for(var i=0;i<WORDS.length;i++) if(fn(WORDS[i])) n++; return n; }
function countStar(){ return countWhere(function(w){ return !!star[w.en]; }); }
function countWrong(){ return countWhere(function(w){ return !!wrong[w.en]; }); }

/* ============================ 카드 ============================ */
function renderCard(){
  var w = WORDS[S.cur];
  if(!w) return;
  var vis = visList();
  var pos = vis.indexOf(S.cur);

  enEl.textContent = w.en;
  koEl.innerHTML = stressHTML(w.st, w.ko);
  glEl.textContent = w.gl;

  counterEl.textContent = (pos > -1 ? (pos + 1).toLocaleString("en-US") : "–") + " / " + vis.length.toLocaleString("en-US");
  barEl.style.width = (vis.length ? (((pos > -1 ? pos + 1 : 0) / vis.length) * 100) : 0) + "%";

  var on = !!star[w.en];
  starEl.textContent = on ? "★" : "☆";
  starEl.className = on ? "star on" : "star";
  starEl.setAttribute("aria-pressed", on ? "true" : "false");
  starEl.setAttribute("aria-label", on ? "암기장에서 빼기" : "암기장에 담기");

  cardEl.classList.remove("reveal");
  prevBtn.disabled = !vis.length || pos <= 0;
  nextBtn.disabled = !vis.length || pos === vis.length - 1;
}

function setBadge(text, idle){
  badgeEl.textContent = text;
  badgeEl.className = idle ? "badge idle" : "badge";
}
function updatePlayBtn(){
  if(playing){
    playBtn.classList.add("playing");
    playLabel.textContent = "일시정지";
    playBtn.setAttribute("aria-label","일시정지");
  } else {
    playBtn.classList.remove("playing");
    playLabel.textContent = "재생";
    playBtn.setAttribute("aria-label","연속 재생");
  }
  requestWakeLock(playing);
}

function play(from){
  if(!supported) return;
  var vis = visList();
  if(!vis.length){
    toast(S.tab === "star" ? "암기장이 비어 있습니다. ☆를 눌러 담아 보세요."
          : S.tab === "wrong" ? "오답노트가 비어 있습니다."
          : "조건에 맞는 단어가 없습니다.");
    return;
  }
  if(typeof from === "number") S.cur = from;
  if(vis.indexOf(S.cur) < 0) S.cur = vis[0];

  var canceled = halt();
  var g = gen;
  playing = true;
  renderCard();
  updatePlayBtn();

  var begin = function(){
    if(g !== gen) return;
    if(!warmed){
      warmUp(function(){
        if(g !== gen) return;
        warmed = true;
        speakCycle(g);
      });
    } else {
      try{ if(synth.paused) synth.resume(); }catch(e){}
      speakCycle(g);
    }
  };
  if(canceled) later(begin, AFTER_CANCEL);
  else begin();
}

function speakCycle(g){
  if(g !== gen) return;
  var w = WORDS[S.cur];
  if(!w) return;
  var reps = (S.mode === "once") ? 1 : 3;
  var step = 0;

  function english(){
    if(g !== gen) return;
    step++;
    setBadge(S.mode === "loop" ? "\u221e " + step + " / " + reps : step + " / " + reps);
    utter(spokenText(w), "en", g, function(){
      if(g !== gen) return;
      if(step < reps) later(english, S.gap);
      else afterEnglish(g);
    });
  }
  english();
}

function afterEnglish(g){
  if(g !== gen) return;
  var w = WORDS[S.cur];
  if(S.meaning){
    setBadge("뜻");
    later(function(){
      if(g !== gen) return;
      utter(w.gl, "ko", g, function(){
        if(g !== gen) return;
        later(function(){ if(g !== gen) return; afterWord(g); }, NEXT_GAP);
      });
    }, SAFE_KO_DELAY);
  } else {
    later(function(){ if(g !== gen) return; afterWord(g); }, NEXT_GAP);
  }
}

function afterWord(g){
  if(g !== gen) return;
  RPG.today.words++; RPG.tot.words++;
  awardXP(2, "듣기");
  saveRPG();
  renderPetCard();
  checkCol();
  if(S.mode === "loop"){
    later(function(){ if(g !== gen) return; speakCycle(g); }, S.gap);
    return;
  }
  var vis = visList();
  var pos = vis.indexOf(S.cur);
  if(pos > -1 && pos < vis.length - 1){
    S.cur = vis[pos + 1];
    renderCard();
    speakCycle(g);
  } else if(S.repeatAll && vis.length){
    S.cur = vis[0];
    renderCard();
    speakCycle(g);
  } else {
    halt();
    setBadge("끝", true);
  }
}

function step(dir){
  var vis = visList();
  if(!vis.length){ toast("조건에 맞는 단어가 없습니다."); return; }
  var pos = vis.indexOf(S.cur);
  if(pos < 0) pos = 0;
  var next = vis[Math.max(0, Math.min(vis.length - 1, pos + dir))];
  if(playing) play(next);
  else { halt(); S.cur = next; renderCard(); setBadge("준비", true); }
}

function requestWakeLock(on){
  if(!("wakeLock" in navigator)) return;
  try{
    if(on && !wakeLock){
      navigator.wakeLock.request("screen").then(function(lock){
        wakeLock = lock;
        lock.addEventListener("release", function(){ wakeLock = null; });
      }).catch(function(){});
    } else if(!on && wakeLock){
      wakeLock.release().catch(function(){});
      wakeLock = null;
    }
  }catch(e){}
}

/* ============================ 목록 ============================ */
function buildChips(){
  var order = ["0-9"];
  var seen = {};
  for(var i=0;i<WORDS.length;i++){
    var L = initialOf(WORDS[i]);
    if(L !== "0-9" && !seen[L]){ seen[L] = 1; order.push(L); }
  }
  order.sort(function(a,b){ return a === "0-9" ? -1 : (b === "0-9" ? 1 : a.localeCompare(b)); });

  chipsEl.innerHTML = "";
  var td = document.createElement("button");
  td.type = "button"; td.id = "chipToday"; td.className = "today";
  td.textContent = "📅 오늘(" + todayCount() + ")";
  td.setAttribute("data-letter", "TODAY");
  td.setAttribute("aria-label", "오늘의 단어만 보기");
  td.setAttribute("aria-pressed", S.letter === "TODAY" ? "true" : "false");
  td.addEventListener("click", function(){ setLetter("TODAY"); });
  chipsEl.appendChild(td);

  var all = document.createElement("button");
  all.type = "button"; all.textContent = "전체";
  all.setAttribute("data-letter","ALL");
  all.setAttribute("aria-pressed", S.letter === "ALL" ? "true" : "false");
  all.addEventListener("click", function(){ setLetter("ALL"); });
  chipsEl.appendChild(all);

  order.forEach(function(L){
    var b = document.createElement("button");
    b.type = "button"; b.textContent = L;
    b.setAttribute("data-letter", L);
    if(L === "0-9") b.className = "on-zero";
    b.setAttribute("aria-pressed", S.letter === L ? "true" : "false");
    b.addEventListener("click", function(){ setLetter(L); });
    chipsEl.appendChild(b);
  });
}
function setLetter(L){
  S.letter = L;
  var bs = chipsEl.querySelectorAll("button");
  for(var i=0;i<bs.length;i++)
    bs[i].setAttribute("aria-pressed", bs[i].getAttribute("data-letter") === L ? "true" : "false");
  afterFilterChange();
  if(L === "TODAY") toast("📅 " + PLAN.days + "일 플랜 " + dayNumber() + "일차 — 오늘 " + todayCount() + "개");
}

function listItem(i, n){
  var w = WORDS[i];
  var li = document.createElement("li");

  var pick = document.createElement("button");
  pick.type = "button";
  pick.className = "pick" + (i === S.cur ? " active" : "");
  pick.setAttribute("data-i", String(i));
  pick.setAttribute("aria-label", w.en + " 부터 재생");
  pick.innerHTML = '<span class="num"></span><span class="w"><span class="e"></span><span class="k"></span></span>';
  pick.querySelector(".num").textContent = String(n + 1);
  pick.querySelector(".e").textContent = w.en;
  var k = pick.querySelector(".k");
  k.innerHTML = "<i>" + stressHTML(w.st, w.ko) + "</i> · <span></span>";
  k.querySelector("span").textContent = w.gl;
  pick.addEventListener("click", function(){ play(i); });

  var mark = document.createElement("button");
  mark.type = "button";
  if(S.tab === "wrong"){
    mark.className = "mark del";
    mark.textContent = "✕";
    mark.setAttribute("aria-label", w.en + " 오답노트에서 삭제");
    mark.addEventListener("click", function(ev){
      ev.stopPropagation();
      delete wrong[w.en]; writeSet(K.wrong, wrong);
      afterFilterChange(); updateCounts();
      toast("오답노트에서 지웠습니다");
    });
  } else {
    mark.className = "mark" + (star[w.en] ? " on" : "");
    mark.textContent = star[w.en] ? "★" : "☆";
    mark.setAttribute("aria-label", star[w.en] ? "암기장에서 빼기" : "암기장에 담기");
    mark.setAttribute("aria-pressed", star[w.en] ? "true" : "false");
    mark.addEventListener("click", function(ev){
      ev.stopPropagation();
      toggleStar(w.en);
    });
  }

  li.appendChild(pick);
  li.appendChild(mark);
  return li;
}

function renderList(reset){
  var vis = visList();
  if(reset !== false){ S.shown = LIST_PAGE; listEl.innerHTML = ""; }

  var from = listEl.children.length;
  var to = Math.min(vis.length, S.shown);
  if(from < to){
    var frag = document.createDocumentFragment();
    for(var n=from;n<to;n++) frag.appendChild(listItem(vis[n], n));
    listEl.appendChild(frag);
  }

  var msg = "";
  if(!vis.length){
    if(S.tab === "star" && !countStar()){
      msg = "암기장이 비어 있어요.<br>단어 카드나 목록의 ☆를 눌러 담으면 여기에 모입니다.";
    } else if(S.tab === "wrong" && !countWrong()){
      msg = "오답노트가 비어 있어요.<br>복습 퀴즈에서 틀린 단어가 자동으로 모입니다.";
    } else if(S.q || S.letter !== "ALL"){
      msg = "조건에 맞는 단어가 없습니다.<br>검색어나 알파벳 필터를 바꿔 보세요.";
    } else {
      msg = "표시할 단어가 없습니다.";
    }
  }
  listMsg.innerHTML = msg;
  listMsg.className = msg ? "listmsg show" : "listmsg";
  listEl.style.display = vis.length ? "" : "none";

  var rest = vis.length - to;
  moreBtn.hidden = rest <= 0;
  if(rest > 0) moreCount.textContent = "(" + rest + "개 남음)";

  listTitle.textContent = S.tab === "star" ? "암기장" : S.tab === "wrong" ? "오답노트"
    : (S.letter === "TODAY" ? "📅 오늘의 단어" : "단어 목록");
  listCount.textContent = vis.length.toLocaleString("en-US") + "개" + (S.q || S.letter !== "ALL" ? " (필터)" : "");
  renderCard();
  syncBulk();
}

/* 오답노트 탭: 한 번에 암기장 담기 */
function syncBulk(){
  if(!$("wrongBulk")) return;
  $("wrongBulk").hidden = !(S.tab === "wrong" && countWrong() > 0);
}
function starAllWrong(){
  var n = 0;
  for(var en in wrong){
    if(!Object.prototype.hasOwnProperty.call(wrong, en) || !wrong[en]) continue;
    if(!star[en]){ star[en] = 1; n++; }
  }
  writeSet(K.star, star);
  invalidateVis();
  renderList(true);
  updateCounts();
  toast(n ? "★ 오답 " + n + "개를 암기장에 담았습니다" : "오답은 이미 모두 암기장에 있습니다");
}

function moreList(){
  var vis = visList();
  if(listEl.children.length >= vis.length) return;
  S.shown = Math.min(vis.length, S.shown + LIST_PAGE);
  renderList(false);
}

function updateCounts(){
  var n = WORDS.length ? WORDS.length.toLocaleString("en-US") : "0";
  tabAll.textContent = "전체 (" + n + ")";
  tabStar.textContent = "암기장 ★ (" + countStar() + ")";
  tabWrong.textContent = "오답노트 (" + countWrong() + ")";
  if(brandTag) brandTag.textContent = n;
  if(lockSub) lockSub.textContent = "수의학 용어 음성 단어장 · " + n;
}

function afterFilterChange(){
  invalidateVis();
  var vis = visList();
  if(vis.indexOf(S.cur) < 0){
    if(playing){ halt(); setBadge("준비", true); }
    if(vis.length) S.cur = vis[0];
  }
  if(S.tab !== "quiz") renderList(true);
  updateCounts();
}

function toggleStar(en){
  if(star[en]) delete star[en];
  else star[en] = 1;
  writeSet(K.star, star);
  invalidateVis();
  if(S.tab !== "quiz") renderList(true);
  updateCounts();
  toast(star[en] ? "암기장에 담았습니다 ★" : "암기장에서 뺐습니다");
  if(S.tab === "quiz" && S.quizRange === "star") newQuiz();
}

/* ============================ 탭 ============================ */
function setTab(t){
  if(S.tab === t) return;
  S.tab = t;
  if(t === "quiz") halt();
  var isQuiz = (t === "quiz");
  playerEl.hidden = isQuiz;
  listPanel.hidden = isQuiz;
  quizPanel.hidden = !isQuiz;

  tabAll.setAttribute("aria-selected", t === "all" ? "true" : "false");
  tabStar.setAttribute("aria-selected", t === "star" ? "true" : "false");
  tabWrong.setAttribute("aria-selected", t === "wrong" ? "true" : "false");
  tabQuiz.setAttribute("aria-selected", isQuiz ? "true" : "false");

  if(isQuiz){
    setFever(0);
    if(!S.quiz) newQuiz(); else { setMood(S.mood); renderQuiz(); }
    updateReaction();
  } else {
    setFever(0);
    setMood(tabMood());
    updateCounts();
    afterFilterChange();
    setBadge("준비", true);
  }
  window.scrollTo({ top: 0, behavior: "auto" });
}

/* ============================ 가리기 / 설정 ============================ */
function setHide(on){
  S.hide = !!on;
  hideBtn.setAttribute("aria-pressed", on ? "true" : "false");
  cardEl.classList.toggle("hide", !!on);
  cardEl.classList.remove("reveal");
  savePrefs();
}
function setSettings(open){
  settingsEl.hidden = !open;
  settingsBtn.setAttribute("aria-expanded", open ? "true" : "false");
  settingsBtn.classList.toggle("on", !!open);
}

/* ---------- 📅 학습 플랜 표시 ---------- */
function renderPlan(){
  var sel = $("planSel");
  if(sel) sel.value = String(PLAN.days);
  var d = $("planDay"); if(d) d.textContent = dayNumber() + "/" + PLAN.days + "일차";
  var c = $("planCnt"); if(c) c.textContent = "오늘 " + todayCount() + "개";
  var chip = $("chipToday"); if(chip) chip.textContent = "📅 오늘(" + todayCount() + ")";
}

/* ---------- ⏱️ 자동 정지 타이머 ---------- */
var sleepTimer = null, sleepTick = null, sleepEnd = 0;
function clearSleep(){
  if(sleepTimer){ clearTimeout(sleepTimer); sleepTimer = null; }
  if(sleepTick){ clearInterval(sleepTick); sleepTick = null; }
  sleepEnd = 0;
  var n = $("sleepNote"); if(n){ n.className = "note"; n.textContent = ""; }
}
function setSleep(min){
  clearSleep();
  var sel = $("sleepSel"); if(sel) sel.value = String(min || 0);
  if(!min) return;
  sleepEnd = Date.now() + min * 60000;
  var note = $("sleepNote");
  var paint = function(){
    if(!sleepEnd) return;
    var left = Math.max(0, sleepEnd - Date.now());
    var m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
    if(note){ note.className = "note show"; note.textContent = "⏱️ " + m + "분 " + (s < 10 ? "0" : "") + s + "초 후 자동 정지"; }
  };
  paint();
  sleepTick = setInterval(paint, 1000);
  sleepTimer = setTimeout(function(){
    var was = playing;
    clearSleep();
    if(sel) sel.value = "0";
    halt();
    setBadge("일시정지", true);
    toast(was ? "⏱️ " + min + "분 자동 정지 — 재생을 멈췄습니다" : "⏱️ 자동 정지 타이머 " + min + "분 종료");
  }, min * 60000);
}

/* ============================ 퀴즈 ============================ */
function shuffle(a){
  for(var i=a.length-1;i>0;i--){
    var j = Math.floor(Math.random()*(i+1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function rangeLabel(){
  var m = { all:"전체 랜덤", star:"암기장", wrong:"오답노트", plan:"오늘의 단어", "0-9":"0-9 그룹" };
  return m[S.quizRange] || (S.quizRange + " 그룹");
}

function poolIdx(){
  var out = [];
  var td = (S.quizRange === "plan") ? todaySet() : null;
  for(var i=0;i<WORDS.length;i++){
    var w = WORDS[i];
    if(td && !td[i]) continue;
    if(S.quizRange === "star" && !star[w.en]) continue;
    if(S.quizRange === "wrong" && !wrong[w.en]) continue;
    if(S.quizRange !== "all" && S.quizRange !== "star" && S.quizRange !== "wrong" && S.quizRange !== "plan" && initialOf(w) !== S.quizRange) continue;
    out.push(i);
  }
  return out;
}

function plainStress(st, ko){
  var s = String(st || "").trim();
  if(!s) return String(ko || "");
  return s.replace(/[\[\]]/g, "").replace(/\s+/g, " ").trim();
}

/* 발음 3지선다: 정답(w.st) + 함정 발음 2개 — 세 보기 모두 강세 표시 */
function mkQ(wi){
  var w = WORDS[wi];
  var correctT = plainStress(w.st, w.ko);
  var pOpts = [{ t:correctT, h:stressHTML(w.st, w.ko), c:true }];
  var seen = {}; seen[correctT] = 1;

  var traps = w.tp || [];
  for(var t=0;t<traps.length && pOpts.length<3;t++){
    var tt = String(traps[t] || "").trim();
    var pt = plainStress(tt, "");
    if(!tt || !pt || seen[pt]) continue;
    seen[pt] = 1;
    pOpts.push({ t:pt, h:stressHTML(tt, pt) });
  }
  /* 함정 발음이 부족하면 다른 단어 발음으로 채운다 */
  var guard = 0;
  while(pOpts.length < 3 && WORDS.length > 3 && guard < 400){
    guard++;
    var r = Math.floor(Math.random()*WORDS.length);
    if(r === wi) continue;
    var cand = plainStress(WORDS[r].st, WORDS[r].ko);
    if(!cand || seen[cand]) continue;
    seen[cand] = 1;
    pOpts.push({ t:cand, h:stressHTML(WORDS[r].st, WORDS[r].ko) });
  }
  shuffle(pOpts);

  var mOpts = [{ t:w.gl, h:esc(w.gl), c:true }];
  var seenM = {}; seenM[w.gl] = 1;
  var g2 = 0;
  while(mOpts.length < 2 && WORDS.length > 2 && g2 < 400){
    g2++;
    var r2 = Math.floor(Math.random()*WORDS.length);
    if(r2 === wi) continue;
    var gv = WORDS[r2].gl;
    if(!gv || seenM[gv]) continue;
    seenM[gv] = 1;
    mOpts.push({ t:gv, h:esc(gv) });
  }
  shuffle(mOpts);

  var pIdx = 0, mIdx = 0;
  for(var a=0;a<pOpts.length;a++) if(pOpts[a].c) pIdx = a;
  for(var b=0;b<mOpts.length;b++) if(mOpts[b].c) mIdx = b;

  return {
    wi:wi, pOpts:pOpts, pIdx:pIdx, mOpts:mOpts, mIdx:mIdx,
    pickP:null, pickM:null, graded:false, ok:false, anim:"", fast:false, slow:false, votedAt:0
  };
}

function newQuiz(){
  var pool = poolIdx();
  if(!pool.length){
    S.quiz = null;
    hideDone();
    setMood("panic");
    setFever(0);
    renderQuiz();
    updateReaction();
    return;
  }
  var order;
  if(S.unfairFirst){
    var hot = [], cold = [];
    pool.forEach(function(i){
      var st = stats[WORDS[i].en];
      if(st && st.w > 0) hot.push(i); else cold.push(i);
    });
    shuffle(hot); shuffle(cold);
    order = hot.concat(cold);
  } else {
    order = shuffle(pool.slice());
  }
  var items = [];
  var n = Math.min(10, order.length);
  for(var k=0;k<n;k++) items.push(mkQ(order[k % order.length]));
  buildQuiz(items, "");
}

function buildQuiz(items, label){
  S.quiz = { items:items, submitted:false, label:label || "" };
  S.quizXP = 0;
  S.combo = 0; S.wrongStreak = 0;
  setMood("love");
  setFever(0);
  hideDone();
  renderQuiz();
  updateReaction();
  startQTimer();
}

/* -------- 세트 완료 카드 -------- */
var doneTimer = null;
function hideDone(){
  if(doneTimer){ clearTimeout(doneTimer); doneTimer = null; }
  if(!quizDoneEl) return;
  quizDoneEl.className = "donecard";
  quizDoneEl.innerHTML = "";
  if(lvHold){ lvHold = false; setTimeout(showNextLevel, 420); }
}

function allGraded(){
  var Q = S.quiz; if(!Q || !Q.items.length) return false;
  for(var i=0;i<Q.items.length;i++) if(!Q.items[i].graded) return false;
  return true;
}

function wrongListOf(Q){
  var out = [];
  if(!Q) return out;
  for(var i=0;i<Q.items.length;i++){
    if(Q.items[i].ok) continue;
    var en = WORDS[Q.items[i].wi].en;
    if(out.indexOf(en) < 0) out.push(en);
  }
  return out;
}

function showDone(){
  var Q = S.quiz; if(!Q) return;
  var total = Q.items.length, right = 0;
  for(var i=0;i<Q.items.length;i++) if(Q.items[i].ok) right++;
  var wrongs = wrongListOf(Q);
  var perfect = (right === total);
  var pct = total ? right / total : 0;

  quizDoneEl.innerHTML = "";

  var banner = document.createElement("img");
  banner.className = "dcbanner";
  banner.alt = "";
  banner.src = perfect ? WIDE.laugh : (pct >= 0.8 ? WIDE.party : (pct >= 0.5 ? WIDE.pout : WIDE.cry));
  quizDoneEl.appendChild(banner);

  var head = document.createElement("div");
  head.className = "dchead";
  head.appendChild(document.createTextNode("🎉 "));
  var b = document.createElement("b");
  b.textContent = right + " / " + total;
  head.appendChild(b);
  head.appendChild(document.createTextNode(perfect ? " 만점!" : " 완료!"));
  quizDoneEl.appendChild(head);

  var meta = document.createElement("div");
  meta.className = "dcmeta";
  meta.textContent = "+" + S.quizXP + " XP 획득 · 오늘 " + RPG.today.quiz + "문제 풀이 · 누적 " + RPG.xp + " XP";
  quizDoneEl.appendChild(meta);

  var meta2 = document.createElement("div");
  meta2.className = "dcmeta dcsub";
  meta2.textContent = perfect ? "만점! FEVER 유지 — 이 기세로 다음 세트!"
    : (pct >= 0.5 ? "틀린 단어는 오답노트에 담겼습니다" : "절반 이하 — 오답노트부터 천천히 다시");
  quizDoneEl.appendChild(meta2);

  if(wrongs.length){
    var wr = document.createElement("div");
    wr.className = "dcwrong";
    var em = document.createElement("em");
    em.textContent = "틀린 단어";
    wr.appendChild(em);
    for(var j=0;j<wrongs.length;j++){
      var chip = document.createElement("span");
      chip.textContent = wrongs[j];
      wr.appendChild(chip);
    }
    quizDoneEl.appendChild(wr);
  }

  var btns = document.createElement("div");
  btns.className = "dcbtns" + (wrongs.length ? "" : " one");

  var nx = document.createElement("button");
  nx.type = "button";
  nx.className = "btn primary";
  nx.textContent = "다음 10문제 풀기";
  nx.addEventListener("click", function(){
    hideDone();
    newQuiz();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  btns.appendChild(nx);

  if(wrongs.length){
    var rt = document.createElement("button");
    rt.type = "button";
    rt.className = "btn";
    rt.textContent = "틀린 " + wrongs.length + "개만 다시 풀기";
    rt.addEventListener("click", function(){ retryWrongSet(wrongs); });
    btns.appendChild(rt);
  }
  quizDoneEl.appendChild(btns);

  quizDoneEl.className = "donecard show";
  try{ quizDoneEl.scrollIntoView({ behavior:"smooth", block:"center" }); }catch(e){}

  checkCol();
}

function retryWrongSet(wrongs){
  var items = [];
  (wrongs || wrongListOf(S.quiz)).forEach(function(en){
    for(var i=0;i<WORDS.length;i++) if(WORDS[i].en === en){ items.push(mkQ(i)); break; }
  });
  if(!items.length){ toast("틀린 문제가 없습니다"); return; }
  buildQuiz(items, "틀린 " + items.length + "개 다시 풀기");
  window.scrollTo({ top: 0, behavior: "smooth" });
  toast("틀린 " + items.length + "개만 다시 풀기");
}

/* -------- 즉시 채점 -------- */
function gradeOne(q, anchorEl){
  var Q = S.quiz;
  var en = WORDS[q.wi].en;
  q.graded = true;
  q.ok = (q.pickP === q.pIdx && q.pickM === q.mIdx);
  var st = statOf(en);
  RPG.today.quiz++; RPG.tot.quiz++;

  if(q.ok){
    S.combo++; S.wrongStreak = 0;
    if(S.combo > S.bestCombo) S.bestCombo = S.combo;
    if(S.combo > RPG.best) RPG.best = S.combo;

    var before = S.fever;
    comboFx(S.combo, anchorEl);
    var mult = feverMult();
    var xp = Math.round(5 * mult);

    st.r++;
    RPG.today.correct++; RPG.tot.correct++;
    q.anim = "okflash";

    if(q.fast) xp += 3;

    if(wrong[en]){
      delete wrong[en]; writeSet(K.wrong, wrong);
      RPG.today.grad++;
      toast("정답! 오답노트에서 졸업 — " + en);
      updateCounts();
    } else {
      toast("정답! " + en);
    }

    if(S.combo >= 6) setMood("love");
    else if(S.combo >= 3) setMood("moved");
    else setMood("joy");

    S.quizXP += xp;
    awardXP(xp, q.fast ? "정답·FAST" : "정답");
    floatAt(anchorEl, "+" + xp + " XP" + (mult > 1 ? " ×" + mult : ""), mult > 1 ? "gold" : "");
    if(q.fast) floatAt(anchorEl, "⚡ FAST +3", "gold");
    if(S.combo >= 2 && S.combo < 6) floatAt(anchorEl, S.combo + " COMBO!", "gold");

    if(S.combo > 0 && S.combo % 5 === 0){
      S.quizXP += 15;
      awardXP(15, S.combo + "콤보");
    }
    if(before !== S.fever) renderQuiz();
  } else {
    S.combo = 0; S.wrongStreak++;
    st.w++;
    q.anim = (S.wrongStreak >= 3) ? "shakehard" : (S.wrongStreak === 2 ? "shake" : "");
    if(!wrong[en]){ wrong[en] = 1; writeSet(K.wrong, wrong); updateCounts(); }
    if(S.wrongStreak >= 4) setMood("cry");
    else if(S.wrongStreak === 3) setMood("angry");
    else if(S.wrongStreak === 2) setMood("judging");
    else setMood("oops");
    setFever(0);
    wrongFx(S.wrongStreak);
  }
  saveStats();
  if(S.autoSay) later(function(){ sayWord(WORDS[q.wi]); }, 240);

  if(Q && S.gradeMode === "immediate" && !Q.submitted && allGraded()){
    Q.submitted = true;
    finishSet();
    doneTimer = setTimeout(showDone, 520);
  }
  saveRPG();
  renderPetCard();
}

function finishSet(){
  var Q = S.quiz;
  S.quizXP += 30;
  awardXP(30, "세트 완주");
  RPG.today.sets++;
  RPG.tot.sets++;
  if(Q){
    var right = 0;
    for(var i=0;i<Q.items.length;i++) if(Q.items[i].ok) right++;
    if(right <= Math.floor(Q.items.length / 2)) RPG.flags.cry = 1;
  }
  saveRPG();
  renderPetCard();
  stopQTimer();
  if(missionsAll() && !RPG.today.chest) toast("🎯 오늘의 미션 완료 — 보물상자를 열어 보세요!");
  checkCol();
}

/* -------- 모아 채점 -------- */
function gradeAll(){
  var Q = S.quiz; if(!Q || Q.submitted) return;
  Q.submitted = true;
  stopQTimer();
  var right = 0;
  Q.items.forEach(function(q){
    if(q.graded){ if(q.ok) right++; return; }
    q.graded = true;
    q.ok = (q.pickP !== null && q.pickM !== null && q.pickP === q.pIdx && q.pickM === q.mIdx);
    var en = WORDS[q.wi].en, st = statOf(en);
    RPG.today.quiz++; RPG.tot.quiz++;
    if(q.ok){
      st.r++;
      if(wrong[en]){ delete wrong[en]; RPG.today.grad++; }
      right++;
      RPG.today.correct++; RPG.tot.correct++;
      S.quizXP += 5;
    } else {
      st.w++;
      wrong[en] = 1;
    }
  });
  writeSet(K.wrong, wrong);
  if(right) awardXP(right * 5, "정답 " + right + "개");
  saveStats();
  updateCounts();

  finishSet();

  var total = Q.items.length;
  if(right >= total){ setMood("moved"); setFever(2); sfxFanfare(true); vibrate(true); }
  else if(right >= Math.ceil(total * 0.8)){ setMood("moved"); sfxFanfare(false); vibrate(true); }
  else if(right >= Math.ceil(total * 0.5)){ setMood("yum"); sfxCorrect(1); vibrate(true); }
  else { setMood("cry"); sfxWrong(); vibrate(false); }
  if(right < total) setFever(0);

  renderQuiz();
  showDone();
}

function pickOpt(qi, kind, oi, el){
  var Q = S.quiz; if(!Q) return;
  var q = Q.items[qi];
  if(q.graded || Q.submitted) return;
  if(kind === "p") q.pickP = oi; else q.pickM = oi;
  q.votedAt = Date.now();

  if(S.speed && S.qStart && q.pickP !== null && q.pickM !== null && (Date.now() - S.qStart) <= 4000) q.fast = true;

  if(S.gradeMode === "immediate" && q.pickP !== null && q.pickM !== null){
    if(S.speed && S.qStart && (Date.now() - S.qStart) > 4000) q.slow = true;
    gradeOne(q, el);
    startQTimer();
  }
  renderQuiz();
}

/* -------- 스피드 게이지 (10초 제한 · 타임오버 자동 오답) -------- */
var qTimeout = null;
var QTIME_LIMIT = 10000;
function stopQTimer(){
  if(qTimeout){ clearTimeout(qTimeout); qTimeout = null; }
  S.qStart = 0;
  S.timerQ = -1;
}
function firstUngraded(){
  var Q = S.quiz; if(!Q) return -1;
  for(var i=0;i<Q.items.length;i++) if(!Q.items[i].graded) return i;
  return -1;
}
function startQTimer(){
  stopQTimer();
  if(!S.speed || !S.quiz || S.quiz.submitted) return;
  var qi = firstUngraded();
  if(qi < 0) return;
  S.qStart = Date.now();
  S.timerQ = qi;
  qTimeout = setTimeout(function(){ qTimeout = null; timeUp(qi); }, QTIME_LIMIT);
}

/* 10초 초과 → 자동 오답 처리 (보유 XP·레벨은 차감하지 않는다) */
function timeUp(qi){
  var Q = S.quiz;
  if(!Q || Q.submitted) return;
  var q = Q.items[qi];
  if(!q || q.graded) return;

  var en = WORDS[q.wi].en, st = statOf(en);
  q.graded = true; q.ok = false; q.timedout = true; q.slow = true; q.anim = "shakehard";
  st.w++;
  RPG.today.quiz++; RPG.tot.quiz++;
  S.combo = 0; S.wrongStreak = 0;
  S.qStart = 0; S.timerQ = -1;
  if(qTimeout){ clearTimeout(qTimeout); qTimeout = null; }
  if(!wrong[en]){ wrong[en] = 1; writeSet(K.wrong, wrong); }
  RPG.flags.spark = 1;
  RPG.flags.glare = 1;
  setFever(0);
  setMood("glare");
  bumpReaction(2);
  quakeQuiz();
  if(S.sound) sfxWrongLv(3);
  vib([150, 60, 170]);
  popWide(WIDE.spark, "⏱️ 시간 초과! 오답 처리", 1600);
  toast("⏱️ 시간 초과 — 오답노트에 담았습니다: " + en);
  saveStats(); saveRPG(); updateCounts(); renderPetCard(); checkCol();
  if(S.autoSay) later(function(){ sayWord(WORDS[q.wi]); }, 320);

  if(S.gradeMode === "immediate" && allGraded()){
    Q.submitted = true;
    finishSet();
    renderQuiz();
    doneTimer = setTimeout(showDone, 640);
  } else {
    startQTimer();
    renderQuiz();
  }
}

/* -------- 렌더 -------- */
function buildQEl(q, qi){
  var w = WORDS[q.wi];
  var li = document.createElement("li");
  li.className = "q" + (q.anim ? " " + q.anim : "");
  if(q.anim) q.anim = "";

  var head = document.createElement("div");
  head.className = "qhead";
  var num = document.createElement("span");
  num.className = "qnum";
  num.textContent = String(qi + 1);
  head.appendChild(num);
  var stt = document.createElement("span");
  stt.className = "qstate" + (q.graded ? (q.ok ? " ok" : " no") : "");
  stt.textContent = q.graded
    ? (q.ok ? "✓ 정답" : (q.timedout ? "⏱️ 시간 초과" : "✗ 오답"))
    : (q.pickP !== null || q.pickM !== null ? "선택 중" : "");
  head.appendChild(stt);
  if(q.fast){
    var fb = document.createElement("span");
    fb.className = "fastbadge";
    fb.textContent = "⚡ FAST";
    head.appendChild(fb);
  }
  li.appendChild(head);

  /* 스피드 게이지 — 지금 풀 차례인 문제에만 */
  if(S.speed && !q.graded && qi === S.timerQ && S.qStart){
    var tm = document.createElement("div");
    tm.className = "qtime run";
    tm.id = "qt-" + qi;
    tm.innerHTML = "<i></i>";
    li.appendChild(tm);
  } else if(S.speed && q.slow && !q.graded){
    var tm2 = document.createElement("div");
    tm2.className = "qtime";
    tm2.innerHTML = "<i style=\"width:0\"></i>";
    li.appendChild(tm2);
  }

  var wrow = document.createElement("div");
  wrow.className = "qword";
  var e = document.createElement("span");
  e.className = "qen"; e.textContent = w.en;
  wrow.appendChild(e);
  var snd = document.createElement("button");
  snd.type = "button"; snd.className = "qsnd";
  snd.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.2L12 5.8v12.4L7.2 14.5H4z"/><path d="M15.4 9.2a4 4 0 0 1 0 5.6"/><path d="M17.8 6.8a7.4 7.4 0 0 1 0 10.4"/></svg>';
  snd.setAttribute("aria-label", w.en + " 발음 듣기");
  snd.addEventListener("click", function(ev){ ev.stopPropagation(); sayWord(w); });
  wrow.appendChild(snd);
  li.appendChild(wrow);

  li.appendChild(buildOptGroup(q, "p", "① 한글 발음 (강세 표시)", qi));
  li.appendChild(buildOptGroup(q, "m", "② 뜻", qi));

  if(q.graded && !q.ok){
    var ans = document.createElement("div");
    ans.className = "qans show";
    ans.appendChild(document.createTextNode("정답 "));
    var bb = document.createElement("b");
    bb.innerHTML = stressHTML(w.st, w.ko) + " · " + esc(w.gl);
    ans.appendChild(bb);
    li.appendChild(ans);
  } else if(q.graded && q.ok){
    var ans2 = document.createElement("div");
    ans2.className = "qans show";
    ans2.appendChild(document.createTextNode("정답 "));
    var bb2 = document.createElement("b");
    bb2.innerHTML = stressHTML(w.st, w.ko) + " · " + esc(w.gl);
    ans2.appendChild(bb2);
    li.appendChild(ans2);
  }
  return li;
}

function buildOptGroup(q, kind, labelText, qi){
  var g = document.createElement("div");
  g.className = "optgroup";
  var lab = document.createElement("span");
  lab.className = "optlabel";
  lab.textContent = labelText;
  g.appendChild(lab);

  var box = document.createElement("div");
  box.className = "opts";
  var list = (kind === "p") ? q.pOpts : q.mOpts;
  var correctIdx = (kind === "p") ? q.pIdx : q.mIdx;
  var pickIdx = (kind === "p") ? q.pickP : q.pickM;

  for(var i=0;i<list.length;i++){
    var b = document.createElement("button");
    b.type = "button";
    b.className = "opt";
    var isPick = (pickIdx === i);
    var isCorrect = (correctIdx === i);

    if(q.graded){
      b.classList.add("locked");
      if(isCorrect) b.classList.add("correct");
      else if(isPick) b.classList.add("wrong");
    } else if(isPick){
      b.classList.add("picked");
    }

    var mark = document.createElement("span");
    mark.className = "tag2";
    mark.textContent = q.graded
      ? (isCorrect ? "✓" : (isPick ? "✗" : "·"))
      : String.fromCharCode(65 + i);
    b.appendChild(mark);

    var t = document.createElement("span");
    /* 보기 3개 모두 강세 음절을 굵게 + 금색 밑줄로 표시 */
    t.innerHTML = list[i].h || esc(list[i].t);
    b.appendChild(t);

    b.addEventListener("click", function(idx, el){
      return function(ev){ ev.stopPropagation(); pickOpt(qi, kind, idx, el); };
    }(i, b));
    box.appendChild(b);
  }
  g.appendChild(box);
  return g;
}

function renderQuiz(){
  var Q = S.quiz;
  quizMeta.textContent = Q ? (Q.items.length + "문제 · " + (Q.label || rangeLabel())) : rangeLabel();

  if(!Q){
    quizListEl.innerHTML = "";
    quizEmptyEl.className = "tipmsg show";
    quizEmptyEl.innerHTML = S.quizRange === "star"
      ? "암기장에 담긴 단어가 없습니다.<br>단어의 ☆를 눌러 담은 뒤 다시 시도해 주세요."
      : S.quizRange === "wrong"
      ? "오답노트가 비어 있습니다.<br>퀴즈에서 틀린 단어가 자동으로 쌓입니다."
      : S.quizRange === "plan"
      ? "오늘의 단어가 없습니다.<br>설정에서 학습 플랜을 확인해 주세요."
      : "이 범위에 출제할 단어가 없습니다.";
    quizFootEl.className = "quizfoot one";
    newQuizBtn.hidden = false;
    gradeBtn.hidden = true;
    updateReaction();
    return;
  }

  quizEmptyEl.className = "tipmsg";
  quizEmptyEl.innerHTML = "";
  quizListEl.innerHTML = "";
  var frag = document.createDocumentFragment();
  for(var i=0;i<Q.items.length;i++) frag.appendChild(buildQEl(Q.items[i], i));
  quizListEl.appendChild(frag);

  var batch = (S.gradeMode === "batch");
  quizFootEl.className = batch ? "quizfoot" : "quizfoot one";
  gradeBtn.hidden = !batch;
  if(batch){
    var answered = 0;
    for(var j=0;j<Q.items.length;j++)
      if(Q.items[j].pickP !== null && Q.items[j].pickM !== null) answered++;
    gradeBtn.textContent = Q.submitted ? "채점 완료" : ("채점하기 (" + answered + "/" + Q.items.length + ")");
    gradeBtn.disabled = Q.submitted;
  }
  updateReaction();
}

function updateReaction(){
  var Q = S.quiz;
  var total = Q ? Q.items.length : 0;
  var right = 0;
  if(Q){
    for(var i=0;i<Q.items.length;i++) if(Q.items[i].graded && Q.items[i].ok) right++;
  }
  scorePill.textContent = right + " / " + total;

  if(!Q){
    var c0 = MOOD_COPY[S.mood] || MOOD_COPY.love;
    reactTitle.textContent = c0.t;
    reactSub.textContent = c0.s;
    return;
  }

  var title = "", sub = "";
  if(S.fever === 2){
    title = "⚡ SUPER FEVER ×2";
    sub = S.combo + "콤보 — XP 2배, 이대로 10문제 완주!";
  } else if(S.fever === 1){
    title = "🔥 FEVER ×1.5";
    sub = S.combo + "콤보 — " + (6 - S.combo) + "개 더 맞히면 SUPER FEVER";
  } else if(S.combo > 0){
    title = "🔥 " + S.combo + " COMBO";
    sub = (S.combo === 1 ? "첫 정답! " : "좋아요, 한 번 더 ") + (3 - S.combo) + "개 더 맞히면 FEVER";
  } else if(S.wrongStreak >= 2){
    title = "😤 연속 오답 " + S.wrongStreak;
    sub = "발음 → 뜻 순서로 천천히 다시";
  } else {
    var c = MOOD_COPY[S.mood] || MOOD_COPY.love;
    title = c.t; sub = c.s;
  }
  if(Q.submitted) sub = "정답 " + right + " · 오답 " + (total - right) + " — 새 세트로 이어가기";
  reactTitle.textContent = title;
  reactSub.textContent = sub;
  if(S.combo > 0) setFever(feverOf(S.combo));
}

/* ============================ 백업 / 복원 ============================ */
function exportData(){
  var keys = {};
  try{
    for(var i=0;i<localStorage.length;i++){
      var k = localStorage.key(i);
      if(/^(vet_vocab_|vetdeck_)/.test(k)) keys[k] = localStorage.getItem(k);
    }
  }catch(e){}
  return {
    app:"ONMARU VetDeck",
    version:VERSION,
    exported_at:new Date().toISOString(),
    words:WORDS.length,
    note:"암기장·오답노트·XP·호감도·일일미션·도감 기록",
    keys:keys
  };
}

function importData(obj){
  if(!obj || obj.app !== "ONMARU VetDeck" || !obj.keys || typeof obj.keys !== "object")
    throw new Error("ONMARU VetDeck 백업 파일이 아닙니다");
  var n = 0;
  try{
    var old = [];
    for(var i=0;i<localStorage.length;i++){
      var k = localStorage.key(i);
      if(/^(vet_vocab_|vetdeck_)/.test(k)) old.push(k);
    }
    for(var j=0;j<old.length;j++) localStorage.removeItem(old[j]);
    for(var key in obj.keys){
      if(!Object.prototype.hasOwnProperty.call(obj.keys, key)) continue;
      if(!/^(vet_vocab_|vetdeck_)/.test(key)) continue;
      localStorage.setItem(key, obj.keys[key]);
      n++;
    }
  }catch(e){ throw new Error("저장 공간에 기록하지 못했습니다"); }
  return n;
}

function backupFilename(){
  return "ONMARU_VetDeck_backup_" + dateStr() + ".json";
}

function doBackup(){
  try{
    var data = exportData();
    var blob = new Blob([JSON.stringify(data, null, 2)], { type:"application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = backupFilename();
    document.body.appendChild(a);
    a.click();
    setTimeout(function(){ document.body.removeChild(a); URL.revokeObjectURL(url); }, 400);
    backupNote.className = "note show";
    backupNote.textContent = "💾 저장했습니다 · " + backupFilename() + " (암기장 " + countStar() + "개, 오답 " + countWrong() + "개, XP " + RPG.xp + ")";
    toast("학습 기록을 파일로 저장했습니다");
  }catch(e){
    backupNote.className = "note show";
    backupNote.textContent = "저장에 실패했습니다. 브라우저 다운로드 권한을 확인해 주세요.";
  }
}

function doRestore(file){
  if(!file) return;
  var reader = new FileReader();
  reader.onload = function(){
    try{
      var obj = JSON.parse(String(reader.result || "{}"));
      var n = importData(obj);
      backupNote.className = "note show";
      backupNote.textContent = "📂 기록 " + n + "개 항목을 불러왔습니다. 잠시 후 새로 고칩니다…";
      toast("학습 기록을 불러왔습니다 · 곧 새로 고침");
      setTimeout(function(){ location.reload(); }, 900);
    }catch(e){
      backupNote.className = "note show";
      backupNote.textContent = "불러오지 못했습니다: " + (e && e.message ? e.message : "파일 형식을 확인해 주세요");
      toast("백업 파일을 읽지 못했습니다");
    }
  };
  reader.onerror = function(){
    backupNote.className = "note show";
    backupNote.textContent = "파일을 읽지 못했습니다.";
  };
  reader.readAsText(file);
}

/* ============================ 잠금 ============================ */
var lockBuf = "";
function lockPaint(){
  var dots = lockDots.querySelectorAll("i");
  for(var i=0;i<dots.length;i++) dots[i].className = i < lockBuf.length ? "on" : "";
}
function lockMsgSet(txt, err){
  lockMsg.textContent = txt;
  lockMsg.className = "lockmsg" + (err ? " err" : "");
}
function lockKey(k){
  if(!S.unlocked){
    if(k === "del"){ lockBuf = lockBuf.slice(0, -1); lockPaint(); lockMsgSet("비밀번호 4자리를 입력하세요"); return; }
    if(k === "ok"){ lockTry(); return; }
    if(lockBuf.length >= 4) return;
    lockBuf += k;
    lockPaint();
    if(lockBuf.length === 4) setTimeout(lockTry, 140);
  }
}
function lockTry(){
  if(S.unlocked) return;
  if(lockBuf === PASSCODE){
    S.unlocked = true;
    try{ localStorage.setItem(K.lock, "1"); }catch(e){}
    unlockApp();
  } else {
    lockEl.classList.remove("shake");
    void lockEl.offsetWidth;
    lockEl.classList.add("shake");
    lockBuf = "";
    lockPaint();
    lockMsgSet("비밀번호가 다릅니다. 다시 입력해 주세요", true);
    vib([60, 40, 60]);
    if(S.sound) sfxWrongLv(1);
    showLockFace();
  }
}

/* 잠금 화면 오답: HIHI 째려보는 컷 */
var lockFaceT = null;
function showLockFace(){
  var img = $("lockFace"), em = $("lockEmoji"), box = $("lockIcon");
  if(!img || !box) return;
  if(em) em.hidden = true;
  img.hidden = false;
  box.classList.add("glare");
  if(lockFaceT) clearTimeout(lockFaceT);
  lockFaceT = setTimeout(function(){
    img.hidden = true;
    if(em) em.hidden = false;
    box.classList.remove("glare");
  }, 1600);
}
function unlockApp(){
  lockEl.hidden = true;
  appEl.hidden = false;
  document.body.classList.remove("locked");
  lockBuf = "";
  lockPaint();
  if(!S.booted){
    S.booted = true;
    initApp();
  }
  setTimeout(function(){
    unlockSticker("hmph", true);
    renderPetCard();
  }, 300);
}
function relock(){
  try{ localStorage.removeItem(K.lock); }catch(e){}
  location.reload();
}

/* ============================ 테스트용 API ============================ */
window.VetDeck = {
  version: VERSION,
  state: S,
  rpg: RPG,
  plan: PLAN,
  words: function(){ return WORDS; },
  todayIdx: todayIdx,
  dayNumber: dayNumber,
  forceTimeout: function(){ var qi = firstUngraded(); if(qi >= 0) timeUp(qi); },
  openChase: openChase,
  endChase: endChase,
  exportData: exportData,
  importData: importData,
  stickerIds: function(){ return STICKERS.map(function(s){ return s.id; }); },
  unlockedStickers: function(){ return Object.keys(RPG.col); },
  missingTraps: function(){ return WORDS.filter(function(w){ return !w.tp || w.tp.length < 2; }).length; },
  hasStress: function(){ return WORDS.filter(function(w){ return !!w.st; }).length; },
  exportToFile: function(){ return backupFilename(); }
};

/* ============================ 이벤트 연결 ============================ */
function wireEvents(){
  playBtn.addEventListener("click", function(){
    if(!supported) return;
    if(playing){ halt(); setBadge("일시정지", true); }
    else play(S.cur);
  });
  prevBtn.addEventListener("click", function(){ step(-1); });
  nextBtn.addEventListener("click", function(){ step(1); });
  starEl.addEventListener("click", function(ev){
    ev.stopPropagation();
    if(WORDS[S.cur]) toggleStar(WORDS[S.cur].en);
  });
  cardEl.addEventListener("click", function(){
    if(!S.hide) return;
    cardEl.classList.toggle("reveal");
  });
  hideBtn.addEventListener("click", function(){
    setHide(!S.hide);
    if(S.hide) toast("가리기 켜짐 · 카드를 탭해 확인");
  });
  settingsBtn.addEventListener("click", function(){ setSettings(settingsEl.hidden); });

  $("modeSeg").addEventListener("click", function(ev){
    var b = ev.target.closest ? ev.target.closest("button[data-mode]") : null;
    if(!b) return;
    S.mode = b.getAttribute("data-mode");
    var bs = this.querySelectorAll("button");
    for(var i=0;i<bs.length;i++) bs[i].setAttribute("aria-pressed", bs[i] === b ? "true" : "false");
    savePrefs();
    if(playing) play(S.cur);
  });

  rateSel.addEventListener("change", function(){
    S.rate = parseFloat(rateSel.value) || 1;
    savePrefs();
    if(playing) play(S.cur);
  });
  gapSel.addEventListener("change", function(){
    S.gap = parseInt(gapSel.value,10) || 800;
    savePrefs();
  });
  meaningChk.addEventListener("change", function(){
    S.meaning = !!meaningChk.checked;
    if(S.meaning && !koVoices.length) toast("한국어 음성이 설치되어 있지 않아 뜻이 들리지 않을 수 있습니다.");
    savePrefs();
  });
  voiceSel.addEventListener("change", function(){
    pickEnVoice();
    if(playing) play(S.cur);
  });
  voiceTest.addEventListener("click", function(){
    if(!supported) return;
    var wasPlaying = playing;
    var probe = WORDS[S.cur] ? spokenText(WORDS[S.cur]) : "auscultation";
    if(wasPlaying) halt();
    later(function(){ utter(probe, "en", gen, null); }, wasPlaying ? AFTER_CANCEL : 0);
  });

  tabAll.addEventListener("click", function(){ setTab("all"); });
  tabStar.addEventListener("click", function(){
    setTab("star");
    if(!countStar()) toast("암기장이 비어 있습니다. 단어의 ☆를 눌러 담아 보세요.");
  });
  tabWrong.addEventListener("click", function(){
    setTab("wrong");
    if(!countWrong()) toast("오답노트가 비어 있습니다. 퀴즈에서 틀린 단어가 쌓입니다.");
  });
  tabQuiz.addEventListener("click", function(){ setTab("quiz"); });

  var qTimer = null;
  qInput.addEventListener("input", function(){
    if(qTimer) clearTimeout(qTimer);
    qTimer = setTimeout(function(){
      S.q = qInput.value.trim();
      searchbox.classList.toggle("hasq", !!qInput.value);
      afterFilterChange();
    }, 120);
  });
  qClear.addEventListener("click", function(){
    qInput.value = ""; S.q = "";
    searchbox.classList.remove("hasq");
    afterFilterChange();
    qInput.focus();
  });

  moreBtn.addEventListener("click", moreList);

  var ticking = false;
  window.addEventListener("scroll", function(){
    playerEl.classList.toggle("stuck", window.scrollY > 6);
    if(ticking) return;
    ticking = true;
    setTimeout(function(){
      ticking = false;
      if(S.tab === "quiz") return;
      var rest = document.documentElement.scrollHeight - window.scrollY - window.innerHeight;
      if(rest < 620 && listEl.children.length < visList().length) moreList();
    }, 90);
  }, { passive:true });

  document.addEventListener("visibilitychange", function(){
    if(!document.hidden && playing && supported){
      try{ if(synth.paused) synth.resume(); }catch(e){}
    }
  });

  var themeBtns = document.querySelectorAll(".themes button");
  for(var ti=0; ti<themeBtns.length; ti++){
    themeBtns[ti].addEventListener("click", function(){
      setTheme(this.getAttribute("data-theme"));
      toast(S.theme === "green" ? "딥그린 크리스마스 테마" : "크림 스티커 테마");
    });
  }

  rangeChips.addEventListener("click", function(ev){
    var b = ev.target.closest ? ev.target.closest("button[data-range]") : null;
    if(!b) return;
    S.quizRange = b.getAttribute("data-range");
    var bs = rangeChips.querySelectorAll("button");
    for(var i=0;i<bs.length;i++) bs[i].setAttribute("aria-pressed", bs[i] === b ? "true" : "false");
    savePrefs();
    hideDone();
    newQuiz();
  });

  var gradeSeg = document.querySelector(".grade");
  gradeSeg.addEventListener("click", function(ev){
    var b = ev.target.closest ? ev.target.closest("button[data-grade]") : null;
    if(!b) return;
    S.gradeMode = b.getAttribute("data-grade");
    var bs = gradeSeg.querySelectorAll("button");
    for(var i=0;i<bs.length;i++) bs[i].setAttribute("aria-pressed", bs[i] === b ? "true" : "false");
    savePrefs();
    hideDone();
    newQuiz();
    toast(S.gradeMode === "batch" ? "모아 채점 — 다 풀고 한 번에 채점" : "즉시 채점 — 선택하면 바로 판정");
  });

  unfairBtn.addEventListener("click", function(){
    S.unfairFirst = !S.unfairFirst;
    this.setAttribute("aria-pressed", S.unfairFirst ? "true" : "false");
    savePrefs();
    hideDone();
    newQuiz();
  });

  speedBtn.addEventListener("click", function(){
    S.speed = !S.speed;
    this.setAttribute("aria-pressed", S.speed ? "true" : "false");
    savePrefs();
    toast(S.speed ? "⚡ 스피드 모드 — 10초 안에, 4초 내 정답은 FAST +3 XP" : "스피드 모드 꺼짐");
    startQTimer();
    renderQuiz();
  });

  soundBtn.addEventListener("click", function(){
    S.sound = !S.sound;
    this.setAttribute("aria-pressed", S.sound ? "true" : "false");
    this.classList.toggle("muted", !S.sound);
    try{ localStorage.setItem(K.sound, S.sound ? "on" : "off"); }catch(e){}
    toast(S.sound ? "효과음 켜짐" : "효과음 꺼짐");
    if(S.sound) sfxCorrect(1);
  });

  autoSayBtn.addEventListener("click", function(){
    S.autoSay = !S.autoSay;
    this.setAttribute("aria-pressed", S.autoSay ? "true" : "false");
    savePrefs();
    toast(S.autoSay ? "채점 후 발음 자동 재생 켜짐" : "채점 후 발음 자동 재생 꺼짐");
  });

  newQuizBtn.addEventListener("click", function(){
    hideDone();
    newQuiz();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  gradeBtn.addEventListener("click", gradeAll);

  /* HIHI */
  petBar.addEventListener("click", function(){
    var open = petCard.hidden;
    petCard.hidden = !open;
    petBar.setAttribute("aria-expanded", open ? "true" : "false");
    if(open){ petCard.classList.add("show"); renderPetCard(); }
    else petCard.classList.remove("show");
  });
  petBtn.addEventListener("click", petHIHI);
  snackBtn.addEventListener("click", feedHIHI);
  colBtn.addEventListener("click", function(){
    renderCol();
    colModal.hidden = false;
  });
  colClose.addEventListener("click", function(){ colModal.hidden = true; });
  colModal.addEventListener("click", function(ev){ if(ev.target === colModal) colModal.hidden = true; });

  starAllBtn.addEventListener("click", starAllWrong);

  repeatBtn.addEventListener("click", function(){
    S.repeatAll = !S.repeatAll;
    this.setAttribute("aria-pressed", S.repeatAll ? "true" : "false");
    savePrefs();
    toast(S.repeatAll ? "🔁 전체반복 켜짐 — 끝까지 재생하면 처음부터 다시" : "전체반복 꺼짐 — 마지막 단어에서 정지");
  });

  shufBtn.addEventListener("click", function(){
    S.shuf = !S.shuf;
    this.setAttribute("aria-pressed", S.shuf ? "true" : "false");
    savePrefs();
    if(S.shuf) newShuffle();
    invalidateVis();
    if(S.tab !== "quiz") renderList(true);
    toast(S.shuf ? "🔀 셔플 켜짐 — 목록 순서를 섞었습니다" : "셔플 꺼짐 — 원래 순서로 돌아갑니다");
  });

  planSel.addEventListener("change", function(){
    PLAN.days = parseInt(planSel.value, 10) === 30 ? 30 : 100;
    PLAN.start = dateStr();
    savePlan();
    resetPlanCache();
    invalidateVis();
    renderPlan();
    if(S.tab !== "quiz") renderList(true);
    if(S.quizRange === "plan") newQuiz();
    toast("📅 " + PLAN.days + "일 플랜 — 오늘 " + todayCount() + "개부터");
  });
  planReset.addEventListener("click", function(){
    PLAN.start = dateStr();
    savePlan();
    resetPlanCache();
    invalidateVis();
    renderPlan();
    if(S.tab !== "quiz") renderList(true);
    if(S.quizRange === "plan") newQuiz();
    toast("📅 1일차로 초기화 — 오늘 " + todayCount() + "개");
  });

  sleepSel.addEventListener("change", function(){
    setSleep(parseInt(sleepSel.value, 10) || 0);
    toast(parseInt(sleepSel.value, 10) ? "⏱️ " + sleepSel.value + "분 후 자동 정지" : "자동 정지 타이머 끄기");
  });

  /* 간식 쫓기 */
  chaseClose.addEventListener("click", endChase);
  var chaseField = $("chaseField");
  if(chaseField){
    /* 손가락/마우스로 필드를 문지르면 쿠키가 그 자리로 달아난다 */
    chaseField.addEventListener("pointerdown", chasePoint);
    chaseField.addEventListener("pointermove", function(ev){
      if(ev.pointerType === "mouse" && !(ev.buttons & 1)) return;
      chasePoint(ev);
    }, { passive:true });
    chaseField.addEventListener("touchmove", function(ev){
      if(ev.touches && ev.touches[0]) chasePoint(ev.touches[0]);
    }, { passive:true });
  }

  /* 손가락 문지르기 */
  var rubEl = pcAvatar;
  if(rubEl){
    rubEl.addEventListener("pointermove", function(ev){
      if(ev.pointerType === "mouse" && !(ev.buttons & 1)) return;
      if(ev.pressure === 0 && ev.pointerType !== "mouse") return;
      rubHandler(ev);
    });
    rubEl.addEventListener("touchmove", function(ev){
      if(ev.touches && ev.touches[0]) rubHandler(ev.touches[0]);
    }, { passive:true });
    rubEl.addEventListener("pointerdown", function(ev){ rubHandler(ev); });
  }
  chestBtn.addEventListener("click", function(){
    if(RPG.today.chest || !missionsAll()) return;
    RPG.today.chest = true;
    saveRPG();
    renderPetCard();
    popWide(WIDE.treat, "🎁 보물상자 +50 XP!", 1800);
    toast("🎁 오늘의 보물상자 — +50 XP");
    awardXP(50, "보물상자");
    sfxFanfare(true);
  });

  lvOk.addEventListener("click", function(){
    lvModal.hidden = true;
    renderPet();
    setTimeout(showNextLevel, 260);
  });
  lvModal.addEventListener("click", function(ev){ if(ev.target === lvModal) lvOk.click(); });

  /* 설정: 백업 / 다시 잠그기 */
  backupBtn.addEventListener("click", doBackup);
  restoreBtn.addEventListener("click", function(){ restoreFile.click(); });
  restoreFile.addEventListener("change", function(){
    if(restoreFile.files && restoreFile.files[0]) doRestore(restoreFile.files[0]);
    restoreFile.value = "";
  });
  relockBtn.addEventListener("click", function(){
    if(confirm("다시 잠글까요? 학습 기록은 그대로 남습니다.")) relock();
  });

  document.addEventListener("keydown", function(ev){
    if(ev.key === "Escape"){
      if(!lvModal.hidden) lvOk.click();
      if(!colModal.hidden) colModal.hidden = true;
    }
  });
}

/* ============================ 데이터 로드 ============================ */
function loadBook(book){
  return fetch(book.file, { cache:"no-cache" }).then(function(r){
    if(!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  }).then(function(data){
    if(!Array.isArray(data)) throw new Error("데이터 형식 오류");
    WORDS = data.map(function(w){
      return {
        en: String(w.en || "").trim(),
        ko: String(w.ko || "").trim(),
        st: String(w.st || w.ko_stress || "").trim(),
        gl: String(w.gl || "").trim(),
        tts: String(w.tts || "").trim(),
        tp: Array.isArray(w.tp) ? w.tp.slice(0,2) : (Array.isArray(w.traps) ? w.traps.slice(0,2) : [])
      };
    }).filter(function(w){ return w.en; });
    return WORDS.length;
  });
}

function startApp(){
  resetPlanCache();
  buildChips();
  updateCounts();
  renderPlan();
  renderList(true);
  setMood(tabMood());
  setBadge("준비", true);
  updatePlayBtn();
  renderPet();
  if(RPG._firstToday && !RPG.today.xpGiven){
    RPG.today.xpGiven = true;
    awardXP(20, "출석");
  }
  saveRPG();
  checkCol();

  fillSelect(voiceSel, [], "음성 불러오는 중…");
  if(supported){
    loadVoices();
    if(typeof synth.onvoiceschanged !== "undefined") synth.onvoiceschanged = loadVoices;
    var tries = 0;
    var poll = setInterval(function(){
      tries++;
      var all = (synth.getVoices && synth.getVoices()) || [];
      if(all.length) loadVoices();
      if(koVoices.length){ clearInterval(poll); return; }
      if(tries >= 20){
        clearInterval(poll);
        if(!all.length) showVoiceFail();
      }
    }, 300);
  }
}

function initApp(){
  setTheme(S.theme);
  bookSel.innerHTML = "";
  BOOKS.forEach(function(b){
    var o = document.createElement("option");
    o.value = b.id; o.textContent = b.label;
    bookSel.appendChild(o);
  });

  rateSel.value = String(S.rate);
  gapSel.value = String(S.gap);
  meaningChk.checked = !!S.meaning;
  hideBtn.setAttribute("aria-pressed", S.hide ? "true" : "false");
  cardEl.classList.toggle("hide", !!S.hide);

  repeatBtn.setAttribute("aria-pressed", S.repeatAll ? "true" : "false");
  shufBtn.setAttribute("aria-pressed", S.shuf ? "true" : "false");
  if(S.shuf) newShuffle();
  renderPlan();
  setSleep(0);

  soundBtn.setAttribute("aria-pressed", S.sound ? "true" : "false");
  soundBtn.classList.toggle("muted", !S.sound);
  autoSayBtn.setAttribute("aria-pressed", S.autoSay ? "true" : "false");
  speedBtn.setAttribute("aria-pressed", S.speed ? "true" : "false");
  unfairBtn.setAttribute("aria-pressed", S.unfairFirst ? "true" : "false");

  var rbs = rangeChips.querySelectorAll("button");
  for(var i=0;i<rbs.length;i++)
    rbs[i].setAttribute("aria-pressed", rbs[i].getAttribute("data-range") === S.quizRange ? "true" : "false");
  var gbs = document.querySelectorAll(".grade button");
  for(var j=0;j<gbs.length;j++)
    gbs[j].setAttribute("aria-pressed", gbs[j].getAttribute("data-grade") === S.gradeMode ? "true" : "false");
  var mbs = $("modeSeg").querySelectorAll("button");
  for(var k=0;k<mbs.length;k++)
    mbs[k].setAttribute("aria-pressed", mbs[k].getAttribute("data-mode") === S.mode ? "true" : "false");

  setSettings(false);
  wireEvents();
  if(loadingEl) loadingEl.className = "listmsg";

  loadBook(BOOKS[0]).then(function(){
    startApp();
  }).catch(function(err){
    if(loadingEl){
      loadingEl.className = "listmsg show";
      loadingEl.innerHTML = "단어장을 불러오지 못했습니다.<br>" + esc(err && err.message || "") +
        "<br><b>http 서버로 열었는지 확인해 주세요</b> (GitHub Pages 주소 또는 로컬 서버).";
    }
    toast("단어장 데이터를 불러오지 못했습니다");
  });
}

/* ============================ 기동 ============================ */
(function boot(){
  try{ S.unlocked = localStorage.getItem(K.lock) === "1"; }catch(e){ S.unlocked = false; }
  lockPaint();

  keypad.addEventListener("click", function(ev){
    var b = ev.target.closest ? ev.target.closest("button[data-k]") : null;
    if(!b) return;
    lockKey(b.getAttribute("data-k"));
  });
  document.addEventListener("keydown", function(ev){
    if(S.unlocked) return;
    if(/^[0-9]$/.test(ev.key)) lockKey(ev.key);
    else if(ev.key === "Backspace") lockKey("del");
    else if(ev.key === "Enter") lockKey("ok");
  });

  if(S.unlocked){
    lockEl.hidden = true;
    appEl.hidden = false;
    document.body.classList.remove("locked");
    S.booted = true;
    initApp();
  } else {
    document.body.classList.add("locked");
    lockEl.hidden = false;
    appEl.hidden = true;
    setTheme(S.theme);
  }

  if("serviceWorker" in navigator){
    window.addEventListener("load", function(){
      navigator.serviceWorker.register("sw.js").catch(function(){});
    });
  }
})();

})();
