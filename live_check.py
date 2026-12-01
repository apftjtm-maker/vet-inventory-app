import os, statistics, sys
from playwright.sync_api import sync_playwright

URL = "https://apftjtm-maker.github.io/vet-inventory-app/vocab-sample/"
OUT = "/workspace/downloads"; SHOTS="/workspace/work/vet-inventory-app/shots"
res=[]
def check(name, cond, extra=""):
    res.append((name,bool(cond),extra))
    print(("PASS " if cond else "FAIL ")+name+((" · "+str(extra)) if extra!="" else ""))

def ans(page, qi):
    ids=page.evaluate("(qi)=>{const q=VetDeck.state.quiz.items[qi];return [q.pIdx,q.mIdx];}",qi)
    page.evaluate("""([qi,p,m])=>{const q=document.querySelectorAll('#quizList .q')[qi];
      q.querySelectorAll('.optgroup')[0].querySelectorAll('.opt')[p].click();
      q.querySelectorAll('.optgroup')[1].querySelectorAll('.opt')[m].click();}""",[qi,ids[0],ids[1]])
    page.wait_for_timeout(200)

with sync_playwright() as p:
    br=p.chromium.launch()

    # --- 로딩 성능 (3회) ---
    times=[]
    for i in range(3):
        ctx=br.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
        ctx.add_init_script("localStorage.setItem('vetdeck_unlocked_v1','1')")
        page=ctx.new_page()
        page.goto(URL, wait_until="commit")
        page.wait_for_function("document.getElementById('list') && document.getElementById('list').children.length===80", timeout=20000)
        times.append(round(page.evaluate("performance.now()")))
        ctx.close()
    check("라이브 첫 렌더 0.2초대", statistics.median(times) < 300, f"{times} median {statistics.median(times)}ms")

    # --- 본 검증 + 스크린샷 ---
    ctx=br.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True)
    page=ctx.new_page()
    errs=[]; page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(500)
    page.screenshot(path=f"{SHOTS}/live_lock.png")
    for d in "7749": page.click(f'#keypad button[data-k="{d}"]')
    page.wait_for_function("window.VetDeck && VetDeck.words().length>0", timeout=15000)
    page.wait_for_timeout(600)

    # 서비스워커 활성 대기
    page.evaluate("navigator.serviceWorker.ready.then(()=>1)")
    page.wait_for_timeout(1200)
    check("SW 활성", page.evaluate("navigator.serviceWorker.controller ? true : navigator.serviceWorker.getRegistrations().then(r=>r.length>0)"))

    page.evaluate("""()=>{const r=VetDeck.rpg; r.xp=420; r.hearts=64; r.today.words=7; r.today.quiz=18; r.today.sets=1; r.today.grad=2;
      r.intim=1; r.snacks=1; r.best=6; r.col={hmph:1,treat:1,judge:1,fever:1};}""")
    page.evaluate("()=>{const w=VetDeck.words(); VetDeck.state.cur=w.findIndex(x=>x.en==='anastomosis');}")
    page.evaluate("()=>{const q=document.getElementById('q'); q.value=''; q.dispatchEvent(new Event('input'));}")
    page.wait_for_timeout(600)
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(400)
    page.screenshot(path=f"{OUT}/vetdeck_v6_메인.png")

    page.evaluate("document.getElementById('colBtn').click()")
    page.wait_for_timeout(900)
    page.screenshot(path=f"{SHOTS}/live_colmodal.png")
    page.evaluate("document.getElementById('colClose').click(); document.getElementById('petBar').click();")
    page.wait_for_timeout(300)

    page.evaluate("document.getElementById('tabQuiz').click()")
    page.wait_for_timeout(600)
    for i in range(3): ans(page,i)
    page.wait_for_timeout(2600)   # 팝업 사라질 때까지
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(500)
    page.screenshot(path=f"{OUT}/vetdeck_v6_퀴즈피버.png")
    for i in (3,4,5): ans(page,i)
    page.wait_for_timeout(2800)
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(400)
    page.screenshot(path=f"{SHOTS}/live_superfever.png")

    page.evaluate("document.getElementById('tabAll').click()")
    page.wait_for_timeout(400)
    page.evaluate("document.getElementById('petBar').click()")
    page.wait_for_timeout(500)
    page.evaluate("window.scrollTo(0,0)")
    page.screenshot(path=f"{OUT}/vetdeck_v6_펫도감.png")
    check("콘솔 에러 없음", len(errs)==0, errs[:3])

    # --- 오프라인 ---
    page.wait_for_timeout(1500)
    ctx.set_offline(True)
    page.reload(wait_until="domcontentloaded")
    page.wait_for_timeout(1800)
    offline_ok = page.evaluate("document.getElementById('list') ? document.getElementById('list').children.length : 0")
    check("오프라인 재실행(캐시)", offline_ok >= 80, offline_ok)
    page.screenshot(path=f"{SHOTS}/live_offline.png")
    ctx.set_offline(False)
    br.close()

bad=[r for r in res if not r[1]]
print(f"\n== {len(res)-len(bad)}/{len(res)} PASS ==")
for r in bad: print("  FAIL:", r[0], r[2])
sys.exit(0 if not bad else 1)
