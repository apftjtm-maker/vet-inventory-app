import functools, http.server, socketserver, threading
from playwright.sync_api import sync_playwright
ROOT="/workspace/work/vet-inventory-app"; PORT=8957
OUT="/workspace/downloads"; SHOTS="/workspace/work/vet-inventory-app/shots"
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def end_headers(self):
        self.send_header("Cache-Control","no-store"); super().end_headers()
socketserver.TCPServer.allow_reuse_address=True
srv=socketserver.TCPServer(("127.0.0.1",PORT), functools.partial(H,directory=ROOT))
threading.Thread(target=srv.serve_forever,daemon=True).start()

def ans(page, qi):
    ids=page.evaluate("(qi)=>{const q=VetDeck.state.quiz.items[qi];return [q.pIdx,q.mIdx];}",qi)
    page.evaluate("""([qi,p,m])=>{const q=document.querySelectorAll('#quizList .q')[qi];
      q.querySelectorAll('.optgroup')[0].querySelectorAll('.opt')[p].click();
      q.querySelectorAll('.optgroup')[1].querySelectorAll('.opt')[m].click();}""",[qi,ids[0],ids[1]])
    page.wait_for_timeout(220)

with sync_playwright() as p:
    br=p.chromium.launch(); ctx=br.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True)
    page=ctx.new_page()
    page.goto(f"http://127.0.0.1:{PORT}/vocab-sample/", wait_until="networkidle")
    page.wait_for_timeout(500)
    page.screenshot(path=f"{SHOTS}/v6_lock.png")
    for d in "7749": page.click(f'#keypad button[data-k="{d}"]')
    page.wait_for_function("window.VetDeck&&VetDeck.words().length>0")
    page.wait_for_timeout(500)
    # 진행 상태를 그럴듯하게
    page.evaluate("""()=>{const r=VetDeck.rpg; r.xp=420; r.hearts=64; r.sets=0; r.today.words=7; r.today.quiz=18; r.today.sets=1; r.today.grad=2;
      r.intim=1; r.snacks=1; r.best=6; r.col={hmph:1,treat:1,judge:1,fever:1};}""")
    page.evaluate("()=>{const w=VetDeck.words(); VetDeck.state.cur=w.findIndex(x=>x.en==='anastomosis');}")
    page.evaluate("()=>{document.getElementById('tabAll').click();document.getElementById('petBar').click();}")
    page.wait_for_timeout(500)
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(300)
    page.screenshot(path=f"{OUT}/vetdeck_v6_메인.png")
    page.locator("#petCard").screenshot(path=f"{SHOTS}/v6_petcard.png")
    page.evaluate("document.getElementById('colBtn').click()")
    page.wait_for_timeout(700)
    page.screenshot(path=f"{SHOTS}/v6_colmodal.png")
    page.evaluate("document.getElementById('colClose').click(); document.getElementById('petBar').click();")
    page.wait_for_timeout(300)
    # 퀴즈 피버
    page.evaluate("document.getElementById('tabQuiz').click()")
    page.wait_for_timeout(500)
    for i in range(3): ans(page,i)
    page.wait_for_timeout(600)
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(400)
    page.screenshot(path=f"{OUT}/vetdeck_v6_퀴즈피버.png")
    # SUPER FEVER
    for i in (3,4,5): ans(page,i)
    page.wait_for_timeout(700)
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(300)
    page.screenshot(path=f"{SHOTS}/v6_superfever.png")
    # 펫·도감 화면
    page.evaluate("document.getElementById('tabAll').click();")
    page.wait_for_timeout(300)
    page.evaluate("document.getElementById('petBar').click();")
    page.wait_for_timeout(400)
    page.evaluate("window.scrollTo(0,0)")
    page.screenshot(path=f"{OUT}/vetdeck_v6_펫도감.png")
    # 딥그린 테마
    page.evaluate("document.querySelector('.themes button[data-theme=\"green\"]').click()")
    page.wait_for_timeout(500)
    page.evaluate("window.scrollTo(0,0)")
    page.screenshot(path=f"{SHOTS}/v6_green.png")
    br.close()
print("ok")
