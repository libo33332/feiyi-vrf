import argparse
import json
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

sys.stdout.reconfigure(encoding='utf-8')
parser = argparse.ArgumentParser()
parser.add_argument('--url', default='http://127.0.0.1:5188')
parser.add_argument('--output', type=Path, required=True)
parser.add_argument('--all-scenes', action='store_true')
parser.add_argument('--lines')
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
expected_metrics = {
    47: {'values': ['5%', '100%', '5%'], 'basis': '冷热站能耗', 'system': '冷热站能耗'},
    59: {'values': ['5%', '100%', '5%'], 'basis': '冷热站能耗', 'system': '冷热站能耗'},
    201: {'values': ['5%', '100%', '5%'], 'basis': '主机+组空能耗', 'system': '主机+组空能耗'},
    206: {'values': ['10%', '100%', '10%'], 'basis': '冷热站能耗', 'system': '冷热站能耗'},
    214: {'values': ['10%', '20%', '2%'], 'basis': '组空能耗', 'system': '方案系统能耗'},
    221: {'values': ['30%', '30%', '9%'], 'basis': '组空能耗', 'system': '方案系统能耗'},
}
lines = [47, 59, 78, 143, 155, 161, 169, 185, 191, 195, 201, 206, 214, 221, 228, 237, 242, 263] if args.all_scenes else list(expected_metrics)
if args.lines:
    lines = list(map(int, args.lines.split(',')))
results = []

with sync_playwright() as api:
    browser = api.chromium.launch(headless=True, channel='chromium', args=['--enable-webgl', '--ignore-gpu-blocklist'])
    for line in lines:
        page = browser.new_page(viewport={'width': 1600, 'height': 1000}, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        result = {'line': line}
        try:
            page.goto(f'{args.url}/?node={line}', wait_until='domcontentloaded')
            page.wait_for_function('document.querySelector("main iframe")?.contentWindow?.__lib?.LIB.open && !document.querySelector("main iframe").contentDocument.querySelector(".lib-veil")', timeout=120000)
            frame = page.locator('main iframe').element_handle().content_frame()
            result['stages'] = []
            for stage in [1, 3, 2, 4, 6, 5]:
                frame.evaluate('(stage) => __lib.setStage(stage)', stage)
                frame.wait_for_function('(stage) => __lib.S.stage === stage && !__lib.LIB.presentationMoving', arg=stage)
                result['stages'].append(stage)
                if line in [47, 214] and stage == 3:
                    page.screenshot(path=str(args.output / f'equipment-{line}.png'))
                if line == 214 and stage == 1:
                    assert frame.evaluate('''() => {
                        const scene = __retrofit.model.scenes.get(5);
                        const drive = scene.mounts.find(mount => mount.key === 'vfd');
                        return drive.object.visible && drive.object.parent === scene.cabinets.original.inside;
                    }'''), '新版 214 原状应保留已有变频器'
                if line == 47 and stage == 3:
                    assert frame.evaluate('''() => {
                        const panels = [];
                        __scene.world.traverseVisible(object => { if (object.name === 'F16G-panel') panels.push(object); });
                        return panels.length > 0;
                    }'''), '47 可见模型应使用 F16G 实体'
                    expect(page.locator('[data-ui="item"][data-equipment="F16G"]')).to_have_count(1)
                    expect(page.locator('[data-ui="item"][data-equipment="F18G"]')).to_have_count(0)
            banner = frame.locator('.lib-banner.on')
            expect(banner).to_be_visible()
            result['banner'] = banner.inner_text()
            if line in expected_metrics:
                expected = expected_metrics[line]
                values = banner.locator('.lib-eqn b').all_text_contents()
                result['values'] = values
                assert values == expected['values'], f'收益公式仍是旧版: {values}, 新版应为 {expected["values"]}'
                expect(banner.locator('.lib-eqn')).to_contain_text(expected['basis'])
                expect(banner.locator('.lib-eqn .hl')).to_contain_text(expected['system'])
                expect(banner.locator('.lib-nest')).to_have_attribute('aria-label', re.compile(expected['basis'].replace('+', r'\+')))
                assert '空调用电省' not in result['banner'], '新版范围不能被替换成全部空调用电'
                assert '非实测' in result['banner'], '方案预估必须保留计量边界'
                footer = page.locator('[data-ui="benefits"]').first
                expect(footer).to_contain_text(expected['values'][0])
                expect(footer).to_contain_text(expected['basis'])
                expect(footer).to_contain_text(expected['values'][2])
                result['sidebar'] = footer.inner_text()
                catalog_plans = frame.evaluate('''async () => {
                    const { PLANS } = await import('/exhibits/new-build/plan-index.js');
                    return PLANS.filter(plan => [6, 8, 31, 32, 33, 34].includes(plan.seq)).map(plan => [plan.seq, plan.a, plan.b, plan.c]);
                }''')
                assert catalog_plans == [[6, 5, 100, 5], [8, 5, 100, 5], [31, 5, 100, 5], [32, 10, 100, 10], [33, 10, 20, 2], [34, 30, 30, 9]], f'场景目录数据未同步: {catalog_plans}'
                page.screenshot(path=str(args.output / f'benefits-{line}.png'))
            if line == 214:
                expect(page.locator('[data-ui="item"][data-equipment="变频器"]')).to_have_count(0)
                fan_scale = page.locator('[data-ui="scale"]').filter(has_text=re.compile(r'^风机（')).locator('input')
                for way in [0, 1]:
                    frame.evaluate('(way) => __lib.setWay(way)', way)
                    frame.evaluate('__lib.setStage(4)')
                    frame.wait_for_function('!__lib.LIB.presentationMoving')
                    assert frame.evaluate('''() => {
                        const scene = __retrofit.model.scenes.get(5);
                        const drive = scene.mounts.find(mount => mount.key === 'vfd');
                        return drive.object.visible && drive.object.parent === scene.cabinets.original.inside && drive.object.position.distanceTo(drive.home) < .001;
                    }'''), '已有变频器在两种装法中均应留在原柜，不重新安装或迁移'
                    for count in [1, 8, 1]:
                        fan_scale.fill(str(count))
                        frame.wait_for_function('count => __lib.LIB.qty.fans === count', arg=count)
                        frame.wait_for_function('''count => {
                            const scene = __retrofit.model.scenes.get(5);
                            let original = 0, adjacent = 0;
                            scene.cabinets.original.inside.traverseVisible(object => { if (object.name === 'existing-VFD') original++; });
                            scene.cabinets.adjacent.inside.traverseVisible(object => { if (object.name === 'existing-VFD') adjacent++; });
                            return original === count && adjacent === 0;
                        }''', arg=count)
                    frame.evaluate('__lib.setStage(3)')
                    frame.wait_for_function('!__lib.LIB.presentationMoving')
                    assert frame.evaluate('''() => {
                        const { model } = __retrofit;
                        const bounds = model.views.cabinet().box;
                        return bounds.max.x - bounds.min.x < 3;
                    }'''), '数量减回一台后，隐藏副本不能继续扩大柜体取景'
                    if way == 1:
                        frame.wait_for_function('''() => {
                            const { model, X } = __retrofit;
                            const scene = model.scenes.get(5);
                            const drive = scene.mounts.find(mount => mount.key === 'vfd').object;
                            const position = drive.getWorldPosition(drive.position.clone()).project(X.camera);
                            return Math.abs(position.x) < .9 && position.y > -.5 && position.y < .9;
                        }''', timeout=5000)
                        assert frame.evaluate('''async () => {
                            const { THREE } = await import('/exhibits/terminal/library-geometry.js');
                            const { model, X } = __retrofit;
                            const scene = model.scenes.get(5);
                            const drive = scene.mounts.find(mount => mount.key === 'vfd').object;
                            const target = new THREE.Box3().setFromObject(drive).getCenter(new THREE.Vector3());
                            const direction = target.clone().sub(X.camera.position);
                            const ray = new THREE.Raycaster(X.camera.position, direction.clone().normalize(), 0, direction.length());
                            ray.camera = X.camera;
                            return ray.intersectObject(scene.cabinets.adjacent.g, true).every(hit => {
                                for (let parent = hit.object; parent; parent = parent.parent) if (!parent.visible) return true;
                                const material = Array.isArray(hit.object.material) ? hit.object.material[hit.face.materialIndex] : hit.object.material;
                                return material.transparent && material.opacity <= .2;
                            });
                        }'''), '旁设控制箱不能遮挡原柜中保留的变频器'
                    page.screenshot(path=str(args.output / f'existing-drive-way-{way}.png'))
            if line == 221:
                frame.evaluate('__lib.setStage(2)')
                expect(frame.locator('.lib-say')).to_contain_text(re.compile(r'45\s*kW'))
                expect(frame.locator('.lib-say')).to_contain_text('6000')
            if line == 201:
                expect(page.locator('[data-ui="item"][data-equipment="FQ23S"]')).to_have_count(1)
                ahu_scale = page.locator('[data-ui="scale"]').filter(has_text=re.compile(r'^组空（')).locator('input')
                for count in [3, 1]:
                    ahu_scale.fill(str(count))
                    expect(page.locator('[data-ui="item"][data-equipment="FQ23S"] input')).to_have_value(str(count))
                    frame.wait_for_function('count => __lib.LIB.qty.ahus === count', arg=count)
            assert not errors, errors
            result['passed'] = True
            print(f'PASS {line}: stages and benefit presentation', flush=True)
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
