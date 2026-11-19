import argparse
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding='utf-8')
parser = argparse.ArgumentParser()
parser.add_argument('--url', default='http://127.0.0.1:5188')
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
failures = []
results = []

with sync_playwright() as api:
    browser = api.chromium.launch(headless=True, channel='chromium', args=['--enable-webgl', '--ignore-gpu-blocklist'])
    page = browser.new_page(viewport={'width': 1600, 'height': 1000}, reduced_motion='reduce')
    page.on('pageerror', lambda error: failures.append(str(error)))
    for node in [143, 263]:
        page.goto(f'{args.url}/?node={node}', wait_until='domcontentloaded')
        page.wait_for_function('document.querySelector("main iframe")?.contentWindow?.__retrofit && !document.querySelector("main iframe").contentDocument.querySelector(".lib-veil")', timeout=120000)
        frame = page.locator('main iframe').element_handle().content_frame()
        for quantity in [1, 3, 6]:
            for stage in [1, 6]:
                frame.evaluate('([quantity, stage]) => { __lib.S.qty[__lib.S.seq].outdoors=quantity; __lib.setStage(stage); }', [quantity, stage])
                frame.wait_for_function('([quantity, stage]) => __retrofit.state.qty.outdoors === quantity && __retrofit.state.stage === stage', arg=[quantity, stage])
                result = frame.evaluate('''() => {
                    const root = __retrofit.model.root;
                    root.updateMatrixWorld(true);
                    const utilities = [];
                    root.traverseVisible(object => {
                        if (!['original-chilled-water-pipes', 'original-refrigerant-pipes'].includes(object.name)) return;
                        const routes = object.children.filter(child => child.geometry?.type === 'TubeGeometry');
                        const samples = routes.map(route => route.geometry.parameters.path.getSpacedPoints(400).map(point => route.localToWorld(point)));
                        let distance = Infinity;
                        if (samples.length === 2) for (const first of samples[0]) for (const second of samples[1]) distance = Math.min(distance, first.distanceTo(second));
                        const radii = routes.reduce((total, route) => total + route.geometry.parameters.radius, 0);
                        utilities.push({unit: object.parent.parent.name, routes: routes.length, clearance: distance - radii,
                            separateEnds: samples.length === 2 && samples[0].at(-1).distanceTo(samples[1].at(-1)) > radii + .02});
                    });
                    return utilities;
                }''')
                results.append({'node': node, 'quantity': quantity, 'stage': stage, 'pipes': result})
                if len(result) != quantity or any(route['routes'] != 2 or route['clearance'] < .02 or not route['separateEnds'] for route in result):
                    failures.append(f'{node}, {quantity} 台, stage {stage}: {result}')
        frame.evaluate('''() => {
            __lib.S.qty[__lib.S.seq].outdoors=1;
            __lib.setStage(1);
            const exhibit=__retrofit.X, THREE=__scene.THREE;
            exhibit.cancelFlight();
            let first;
            __retrofit.model.root.traverseVisible(object => {
                if (!first && ['original-chilled-water-pipes', 'original-refrigerant-pipes'].includes(object.name)) first=object;
            });
            const center=new THREE.Box3().setFromObject(first).getCenter(new THREE.Vector3());
            exhibit.controls.target.copy(center);
            exhibit.camera.position.copy(center).add(new THREE.Vector3(3,1.6,-3.5));
            exhibit.controls.update();
        }''')
        page.wait_for_timeout(600)
        page.screenshot(path=str(args.output / f'utility-{node}.png'))
    browser.close()

(args.output / 'results.json').write_text(json.dumps({'results': results, 'failures': failures}, ensure_ascii=False, indent=2), encoding='utf-8')
for failure in failures:
    print('FAIL ' + failure)
print(f'{len(results)} routing checks; {len(failures)} failures')
sys.exit(1 if failures else 0)
