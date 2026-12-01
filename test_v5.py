#!/usr/bin/env python3
"""음성 단어장 v5 로컬 검증 — 390px 모바일 기준 전수 확인 + 스크린샷."""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/vet-inventory-app"
PORT = 8941
URL = f"http://127.0.0.1:{PORT}/vocab-sample/"
OUT = "/workspace/downloads"
SHOTS = "/workspace/work/vet-inventory-app/shots"
os.makedirs(SHOTS, exist_ok=True)
os.makedirs(OUT, exist_ok=True)

WORDS = {
    "abdominocentesis": ("앱도미노센테시스", "복강천자"),
    "acute abdomen": ("어큐트 앱도멘", "급성 복증"),
    "anastomosis": ("어내스토모시스", "문합"),
    "asepsis": ("에이셉시스", "무균술"),
    "biopsy": ("바이옵시", "생검"),
    "brachycephalic": ("브래키세팔릭", "단두종"),
    "bupivacaine": ("뷰피바케인", "부피바카인"),
    "castration": ("캐스트레이션", "거세술"),
    "celiotomy": ("실리오토미", "개복술"),
    "cyanosis": ("시애노시스", "청색증"),
}

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" · " + str(extra)) if extra != "" else ""))

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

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


def shot(page, path):
    """스크롤 직후 미도색 밴드를 피하려고 한 번 흔들어 다시 그린 뒤 캡처."""
    page.wait_for_timeout(450)
    page.evaluate("() => { const y = window.scrollY; window.scrollTo(0, y + 2); window.scrollTo(0, y); }")
    page.wait_for_timeout(350)
    page.screenshot(path=path)


def q_cards(page):
    return page.locator("ol.quiz > li")


def answer(page, idx, correct=True):
    li = q_cards(page).nth(idx)
    en = li.locator(".qen").inner_text().strip()
    ko, gl = WORDS[en]
    picks = [(0, ko), (1, gl)]
    for gi, target in picks:
        grp = li.locator(".optgroup").nth(gi)
        btns = grp.locator("button")
        n = btns.count()
        chosen = None
        for b in range(n):
            txt = btns.nth(b).inner_text().strip()
            if (target in txt) == correct:
                chosen = b
                break
        if chosen is None:
            chosen = 0
        grp.locator("button").nth(chosen).click()
        page.wait_for_timeout(45)
    return en


with sync_playwright() as p:
    browser = p.chromium.launch()

    def new_page(ctx):
        pg = ctx.new_page()
        errs, cons = [], []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: cons.append((m.type, m.text)))
        return pg, errs, cons

    mob = {"viewport": {"width": 390, "height": 844}, "device_scale_factor": 2,
           "is_mobile": True, "has_touch": True, "locale": "ko-KR",
           "user_agent": "Mozilla/5.0 (Linux; Android 15; SM-S938N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"}

    # ---------- A. 첫 화면 ----------
    ctx = browser.new_context(**mob)
    ctx.add_init_script(VIB)
    page, errs, cons = new_page(ctx)
    page.goto(URL, wait_until="load")
    page.wait_for_timeout(2000)

    check("페이지 로드 JS 오류 0건", len(errs) == 0, errs[:2])
    bad = [c for c in cons if c[0] == "error"]
    check("콘솔 error 0건", len(bad) == 0, bad[:2])

    check("↻(replay) 버튼 없음", page.locator("#replay").count() == 0)
    check("재생 바 버튼 3개", page.locator(".row > button").count() == 3,
          page.locator(".row > button").count())
    labels = page.locator(".row > button").all_inner_texts()
    check("버튼 = 이전/재생/다음", all(x in " ".join(labels) for x in ["이전", "재생", "다음"]), labels)

    pb = page.locator("#petBar").bounding_box()
    check("펫 바 높이 38~44px", pb and 38 <= pb["height"] <= 44, pb["height"] if pb else None)
    check("펫 바 문구 Lv.1 인턴·XP", "Lv.1 인턴" in page.locator("#petBar").inner_text()
          and "XP" in page.locator("#petBar").inner_text(), page.locator("#petBar").inner_text())

    first = page.locator("ol.words > li").first.bounding_box()
    check("첫 화면에 목록 1번째 단어 노출", first is not None and first["y"] + first["height"] <= 844,
          (first["y"], first["height"]) if first else None)
    vis_items = page.evaluate("""
      () => Array.from(document.querySelectorAll('ol.words > li')).filter(li => li.getBoundingClientRect().bottom <= window.innerHeight + 1).length
    """)
    check("첫 화면에 목록 2개 이상 노출", vis_items >= 2, vis_items)
    lst = page.locator("#listPanel").bounding_box()
    check("목록 섹션 제목 첫 화면 노출", lst and lst["y"] < 844, lst["y"] if lst else None)

    ov = page.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
    check("가로 넘침 0 (390px)", ov["sw"] <= ov["iw"], ov)
    wide = page.evaluate("""() => {
      const w = window.innerWidth; const bad = [];
      document.querySelectorAll('body *').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && (r.right > w + 0.6 || r.left < -0.6)) bad.push((el.id || el.className || el.tagName) + ':' + Math.round(r.left) + '~' + Math.round(r.right));
      });
      return bad.slice(0, 6);
    }""")
    check("390px 밖으로 나간 요소 0개", len(wide) == 0, wide)

    xp0 = page.evaluate("() => { try { return JSON.parse(localStorage.getItem('vet_vocab_rpg_v1')).xp } catch(e) { return null } }")
    check("출석 +20 XP 적립", xp0 == 20, xp0)
    check("펫 바 XP 표기 20/100", "20/100" in page.locator("#pbXp").inner_text(), page.locator("#pbXp").inner_text())

    shot(page, os.path.join(OUT, "수의학_용어_v5_메인.png"))

    # ---------- B. 펫 카드 ----------
    page.locator("#petBar").click()
    page.wait_for_timeout(350)
    check("펫 카드 펼쳐짐", page.locator("#petCard").is_visible())
    pctxt = page.locator("#petCard").inner_text()
    check("펫 카드에 출석·단어·퀴즈·배지", all(k in pctxt for k in ["연속 출석", "오늘 들은 단어", "오늘 푼 퀴즈"]), pctxt[:90])
    check("배지 5개 표시", page.locator("#pcBadges .pc-badge").count() == 5)
    h0 = page.evaluate("() => JSON.parse(localStorage.getItem('vet_vocab_rpg_v1')).hearts")
    page.locator("#petBtn").click()
    page.wait_for_timeout(200)
    h1 = page.evaluate("() => JSON.parse(localStorage.getItem('vet_vocab_rpg_v1')).hearts")
    check("쓰다듬기 → 호감도 증가", h1 > h0, (h0, h1))
    page.locator("#snackBtn").click()
    page.wait_for_timeout(200)
    h2 = page.evaluate("() => JSON.parse(localStorage.getItem('vet_vocab_rpg_v1')).hearts")
    check("간식 → 호감도 증가", h2 > h1, (h1, h2))
    shot(page, os.path.join(OUT, "수의학_용어_v5_펫카드.png"))
    page.locator("#petBar").click()
    page.wait_for_timeout(200)

    # ---------- C. 즉시 채점 5콤보/10문제 완료 ----------
    page.locator("#tabQuiz").click()
    page.wait_for_timeout(400)
    check("퀴즈 10문제 생성", q_cards(page).count() == 10, q_cards(page).count())

    fever_at = None
    bump_at = {}
    for i in range(10):
        answer(page, i, True)
        page.wait_for_timeout(120)
        if i == 2:
            cls = page.locator("#reaction").get_attribute("class") or ""
            bump_at["3"] = "bump2" in cls
        if i == 4:
            fever_at = page.evaluate("() => document.body.classList.contains('fever')")
            cls = page.locator("#reaction").get_attribute("class") or ""
            bump_at["5"] = "bump3" in cls
            bump_at["pop"] = page.locator("#pop").evaluate("el => getComputedStyle(el).opacity")
            bump_at["flakes"] = page.locator("#fx .flake").count()
            shot(page, os.path.join(SHOTS, "v5_fever.png"))
        if i == 9:
            pass

    check("3연속 정답 → 반응 스티커 1.25배 바운스", bump_at.get("3") is True, bump_at.get("3"))
    check("5연속 정답 → FEVER 모드", fever_at is True, fever_at)
    check("5연속 → 반응 스티커 확대(3단)", bump_at.get("5") is True, bump_at.get("5"))
    check("5연속 → 중앙 스티커 팝업 표시", bump_at.get("pop") in ("1", 1) , bump_at.get("pop"))
    check("5연속 → 눈송이/별 파티클 생성", bump_at.get("flakes", 0) > 0, bump_at.get("flakes"))

    page.wait_for_timeout(1000)
    done = page.locator("#quizDone")
    check("10문제 완료 카드 자동 표시", done.is_visible(), done.get_attribute("class"))
    dtxt = done.inner_text()
    check("완료 카드 점수 10 / 10 만점", "10 / 10" in dtxt and "만점" in dtxt, dtxt.replace("\n", " | ")[:80])
    check("완료 카드 XP 표시", "XP" in dtxt, dtxt.replace("\n", " | ")[:80])
    check("다음 10문제 버튼", done.get_by_role("button", name="다음 10문제 풀기").count() == 1)
    page.wait_for_timeout(400)
    shot(page, os.path.join(OUT, "수의학_용어_v5_완료카드.png"))

    vib = page.evaluate("() => window.__vib")
    check("5콤보 진동 [50,40,80]", [50, 40, 80] in vib, vib[-8:])
    check("1콤보 진동 25ms", 25 in vib, vib[:6])
    check("완료 카드 표시 중 승급 모달은 대기", not page.locator("#lvModal").is_visible())

    xp = page.evaluate("() => JSON.parse(localStorage.getItem('vet_vocab_rpg_v1')).xp")
    check("XP 적립 합계 130 (출석20+정답50+콤보30+완주30)", xp == 130, xp)

    # 다음 세트 → 완료 카드 닫으면 승급 모달
    page.locator("#quizDone").get_by_role("button", name="다음 10문제 풀기").click()
    page.wait_for_timeout(700)
    check("다음 세트 → 완료 카드 사라짐", not page.locator("#quizDone").is_visible())
    check("다음 세트 → 새 10문제", q_cards(page).count() == 10 and page.locator(".qstate.ok").count() == 0)

    page.wait_for_timeout(700)
    modal_vis = page.locator("#lvModal").is_visible()
    check("XP 100 돌파 → 승급 배지 모달", modal_vis, page.locator("#pbXp").inner_text())
    if modal_vis:
        check("승급 모달 Lv.2 레지던트", "Lv.2 레지던트" in page.locator("#lvTitle").inner_text(),
              page.locator("#lvTitle").inner_text())
        page.wait_for_timeout(500)
        shot(page, os.path.join(OUT, "수의학_용어_v5_승급.png"))
        page.locator("#lvOk").click()
        page.wait_for_timeout(400)

    # ---------- D. 오답 3연속 + 완료카드 재도전 ----------
    for i in range(10):
        answer(page, i, False)
        page.wait_for_timeout(90)
        if i == 1:
            page.wait_for_timeout(240)
            cls = page.locator("#reaction").get_attribute("class") or ""
            check("2연속 오답 → 반응 스티커 확대", "bump2" in cls, cls)
        if i == 2:
            page.wait_for_timeout(260)
            cls = page.locator("#reaction").get_attribute("class") or ""
            qcls = q_cards(page).nth(2).get_attribute("class") or ""
            check("3연속 오답 → 반응 스티커 최대 확대 + 카드 강한 흔들림", "bump3" in cls and "shakehard" in qcls, (cls, qcls))
            check("3연속 오답 → 중앙 스티커 팝업", page.locator("#pop").evaluate("el => getComputedStyle(el).opacity") == "1")
    vib = page.evaluate("() => window.__vib")
    check("3연속 오답 진동 [120,50,140]", [120, 50, 140] in vib, vib[-6:])
    check("2연속 오답 진동 [80,40,80]", [80, 40, 80] in vib, vib[-12:])
    check("1오답 진동 60ms", 60 in vib, vib[:10])

    page.wait_for_timeout(900)
    dtxt = page.locator("#quizDone").inner_text()
    check("0/10 완료 카드", "0 / 10" in dtxt, dtxt.replace("\n", " | ")[:80])
    retry = page.locator("#quizDone").get_by_role("button", name="틀린 10개만 다시 풀기")
    check("틀린 10개만 다시 풀기 버튼", retry.count() == 1)
    if retry.count():
        retry.click()
        page.wait_for_timeout(500)
        check("오답 재도전 세트 메타 표기", "틀린 10개 다시 풀기" in page.locator("#quizMeta").inner_text(),
              page.locator("#quizMeta").inner_text())
        check("오답 재도전 10문제", q_cards(page).count() == 10)

    # ---------- E. 모아 채점 ----------
    page.locator(".grade").get_by_role("button", name="모아 채점").click()
    page.wait_for_timeout(500)
    for i in range(10):
        answer(page, i, i % 2 == 0)
        page.wait_for_timeout(70)
    page.locator("#gradeBtn").click()
    page.wait_for_timeout(700)
    dtxt = page.locator("#quizDone").inner_text()
    check("모아 채점 완료 카드", page.locator("#quizDone").is_visible() and "5 / 10" in dtxt, dtxt.replace("\n", " | ")[:70])
    check("모아 채점도 틀린 5개 재도전 버튼", page.locator("#quizDone").get_by_role("button", name="틀린 5개만 다시 풀기").count() == 1)

    # ---------- G. Web Audio 콤보/오답 단계 ----------
    actx = browser.new_context(**mob)
    actx.add_init_script("""
      (function(){
        window.__tones = [];
        var C = window.AudioContext || window.webkitAudioContext;
        if(!C) return;
        var orig = C.prototype.createOscillator;
        C.prototype.createOscillator = function(){
          var o = orig.call(this);
          var st = o.start.bind(o);
          o.start = function(t){ try{ window.__tones.push({f: Math.round(o.frequency.value), type:o.type}); }catch(e){} return st(t); };
          return o;
        };
      })();
    """)
    ap = actx.new_page()
    ap.goto(URL, wait_until="load")
    ap.wait_for_timeout(1400)
    ap.locator("#tabQuiz").click()
    ap.wait_for_timeout(400)

    def reset_tones():
        ap.evaluate("() => { window.__tones = []; }")

    def tones():
        return ap.evaluate("() => window.__tones.map(t => t.f)")

    reset_tones(); answer(ap, 0, True); ap.wait_for_timeout(220)
    t1 = tones()
    check("Web Audio 1콤보 = 2음", len(t1) == 2, t1)
    check("Web Audio 1콤보 음역 < 2000Hz", t1 and max(t1) < 2000, max(t1) if t1 else None)

    answer(ap, 1, True); ap.wait_for_timeout(200)
    reset_tones(); answer(ap, 2, True); ap.wait_for_timeout(220)
    t3 = tones()
    check("Web Audio 3콤보 = 3음+보강 4음", len(t3) == 4, t3)
    check("Web Audio 3콤보는 한 옥타브 위(>3000Hz)", t3 and max(t3) > 3000, max(t3) if t3 else None)

    answer(ap, 3, True); ap.wait_for_timeout(200)
    reset_tones(); answer(ap, 4, True); ap.wait_for_timeout(250)
    t5 = tones()
    check("Web Audio 5콤보 = 팡파레 화음 8음", len(t5) == 8, t5)
    check("Web Audio 5콤보 화음(523/659/784/1046)", all(f in t5 for f in (523, 659, 784, 1047)), t5)

    reset_tones(); answer(ap, 5, False); ap.wait_for_timeout(220)
    w1 = tones()
    check("Web Audio 1오답 = 1음", len(w1) == 1, w1)
    reset_tones(); answer(ap, 6, False); ap.wait_for_timeout(220)
    w2 = tones()
    check("Web Audio 2연속 오답 = 2음", len(w2) == 2, w2)
    reset_tones(); answer(ap, 7, False); ap.wait_for_timeout(220)
    w3 = tones()
    check("Web Audio 3연속 오답 = 경고 화음 4음", len(w3) == 4, w3)
    check("Web Audio 3연속 오답은 저역(<200Hz)", w3 and max(w3) < 200, max(w3) if w3 else None)

    # ---------- F. 기존 기능 회귀 ----------
    page.locator("#tabAll").click()
    page.wait_for_timeout(300)
    page.locator("#star").click()
    page.wait_for_timeout(200)
    check("암기장 ★ 담기", page.locator("#tabStar").inner_text().startswith("암기장 ★ (1)"), page.locator("#tabStar").inner_text())
    page.locator(".themes button[data-theme='green']").click()
    page.wait_for_timeout(300)
    check("딥그린 테마 전환", page.evaluate("() => document.documentElement.getAttribute('data-theme')") == "green")
    page.locator(".themes button[data-theme='cream']").click()
    page.wait_for_timeout(200)
    check("깜박임/푸터 유지", "© 온마루 동물병원 원장 이용민, DVM" in page.locator("footer").inner_text())
    ov = page.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
    check("딥그린 후 가로 넘침 0", ov["sw"] <= ov["iw"], ov)

    # 데스크톱
    dctx = browser.new_context(viewport={"width": 1200, "height": 900}, locale="ko-KR")
    dp = dctx.new_page()
    derr = []
    dp.on("pageerror", lambda e: derr.append(str(e)))
    dp.goto(URL, wait_until="load")
    dp.wait_for_timeout(1600)
    check("데스크톱 로드 오류 0", len(derr) == 0, derr[:2])
    shot(dp, os.path.join(SHOTS, "v5_desktop.png"))

    browser.close()

srv.shutdown()

print("\n===== RESULT =====")
print(f"{sum(1 for _, ok, _ in results if ok)} / {len(results)} PASS")
fails = [r for r in results if not r[1]]
if fails:
    print("FAILED:", fails)
    sys.exit(1)
