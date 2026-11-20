"""Behavior regressions for terminal controls and independently removed copies.

Run against the existing Vite preview. All assertions inspect live scene output;
the canvas hook records text that was actually drawn and still calls fillText.
"""
import argparse
import json
import math
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding='utf-8')
parser = argparse.ArgumentParser()
parser.add_argument('--url', default='http://127.0.0.1:5188')
parser.add_argument('--output', type=Path, required=True)
parser.add_argument('--boundaries-only', action='store_true', help='Only maximum-to-one quantity regressions')
parser.add_argument('--boundary-nodes', default='237,242,185,206', help='Nodes included in quantity boundaries')
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
results, errors = [], []

DRAWN_TEXT = """(() => {
  const original = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function(text, ...args) {
    this.canvas.__drawnText = String(text);
    return original.call(this, text, ...args);
  };
})()"""

ROOMS = """async () => {
  const scene = __retrofit.model.scenes.get(__lib.S.seq);
  const snapshot = () => scene.rooms.filter(room => room.root.visible).map((room, index) => {
    const angles = [];
    room.fcu.group.traverse(object => {
      if (object.userData.role?.startsWith('rotor')) angles.push(object.rotation.x);
    });
    return {name:room.name, angles, air:scene.air[index].root.visible,
      water:room.water?.root.visible, valve:room.valve?.pointer.rotation.y,
      valveStatus:room.valve?.root.userData.equipmentStatus,
      status:room.status.material.map.image.__drawnText};
  });
  const before = snapshot();
  await new Promise(resolve => setTimeout(resolve, 350));
  return {before, after:snapshot(), cloud:__retrofit.state.cloud};
}"""

REMOVALS = """() => {
  const scene = __retrofit.model.scenes.get(__lib.S.seq);
  const banks = [scene.copies, ...(scene.extraValveBranches ?? [])
    .filter(branch => branch.root.visible).map(branch => branch.copy)].filter(Boolean);
  const visible = object => {
    for (let node = object; node; node = node.parent) if (!node.visible) return false;
    return true;
  };
  const objects = [];
  for (const bank of banks) for (const copy of bank.copies.filter(copy => copy.holder.visible)) {
    for (const {source, target} of copy.pairs) {
      if (!source.userData.libraryRemoval) continue;
      const meshes = [];
      target.traverse(object => {
        if (!object.isMesh || !object.material) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        meshes.push({id:object.id, materials:materials.map(material => ({
          id:material.uuid, opacity:material.opacity, transparent:material.transparent
        }))});
      });
      objects.push({id:target.id, key:source.userData.libraryRemoval,
        visible:visible(target), position:target.position.toArray(), meshes});
    }
  }
  return {objects, installed:[...__retrofit.state.installed], progress:__retrofit.state.progress};
}"""

COPY_BOUNDARY = """() => {
  const scene = __retrofit.model.scenes.get(__lib.S.seq);
  const visible = object => {
    if (!object) return false;
    for (let node = object; node; node = node.parent) if (!node.visible) return false;
    return true;
  };
  const banks = [scene.copies, scene.cabinetCopies,
    ...(scene.extraValveBranches ?? []).map(branch => branch.copy)].filter(Boolean);
  const materialIds = new Set(), oldCopies = [];
  for (const bank of banks) for (const copy of bank.copies) for (const pair of copy.pairs) {
    for (const material of Array.isArray(pair.material) ? pair.material : [pair.material]) {
      if (material) materialIds.add(material.uuid);
    }
    if (pair.source.userData.libraryRemoval) oldCopies.push({
      id:pair.target.id, visible:visible(pair.target), key:pair.source.userData.libraryRemoval
    });
  }
  return {
    quantities:__lib.S.qty[__lib.S.seq],
    equipmentCopies:scene.copies?.copies.filter(copy => visible(copy.holder)).length ?? 0,
    cabinetCopies:scene.cabinetCopies?.copies.filter(copy => visible(copy.holder)).length ?? 0,
    extraBranches:scene.extraValveBranches?.filter(branch => visible(branch.root)).length ?? 0,
    visibleOriginals:scene.removals.filter(removal => visible(removal.object)).length,
    oldCopies, materialIds:[...materialIds].sort()
  };
}"""

ROOM_BOUNDARY = """() => {
  const scene = __retrofit.model.scenes.get(__lib.S.seq);
  const visible = object => {
    for (let node = object; node; node = node.parent) if (!node.visible) return false;
    return true;
  };
  return {rooms:scene.rooms.filter(room => visible(room.root)).map(room => room.name),
    devices:scene.rooms.filter(room => visible(room.fcu.group)).map(room => room.name),
    labels:scene.rooms.filter(room => visible(room.status)).map(room => room.name),
    floors:scene.floors.filter(visible).length, risers:scene.risers.filter(visible).length,
    automation:__retrofit.model.root.userData.baAutomation};
}"""


def check(name, data, failures):
    result = {'name': name, 'passed': not failures, 'failures': failures, 'observed': data}
    results.append(result)
    print(json.dumps({key: result[key] for key in ('name', 'passed', 'failures')}, ensure_ascii=False), flush=True)
    save()


def save():
    (args.output / 'results.json').write_text(json.dumps({'results': results, 'errors': errors}, ensure_ascii=False, indent=2), encoding='utf-8')


def open_node(browser, node):
    page = browser.new_page(viewport={'width': 1600, 'height': 1000}, reduced_motion='no-preference')
    page.add_init_script(DRAWN_TEXT)
    page.on('pageerror', lambda error: errors.append(f'{node}: {error}'))
    page.on('console', lambda message: errors.append(f'{node}: {message.text}') if '每帧更新出错' in message.text else None)
    page.goto(f'{args.url}/?node={node}', wait_until='domcontentloaded')
    page.wait_for_function('document.querySelector("main iframe")?.contentWindow?.__retrofit && !document.querySelector("main iframe").contentDocument.querySelector(".lib-veil")', timeout=120000)
    frame = page.locator('main iframe').element_handle().content_frame()
    frame.evaluate('window.__libSnap = true; __lib.pausePlayback(); __lib.S.tour.auto = false;')
    return page, frame


def quantity(page, frame, values):
    keys = frame.evaluate('__lib.LIB.plan.calc.map(field => field.key)')
    fields = page.locator('[data-ui="scale"] input')
    for key, value in values.items():
        fields.nth(keys.index(key)).fill(str(value))
        frame.wait_for_function('({key,value}) => __lib.S.qty[__lib.S.seq][key] === value', arg={'key': key, 'value': value})
    page.wait_for_timeout(150)


def stage(frame, number, progress=1):
    frame.evaluate('''({number, progress}) => {
      __lib.setStage(number); __lib.S.tour.auto = false;
      __lib.LIB.fxHold = true; __lib.LIB.fxT = __lib.LIB.plan.fx.dur * progress;
    }''', {'number': number, 'progress': progress})
    frame.wait_for_function('(number) => __retrofit.state.stage === number', arg=number)
    frame.wait_for_function('document.querySelector(".lib-scene-blend")?.hidden !== false')
    frame.evaluate('__lib.pausePlayback()')
    frame.wait_for_timeout(200)


def step(frame, key):
    frame.evaluate('''key => {
      __lib.setStep(__lib.LIB.plan.steps.findIndex(step => step.show.includes(key)));
    }''', key)
    frame.wait_for_function('document.querySelector(".lib-scene-blend")?.hidden !== false')
    frame.evaluate('''() => {
      __lib.pausePlayback();
      __lib.LIB.installElapsed = __lib.LIB.plan.steps[__lib.S.step].duration ?? 3;
    }''')
    frame.wait_for_function('__retrofit.state.stage === 4 && __retrofit.state.progress >= 1')
    frame.wait_for_timeout(150)


def room_failures(data, expected, water=False):
    failures = []
    if len(data['after']) != len(expected):
        failures.append(f'Expected {len(expected)} visible rooms, found {len(data["after"])}')
    for before, after, running in zip(data['before'], data['after'], expected):
        name = after['name']
        moving = bool(after['angles']) and all(abs(right - left) > .01 for left, right in zip(before['angles'], after['angles']))
        if moving != running:
            failures.append(f'{name}: fan moving={moving}; expected {running}')
        if after['air'] != running:
            failures.append(f'{name}: supply air={after["air"]}; expected {running}')
        if water:
            if after['water'] != running or abs(after['valve'] - (0 if running else math.pi / 2)) > .001:
                failures.append(f'{name}: water/valve disagree with running={running}')
        elif running and '正在供冷' not in after['status']:
            failures.append(f'{name}: status does not show active cooling: {after["status"]}')
        elif not running and not any(text in after['status'] for text in ('已停供', '断电安装')):
            failures.append(f'{name}: status does not show stopped: {after["status"]}')
    return failures


def boundaries(browser):
    nodes = set(map(int, args.boundary_nodes.split(',')))
    for node, key in [(237, 'thermostats'), (242, 'rooms')]:
        if node not in nodes:
            continue
        page, frame = open_node(browser, node)
        maximum = frame.evaluate('key => __lib.LIB.plan.calc.find(field => field.key === key).max', key)
        quantity(page, frame, {key: maximum})
        progress = .45 if node == 242 else 1
        stage(frame, 5, progress)
        data = frame.evaluate(ROOMS)
        expected = [False, False] + [True] * (maximum - 2) if node == 242 else [False] + [True] * (maximum - 1)
        check(f'{node} maximum {maximum} rooms operate independently', data, room_failures(data, expected, water=node == 242))
        page.screenshot(path=str(args.output / f'{node}-maximum-{maximum}.png'))
        quantity(page, frame, {key: 1})
        stage(frame, 5, progress)
        data = frame.evaluate(ROOMS)
        layout = frame.evaluate(ROOM_BOUNDARY)
        failures = room_failures(data, [False], water=node == 242)
        if any(layout[key] != ['301'] for key in ('rooms', 'devices', 'labels')):
            failures.append(f'Hidden rooms retained visible equipment or labels: {layout}')
        if layout['floors'] != 0 or layout['risers'] != 1:
            failures.append('Shrinking to one room left upper floors or risers visible')
        if node == 242 and (layout['automation']['roomCount'] != 1 or layout['automation']['groupCount'] != 1):
            failures.append('BA room/group counts retained removed rooms')
        check(f'{node} maximum to one hides all removed rooms', {'rooms': data, 'layout': layout}, failures)
        text = page.locator('body').inner_text() + '\n' + frame.locator('body').inner_text()
        missing_rooms = re.findall(r'旁边有人房|\b(?:302|401|402|4F)\b', text)
        check(f'{node} one-room effect text refers only to configured rooms', {'visibleText': text},
              [f'One-room page refers to unconfigured rooms: {missing_rooms}'] if missing_rooms else [])
        page.screenshot(path=str(args.output / f'{node}-maximum-to-one.png'))
        if node == 242:
            step(frame, 'groupBinding')
            text = page.locator('body').inner_text() + '\n' + frame.locator('body').inner_text()
            missing_rooms = re.findall(r'\b(?:302|401|402|4F)\b', text)
            check('242 one-room group setup uses only configured rooms', {'visibleText': text},
                  [f'One-room setup refers to unconfigured rooms: {missing_rooms}'] if missing_rooms else [])
            page.screenshot(path=str(args.output / '242-one-room-group-setup.png'))
        page.close()

    for node, unit_key, removal_key in [(185, 'units', 'oldUnitRemoved'), (206, 'ahus', 'oldValveRemoved')]:
        if node not in nodes:
            continue
        page, frame = open_node(browser, node)
        maxima = frame.evaluate('Object.fromEntries(__lib.LIB.plan.calc.map(field => [field.key, field.max]))')
        modes = [('equipment', maxima)]
        if node == 206:
            modes.append(('valve-branches', {**dict.fromkeys(maxima, 1), 'valves': maxima['valves']}))
        for mode, values in modes:
            quantity(page, frame, values)
            stage(frame, 1)
            baseline = frame.evaluate(REMOVALS)
            step(frame, removal_key)
            maximum = frame.evaluate(REMOVALS)
            pool = frame.evaluate(COPY_BOUNDARY)
            failures = []
            expected_copies = values[unit_key] - 1
            expected_branches = max(0, values.get('valves', 1) - values[unit_key])
            if pool['equipmentCopies'] != expected_copies or pool['extraBranches'] != expected_branches:
                failures.append(f'Maximum quantities were not reflected in copies/branches: {pool}')
            if not maximum['objects'] or not all(obj['visible'] for obj in maximum['objects']):
                failures.append('Configured old copies disappeared before repeat installation')
            original_opacity = {obj['id']: [mat['opacity'] for mesh in obj['meshes'] for mat in mesh['materials']] for obj in baseline['objects']}
            for obj in maximum['objects']:
                opacity = [mat['opacity'] for mesh in obj['meshes'] for mat in mesh['materials']]
                if opacity != original_opacity[obj['id']]:
                    failures.append(f'Old copy {obj["id"]} inherited first-device fade at maximum count')
            check(f'{node} maximum {mode} keeps old copies before repeat', {'quantities': values, 'pool': pool}, failures)
            page.screenshot(path=str(args.output / f'{node}-{mode}-maximum.png'))
            quantity(page, frame, dict.fromkeys(maxima, 1))
            step(frame, removal_key)
            reduced = frame.evaluate(COPY_BOUNDARY)
            page.wait_for_timeout(350)
            stable = frame.evaluate(COPY_BOUNDARY)
            failures = []
            if any(reduced['quantities'][key] != 1 for key in maxima):
                failures.append('A quantity did not reach its requested minimum')
            if any(reduced[key] != 0 for key in ('equipmentCopies', 'cabinetCopies', 'extraBranches', 'visibleOriginals')):
                failures.append('Shrinking to one retained old equipment or an extra copy/branch')
            if any(obj['visible'] for obj in reduced['oldCopies']):
                failures.append('A cached old-equipment copy remains visible after shrinking to one')
            if stable['materialIds'] != reduced['materialIds']:
                failures.append('Stationary hidden copies recreated their cached materials')
            check(f'{node} {mode} maximum to one leaves no copy residue', {'maximum': pool, 'reduced': reduced, 'stable': stable}, failures)
            page.screenshot(path=str(args.output / f'{node}-{mode}-maximum-to-one.png'))
        page.close()


with sync_playwright() as api:
    browser = api.chromium.launch(headless=True, channel='chromium', args=['--enable-webgl', '--ignore-gpu-blocklist'])
    if args.boundaries_only:
        boundaries(browser)
        browser.close()
        save()
        failed = sum(not result['passed'] for result in results)
        print(f'{len(results)} cases; {failed} failed; {len(errors)} runtime errors', flush=True)
        sys.exit(1 if failed or errors else 0)
    page, frame = open_node(browser, 206)
    data = frame.evaluate('''async () => {
      const {sceneCopies} = await import('/src/scene-copies.js');
      const THREE = __scene.THREE;
      const source = new THREE.Group(), root = new THREE.Group();
      const fading = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({opacity:.8}));
      const shared = new THREE.Mesh(fading.geometry, new THREE.MeshStandardMaterial({color:'#ffffff'}));
      source.add(fading, shared);
      const bank = sceneCopies(root, 'test-copy', () => [source], {isolateMaterials:object => object === fading});
      bank.update(1, () => [0, 0, 0]);
      const copy = bank.copies[0].targets.get(fading), dynamic = bank.copies[0].targets.get(shared);
      const original = copy.material;
      let disposed = 0; original.addEventListener('dispose', () => disposed++);
      fading.material.opacity = 0; shared.material.color.set('#ff0000');
      const ids = new Set();
      for (let tick = 0; tick < 100; tick++) { bank.update(1, () => [0, 0, 0]); ids.add(copy.material.uuid); }
      const result = {independent:copy.material !== fading.material, opacity:copy.material.opacity,
        identities:ids.size, shared:dynamic.material === shared.material, color:dynamic.material.color.getHexString()};
      fading.material = new THREE.MeshStandardMaterial({opacity:.9});
      bank.update(1, () => [0, 0, 0]);
      return {...result, disposed, replacementOpacity:copy.material.opacity,
        replacementIndependent:copy.material !== fading.material};
    }''')
    failures = []
    if not data['independent'] or abs(data['opacity'] - .8) > .001:
        failures.append('An isolated copy inherited its source fade')
    if data['identities'] != 1:
        failures.append('Unchanged isolated materials were recreated during updates')
    if not data['shared'] or data['color'] != 'ff0000':
        failures.append('Ordinary copies stopped following their shared dynamic material')
    if data['disposed'] != 1 or not data['replacementIndependent'] or abs(data['replacementOpacity'] - .9) > .001:
        failures.append('Replacing an isolated source material must release its old owned copy')
    check('scene copies isolate only requested materials and reuse them', data, failures)
    stage(frame, 1)
    full_scale = frame.evaluate('__retrofit.model.scenes.get(4).water.root.children[0].scale.x')
    stage(frame, 5)
    data = frame.evaluate('''async () => {
      const scene = __retrofit.model.scenes.get(4), rotor = scene.ahu.parts.find(part => part.userData.role?.startsWith('rotor'));
      const angle = rotor?.rotation.z;
      await new Promise(resolve => setTimeout(resolve, 350));
      return {angle:scene.valve.pointer.rotation.y, water:scene.water.root.visible,
        supply:scene.supplyWater.root.visible, flowScale:scene.water.root.children[0].scale.x,
        readout:scene.readout.material.map.image.__drawnText,
        action:__retrofit.state.cloud.action, fanMoving:rotor ? rotor.rotation.z !== angle : null};
    }''')
    failures = []
    if abs(data['angle'] - math.radians(58.5)) > .001:
        failures.append(f'35% opening requires 58.5 degrees of closing travel, got {math.degrees(data["angle"]):.1f}')
    if not data['water'] or not data['supply'] or not .65 < data['flowScale'] < full_scale:
        failures.append('35% opening must retain reduced supply and return flow')
    if '35%' not in data['readout']:
        failures.append(f'Readout disagrees with 35% opening: {data["readout"]}')
    if not data['fanMoving']:
        failures.append('Reducing water-valve opening must retain the operating AHU fan')
    check('206 proportional valve retains 35% opening', data, failures)
    page.screenshot(path=str(args.output / '206-valve.png'))
    page.close()

    page, frame = open_node(browser, 237)
    quantity(page, frame, {'thermostats': 4})
    for number, expected in [(5, [False, True, True, True]), (4, [False] * 4), (1, [True] * 4)]:
        stage(frame, number)
        data = frame.evaluate(ROOMS)
        check(f'237 four rooms stage {number}', data, room_failures(data, expected))
        if number == 5:
            page.screenshot(path=str(args.output / '237-four-rooms.png'))
    page.close()

    page, frame = open_node(browser, 242)
    quantity(page, frame, {'rooms': 4})
    for progress, expected in [(.45, [False, False, True, True]), (1, [True] * 4)]:
        stage(frame, 5, progress)
        data = frame.evaluate(ROOMS)
        check(f'242 BA group output at {progress}', data, room_failures(data, expected, water=True))
    page.close()

    for node, values, key in [(206, {'ahus': 2, 'valves': 3}, 'oldValveRemoved'), (185, {'units': 2}, 'oldUnitRemoved')]:
        page, frame = open_node(browser, node)
        quantity(page, frame, values)
        stage(frame, 1)
        baseline = frame.evaluate(REMOVALS)
        step(frame, key)
        removed = frame.evaluate(REMOVALS)
        failures = []
        if not removed['objects'] or 'repeat' in removed['installed']:
            failures.append('Test must inspect a configured copy before repeat installation')
        originals = {obj['id']: obj for obj in baseline['objects']}
        for obj in removed['objects']:
            original = originals[obj['id']]
            if not obj['visible']:
                failures.append(f'Copy {obj["id"]}: old equipment disappeared before repeat')
            if any(abs(current - start) > .001 for current, start in zip(obj['position'], original['position'])):
                failures.append(f'Copy {obj["id"]}: old equipment moved during first-unit removal')
            before_opacity = [mat['opacity'] for mesh in original['meshes'] for mat in mesh['materials']]
            after_opacity = [mat['opacity'] for mesh in obj['meshes'] for mat in mesh['materials']]
            if before_opacity != after_opacity:
                failures.append(f'Copy {obj["id"]}: old equipment inherited first-unit fade; min opacity={min(after_opacity):.3f}')
        page.wait_for_timeout(300)
        stable = frame.evaluate(REMOVALS)
        material_ids = lambda value: [mat['id'] for obj in value['objects'] for mesh in obj['meshes'] for mat in mesh['materials']]
        if material_ids(removed) != material_ids(stable):
            failures.append('Copy material identities changed while the removal step was stationary')
        check(f'{node} other old equipment remains until repeat', {'baseline': baseline, 'removed': removed}, failures)
        page.screenshot(path=str(args.output / f'{node}-second-original.png'))
        step(frame, 'repeat')
        repeated = frame.evaluate(REMOVALS)
        check(f'{node} repeat removes other old equipment', repeated,
              ['Old copies remain visible after repeat'] if any(obj['visible'] for obj in repeated['objects']) else [])
        stage(frame, 1)
        restored = frame.evaluate(REMOVALS)
        check(f'{node} original state restores other old equipment', restored,
              ['Old copies did not restore after returning to original state'] if not all(obj['visible'] for obj in restored['objects']) else [])
        page.close()
    boundaries(browser)
    browser.close()

save()
failed = sum(not result['passed'] for result in results)
print(f'{len(results)} cases; {failed} failed; {len(errors)} runtime errors', flush=True)
sys.exit(1 if failed or errors else 0)
