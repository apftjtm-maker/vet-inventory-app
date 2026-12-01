#!/usr/bin/env python3
"""ONMARU VetDeck v6 — 기능 전수 검증 (퀴즈·피버·미션·도감·백업·레이아웃)."""
import functools, http.server, json, os, re, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/vet-inventory-app"
PORT = 8946
LIVE = os.environ.get("VOCAB_URL")
URL = LIVE or f"http://127.0.0.1:{PORT}/vocab-sample/"
OUT = "/workspace/downloads"
SHOTS = os.path.join(ROOT, "shots")
os.makedirs(SHOTS, exist_ok=True); os.makedirs(OUT, exist_ok=True)

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" · " + str(extra)) if extra != "" else ""))

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

if not LIVE:
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Handler, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()

INIT = """
window.__vib = [];
Object.defineProperty(navigator, 'vibrate', { configurable:true, value:function(p){ window.__vib.push(p); return true; } });
window.__freqs = [];
(function(){
  var Orig = window.AudioContext || window.webkitAudioContext;
  if(!Orig) return;
  function Wrapped(){
    var c = new Orig();
    var origOsc = c.createOscillator.bind(c);
    c.createOscillator = function(){
      var o = origOsc();
      var p = o.frequency;
      var pr = new Proxy(p, {
        set: function(t,k,v){ if(k === 'value') window.__freqs.push(v); return Reflect.set(t,k,v); },
        get: function(t,k){ var v = Reflect.get(t,k); return (typeof v === 'function') ? v.bind(t) : v; }
      });
      try{ Object.defineProperty(o, 'frequency', { get:function(){ return pr; }, configurable:true }); }catch(e){}
      return o;
    };
    return c;
  }
  window.AudioContext = Wrapped;
  window.webkitAudioContext = Wrapped;
})();
"""

def dismiss(page, tries=10):
    page.wait_for_timeout(1800)
    for _ in range(tries):
        if not page.is_visible("#lvModal"):
            page.wait_for_timeout(1000)
            if not page.is_visible("#lvModal"):
                return
        page.click("#lvOk")
        page.wait_for_timeout(800)

def q_pick(page, qi, kind, idx):
    page.evaluate("""([qi,kind,idx])=>{
      const q = document.querySelectorAll('#quizList .q')[qi];
      const gi = kind === 'p' ? 0 : 1;
      q.querySelectorAll('.optgroup')[gi].querySelectorAll('.opt')[idx].click();
    }""", [qi, kind, idx])

def answer(page, qi, correct=True):
    ids = page.evaluate("(qi)=>{const q=VetDeck.state.quiz.items[qi]; return {p:q.pIdx,m:q.mIdx,np:q.pOpts.length,nm:q.mOpts.length};}", qi)
    p = ids["p"] if correct else (ids["p"] + 1) % 3
    m = ids["m"] if correct else (ids["m"] + 1) % 2
    if correct:
        q_pick(page, qi, "p", p); page.wait_for_timeout(80)
        q_pick(page, qi, "m", m)
    else:
        q_pick(page, qi, "p", p); page.wait_for_timeout(80)
        q_pick(page, qi, "m", m)
    page.wait_for_timeout(120)

def run():
    with sync_playwright() as p:
        br = p.chromium.launch()
        ctx = br.new_context(viewport={"width":390,"height":844}, device_scale_factor=2,
                             is_mobile=True, has_touch=True)
        ctx.add_init_script(INIT)
        page = ctx.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.on("console", lambda m: errs.append("console:"+m.text) if m.type=="error" else None)

        page.goto(URL, wait_until="networkidle")
        for d in "7749":
            page.click(f'#keypad button[data-k="{d}"]')
        page.wait_for_function("window.VetDeck && VetDeck.words().length>0", timeout=8000)
        page.wait_for_timeout(300)

        n = page.evaluate("VetDeck.words().length")
        check("3,272 단어 로드", n == 3272, n)

        # ---------- 알파벳 필터 ----------
        letters = page.evaluate("Array.from(document.querySelectorAll('#chips button')).map(b=>b.textContent)")
        check("알파벳 칩 0-9 + A~Z", letters[0] == "전체" and "0-9" in letters and "A" in letters and "Z" in letters,
              f"{len(letters)}개: {letters[:5]}…{letters[-3:]}")
        page.click('#chips button[data-letter="C"]')
        page.wait_for_timeout(250)
        cntC = page.evaluate("VetDeck.words().length")
        shown = page.evaluate("Array.from(document.querySelectorAll('#list .pick .e')).slice(0,80).map(e=>e.textContent)")
        check("C 필터 결과 모두 C로 시작", all(x[0].upper()=="C" for x in shown), shown[:3])
        chip_scroll = page.evaluate("()=>{const c=document.getElementById('chips'); return c.scrollWidth>c.clientWidth;}")
        check("칩 바 가로 스크롤", chip_scroll)
        page.click('#chips button[data-letter="ALL"]')
        page.wait_for_timeout(200)

        # ---------- 검색 ----------
        page.fill("#q", "cyanosis")
        page.wait_for_timeout(350)
        hits = page.evaluate("Array.from(document.querySelectorAll('#list .pick .e')).map(e=>e.textContent)")
        check("검색 cyanosis", any("cyanosis" in h for h in hits), hits[:3])
        ko_html = page.evaluate("document.querySelector('#list .pick .k i').innerHTML")
        check("검색 결과 강세 굵게", "<b>" in ko_html, ko_html)
        page.click("#qClear"); page.wait_for_timeout(250)

        # ---------- 퀴즈 ----------
        page.click("#tabQuiz"); page.wait_for_timeout(400)
        nq = page.evaluate("document.querySelectorAll('#quizList .q').length")
        check("퀴즈 10문제", nq == 10, nq)
        shape = page.evaluate("""()=>{
          const q = document.querySelectorAll('#quizList .q')[0];
          return {p:q.querySelectorAll('.optgroup')[0].querySelectorAll('.opt').length,
                  m:q.querySelectorAll('.optgroup')[1].querySelectorAll('.opt').length};
        }""")
        check("발음 3지선다 · 뜻 2지선다", shape["p"] == 3 and shape["m"] == 2, shape)
        # 함정 발음이 실제로 보기로 나오는지: 다섯 문제 표본
        trap_check = page.evaluate("""()=>{
          const out=[];
          for(let i=0;i<5;i++){
            const q=VetDeck.state.quiz.items[i];
            const w=VetDeck.words()[q.wi];
            const texts=q.pOpts.map(o=>o.t);
            out.push({en:w.en, trapsOk:(w.tp||[]).every(t=>texts.includes(t)), texts:texts});
          }
          return out;
        }""")
        check("함정 발음 traps[0]/traps[1] 출제", all(x["trapsOk"] for x in trap_check), trap_check[0])

        # 한 문제 풀이 → 채점 확인
        page.evaluate("window.__freqs = []")
        answer(page, 0, True)
        page.wait_for_timeout(300)
        ok0 = page.evaluate("VetDeck.state.quiz.items[0].ok")
        check("즉시 채점 정답 처리", ok0 is True)
        xp1 = page.evaluate("VetDeck.rpg.xp")
        check("정답 XP 지급", xp1 > 20, xp1)
        # 콤보 3 → FEVER
        answer(page, 1, True); page.wait_for_timeout(150)
        answer(page, 2, True); page.wait_for_timeout(400)
        combo = page.evaluate("VetDeck.state.combo")
        check("3콤보 도달", combo >= 3, combo)
        check("FEVER 클래스", page.evaluate("document.body.classList.contains('fever')"))
        fb = page.inner_text("#fbTag")
        check("FEVER ×1.5 표기", "×1.5" in fb, fb)
        check("피버 게이지 노출", page.is_visible("#feverBar"))
        page.screenshot(path=os.path.join(SHOTS, "v6_fever.png"), full_page=False)

        # 6콤보 → SUPER FEVER
        for i in (3,4,5):
            answer(page, i, True); page.wait_for_timeout(200)
        page.wait_for_timeout(400)
        check("6콤보 SUPER FEVER", page.evaluate("document.body.classList.contains('fever2')"),
              page.evaluate("VetDeck.state.combo"))
        check("SUPER FEVER ×2 표기", "×2" in page.inner_text("#fbTag"), page.inner_text("#fbTag"))
        page.screenshot(path=os.path.join(SHOTS, "v6_superfever.png"))

        freqs = page.evaluate("window.__freqs.filter(f=>f>400&&f<2200)")
        rising = len(freqs) >= 4 and freqs[-4] > freqs[0]
        check("음계 상승 콤보음(주파수 증가)", rising, freqs[:8])

        # 오답 → 오답노트
        before_wrong = page.evaluate("Object.keys(JSON.parse(localStorage.getItem('vet_vocab_wrong_v1')||'[]')).length")
        answer(page, 6, False); page.wait_for_timeout(250)
        answer(page, 7, False); page.wait_for_timeout(350)
        after_wrong = page.evaluate("JSON.parse(localStorage.getItem('vet_vocab_wrong_v1')||'[]').length")
        check("오답 → 오답노트 저장", after_wrong >= 1, after_wrong)
        check("오답 셰이크 연출", page.evaluate("document.querySelectorAll('#quizList .q.shake,#quizList .q.shakehard').length") >= 1,
              page.evaluate("document.querySelectorAll('#quizList .q.shake,#quizList .q.shakehard').length"))

        # 나머지 3문제 → 세트 완료 카드
        for i in (8,9):
            answer(page, i, True); page.wait_for_timeout(160)
        page.wait_for_timeout(900)
        done_visible = page.evaluate("document.getElementById('quizDone').classList.contains('show')")
        check("10문제 완료 카드", done_visible)
        dc = page.inner_text("#quizDone")
        check("완료 카드 +XP 표기", "+" in dc and "XP" in dc, dc[:60].replace("\n"," "))
        has_banner = page.evaluate("!!document.querySelector('#quizDone .dcbanner')")
        check("완료 와이드 배너 GIF", has_banner)
        page.screenshot(path=os.path.join(SHOTS, "v6_done.png"))

        # ---------- 스피드 모드 ----------
        page.click("#newQuizBtn"); page.wait_for_timeout(300)
        dismiss(page, 10)
        page.click("#speedBtn"); page.wait_for_timeout(350)
        check("스피드 모드 토글", page.get_attribute("#speedBtn", "aria-pressed") == "true")
        check("8초 게이지 표시", page.evaluate("!!document.querySelector('.qtime.run')"))
        page.evaluate("window.__freqs=[]")
        answer(page, 0, True); page.wait_for_timeout(250)
        fast = page.evaluate("VetDeck.state.quiz.items[0].fast")
        check("3초 내 FAST 판정", fast is True)
        page.click("#speedBtn"); page.wait_for_timeout(200)

        # ---------- 펫 · 미션 · 도감 ----------
        dismiss(page)
        page.click("#petBar"); page.wait_for_timeout(400)
        check("펫 카드 열림", page.is_visible("#petCard"))
        miss = page.inner_text("#pcMiss")
        check("일일 미션 3종", all(k in miss for k in ["단어 10개", "1세트", "오답 3개"]), miss.replace("\n"," | ")[:80])
        check("보물상자 버튼", page.is_visible("#chestBtn"))
        check("연속 출석 스트릭", "🔥" in page.inner_text("#pbStreak"), page.inner_text("#pbStreak"))

        # 간식 → 쿠키 GIF
        page.click("#snackBtn"); page.wait_for_timeout(300)
        pop_src = page.get_attribute("#popImg", "src")
        check("간식 주기 = 쿠키 와이드 GIF", "w_treat" in (pop_src or ""), pop_src)
        hearts = page.evaluate("VetDeck.rpg.hearts")
        check("간식 호감도 상승", hearts >= 20, hearts)

        # 쓰다듬기 → 하트 + 감동 스티커
        page.click("#petBtn"); page.wait_for_timeout(250)
        check("쓰다듬기 감동 스티커", "moved" in (page.get_attribute("#popImg","src") or ""), page.get_attribute("#popImg","src"))
        check("말풍선 문구", "원장님 최고" in page.inner_text("#popTxt"), page.inner_text("#popTxt"))

        # 호감도 100 → 보은 +25 XP
        page.evaluate("VetDeck.rpg.hearts = 96;")
        xp_before = page.evaluate("VetDeck.rpg.xp")
        intimacy_before = page.evaluate("VetDeck.rpg.intim")
        page.click("#petBtn"); page.wait_for_timeout(400)
        xp_after = page.evaluate("VetDeck.rpg.xp")
        intimacy_after = page.evaluate("VetDeck.rpg.intim")
        check("호감도 100 → +25 XP 보은", xp_after >= xp_before + 25, f"{xp_before}→{xp_after}")
        check("친밀도 등급 상승", intimacy_after == intimacy_before + 1, f"{intimacy_before}→{intimacy_after}")

        # 미션 달성 → 보물상자
        page.evaluate("()=>{const r=VetDeck.rpg; r.today.words=10; r.today.sets=1; r.today.grad=3;}")
        page.click("#petBar"); page.click("#petBar"); page.wait_for_timeout(300)  # 강제 리렌더
        chest_disabled = page.evaluate("document.getElementById('chestBtn').disabled")
        check("미션 완료 → 보물상자 활성", chest_disabled is False)
        xp_b = page.evaluate("VetDeck.rpg.xp")
        page.click("#chestBtn"); page.wait_for_timeout(400)
        xp_a = page.evaluate("VetDeck.rpg.xp")
        check("보물상자 +50 XP", xp_a >= xp_b + 50, f"{xp_b}→{xp_a}")

        # 도감
        page.click("#colBtn"); page.wait_for_timeout(400)
        check("도감 모달", page.is_visible("#colModal"))
        items = page.evaluate("document.querySelectorAll('#colGrid .colitem').length")
        unlocked = page.evaluate("document.querySelectorAll('#colGrid .colitem:not(.lock)').length")
        check("도감 13컷 · 해금 표시", items == 13 and unlocked >= 2, f"{unlocked}/{items}")
        page.screenshot(path=os.path.join(SHOTS, "v6_collection.png"))
        page.click("#colClose"); page.wait_for_timeout(200)

        # ---------- 백업 / 복원 ----------
        page.click("#tabAll"); page.wait_for_timeout(250)
        page.click("#settingsBtn"); page.wait_for_timeout(250)
        check("설정 패널 열림", page.is_visible("#backupBtn"))
        with page.expect_download(timeout=8000) as dl_info:
            page.click("#backupBtn")
        dl = dl_info.value
        fname = dl.suggested_filename
        check("백업 파일명", fname.startswith("ONMARU_VetDeck_backup_") and fname.endswith(".json"), fname)
        path = os.path.join(OUT, "vetdeck_backup_test.json")
        dl.save_as(path)
        data = json.load(open(path, encoding="utf-8"))
        check("백업 JSON 앱명", data.get("app") == "ONMARU VetDeck")
        keys = data.get("keys", {})
        check("백업 키 6종 이상", len(keys) >= 6, list(keys.keys()))
        check("백업에 오답노트 포함", "vet_vocab_wrong_v1" in keys)
        check("백업에 RPG 포함", "vet_vocab_rpg_v1" in keys)
        xp_saved = json.loads(keys["vet_vocab_rpg_v1"])["xp"]

        # 기록 초기화 후 복원
        page.evaluate("localStorage.setItem('vet_vocab_rpg_v1', JSON.stringify({xp:0,days:[],today:{d:''}}))")
        page.set_input_files("#restoreFile", path)
        page.wait_for_timeout(2600)
        page.wait_for_function("window.VetDeck && VetDeck.words().length>0", timeout=10000)
        xp_restored = page.evaluate("VetDeck.rpg.xp")
        check("기록 불러오기 복원", xp_restored >= xp_saved, f"{xp_saved}→{xp_restored}")

        # ---------- 다시 잠그기 ----------
        dismiss(page)
        if not page.is_visible("#relockBtn"):
            page.click("#settingsBtn")
        page.wait_for_timeout(300)
        check("설정 패널에 다시 잠그기", page.is_visible("#relockBtn"))
        page.on("dialog", lambda d: d.accept())
        page.click("#relockBtn")
        page.wait_for_timeout(1200)
        check("다시 잠그면 잠금 화면", page.is_visible("#lock"))

        # ---------- 레이아웃 ----------
        for d in "7749":
            page.click(f'#keypad button[data-k="{d}"]')
        page.wait_for_timeout(600)
        over = page.evaluate("()=>{const d=document.documentElement; return {sw:d.scrollWidth, cw:d.clientWidth};}")
        check("390px 가로 넘침 없음", over["sw"] <= over["cw"] + 1, over)
        page.evaluate("window.scrollTo(0,0)")
        page.screenshot(path=os.path.join(OUT, "vetdeck_v6_메인.png"), full_page=False)

        page.click("#tabQuiz"); page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(OUT, "vetdeck_v6_퀴즈피버.png"), full_page=False)
        page.click("#tabAll"); page.wait_for_timeout(200)
        page.click("#petBar"); page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(OUT, "vetdeck_v6_펫도감.png"), full_page=False)

        errs = [e for e in errs if "favicon" not in e]
        check("콘솔 에러 없음", len(errs) == 0, errs[:3])
        br.close()

    bad = [r for r in results if not r[1]]
    print(f"\n== {len(results)-len(bad)}/{len(results)} PASS ==")
    for r in bad: print("  FAIL:", r[0], r[2])
    return 0 if not bad else 1

sys.exit(run())
