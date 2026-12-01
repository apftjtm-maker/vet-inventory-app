#!/usr/bin/env python3
"""ONMARU VetDeck v6 — 로컬/라이브 전수 검증 (390px 모바일)."""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/vet-inventory-app"
PORT = 8945
LIVE = os.environ.get("VOCAB_URL")
URL = LIVE or f"http://127.0.0.1:{PORT}/vocab-sample/"
OUT = "/workspace/downloads"
SHOTS = "/workspace/work/vet-inventory-app/shots"
os.makedirs(SHOTS, exist_ok=True)
os.makedirs(OUT, exist_ok=True)

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" · " + str(extra)) if extra != "" else ""))

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

srv = None
if not LIVE:
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Handler, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()

VIB = """
window.__vib = [];
Object.defineProperty(navigator, 'vibrate', {
  configurable: true,
  value: function(p){ window.__vib.push(p); return true; }
});
"""

def run():
    with sync_playwright() as p:
        br = p.chromium.launch()
        ctx = br.new_context(viewport={"width":390,"height":844}, device_scale_factor=2,
                             is_mobile=True, has_touch=True,
                             user_agent="Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Mobile Safari/537.36")
        ctx.add_init_script(VIB)
        page = ctx.new_page()
        errs=[]
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.on("console", lambda m: errs.append("console:"+m.text) if m.type=="error" else None)

        page.goto(URL, wait_until="networkidle")
        page.wait_for_timeout(400)

        # ---- 1. 잠금 ----
        check("잠금 화면 표시", page.is_visible("#lock"))
        check("앱 본문 숨김", not page.is_visible("#app"))
        lock_title = page.inner_text(".locktitle").replace("\n"," ")
        check("잠금 제목 ONMARU VetDeck", "ONMARU" in lock_title and "VetDeck" in lock_title, lock_title)
        for d in "1234":
            page.click(f'#keypad button[data-k="{d}"]')
        page.wait_for_timeout(500)
        check("틀린 비밀번호 차단", page.is_visible("#lock"), page.inner_text("#lockMsg"))
        for d in "7749":
            page.click(f'#keypad button[data-k="{d}"]')
        page.wait_for_timeout(1200)
        check("비밀번호 7749 통과", page.is_visible("#app") and not page.is_visible("#lock"))
        check("잠금 상태 저장", page.evaluate("localStorage.getItem('vetdeck_unlocked_v1')") == "1")

        # ---- 2. 타이틀·저작권 ----
        h1 = page.inner_text("header.top h1")
        check("앱 타이틀 ONMARU VetDeck", h1.replace(" ","").upper().startswith("ONMARUVETDECK"), h1)
        copy1 = page.inner_text("footer .copy")
        copy2 = page.inner_text("footer .copy2")
        check("저작권 1행", "Curated by Yongmin Lee, DVM · ONMARU Animal Medical Center" in copy1, copy1)
        check("저작권 2행", "© 2026 ONMARU Animal Medical Center. Designed & Curated by Yongmin Lee, DVM." in copy2, copy2)

        # ---- 3. 3,275 데이터 ----
        page.wait_for_function("window.VetDeck && window.VetDeck.words().length > 0", timeout=8000)
        n = page.evaluate("VetDeck.words().length")
        check("단어 데이터 로드", n >= 3270, f"{n}개")
        check("강세 데이터 전건", page.evaluate("VetDeck.hasStress()") == n, page.evaluate("VetDeck.hasStress()"))
        check("함정 발음 2개 전건", page.evaluate("VetDeck.missingTraps()") == 0, page.evaluate("VetDeck.missingTraps()"))
        check("전체 탭 카운트", "{:,}".format(n) in page.inner_text("#tabAll") or str(n) in page.inner_text("#tabAll"), page.inner_text("#tabAll"))
        rendered = page.evaluate("document.getElementById('list').children.length")
        check("첫 렌더 80개", rendered == 80, rendered)
        t0 = time.time()
        page.evaluate("document.getElementById('moreBtn').click()")
        page.wait_for_timeout(30)
        r2 = page.evaluate("document.getElementById('list').children.length")
        check("더 보기 80개 추가", r2 == 160, r2)

        # ---- 4. 강세 굵게 (cyanosis) ----
        page.fill("#q", "cyanosis")
        page.wait_for_timeout(400)
        rows = page.evaluate("Array.from(document.querySelectorAll('#list .pick')).slice(0,3).map(e=>e.querySelector('.k i').innerHTML)")
        has_b = any("<b>" in r for r in rows)
        check("목록 강세 굵게", has_b, rows[:1])
        page.click("#qClear")
        page.wait_for_timeout(300)

        # ---- 5. 카드 강세 + PWA ----
        page.evaluate("""()=>{const w=VetDeck.words(); const i=w.findIndex(x=>x.en==='cyanosis'); VetDeck.state.cur=i;}""")
        page.evaluate("document.getElementById('tabAll').click()")
        page.wait_for_timeout(100)
        ko_html = page.evaluate("document.getElementById('ko').innerHTML")
        check("카드 강세 굵게(사이어노시스)", "<b>" in ko_html, ko_html)
        man = page.evaluate("fetch('manifest.json').then(r=>r.json())")
        check("manifest name", man.get("name") == "ONMARU VetDeck", man.get("name"))
        check("manifest icons 192/512", any(i["sizes"]=="192x192" for i in man["icons"]) and any(i["sizes"]=="512x512" for i in man["icons"]))
        check("manifest display standalone", man.get("display") == "standalone")
        icon_ok = page.evaluate("fetch('icon-192.png').then(r=>r.ok)")
        check("icon-192 로드", icon_ok)
        sw = page.evaluate("navigator.serviceWorker.getRegistrations().then(r=>r.length)")
        check("서비스워커 등록", sw >= 1, sw)
        icon_size = page.evaluate("fetch('icon-512.png').then(r=>r.blob()).then(b=>b.size)")
        check("icon-512 크기", icon_size > 5000, icon_size)

        print("ERRORS:", errs[:10])
        check("콘솔 에러 없음", len([e for e in errs if 'favicon' not in e]) == 0, errs[:3])

        br.close()

    print("\n== 요약 ==")
    bad = [r for r in results if not r[1]]
    print(f"{len(results)-len(bad)}/{len(results)} PASS")
    for r in bad: print("  FAIL:", r[0], r[2])
    return 0 if not bad else 1

sys.exit(run())
