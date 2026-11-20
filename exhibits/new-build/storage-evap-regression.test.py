"""Browser regressions for cabinet quantities and the two physical fluid circuits.

Run against the existing local preview. Evidence is written outside the checkout.
"""
import argparse
import json
import sys
from pathlib import Path

import numpy as np
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding='utf-8')
parser = argparse.ArgumentParser()
parser.add_argument('--url', default='http://127.0.0.1:5188')
parser.add_argument('--output', default='D:/AI-3D/work/feiyi-residual-fixes-20261119/storage-evap')
parser.add_argument('--line', type=int, choices=(78, 143, 263))
args = parser.parse_args()
output = Path(args.output)
output.mkdir(parents=True, exist_ok=True)
checks = []
records = []


def check(name, condition, actual):
    checks.append({'name': name, 'pass': bool(condition), 'actual': actual})
    print(f'{"PASS" if condition else "FAIL"} {name}: {actual}', flush=True)


def pipe_clearance(first, second):
    """Minimum surface separation between the rendered pipes' centerline segments."""
    p, q = np.asarray(first['points']), np.asarray(second['points'])
    p0, u = p[:-1, None, :], np.diff(p, axis=0)[:, None, :]
    q0, v = q[None, :-1, :], np.diff(q, axis=0)[None, :, :]
    w = p0 - q0
    a, b, c = (u*u).sum(2), (u*v).sum(2), (v*v).sum(2)
    d, e = (u*w).sum(2), (v*w).sum(2)
    safe_a, safe_c = np.maximum(a, 1e-20), np.maximum(c, 1e-20)
    candidates = [(np.zeros(b.shape), np.clip(e/safe_c, 0, 1)),
                  (np.ones(b.shape), np.clip((e+b)/safe_c, 0, 1)),
                  (np.clip(-d/safe_a, 0, 1), np.zeros(b.shape)),
                  (np.clip((b-d)/safe_a, 0, 1), np.ones(b.shape))]
    determinant = a*c-b*b
    s = (b*e-c*d)/np.where(determinant > 1e-20, determinant, 1)
    t = (a*e-b*d)/np.where(determinant > 1e-20, determinant, 1)
    valid = (determinant > 1e-20) & (s >= 0) & (s <= 1) & (t >= 0) & (t <= 1)
    candidates.append((s, t))
    minimum = float('inf')
    for index, (s, t) in enumerate(candidates):
        distances = np.linalg.norm(p0+s[..., None]*u-q0-t[..., None]*v, axis=2)
        if index == 4:
            distances = np.where(valid, distances, np.inf)
        minimum = min(minimum, float(distances.min()))
    return minimum-first['radius']-second['radius']


with sync_playwright() as api:
    browser = api.chromium.launch(headless=True, channel='chromium', args=['--enable-webgl', '--ignore-gpu-blocklist'])
    for line in ((args.line,) if args.line else (78, 143, 263)):
        page = browser.new_page(viewport={'width': 1600, 'height': 1000}, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(f'{args.url}/?node={line}', wait_until='domcontentloaded')
        page.wait_for_function('document.querySelector("main iframe")?.contentWindow?.__retrofit && !document.querySelector("main iframe").contentDocument.querySelector(".lib-veil")', timeout=120000)
        frame = page.locator('main iframe').element_handle().content_frame()
        for count in (3, 1):
            page.locator('[data-ui="scale"]').filter(has_text='控制柜').locator('input').fill(str(count))
            frame.wait_for_function('(count) => __retrofit.state.qty.cabinets === count', arg=count)
            frame.evaluate('__lib.pausePlayback(); __lib.S.tour.auto=false; __lib.setStage(3)')
            frame.wait_for_function('!__lib.LIB.presentationMoving')
            actual = frame.evaluate('''() => {
                const bom = Object.fromEntries(__lib.LIB.plan.bom(__lib.LIB.qty).map(row => row.slice(0,2)));
                const badges = Object.fromEntries([...document.querySelectorAll('[data-kit] .pcard')].map(card => [card.dataset.product, card.querySelector('.lib-qty')?.innerText]));
                const objects = {}; __retrofit.model.root.traverseVisible(object => { objects[object.name] = (objects[object.name] ?? 0) + 1; });
                return {qty: __retrofit.state.qty, bom, badges, objects};
            }''')
            records.append({'line': line, 'cabinets': count, 'quantity': actual})
            sidebar = page.locator('[data-ui="item"]').evaluate_all('elements => elements.filter(element => /FQ11|FQ22|FQ23|电表/.test(element.dataset.equipment)).map(element => ({product:element.dataset.equipment,text:element.innerText,quantity:element.querySelector("input")?.value}))')
            records[-1]['sidebar'] = sidebar
            for entry in sidebar:
                check(f'{line}/{count} cabinets sidebar {entry["product"]}', entry['quantity'] == str(count), entry['quantity'])
            for product in ('FQ11', 'FQ22', 'FQ23', '电表', '空开与回路保护', '24V 控制电源', '继电器与接线端子'):
                check(f'{line}/{count} cabinets BOM {product}', actual['bom'].get(product) == count, actual['bom'].get(product))
                if product in actual['badges']:
                    check(f'{line}/{count} cabinets badge {product}', actual['badges'][product] == f'× {count}', actual['badges'][product])
            controller_name = 'suggested-FQ11' if line == 78 else 'library-product-FQ11'
            check(f'{line}/{count} cabinets visible FQ11', actual['objects'].get(controller_name) == count, actual['objects'].get(controller_name))
        frame.evaluate('__lib.setStage(5)')
        frame.wait_for_function('!__lib.LIB.presentationMoving')
        if line != 78:
            for count in (6, 1):
                page.locator('[data-ui="scale"]').filter(has_text='外机').locator('input').fill(str(count))
                frame.wait_for_function('(count) => __retrofit.state.qty.outdoors === count', arg=count)
                frame.evaluate('__lib.setStage(5)')
                frame.wait_for_function('!__lib.LIB.presentationMoving')
                result = frame.evaluate('''async () => {
                    const {THREE} = await import('/exhibits/evaporative/library-parts.js');
                    const state = __retrofit.state;
                    __retrofit.model.apply({...state, fxDone:false, cloud:{operationTime:2.8}, stage:5});
                    const current = __retrofit.model.sets.find(set => set.root.visible);
                    current.root.updateMatrixWorld(true);
                    return current.units.filter(unit => unit.root.visible).map(unit => {
                        const water = new THREE.Box3().setFromObject(unit.surfaceWater);
                        const level = new THREE.Box3().setFromObject(unit.levelWater);
                        const tank = new THREE.Box3().setFromObject(unit.tankBody);
                        const path = unit.recovery.geometry.parameters.path;
                        const points = path.getSpacedPoints(100).map(point => point.applyMatrix4(unit.recovery.matrixWorld));
                        const plinth = unit.root.getObjectByName('raised-gravity-return-foundation');
                        const stationBase = new THREE.Box3().setFromObject(unit.station.children[0]);
                        const raisedBase = plinth && new THREE.Box3().setFromObject(plinth);
                        return {gutter:water.max.y, tankWater:level.max.y, points:points.map(point=>point.toArray()), baseCollision:raisedBase?.intersectsBox(stationBase) ?? false,
                            tankMin:tank.min.toArray(),tankMax:tank.max.toArray(),
                            pumps:unit.station.children.filter(object=>object===unit.pump).length};
                    });
                }''')
                records.append({'line':line,'outdoors':count,'hydraulics':result})
                check(f'{line}/{count} outdoors rendered', len(result) == count, len(result))
                for index, unit in enumerate(result):
                    points = unit['points']
                    check(f'{line}/{count}/{index} gravity head >= 0.15 m', unit['gutter'] - unit['tankWater'] >= .15, unit['gutter'] - unit['tankWater'])
                    check(f'{line}/{count}/{index} return never rises', all(b[1] <= a[1]+1e-6 for a,b in zip(points,points[1:])), [points[0],points[-1]])
                    check(f'{line}/{count}/{index} return above water', points[-1][1] - unit['tankWater'] >= .07, points[-1][1] - unit['tankWater'])
                    check(f'{line}/{count}/{index} return enters tank', all(unit['tankMin'][axis]-.04 <= points[-1][axis] <= unit['tankMax'][axis]+.04 for axis in range(3)), points[-1])
                    check(f'{line}/{count}/{index} single supply pump', unit['pumps'] == 1, unit['pumps'])
                    check(f'{line}/{count}/{index} foundation clears water station', not unit['baseCollision'], unit['baseCollision'])
                page.screenshot(path=str(output / f'{line}-{count}-units.png'))
            page.screenshot(path=str(output / f'{line}-gravity-return.png'))
        else:
            frame.evaluate('__lib.setWay(1); __lib.setStage(5)')
            frame.wait_for_function('!__lib.LIB.presentationMoving && __retrofit.state.way === "ice"')
            for count in (3, 1):
                page.locator('[data-ui="scale"]').filter(has_text='蓄冷罐').locator('input').fill(str(count))
                frame.wait_for_function('(count)=>__retrofit.state.qty.tanks===count', arg=count)
                frame.evaluate('__lib.setStage(5)')
                frame.wait_for_function('!__lib.LIB.presentationMoving')
                for stage in (1, 5):
                    water_loop = frame.evaluate('''(stage) => {
                        __retrofit.model.apply({...__retrofit.state,stage,fxDone:false,cloud:{operationTime:1,cycle:1,action:1}});
                        const root=__retrofit.model.root;root.updateMatrixWorld(true);
                        return root.children.filter(group=>group.visible&&group.name==='connected-pipe').flatMap(group=>group.children.filter(object=>object.geometry?.parameters?.path).map(object=>{
                            const parameters=object.geometry.parameters, scale=object.getWorldScale(root.position.clone());
                            const points=parameters.path.curves.flatMap(curve=>curve.getPoints(curve.isLineCurve3?1:64));
                            return {color:object.material.color.getHexString(),radius:parameters.radius*Math.max(scale.x,scale.y,scale.z),points:points.map(point=>object.localToWorld(point).toArray())};
                        }));
                    }''', stage)
                    records.append({'line':78,'tanks':count,'stage':stage,'originalWaterLoop':water_loop})
                    check(f'78/{count}/{stage} original supply and return rendered', len(water_loop) == 2, len(water_loop))
                    clearance = pipe_clearance(*water_loop) if len(water_loop) == 2 else float('-inf')
                    check(f'78/{count}/{stage} original supply return surface clearance', clearance >= .002, clearance)
                for operation_time in (1, 5):
                    result = frame.evaluate('''({time}) => {
                        __retrofit.model.apply({...__retrofit.state, stage:5, fxDone:false, cloud:{operationTime:time,cycle:1,action:1}});
                        const root=__retrofit.model.root; root.updateMatrixWorld(true);
                        const coils=[], machines=[], pipes=[], meters=[];
                        root.traverseVisible(object=>{
                            if(object.name==='low-temperature-ice-chiller') machines.push(object.children.length);
                            if(object.name==='continuous-glycol-coil') {const path=object.geometry?.parameters?.path; coils.push({length:path?.getLength(),start:path?.getPoint(0).applyMatrix4(object.matrixWorld).toArray(),end:path?.getPoint(1).applyMatrix4(object.matrixWorld).toArray()});}
                            if(object.name==='flow-meter') meters.push(object.userData.ports.map(port => object.localToWorld(root.position.clone().fromArray(port)).toArray()));
                            if(object.parent?.name?.startsWith('glycol-') && object.geometry?.parameters?.path){const path=object.geometry.parameters.path; pipes.push({name:object.parent.name, start:path.getPoint(0).applyMatrix4(object.matrixWorld).toArray(),end:path.getPoint(1).applyMatrix4(object.matrixWorld).toArray(),active:object.parent.children.some(child=>child.geometry?.type==='SphereGeometry'&&child.visible)});}
                        });
                        const anchor=__retrofit.model.cloudAnchors().equipment;
                        let anchorVisible=true; for(let cursor=anchor;cursor;cursor=cursor.parent) if(!cursor.visible) anchorVisible=false;
                        const originalSupply=root.children.find(group=>group.name==='connected-pipe' && group.children.some(object=> {const path=object.geometry?.parameters?.path;return path&&path.getPoint(0).x < -4&&path.getPoint(1).x >5;}));
                        const originalCooling=originalSupply?.visible && originalSupply.children.some(object=>object.geometry?.type==='SphereGeometry'&&object.visible);
                        const waterPoints=[]; const glycolPoints=[];
                        root.traverseVisible(object=>{const path=object.geometry?.parameters?.path; if(!path) return;
                            const target=object.parent?.name?.startsWith('glycol-') ? glycolPoints : object.parent?.parent===root&&object.parent.name==='connected-pipe' ? waterPoints : null;
                            if(target) target.push(...path.getSpacedPoints(Math.ceil(path.getLength()/.025)).map(point=>point.applyMatrix4(object.matrixWorld)));
                        });
                        let minCircuitDistance=100;
                        for(const water of waterPoints) for(const coolant of glycolPoints) minCircuitDistance=Math.min(minCircuitDistance,water.distanceTo(coolant));
                        const pipeProbeDistances=root.getObjectByName('storage-measurement-points').children.filter(object=>object.userData.componentKey==='PipeTemperatureProbe').slice(3).map(probe=> {
                            const position=probe.getWorldPosition(root.position.clone()); return Math.min(...glycolPoints.map(point=>point.distanceTo(position)));
                        });
                        return {coils,machines,pipes,meters,anchorVisible,originalCooling,minCircuitDistance,pipeProbeDistances,installation:root.userData.installation};
                    }''', {'time':operation_time})
                    records.append({'line':line,'tanks':count,'operationTime':operation_time,'ice':result})
                    check(f'78/{count}/{operation_time} separate low-temperature chiller', len(result['machines']) == 1 and result['machines'][0] > 0, result['machines'])
                    check(f'78/{count}/{operation_time} cloud controls visible valve', result['anchorVisible'], result['anchorVisible'])
                    check(f'78/{count}/{operation_time} original plant serves load while charging', result['originalCooling'] == (operation_time < 3.6), result['originalCooling'])
                    check(f'78/{count}/{operation_time} separate water and antifreeze pipes', result['minCircuitDistance'] >= .14, result['minCircuitDistance'])
                    check(f'78/{count}/{operation_time} pipe temperature probes mounted', len(result['pipeProbeDistances']) == 2 and all(distance <= .115 for distance in result['pipeProbeDistances']), result['pipeProbeDistances'])
                    check(f'78/{count}/{operation_time} continuous coil per tank', len(result['coils']) == count and all(coil.get('length',0)>30 for coil in result['coils']), result['coils'])
                    check(f'78/{count}/{operation_time} metered antifreeze circuit', len(result['meters']) == 1, result['meters'])
                    for meter in result['meters']:
                        active_endpoints = [point for pipe in result['pipes'] if pipe['active'] for point in (pipe['start'],pipe['end'])]
                        check(f'78/{count}/{operation_time} meter ports connected', all(any(sum((a-b)**2 for a,b in zip(port,point)) < .0001 for point in active_endpoints) for port in meter), meter)
                    for coil_index, coil in enumerate(result['coils']):
                        endpoints = [point for pipe in result['pipes'] for point in (pipe['start'], pipe['end'])]
                        for port in ('start','end'):
                            connected = any(sum((a-b)**2 for a,b in zip(coil[port],point)) < .0025 for point in endpoints)
                            check(f'78/{count}/{operation_time}/{coil_index} {port} connects to manifold', connected, coil[port])
                    active = {pipe['name'] for pipe in result['pipes'] if pipe['active']}
                    expected = {'glycol-charge-to-chiller','glycol-charge-from-chiller'} if operation_time < 3.6 else {'glycol-discharge-to-exchanger','glycol-discharge-from-exchanger'}
                    check(f'78/{count}/{operation_time} switched connected fluid path', expected <= active, sorted(active))
                page.screenshot(path=str(output / f'78-{count}-tanks.png'))
            for way in (0, 1):
                frame.evaluate('(way)=>{__lib.setWay(way);__lib.setStage(5)}', way)
                frame.wait_for_function('!__lib.LIB.presentationMoving')
                frame.evaluate('__lib.LIB.fxHold=true;__lib.LIB.fxT=2.6;__lib.LIB.fxStop=2.6;__lib.LIB.fxDone=false')
                frame.wait_for_function('document.querySelector(".cloud-interaction").dataset.phase === "execute"')
                cloud = frame.evaluate('''() => ({way:__retrofit.state.way,phase:document.querySelector('.cloud-interaction').dataset.phase,
                    lines:[...document.querySelectorAll('.cloud-interaction > svg > path')].filter(path=>path.style.display!=='none'&&path.getAttribute('d')).map(path=>path.getAttribute('d'))})''')
                records.append({'line':78,'cloudExecution':cloud})
                check(f'78/{cloud["way"]} rendered cloud execution link', len(cloud['lines']) > 0, cloud)
                page.screenshot(path=str(output / f'78-{cloud["way"]}-cloud-execute.png'))
            page.screenshot(path=str(output / '78-ice-circuit.png'))
        check(f'{line} no browser errors', not errors, errors)
        page.close()
    browser.close()
(output / 'results.json').write_text(json.dumps({'checks':checks,'records':records},ensure_ascii=False,indent=2),encoding='utf-8')
failed = sum(not item['pass'] for item in checks)
print(f'{len(checks)-failed}/{len(checks)} checks passed; {failed} failed; {output / "results.json"}')
sys.exit(bool(failed))
