#!/usr/bin/env python3
"""ONMARU VetDeck v7 — 라이브 PWA 오프라인 실행 + 스크린샷 3장."""
import os, sys, json
from playwright.sync_api import sync_playwright

BASE = "https://apftjtm-maker.github.io/vet-inventory-app/vetdeck/"
OUT = "/workspace/downloads"
os.makedirs(OUT, exist_ok=True)

results = []
def check(name, cond, extra=""):
    ok = bool(cond); results.append((name, ok, extra))
    print(("PASS " if ok else "FAIL ") + name + ((" · " + str(extra)) if extra != "" else ""))

def unlock(page):
    for k in "7749":
        page.click(f'#keypad button[data-k="{k}"]'); page.wait_for_timeout(90)
    page.wait_for_selector("#list > li", timeout=15000)
    page.wait_for_timeout(800)

with sync_playwright() as p:
    br = p.chromium.launch()
    ctx = br.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    errs = []
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(BASE, wait_until="load")
    page.wait_for_timeout(1500)

    # SW 등록·활성화 대기
    sw = page.evaluate("""async () => {
      if(!('serviceWorker' in navigator)) return {ok:false, why:'no sw'};
      const reg = await navigator.serviceWorker.ready;
      return {ok:true, scope:reg.scope, active:!!reg.active};
    }""")
    check("서비스워커 등록·활성", sw.get("ok") and sw.get("active"), sw)
    page.wait_for_timeout(2500)
    cached = page.evaluate("""async () => {
      const keys = await caches.keys();
      const c = await caches.open(keys[0]);
      const all = await c.keys();
      return {cache:keys[0], n:all.length, hasApp:all.some(r=>r.url.endsWith('/vetdeck/app.js')), hasBook:all.some(r=>r.url.includes('tobias_2nd.json'))};
    }""")
    check("오프라인 캐시 적재", cached["n"] > 25 and cached["hasApp"] and cached["hasBook"], cached)

    unlock(page)
    check("라이브 진입·단어 로드", page.evaluate("()=>VetDeck.words().length") == 3272)

    # --- 스크린샷 1: 메인 ---
    page.evaluate("()=>window.scrollTo(0,0)"); page.wait_for_timeout(3600)   # 도감 해금 토스트 사라진 뒤
    page.screenshot(path=f"{OUT}/vetdeck_v7_메인.png")
    check("스크린샷 메인 저장", os.path.exists(f"{OUT}/vetdeck_v7_메인.png"))

    # --- 스크린샷 2: 퀴즈 ---
    page.click("#tabQuiz"); page.wait_for_timeout(1200)
    st = page.evaluate("()=>{const q=VetDeck.state.quiz.items[0];return {p:q.pIdx,m:q.mIdx};}")
    page.evaluate("(o)=>{const q=document.querySelectorAll('#quizList > li.q')[0]; q.querySelectorAll('.optgroup')[0].querySelectorAll('.opt')[o.p].click();}", st)
    page.wait_for_timeout(600)
    page.screenshot(path=f"{OUT}/vetdeck_v7_퀴즈.png")
    check("스크린샷 퀴즈 저장", os.path.exists(f"{OUT}/vetdeck_v7_퀴즈.png"))

    # --- 스크린샷 3: 미니게임 ---
    page.evaluate("()=>VetDeck.openChase()"); page.wait_for_timeout(400)
    fb = page.locator("#chaseField").bounding_box()
    page.mouse.move(fb["x"] + fb["width"]*0.5, fb["y"] + fb["height"]*0.5)
    page.mouse.down()
    page.mouse.move(fb["x"] + fb["width"]*0.15, fb["y"] + fb["height"]*0.88, steps=2)
    page.mouse.up()
    page.screenshot(path=f"{OUT}/vetdeck_v7_미니게임.png", animations="disabled")
    check("스크린샷 미니게임 저장", os.path.exists(f"{OUT}/vetdeck_v7_미니게임.png"))
    check("미니게임 화면 표시", page.evaluate("()=>!document.getElementById('chase').hidden"))
    page.evaluate("()=>VetDeck.endChase()"); page.wait_for_timeout(400)

    # --- 오프라인 재실행 ---
    ctx.set_offline(True)
    page.reload(wait_until="load")
    page.wait_for_timeout(1500)
    check("오프라인: 앱 셸 로드", page.is_visible("#lock") or page.is_visible("#app"))
    if page.is_visible("#lock"):
        unlock(page)
    check("오프라인: 단어장 데이터 로드", page.evaluate("()=>VetDeck.words().length") == 3272, page.evaluate("()=>VetDeck.words().length"))
    page.click("#tabQuiz"); page.wait_for_timeout(1200)
    check("오프라인: 퀴즈 출제", page.evaluate("()=>!!(VetDeck.state.quiz && VetDeck.state.quiz.items.length)") == True)
    page.screenshot(path="/workspace/work/vet-inventory-app/shots/v7_live_offline.png")
    ctx.set_offline(False)

    check("라이브 콘솔 에러 0건", len(errs) == 0, errs[:4])
    br.close()

fails = [r for r in results if not r[1]]
print(f"\n=== {len(results)-len(fails)}/{len(results)} PASS ===")
sys.exit(1 if fails else 0)
