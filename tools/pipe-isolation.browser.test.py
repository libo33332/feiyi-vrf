import argparse
import json
import re
import sys
from pathlib import Path

import numpy as np
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding='utf-8')
parser = argparse.ArgumentParser()
parser.add_argument('--url', default='http://127.0.0.1:5188')
parser.add_argument('--nodes', default='237,242,191,195,201,206,214,221,228,185,155,161,169,47,59,78')
parser.add_argument('--output', type=Path, required=True)
parser.add_argument('--extremes', action='store_true')
parser.add_argument('--scale', help='Comma-separated quantities in the displayed scale-field order')
parser.add_argument('--stages', default='6')
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
CHILLER_BYPASS_PORTS = [[-8.25, 2.9, 2.91], [-8.25, 2.9, .55]]

EXTRACT = '''async () => {
    const root = window.__retrofit?.model.root ?? window.__scene.world;
    const THREE = __scene.THREE;
    const {PIPES} = await import('/src/scene-kit.js');
    const originals = new Map(PIPES.map(pipe => [pipe.mesh, new THREE.Color(pipe.color).getHexString()]));
    root.updateMatrixWorld(true);
    const pipes = [];
    const networks = { '2f7fe0':'supply', 'df8c42':'return', 'ef8a26':'return',
        '358cdb':'supply', 'e49a58':'return', '1fb5a8':'cool-supply', '7a5af0':'cool-return',
        'b87333':'refrigerant' };
    root.traverseVisible(object => {
        const parameters = object.geometry?.parameters;
        const color = originals.get(object) ?? object.material?.color?.getHexString();
        if (!parameters || !networks[color] || object.material.opacity < .05) return;
        const scale = object.getWorldScale(new THREE.Vector3());
        let points, radius;
        if (parameters.path) {
            const curves = parameters.path.curves ?? [parameters.path];
            points = curves.flatMap(curve => curve.getPoints(curve.isLineCurve3 ? 1 : 16));
            radius = parameters.radius * Math.max(scale.x, scale.y, scale.z);
        } else if (object.geometry.type === 'CylinderGeometry' && parameters.height > parameters.radiusTop * 3) {
            points = [new THREE.Vector3(0, -parameters.height / 2, 0), new THREE.Vector3(0, parameters.height / 2, 0)];
            radius = parameters.radiusTop * Math.max(scale.x, scale.z);
        } else return;
        if (radius < .015) return;
        const parents = [];
        for (let parent=object;parent&&parent!==root;parent=parent.parent) parents.unshift(parent.name || parent.type + ':' + parent.id);
        pipes.push({id:object.id, name:parents.join('/'), color, network:networks[color], radius,
            points:points.map(point => object.localToWorld(point).toArray())});
    });
    return {pipes, root:root.name, quantities:__lib.S.qty[__lib.S.seq]};
}'''


def closest(first, second):
    p = np.asarray(first['points'])
    q = np.asarray(second['points'])
    p0, u = p[:-1, None, :], np.diff(p, axis=0)[:, None, :]
    q0, v = q[None, :-1, :], np.diff(q, axis=0)[None, :, :]
    w = p0 - q0
    a = (u * u).sum(axis=2)
    b = (u * v).sum(axis=2)
    c = (v * v).sum(axis=2)
    d = (u * w).sum(axis=2)
    e = (v * w).sum(axis=2)
    shape = b.shape
    safe_a, safe_c = np.maximum(a, 1e-20), np.maximum(c, 1e-20)
    candidates = [(np.zeros(shape), np.clip(e / safe_c, 0, 1)),
                  (np.ones(shape), np.clip((e + b) / safe_c, 0, 1)),
                  (np.clip(-d / safe_a, 0, 1), np.zeros(shape)),
                  (np.clip((b - d) / safe_a, 0, 1), np.ones(shape))]
    det = a * c - b * b
    s = (b * e - c * d) / np.where(det > 1e-20, det, 1)
    t = (a * e - b * d) / np.where(det > 1e-20, det, 1)
    valid = (det > 1e-20) & (s >= 0) & (s <= 1) & (t >= 0) & (t <= 1)
    candidates.append((s, t))
    best = (float('inf'), None, None)
    for index, (s, t) in enumerate(candidates):
        x, y = p0 + s[..., None] * u, q0 + t[..., None] * v
        distances = np.linalg.norm(x - y, axis=2)
        if index == 4:
            distances = np.where(valid, distances, np.inf)
        location = np.unravel_index(np.argmin(distances), shape)
        if distances[location] < best[0]:
            best = (float(distances[location]), x[location].tolist(), y[location].tolist())
    return best


def collisions(pipes):
    found = []
    for index, first in enumerate(pipes):
        p = np.asarray(first['points'])
        for second in pipes[index + 1:]:
            if first['network'] == second['network']:
                if first['network'] != 'refrigerant' or abs(first['radius'] - second['radius']) < .005:
                    continue
            q = np.asarray(second['points'])
            limit = first['radius'] + second['radius']
            if np.any(np.maximum(p.min(axis=0), q.min(axis=0)) - np.minimum(p.max(axis=0), q.max(axis=0)) > limit):
                continue
            distance, at, other = closest(first, second)
            if distance < limit - .002:
                bypass = next((route for route in [first, second] if route['network'] == 'supply'
                               and np.allclose(route['points'][0], CHILLER_BYPASS_PORTS[0], atol=.001)
                               and np.allclose(route['points'][-1], CHILLER_BYPASS_PORTS[1], atol=.001)), None)
                if bypass and np.allclose(at, CHILLER_BYPASS_PORTS[0], atol=.001) and np.allclose(other, at, atol=.001):
                    continue
                found.append({'first':first['name'], 'second':second['name'], 'colors':[first['color'],second['color']],
                    'clearance':round(distance-limit, 5), 'at':at, 'other':other})
    return found


def room_connections(pipes):
    failures = []
    risers = [pipe for pipe in pipes if 'room-riser-' in pipe['name']]
    for network in ['supply', 'return']:
        routes = [pipe for pipe in risers if pipe['network'] == network]
        if not routes:
            continue
        connected = {0}
        while True:
            before = len(connected)
            for index, route in enumerate(routes):
                if index in connected:
                    continue
                for other in list(connected):
                    endpoints = [(route, routes[other]), (routes[other], route)]
                    if any(closest({'points':[point, point]}, target)[0] < .003
                           for source, target in endpoints for point in [source['points'][0], source['points'][-1]]):
                        connected.add(index)
                        break
            if len(connected) == before:
                break
        if len(connected) != len(routes):
            failures.append(f'{network}: riser segments do not meet at their centerlines')
        for route in routes:
            level = int(re.search(r'room-riser-(\d+)', route['name']).group(1))
            height = (2.76 if network == 'supply' else 3) + level * 3.45
            point = np.array([-2.6, height, -2.65])
            coordinates = np.array(route['points'])
            if np.linalg.norm(coordinates[-1] - point) < .001:
                previous = next(value for value in reversed(coordinates[:-1]) if np.linalg.norm(value-point) > .001)
                tangent = (point - previous) / np.linalg.norm(point - previous)
                if abs(tangent[0]) < .999:
                    failures.append(f'{network}, level {level}: floor header joins an open elbow end')
    return failures


results, errors = [], []
with sync_playwright() as api:
    browser = api.chromium.launch(headless=True, channel='chromium', args=['--enable-webgl', '--ignore-gpu-blocklist'])
    page = browser.new_page(viewport={'width':1600, 'height':1000}, reduced_motion='reduce')
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda message: errors.append(message.text) if '每帧更新出错' in message.text else None)
    for node in map(int, args.nodes.split(',')):
        page.goto(f'{args.url}/?node={node}', wait_until='domcontentloaded')
        page.wait_for_function('document.querySelector("main iframe")?.contentWindow?.__lib?.LIB.open && !document.querySelector("main iframe").contentDocument.querySelector(".lib-veil")', timeout=120000)
        frame = page.locator('main iframe').element_handle().content_frame()
        frame.evaluate('window.__libSnap=true;__lib.pausePlayback();__lib.S.tour.auto=false;')
        for mode in (['custom'] if args.scale else ['min', 'max'] if args.extremes else ['default']):
            if mode == 'custom':
                fields = page.locator('[data-ui="scale"] input').all()
                values = args.scale.split(',')
                assert len(fields) == len(values), f'{node}: expected {len(fields)} quantities'
                for field, value in zip(fields, values):
                    field.fill(value)
            elif mode != 'default':
                for field in page.locator('[data-ui="scale"] input').all():
                    field.fill(field.get_attribute(mode) or '1')
            for stage in map(int, args.stages.split(',')):
                frame.evaluate('(stage) => {__lib.setStage(stage);__lib.pausePlayback();}', stage)
                page.wait_for_timeout(1000)
                data = frame.evaluate(EXTRACT)
                if not data['pipes']:
                    errors.append(f'{node}/{mode}/{stage}: no physical water pipes inspected')
                found = collisions(data['pipes'])
                connections = room_connections(data['pipes'])
                errors.extend(f'{node}/{mode}/{stage}: {message}' for message in connections)
                result = {'node':node, 'mode':mode, 'stage':stage, 'quantities':data['quantities'], 'pipes':len(data['pipes']), 'collisions':found, 'connections':connections}
                results.append(result)
                name = f'{node}-{mode}-{stage}'
                (args.output / f'{name}-geometry.json').write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
                (args.output / 'results.json').write_text(json.dumps({'results':results,'errors':errors}, ensure_ascii=False, indent=2), encoding='utf-8')
                print(json.dumps(result, ensure_ascii=False), flush=True)
                page.screenshot(path=str(args.output / f'{name}.png'))
    browser.close()
count = sum(len(result['collisions']) for result in results)
print(f'{len(results)} cases; {count} collision candidates; {len(errors)} connection/runtime errors', flush=True)
sys.exit(1 if count or errors else 0)
