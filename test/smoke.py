"""핵심 흐름 검사. 코드를 고친 뒤 실행: python tests/smoke.py
처음 한 번: pip install playwright && playwright install chromium"""
import asyncio, collections, pathlib, re, sys
from playwright.async_api import async_playwright

URL = (pathlib.Path(__file__).resolve().parent.parent / 'index.html').as_uri()
CLEAR = "document.querySelectorAll('.nt-back,.lp-back,.rp,.cc-pop').forEach(x=>x.remove())"
PLAY = """()=>{document.querySelectorAll('.nt-back,.lp-back').forEach(x=>x.remove());
 const press=()=>{const b=$('menu').querySelectorAll('button');b[b.length-1]?.click()};
 press();let n=0;while(live&&n++<80000){if(paused){if($('menu').hidden)break;press()}step(W.dt);if(n%200==0)draw()}return !live}"""
SEASON = """()=>{let n=0;while(!C.stove&&n++<40){while(C.pending.length)choose(0);C.prep=false;if(C.cupTie)playCup(C.cupTie);else playRound()}return !!C.stove}"""
failed = []

def check(name, ok):
    print(('통과  ' if ok else '실패  ') + name)
    if not ok: failed.append(name)

def static_checks():
    js = pathlib.Path(__file__).resolve().parent.parent / 'js'
    bad = [f.name for f in js.glob('*.js') if f.name != 'screen.js'
           and re.search(r'(?<![\w.])render\s*=(?!=)|=\s*render\s*;|function render\b', f.read_text(encoding='utf-8'))]
    names = collections.Counter(n for f in js.glob('*.js') for n in re.findall(r'^function\s+([\w$]+)', f.read_text(encoding='utf-8'), re.M))
    dup = [n for n, c in names.items() if c > 1 and n != 'drawPlayer']  # drawPlayer는 rig.js가 일부러 바꿈
    check(f'같은 이름의 함수가 없음 {dup or ""}', not dup)
    for name, owner in [('managerWeek', 'week.js'), ('endSeason', 'season-end.js'), ('playRound', 'round.js')]:
        over = [f.name for f in js.glob('*.js') if f.name != owner
                and re.search(rf'(?<![\w.]){name}\s*=(?!=)|=\s*{name}\s*;|function {name}\b', f.read_text(encoding='utf-8'))]
        check(f'{name}는 {owner}에만 있음 {over or ""}', not over)
    order = (js / 'layers.js').read_text(encoding='utf-8')
    saved = []
    for n in re.findall(r"^ '([\w.]+)':\[", order, re.M):
        for f in js.glob('*.js'):
            t = f.read_text(encoding='utf-8')
            if re.search(rf'(?<![\w.]){re.escape(n)}\s*=(?!=)', t) and re.search(rf'(?:const|let)\s+[\w$]+\s*=\s*{re.escape(n)}\s*[;,]', t) and f"layer('{n}','{f.stem}'" not in t:
                saved.append(f'{f.name}:{n}')
    check(f'layer() 없이 덮어쓰는 곳이 없음 {saved or ""}', not saved)
    check(f'render는 screen.js에만 있음 {bad or ""}', not bad)

async def main():
    static_checks()
    async with async_playwright() as p:
        br = await p.chromium.launch()
        for mode in ['감독 모드', '커리어 모드']:
            pg = await br.new_page(viewport={'width': 844, 'height': 390})
            errors = []
            pg.on('pageerror', lambda e: errors.append(str(e)))
            await pg.goto(URL); await pg.wait_for_timeout(1200)
            await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(1200)
            await pg.get_by_text(mode).click(); await pg.wait_for_timeout(300)
            await pg.get_by_text('감독 시작' if mode == '감독 모드' else '바로 시작').click(); await pg.wait_for_timeout(600)
            check(f'{mode}: 새 게임 시작', await pg.evaluate('!!C && C.round===0'))
            if mode == '감독 모드':
                await pg.evaluate(CLEAR + ";C.prep=false;while(C.pending.length)choose(0);render();watchMatch()")
            else:
                await pg.evaluate(CLEAR + ";playCareerMatch();root.hidden=true")
            await pg.wait_for_timeout(500)
            check(f'{mode}: 경기 끝까지 진행', await pg.evaluate(PLAY))
            check(f'{mode}: 저장과 불러오기', await pg.evaluate(
                "()=>{const ok=save(),r=C.round,s=localStorage.getItem(C.mode==='manager'?SAVE_KEY+'-manager':SAVE_KEY);return ok&&load(s)&&C.round===r}"))
            check(f'{mode}: 새 버전 저장은 거부', await pg.evaluate("()=>load(JSON.stringify({v:999}))===false"))
            if mode == '감독 모드':
                check(f'{mode}: 시즌 종료 후 스토브리그', await pg.evaluate(SEASON))
            tabs_js = "mtab='{0}';render()" if mode == '감독 모드' else "tab='{0}';render()"
            for name in (['mhome', 'cal', 'msquad', 'market', 'club', 'mgrow', 'players', 'shop'] if mode == '감독 모드' else ['home', 'me', 'squad', 'gear', 'opt']):
                await pg.evaluate(CLEAR + ";C.stove=null;" + tabs_js.format(name))
            if mode == '감독 모드':
                check(f'{mode}: 장비 뽑기', await pg.evaluate("()=>{C.clubs[C.my].money=1e7;for(let i=0;i<5;i++){pulls(1);pulls(10)}return C.inv.every(x=>EQ.grade[x.g])}"))
            check(f'{mode}: layers.js의 단계가 모두 등록됨', await pg.evaluate('Object.keys(LAYERS).every(k=>layered[k]===LAYERS[k].length)'))
            if mode == '감독 모드':
                check(f'{mode}: 하루 훈련 5일 뒤 주간 완료', await pg.evaluate("()=>{delete C.week;C.stove=null;C.prep=true;for(let i=0;i<5;i++){const q=dtAutoPick();dtDay(q.pid,'슛 연습')}dtFinish();return !C.prep&&!C.week}"))
            check(f'{mode}: 스크립트 오류 없음', not errors)
            if errors: print('      ', errors[:3])
            await pg.close()
        await br.close()
    print('\n모두 통과' if not failed else f'\n실패 {len(failed)}건')
    sys.exit(1 if failed else 0)

asyncio.run(main())
