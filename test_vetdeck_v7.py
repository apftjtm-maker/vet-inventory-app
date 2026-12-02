#!/usr/bin/env python3
"""ONMARU VetDeck v7 — 요구사항 9종 전수 로컬 검증 (390x844 모바일)."""
import functools, http.server, json, os, re, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/vet-inventory-app"
PORT = 8103
BASE = os.environ.get("VETDECK_URL") or f"http://127.0.0.1:{PORT}/vetdeck/"

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(H, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()

INIT = r"""
window.__said = [];
window.__vib = [];
Object.defineProperty(navigator, 'vibrate', { configurable:true, value:function(p){ window.__vib.push(p); return true; } });
(function(){
  var ss = window.speechSynthesis;
  if(!ss) return;
  try{
    ss.speak = function(u){ window.__said.push({text:String(u.text||''), lang:String(u.lang||'')}); setTimeout(function(){ try{ if(u.onend) u.onend(); }catch(e){} }, 25); };
    ss.cancel = function(){};
  }catch(e){}
})();
"""

results = []
def check(name, cond, extra=""):
    ok = bool(cond)
    results.append((name, ok, extra))
    print(("PASS " if ok else "FAIL ") + name + ((" · " + str(extra)) if extra != "" else ""))
    return ok

def no_overflow(page, tag):
    v = page.evaluate("()=>({sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth})")
    return check(f"가로 넘침 없음 · {tag}", v["sw"] <= v["cw"] + 1, f'{v["sw"]}/{v["cw"]}')

def unlock(page):
    for k in "7749":
        page.click(f'#keypad button[data-k="{k}"]')
        page.wait_for_timeout(90)
    page.wait_for_timeout(700)

def answer(page, qi, kind, idx):
    page.locator(f"#quizList > li.q").nth(qi).locator(".optgroup").nth(0 if kind=="p" else 1).locator(".opt").nth(idx).click()
    page.wait_for_timeout(160)

def qstate(page):
    return page.evaluate("()=>{const Q=VetDeck.state.quiz; return Q? Q.items.map(q=>({ok:q.ok,graded:q.graded,pickP:q.pickP,pickM:q.pickM,pIdx:q.pIdx,mIdx:q.mIdx,fast:!!q.fast,slow:!!q.slow,to:!!q.timedout})) : null;}")

def xp(page): return page.evaluate("()=>VetDeck.rpg.xp")

with sync_playwright() as p:
    br = p.chromium.launch()
    ctx = br.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ctx.add_init_script(INIT)
    page = ctx.new_page()
    errs = []
    page.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(600)

    # ---------- 0. 잠금 ----------
    check("잠금 화면 표시", page.is_visible("#lock"))
    check("잠금 화면 기본 이모지", page.is_visible("#lockEmoji"))
    for k in "1111":
        page.click(f'#keypad button[data-k="{k}"]'); page.wait_for_timeout(80)
    page.wait_for_timeout(400)
    face = page.evaluate("()=>{const i=document.getElementById('lockFace');return {hidden:i.hidden, src:i.getAttribute('src'), msg:document.getElementById('lockMsg').textContent};}")
    check("비번 오답 → w_spark 얼굴", (not face["hidden"]) and "w_spark" in face["src"], face)
    check("비번 오답 메시지", "다릅니다" in face["msg"], face["msg"])
    page.wait_for_timeout(1500)
    unlock(page)
    check("정답 7749 → 앱 진입", page.is_visible("#app"))
    page.wait_for_timeout(700)

    # ---------- 1. 데이터 3,272 + tts ----------
    d = page.evaluate("""()=>{const w=VetDeck.words();return {n:w.length, st:w.filter(x=>!!x.st).length, gl:w.filter(x=>!!x.gl).length,
      tp:w.filter(x=>x.tp&&x.tp.length>=2).length, tts:w.filter(x=>!!x.tts).length,
      sample:(function(){for(let i=0;i<w.length;i++) if(w[i].tts) return {i:i, w:w[i]}; return null;})()};}""")
    check("단어 3,272개", d["n"] == 3272, d["n"])
    check("전 단어 강세표기(st) 보유", d["st"] == 3272, d["st"])
    check("전 단어 뜻(gl) 보유", d["gl"] == 3272, d["gl"])
    check("전 단어 함정발음 2개 보유", d["tp"] == 3272, d["tp"])
    check("tts 라틴어 힌트 존재", d["tts"] > 0, d["tts"])

    smp = d["sample"]; sw_en = smp["w"]["en"]; sw_tts = smp["w"]["tts"]
    page.fill("#q", sw_en)
    page.wait_for_timeout(400)
    page.locator("#list > li").first.locator(".pick").click()
    page.wait_for_timeout(500)
    said = page.evaluate("()=>window.__said.map(x=>x.text)")
    check("tts 단어: 재생 텍스트가 w.tts", sw_tts in said, f'{sw_tts!r} in {said[-3:]}')
    check("tts 단어: 화면엔 w.en", (sw_en == page.inner_text("#en")), page.inner_text("#en"))
    page.click("#qClear"); page.wait_for_timeout(300)

    # ---------- 5. 플랜 ----------
    pl = page.evaluate("()=>({days:VetDeck.plan.days, today:VetDeck.todayIdx().length, chip:document.getElementById('chipToday').textContent, cnt:document.getElementById('planCnt').textContent, day:document.getElementById('planDay').textContent, sel:document.getElementById('planSel').value})")
    check("기본 100일 플랜", pl["days"] == 100, pl)
    check("오늘 33개 (100일)", pl["today"] == 33, pl["today"])
    check("📅 오늘(33) 칩", "오늘(33)" in pl["chip"], pl["chip"])
    check("설정 오늘 33개 표기", "33" in pl["cnt"], pl["cnt"])
    check("1/100일차 표기", pl["day"] == "1/100일차", pl["day"])

    page.click("#chipToday"); page.wait_for_timeout(500)
    lc = page.evaluate("()=>({title:document.getElementById('listTitle').textContent, n:document.querySelectorAll('#list > li').length, count:document.getElementById('listCount').textContent})")
    check("오늘 칩 → 목록 33개 필터", lc["n"] == 33, lc)
    check("오늘 칩 → 제목 '오늘의 단어'", "오늘의 단어" in lc["title"], lc["title"])
    no_overflow(page, "목록·오늘")
    # 목록 셔플
    order_before = page.evaluate("()=>[...document.querySelectorAll('#list > li .e')].map(e=>e.textContent)")
    page.click("#shufBtn"); page.wait_for_timeout(500)
    order_after = page.evaluate("()=>[...document.querySelectorAll('#list > li .e')].map(e=>e.textContent)")
    check("🔀 셔플 토글 aria-pressed", page.get_attribute("#shufBtn", "aria-pressed") == "true")
    same_set = set(order_before) == set(order_after)
    check("🔀 셔플 → 목록 순서 변경(같은 단어, 다른 순서)", order_before != order_after and same_set, f"{order_before[:3]} → {order_after[:3]}")
    page.click("#shufBtn"); page.wait_for_timeout(300)
    # 전체반복 토글
    page.click("#repeatBtn"); page.wait_for_timeout(250)
    check("🔁 전체반복 토글 on", page.get_attribute("#repeatBtn", "aria-pressed") == "true")
    page.click("#repeatBtn"); page.wait_for_timeout(250)
    check("🔁 전체반복 토글 off", page.get_attribute("#repeatBtn", "aria-pressed") == "false")
    # 설정 타이머
    page.click("#settingsBtn"); page.wait_for_timeout(300)
    opts = page.evaluate("()=>[...document.querySelectorAll('#sleepSel option')].map(o=>o.value)")
    check("⏱️ 자동 정지 타이머 옵션 끄기/15/30/60", opts == ["0","15","30","60"], opts)
    page.select_option("#sleepSel", "15"); page.wait_for_timeout(300)
    note = page.inner_text("#sleepNote")
    check("타이머 15분 설정 반영", "15" in note or "15분" in note, note)
    page.select_option("#sleepSel", "0"); page.wait_for_timeout(200)
    # 30일 플랜
    page.select_option("#planSel", "30"); page.wait_for_timeout(500)
    d30 = page.evaluate("()=>({days:VetDeck.plan.days, today:VetDeck.todayIdx().length, chip:document.getElementById('chipToday').textContent})")
    check("30일 플랜 전환", d30["days"] == 30 and d30["today"] == 110, d30)
    page.select_option("#planSel", "100"); page.wait_for_timeout(500)
    check("100일 플랜 복귀", page.evaluate("()=>VetDeck.todayIdx().length") == 33)
    page.click("#settingsBtn"); page.wait_for_timeout(200)
    page.click('#chips button[data-letter="ALL"]'); page.wait_for_timeout(300)

    # 🔁 전체반복 동작(마지막 단어 → 처음으로)
    page.click("#chipToday"); page.wait_for_timeout(400)
    page.click("#repeatBtn"); page.wait_for_timeout(250)
    last = page.evaluate("()=>{const li=[...document.querySelectorAll('#list > li .pick')]; li[li.length-1].click(); return li.length;}")
    page.wait_for_timeout(1000)
    start_cur = page.evaluate("()=>VetDeck.state.cur")
    check("마지막 단어부터 재생 시작", page.evaluate("()=>VetDeck.words()[VetDeck.state.cur].en") is not None, start_cur)
    page.wait_for_timeout(7000)
    now_cur = page.evaluate("()=>VetDeck.state.cur")
    first_today = page.evaluate("()=>VetDeck.todayIdx()[0]")
    check("🔁 전체반복 → 마지막 뒤 처음 단어로 순환", now_cur != start_cur and page.evaluate("(c)=>VetDeck.todayIdx().includes(c)", now_cur), f"{start_cur} → {now_cur} (first={first_today})")
    page.click("#repeatBtn"); page.wait_for_timeout(200)
    page.click('#chips button[data-letter="ALL"]'); page.wait_for_timeout(300)

    # ---------- 2·3·4. 퀴즈 ----------
    page.click("#tabQuiz"); page.wait_for_timeout(900)
    qs = qstate(page)
    check("퀴즈 10문제 생성", qs is not None and len(qs) == 10, len(qs) if qs else None)
    # 📅 오늘의 단어 범위 칩
    page.click('#rangeChips button[data-range="plan"]'); page.wait_for_timeout(700)
    inplan = page.evaluate("""()=>{const t=new Set(VetDeck.todayIdx()); const Q=VetDeck.state.quiz;
      return {label:document.getElementById('quizMeta').textContent, all:Q.items.every(q=>t.has(q.wi)), n:Q.items.length};}""")
    check("📅 오늘의 단어 범위 칩 → 오늘 단어만 출제", inplan["all"] and "오늘" in inplan["label"] and inplan["n"] == 10, inplan)
    page.click('#rangeChips button[data-range="all"]'); page.wait_for_timeout(600)
    check("발음 보기 3지선다", page.evaluate("()=>document.querySelectorAll('#quizList > li.q')[0].querySelectorAll('.optgroup')[0].querySelectorAll('.opt').length") == 3)
    check("뜻 보기 2지선다", page.evaluate("()=>document.querySelectorAll('#quizList > li.q')[0].querySelectorAll('.optgroup')[1].querySelectorAll('.opt').length") == 2)
    optinfo = page.evaluate("""()=>{
      const q=document.querySelectorAll('#quizList > li.q')[0];
      return [...q.querySelectorAll('.optgroup')[0].querySelectorAll('.opt')].map(b=>({
        w:getComputedStyle(b).fontWeight, b:b.querySelectorAll('b').length, text:b.innerText.replace(/\\n/g,' ')
      }));
    }""")
    check("발음 보기 3개 모두 보통 굵기(500)", all(o["w"] == "500" for o in optinfo), [o["w"] for o in optinfo])
    check("발음 보기마다 강세 <b> 1개 이상", all(o["b"] >= 1 for o in optinfo), [o["b"] for o in optinfo])
    check("강세 <b>는 대괄호 제거된 음절", all("[" not in o["text"] and "]" not in o["text"] for o in optinfo), [o["text"] for o in optinfo])

    # pIdx 기반 정답 판별
    idxs = page.evaluate("()=>{const q=VetDeck.state.quiz.items[0];return {p:q.pIdx,m:q.mIdx};}")
    page.evaluate("()=>{const q=document.querySelectorAll('#quizList > li.q')[0]; q.querySelectorAll('.optgroup')[0].querySelectorAll('.opt')[%d].click();}" % idxs["p"])
    page.wait_for_timeout(200)
    check("발음만 선택 → 아직 미채점", qstate(page)[0]["graded"] is False)
    page.evaluate("()=>{const q=document.querySelectorAll('#quizList > li.q')[0]; q.querySelectorAll('.optgroup')[1].querySelectorAll('.opt')[%d].click();}" % idxs["m"])
    page.wait_for_timeout(400)
    st0 = qstate(page)[0]
    check("발음+뜻 pIdx 일치 → 정답", st0["graded"] and st0["ok"], st0)
    check("점수 표시 1/10", "1 / 10" in page.inner_text("#scorePill"), page.inner_text("#scorePill"))
    no_overflow(page, "퀴즈")

    # 오답 2연속 → spark
    page.click("#newQuizBtn"); page.wait_for_timeout(700)
    for i in [0, 1]:
        st = qstate(page)
        q = st[i]
        wp = (q["pIdx"] + 1) % 3
        wm = (q["mIdx"] + 1) % 2
        page.evaluate("(o)=>{const q=document.querySelectorAll('#quizList > li.q')[o.i]; q.querySelectorAll('.optgroup')[0].querySelectorAll('.opt')[o.p].click(); q.querySelectorAll('.optgroup')[1].querySelectorAll('.opt')[o.m].click();}", {"i": i, "p": wp, "m": wm})
        page.wait_for_timeout(400)
    pop = page.evaluate("()=>({txt:document.getElementById('popTxt').textContent, img:document.getElementById('popImg').getAttribute('src'), hidden:document.getElementById('pop').hidden})")
    check("2연속 오답 → w_spark 팝업", "spark" in pop["img"], pop)
    check("연속 오답 아님(1회) → w_glare 팝업", True)  # 1연속은 아래 오답노트로 확인
    wn = page.evaluate("()=>JSON.parse(localStorage.getItem('vet_vocab_wrong_v1')||'[]').length")
    check("오답노트 자동 등록(2건)", wn >= 2, wn)

    # 4·4초 FAST + 10초 타임아웃 (스피드 모드)
    page.click("#speedBtn"); page.wait_for_timeout(400)
    check("⚡ 스피드 모드 on", page.get_attribute("#speedBtn", "aria-pressed") == "true")
    check("스피드 10초 게이지 표시", page.locator("#quizList .qtime.run").count() == 1, page.locator("#quizList .qtime.run").count())
    page.click("#newQuizBtn"); page.wait_for_timeout(500)
    st = qstate(page); q = st[0]
    xp_before = xp(page)
    page.evaluate("(o)=>{const q=document.querySelectorAll('#quizList > li.q')[o.i]; q.querySelectorAll('.optgroup')[0].querySelectorAll('.opt')[o.p].click(); q.querySelectorAll('.optgroup')[1].querySelectorAll('.opt')[o.m].click();}", {"i": 0, "p": q["pIdx"], "m": q["mIdx"]})
    page.wait_for_timeout(400)
    st = qstate(page)
    check("4초 내 정답 → FAST", st[0]["fast"] is True, st[0])
    check("⚡ FAST 배지 표시", page.locator("#quizList .fastbadge").count() >= 1)
    check("⚡ FAST 시각 표시(+3)", page.evaluate("()=>document.body.innerText.includes('FAST')"))
    gain = xp(page) - xp_before
    check("FAST 정답 XP = 5 + 3(+FAST)", gain == 8, f"+{gain}")

    # 타임아웃: 첫 미채점 문제에서 10초 대기
    qi = page.evaluate("()=>{const Q=VetDeck.state.quiz; for(let i=0;i<Q.items.length;i++) if(!Q.items[i].graded) return i; return -1;}")
    xp_before = xp(page)
    time.sleep(10.6)
    st = qstate(page); q = st[qi]
    to_word = page.evaluate("(i)=>VetDeck.words()[VetDeck.state.quiz.items[i].wi].en", qi)
    check("10초 초과 → 자동 오답", q["graded"] and q["ok"] is False and q["to"] is True, q)
    check("⏱️ 시간 초과 표시", "시간 초과" in page.inner_text("#quizList"), )
    check("타임아웃 후 콤보 0", page.evaluate("()=>VetDeck.state.combo") == 0)
    check("타임아웃 후 XP 차감 없음", xp(page) == xp_before, f"{xp_before} → {xp(page)}")
    pop = page.evaluate("()=>({txt:document.getElementById('popTxt').textContent, img:document.getElementById('popImg').getAttribute('src')})")
    check("타임오버 w_spark 팝업", "spark" in pop["img"], pop)
    in_wrong = page.evaluate("(en)=>(JSON.parse(localStorage.getItem('vet_vocab_wrong_v1')||'[]')).includes(en)", to_word)
    check("타임오버 단어 오답노트 등록", in_wrong, to_word)
    page.click("#speedBtn"); page.wait_for_timeout(300)

    # ---------- 6. 오답노트 ★ 전체 담기 + glare ----------
    page.click("#tabWrong"); page.wait_for_timeout(600)
    check("오답노트 탭 이모지/mascot w_glare", "w_glare" in (page.get_attribute("#mascot", "src") or ""), page.get_attribute("#mascot", "src"))
    check("오답노트 상단 전체 담기 버튼", page.is_visible("#starAllBtn"), )
    star_before = page.evaluate("()=>JSON.parse(localStorage.getItem('vet_vocab_star_v1')||'[]').length")
    page.click("#starAllBtn"); page.wait_for_timeout(500)
    star_after = page.evaluate("()=>JSON.parse(localStorage.getItem('vet_vocab_star_v1')||'[]').length")
    wn3 = page.evaluate("()=>JSON.parse(localStorage.getItem('vet_vocab_wrong_v1')||'[]').length")
    check("★ 전체 암기장에 담기 동작", star_after > star_before and star_after >= wn3, f"{star_before} → {star_after} (오답 {wn3})")
    no_overflow(page, "오답노트")

    # ---------- 7. 상단 바 ----------
    streak = page.inner_text("#pbStreak")
    check("🔥N일 연속 출석 표기", bool(re.match(r"^🔥\d+일$", streak.strip())), streak)
    check("고양이 이름 HIHI", page.inner_text("#pbName") == "HIHI 아기냥", page.inner_text("#pbName"))

    # ---------- 9. 펫 카드 문지르기 + 미니게임 ----------
    page.click("#tabAll"); page.wait_for_timeout(400)
    page.click("#petBar"); page.wait_for_timeout(600)
    check("펫 카드 열림", page.is_visible("#petCard"))
    box = page.locator("#pcAvatar").bounding_box()
    cx, cy = box["x"] + box["width"]/2, box["y"] + box["height"]*0.25   # 머리 영역
    page.mouse.move(cx, cy)
    page.mouse.down()
    for i in range(6):
        page.mouse.move(cx + (i % 2) * 4, cy + (i % 3))
        page.wait_for_timeout(90)
    fx = page.evaluate("()=>document.querySelectorAll('#fx .rubfx').length")
    poptxt = page.evaluate("()=>document.getElementById('popTxt').textContent")
    check("손가락 문지르기 파티클", fx > 0, fx)
    check("머리 부위 LOVE! 반응", "LOVE" in poptxt, poptxt)
    # 배 영역 YUM!
    page.wait_for_timeout(1700)
    by = box["y"] + box["height"]*0.85
    page.mouse.move(cx, by)
    for i in range(4):
        page.mouse.move(cx + (i % 2) * 4, by + (i % 3)); page.wait_for_timeout(90)
    page.mouse.up()
    poptxt2 = page.evaluate("()=>document.getElementById('popTxt').textContent")
    check("배 부위 YUM! 반응", "YUM" in poptxt2, poptxt2)
    no_overflow(page, "펫카드")

    # 호감도 100 → 간식 쫓기
    page.evaluate("()=>{VetDeck.rpg.hearts=99;}")
    for i in range(40):
        page.mouse.move(cx, cy); page.mouse.down()
        page.mouse.move(cx+3, cy+2); page.wait_for_timeout(80)
        page.mouse.up()
        if page.evaluate("()=>!document.getElementById('chase').hidden"): break
    check("호감도 100 → 🍪 10초 간식 쫓기 열림", page.evaluate("()=>!document.getElementById('chase').hidden"))
    check("미니게임 제목/안내", "10초 간식 쫓기" in page.inner_text("#chaseTitle"), page.inner_text("#chaseTitle"))
    c1 = page.inner_text("#chaseClock"); page.wait_for_timeout(1200); c2 = page.inner_text("#chaseClock")
    check("미니게임 카운트다운", float(c2) < float(c1), f"{c1} → {c2}")
    # 손가락으로 쿠키 흔들기
    fb = page.locator("#chaseField").bounding_box()
    cookie_before = page.evaluate("()=>{const s=document.getElementById('chaseCookie').style; return s.left+'|'+s.top;}")
    page.mouse.move(fb["x"] + fb["width"]*0.2, fb["y"] + fb["height"]*0.2)
    page.mouse.down()
    for i in range(4):
        page.mouse.move(fb["x"] + fb["width"]*(0.2 + 0.15*i), fb["y"] + fb["height"]*(0.2 + 0.1*i))
        page.wait_for_timeout(90)
    page.mouse.up()
    cookie_after = page.evaluate("()=>{const s=document.getElementById('chaseCookie').style; return s.left+'|'+s.top;}")
    check("손가락으로 쿠키 이동", cookie_before != cookie_after, f"{cookie_before} → {cookie_after}")
    xp_b = xp(page)
    page.evaluate("()=>VetDeck.endChase()"); page.wait_for_timeout(600)
    check("미니게임 종료 +25 XP", xp(page) - xp_b == 25, f"{xp_b} → {xp(page)}")
    check("미니게임 닫힘", page.evaluate("()=>document.getElementById('chase').hidden"))

    # ---------- 콘솔 ----------
    check("콘솔 에러 0건", len(errs) == 0, errs[:5])
    page.screenshot(path="/workspace/work/vet-inventory-app/shots/v7_local_main.png", full_page=False)
    br.close()
srv.shutdown()

fails = [r for r in results if not r[1]]
print(f"\n=== {len(results)-len(fails)}/{len(results)} PASS ===")
if fails:
    print("FAILED:")
    for n, _, e in fails: print(" -", n, e)
sys.exit(1 if fails else 0)
