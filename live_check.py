#!/usr/bin/env python3
"""ONMARU VetDeck v6 — 라이브(PWA) 검증 + 배포용 스크린샷."""
import os, statistics, sys
from playwright.sync_api import sync_playwright

URL = os.environ.get("VOCAB_URL", "https://apftjtm-maker.github.io/vet-inventory-app/vocab-sample/")
OUT = "/workspace/downloads"
SHOTS = "/workspace/work/vet-inventory-app/shots"

res = []
def check(name, cond, extra=""):
    res.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" · " + str(extra)) if extra != "" else ""))

def ans(page, qi):
    ids = page.evaluate("(qi)=>{const q=VetDeck.state.quiz.items[qi];return [q.pIdx,q.mIdx];}", qi)
    page.evaluate("""([qi,p,m])=>{const q=document.querySelectorAll('#quizList .q')[qi];
      q.querySelectorAll('.optgroup')[0].querySelectorAll('.opt')[p].click();
      q.querySelectorAll('.optgroup')[1].querySelectorAll('.opt')[m].click();}""", [qi, ids[0], ids[1]])
    page.wait_for_timeout(200)

SEED = """
localStorage.setItem('vetdeck_unlocked_v1','1');
localStorage.setItem('vet_vocab_rpg_v1', JSON.stringify({xp:420, days:[new Date().toISOString().slice(0,10)],
  today:{d:new Date().toISOString().slice(0,10), attend:true, words:7, quiz:18, correct:15, sets:1, grad:2, chest:false, xpGiven:true},
  tot:{words:64, quiz:96, correct:80, sets:6}, best:6, hearts:64, intim:1, fed:'', pets:3, snacks:1,
  col:{hmph:1,treat:1,judge:1,fever:1}, flags:{angry:1}}));
localStorage.setItem('vet_vocab_star_v1', JSON.stringify(['anastomosis','cyanosis']));
"""

with sync_playwright() as p:
    br = p.chromium.launch()

    # ---------- 1. 로딩 성능 ----------
    times = []
    for i in range(3):
        ctx = br.new_context(viewport={"width":390,"height":844}, is_mobile=True, has_touch=True)
        ctx.add_init_script("localStorage.setItem('vetdeck_unlocked_v1','1')")
        page = ctx.new_page()
        page.goto(URL, wait_until="commit")
        page.wait_for_function("document.getElementById('list') && document.getElementById('list').children.length===80", timeout=20000)
        times.append(round(page.evaluate("performance.now()")))
        ctx.close()
    check("라이브 첫 렌더 0.2~0.3초", statistics.median(times) < 300, f"{times} → median {statistics.median(times)}ms")

    # ---------- 2. 잠금 화면 ----------
    ctx = br.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(600)
    check("첫 접속 잠금", page.is_visible("#lock"))
    page.screenshot(path=f"{SHOTS}/live_lock.png")
    for d in "7749":
        page.click(f'#keypad button[data-k="{d}"]')
    page.wait_for_function("window.VetDeck && VetDeck.words().length>0", timeout=15000)
    page.wait_for_timeout(500)
    check("잠금 해제 후 3,272 로드", page.evaluate("VetDeck.words().length") == 3272)
    ctx.close()

    # ---------- 3. 시드 상태로 스크린샷 ----------
    ctx = br.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ctx.add_init_script(SEED)
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(URL, wait_until="networkidle")
    page.wait_for_function("window.VetDeck && VetDeck.words().length>0", timeout=15000)
    page.wait_for_timeout(700)
    page.evaluate("navigator.serviceWorker.ready.then(()=>1)")
    page.wait_for_timeout(1200)
    check("SW 활성", page.evaluate("navigator.serviceWorker.controller ? true : navigator.serviceWorker.getRegistrations().then(r=>r.length>0)"))

    page.evaluate("document.getElementById('tabStar').click()")
    page.wait_for_timeout(400)
    page.evaluate("document.getElementById('tabAll').click()")
    page.wait_for_timeout(500)
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(300)
    page.screenshot(path=f"{OUT}/vetdeck_v6_메인.png")

    page.evaluate("document.getElementById('petBar').click()")
    page.wait_for_timeout(500)
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(300)
    page.screenshot(path=f"{OUT}/vetdeck_v6_펫도감.png")

    page.evaluate("document.getElementById('colBtn').click()")
    page.wait_for_timeout(900)
    check("도감 모달 13컷", page.evaluate("document.querySelectorAll('#colGrid .colitem').length") == 13)
    page.screenshot(path=f"{SHOTS}/live_colmodal.png")
    page.evaluate("document.getElementById('colClose').click(); document.getElementById('petBar').click();")
    page.wait_for_timeout(300)

    page.evaluate("document.getElementById('tabQuiz').click()")
    page.wait_for_timeout(600)
    for i in range(3):
        ans(page, i)
    page.wait_for_timeout(2600)
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(400)
    check("FEVER ×1.5", page.evaluate("document.body.classList.contains('fever')"))
    page.screenshot(path=f"{OUT}/vetdeck_v6_퀴즈피버.png")
    for i in (3, 4, 5):
        ans(page, i)
    page.wait_for_timeout(2800)
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(400)
    check("SUPER FEVER ×2", page.evaluate("document.body.classList.contains('fever2')"))
    page.screenshot(path=f"{SHOTS}/live_superfever.png")
    check("콘솔 에러 없음", len(errs) == 0, errs[:3])

    # ---------- 4. 오프라인 ----------
    page.evaluate("document.getElementById('tabAll').click()")
    page.wait_for_timeout(1500)
    ctx.set_offline(True)
    page.reload(wait_until="domcontentloaded")
    page.wait_for_timeout(2000)
    off = page.evaluate("document.getElementById('list') ? document.getElementById('list').children.length : 0")
    check("오프라인 실행(캐시)", off >= 80, off)
    page.screenshot(path=f"{SHOTS}/live_offline.png")
    ctx.set_offline(False)
    br.close()

bad = [r for r in res if not r[1]]
print(f"\n== {len(res)-len(bad)}/{len(res)} PASS ==")
for r in bad:
    print("  FAIL:", r[0], r[2])
sys.exit(0 if not bad else 1)
