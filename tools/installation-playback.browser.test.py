import argparse
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

sys.stdout.reconfigure(encoding='utf-8')
parser = argparse.ArgumentParser()
parser.add_argument('--url', default='http://127.0.0.1:5188')
parser.add_argument('--lines', default='155,161,169,143,263,191,195,201,206,214,221,228,237,242,185,47,59,78')
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
results = []

with sync_playwright() as api:
    browser = api.chromium.launch(headless=True, channel='chromium', args=['--enable-webgl', '--ignore-gpu-blocklist'])
    for line in map(int, args.lines.split(',')):
        page = browser.new_page(viewport={'width': 1600, 'height': 1000})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('console', lambda message: errors.append(message.text) if '每帧更新出错' in message.text else None)
        try:
            page.goto(f'{args.url}/?node={line}', wait_until='domcontentloaded')
            page.wait_for_function('document.querySelector("main iframe")?.contentWindow?.__lib?.LIB.open && !document.querySelector("main iframe").contentDocument.querySelector(".lib-veil")', timeout=120000)
            frame = page.locator('main iframe').element_handle().content_frame()
            frame.locator('[data-lib-stage="2"]').click()
            frame.wait_for_function('!__lib.LIB.presentationMoving && !__lib.S.playback.focusing', timeout=15000)
            page.clock.install()
            page.clock.fast_forward(20000)
            assert frame.evaluate('__lib.S.stage === 2'), '预设不能自行开始安装'
            expect(frame.locator('[data-lib-playback]')).to_have_count(0)
            expect(frame.locator('.lib-transition-phase')).to_have_text('确认现场 · 点击下一步开始安装')
            expect(frame.locator('.lib-transition-meter i')).to_have_attribute('style', 'transform: scaleX(1);')

            frame.locator('[data-lib-fwd]').click()
            frame.wait_for_function('__lib.S.stage === 4 && __lib.S.step === 0 && !__lib.LIB.presentationMoving', timeout=15000)
            frame.wait_for_function('__lib.LIB.installElapsed > 0')
            page.clock.fast_forward(20000)
            assert frame.evaluate('__lib.S.stage === 4 && __lib.S.step === 0 && __lib.S.playback.complete'), '首个动作结束后必须停留'
            expect(frame.locator('.lib-transition-phase')).to_have_text('本步完成 · 点击下一步继续')
            expect(frame.locator('[data-lib-playback]')).to_have_text('重放本步')
            page.clock.fast_forward(60000)
            assert frame.evaluate('__lib.S.stage === 4 && __lib.S.step === 0'), '等待不会触发跳转'

            frame.locator('[data-lib-fwd]').click()
            frame.wait_for_function('__lib.S.step === 1 && !__lib.LIB.presentationMoving', timeout=15000)
            frame.wait_for_function('__lib.LIB.installElapsed > 0')
            frame.locator('[data-lib-playback]').click()
            held = frame.evaluate('__lib.LIB.installElapsed')
            page.clock.fast_forward(15000)
            assert frame.evaluate('__lib.LIB.installElapsed') == held, '暂停必须停住当前动作'
            expect(frame.locator('[data-lib-playback]')).to_have_text('继续本步')
            frame.locator('[data-lib-playback]').click()
            page.clock.fast_forward(20000)
            assert frame.evaluate('__lib.S.step === 1 && __lib.S.playback.complete'), '继续只完成当前动作'
            frame.locator('[data-lib-playback]').click()
            assert frame.evaluate('__lib.S.step === 1 && !__lib.S.playback.complete'), '重放本步不能返回第一步'
            page.clock.fast_forward(20000)
            frame.locator('[data-lib-back]').click()
            assert frame.evaluate('__lib.S.stage === 4 && __lib.S.step === 0'), '上一步必须只退一步'

            ways = frame.locator('[data-lib-way]')
            if ways.count() > 1:
                ways.nth(1).click()
                frame.wait_for_function('!__lib.LIB.presentationMoving', timeout=15000)
                page.clock.fast_forward(20000)
                assert frame.evaluate('__lib.S.stage === 4 && __lib.S.step === 0'), '更换装法后仍须手动推进'

            frame.evaluate('__lib.setStep(__lib.LIB.plan.steps.length - 1)')
            frame.wait_for_function('!__lib.LIB.presentationMoving', timeout=15000)
            page.clock.fast_forward(20000)
            assert frame.evaluate('__lib.S.stage === 4 && __lib.S.step === __lib.LIB.plan.steps.length - 1 && __lib.S.playback.complete'), '最后一步不能自动退出安装'
            frame.locator('[data-lib-fwd]').click()
            frame.wait_for_function('__lib.S.stage === 6')
            expect(page.locator('[data-ui="scale"]').first).to_be_visible()
            frame.locator('[data-lib-stage="5"]').click()
            expect(frame.locator('.lib-banner.on')).to_be_visible()
            assert frame.evaluate('__lib.LIB.fxDone'), '效益结果仍按原流程显示'
            frame.locator('[data-lib-stage="2"]').click()
            frame.wait_for_function('!__lib.LIB.presentationMoving', timeout=15000)
            page.clock.fast_forward(20000)
            assert frame.evaluate('__lib.S.stage === 2'), '重新进入也不能恢复自动跳转'
            assert not errors, errors
            if line in [155, 263, 214, 59, 78]:
                page.screenshot(path=str(args.output / f'manual-{line}.png'))
            results.append({'line': line, 'passed': True})
            print(f'PASS {line}: manual preset, next/back, pause/resume, replay, installation method, final hold, quantity, benefits', flush=True)
        except Exception as error:
            results.append({'line': line, 'passed': False, 'error': str(error), 'pageErrors': errors})
            print(f'FAIL {line}: {error}', flush=True)
            page.screenshot(path=str(args.output / f'failure-{line}.png'))
        finally:
            page.close()
    browser.close()

(args.output / 'manual-results.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
sys.exit(1 if any(not result['passed'] for result in results) else 0)
