import argparse
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

sys.stdout.reconfigure(encoding='utf-8')
parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, required=True)
parser.add_argument('--lines', default='59,161,169,78,143,263,242')
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
results = []

with sync_playwright() as api:
    browser = api.chromium.launch(headless=True, channel='chromium', args=['--enable-webgl', '--ignore-gpu-blocklist'])
    for line in map(int, args.lines.split(',')):
        page = browser.new_page(viewport={'width': 1600, 'height': 1000}, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        result = {'line': line}
        try:
            page.goto(f'http://127.0.0.1:5188/?node={line}', wait_until='domcontentloaded')
            page.wait_for_function('document.querySelector("main iframe")?.contentWindow?.__lib?.LIB.open && !document.querySelector("main iframe").contentDocument.querySelector(".lib-veil")', timeout=120000)
            frame = page.locator('main iframe').element_handle().content_frame()
            frame.evaluate('__lib.pausePlayback(); __lib.S.tour.auto = false')
            if line in (78, 143, 263):
                result['gateway_counts'] = []
                for count in (3, 1):
                    page.locator('[data-ui="scale"]').filter(has_text='控制柜').locator('input').fill(str(count))
                    frame.wait_for_function('(count) => __lib.LIB.qty.cabinets === count', arg=count)
                    gateway = page.locator('[data-ui="item"][data-equipment="FQ11"]')
                    expect(gateway.locator('input')).to_have_count(1)
                    expect(gateway.locator('input')).to_have_value(str(count))
                    bom = frame.evaluate('__lib.LIB.plan.bom(__lib.LIB.qty, __lib.LIB.way)')
                    assert next(entry[1] for entry in bom if entry[0] == 'FQ11') == count
                    result['gateway_counts'].append(count)
            if line == 59:
                page.locator('[data-ui="scale"]').filter(has_text='控制柜').locator('input').fill('3')
                frame.wait_for_function('__lib.LIB.qty.cabinets === 3')
                frame.evaluate('__lib.setStage(3)')
                frame.wait_for_function('!__lib.LIB.presentationMoving')
                result['bom'] = frame.evaluate('__lib.LIB.plan.bom(__lib.LIB.qty, __lib.LIB.way)')
                for name in ('FQ31-TX', '电表', '空开与回路保护', '24V 控制电源'):
                    assert next(entry[1] for entry in result['bom'] if entry[0] == name) == 3, name
                frame.evaluate('__lib.setStage(5)')
                frame.wait_for_function('!__lib.LIB.presentationMoving')
                expect(frame.locator('.lib-benefit-signals')).to_contain_text('FQ31-TX')
                frame.locator('[data-lib-fxplay]').click()
                frame.locator('[data-lib-fwd]').click()
                frame.wait_for_function('__lib.LIB.fxHold && __lib.LIB.fxT > 4')
                assert not frame.evaluate('__lib.S.tour.auto'), 'manual explanation must not restart the camera tour'
                result['waiting'] = frame.evaluate('''async () => {
                    const {cloudFrame} = await import('/data/cloud-scenarios.js');
                    const pointers = [];
                    for(const branch of __scene.world.children.filter(object=>object.name.startsWith('scaled-distribution-branch-') && object.visible))
                        branch.traverseVisible(object=>{if(/pointer/.test(object.name))pointers.push(object.rotation.y)});
                    return {cloud: cloudFrame(59,__lib.LIB.fxT,__lib.LIB.plan.fx.dur,__lib.LIB.qty), pointers};
                }''')
                assert result['waiting']['cloud']['action'] == 0
                assert result['waiting']['pointers'] and all(abs(value) < .0001 for value in result['waiting']['pointers'])
                frame.locator('[data-lib-fwd]').click()
                frame.wait_for_function('__lib.LIB.fxHold && __lib.LIB.fxT > 4.9')
                result['executed'] = frame.evaluate('''async () => {
                    const {cloudFrame} = await import('/data/cloud-scenarios.js');
                    return cloudFrame(59,__lib.LIB.fxT,__lib.LIB.plan.fx.dur,__lib.LIB.qty);
                }''')
                assert result['executed']['action'] > .99
            elif line in (161, 169):
                frame.evaluate('__lib.setStage(5)')
                frame.wait_for_function('!__lib.LIB.presentationMoving')
                expect(frame.locator('.cloud-thermal')).to_be_visible()
                frame.locator('[data-lib-fxplay]').click()
                for step in range(3):
                    frame.locator('[data-lib-fwd]').click()
                frame.wait_for_function('__lib.LIB.fxHold && __lib.LIB.fxT > 5.9')
                result['reduced'] = frame.evaluate('({cloud:__retrofit.state.cloud, tags:[...document.querySelectorAll(".tag")].filter(element=>element.getClientRects().length).map(element=>element.innerText)})')
                assert result['reduced']['cloud']['action'] == 1
                assert result['reduced']['cloud']['towerControl']['permitted']
                expect(frame.locator('.cloud-thermal [data-thermal="approach"]')).to_have_text('4.0 K')
                if line == 169:
                    assert any('40 Hz' in tag for tag in result['reduced']['tags']), result['reduced']['tags']
                else:
                    assert any('待机' in tag for tag in result['reduced']['tags'])
                page.screenshot(path=str(args.output / f'{line}-permitted.png'))
                for step in range(3):
                    frame.locator('[data-lib-fwd]').click()
                frame.wait_for_function('__lib.LIB.fxHold && __lib.LIB.fxT > 11.9')
                result['restored'] = frame.evaluate('({cloud:__retrofit.state.cloud, tags:[...document.querySelectorAll(".tag")].filter(element=>element.getClientRects().length).map(element=>element.innerText)})')
                assert result['restored']['cloud']['action'] == 0
                assert not result['restored']['cloud']['towerControl']['permitted']
                if line == 169:
                    assert any('50 Hz' in tag for tag in result['restored']['tags'])
                expect(frame.locator('.cloud-thermal-decision')).to_contain_text('恢复散热')
                page.screenshot(path=str(args.output / f'{line}-restored.png'))
            elif line in (78, 143, 263):
                frame.evaluate('__lib.setStage(5)')
                frame.wait_for_function('!__lib.LIB.presentationMoving')
                expect(frame.locator('.lib-benefit-signals')).to_contain_text('云平台 → FQ11 → FQ22 / FQ23')
            else:
                assert '接入原BA系统联网型温控器' not in page.locator('main').inner_text()
                expect(page.locator('[data-ui="item"][data-equipment="F16G"]')).to_have_count(1)
                expect(page.locator('[data-ui="item"][data-equipment="FQ11"]')).to_have_count(0)
            assert not errors, errors
            result['passed'] = True
            print(f'PASS {line}', flush=True)
        except Exception as error:
            result.update(passed=False, error=str(error), page_errors=errors)
            page.screenshot(path=str(args.output / f'failure-{line}.png'))
            print(f'FAIL {line}: {error}', flush=True)
        finally:
            results.append(result)
            page.close()
    browser.close()
(args.output / 'results.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
sys.exit(1 if any(not result['passed'] for result in results) else 0)
