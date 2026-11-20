"""Exercise the visible line-47 rooms, rather than the hidden installation models."""
import argparse
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding='utf-8')
parser = argparse.ArgumentParser()
parser.add_argument('--url', default='http://127.0.0.1:5188')
parser.add_argument('--output', type=Path, required=True)
parser.add_argument('--counts', default='1,2,6')
parser.add_argument('--ways', default='0,1')
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
records, failures = [], []

SNAPSHOT = '''async () => {
  const visible = object => { for (let p = object; p; p = p.parent) if (!p.visible) return false; return true; };
  const root = __scene.world.children.find(object => object.name === 'scaled-guest-rooms' && visible(object));
  const { THREE, circuit, PIPES } = await import('/src/scene-kit.js');
  const within = (object, parent) => { for (let p=object; p; p=p.parent) if (p===parent) return true; return false; };
  const rooms = (root?.children ?? []).filter(room => room.name.startsWith('scaled-guest-room-') && visible(room)).map((room, index) => {
    const panels = [], air = [];
    room.traverseVisible(object => {
      if (object.name === 'F16G-panel') panels.push(object.userData.display);
      if (object.name === 'a6-room-air') object.traverse(child => { if (child.material?.uniforms?.uOn) air.push(child.material.uniforms.uOn.value); });
    });
    const valve = room.getObjectByName('a6-room-water-valve');
    const pipes = PIPES.filter(pipe => within(pipe.mesh, room));
    const supply = pipes.find(pipe => pipe.color === '#2f7fe0');
    const returning = pipes.find(pipe => pipe.color === '#ef8a26');
    return {name:room.name, panels, fan:room.getObjectByName('a6-room-fan')?.rotation.z ?? null,
      valve:valve?.rotation.y ?? null,
      valveDirection:valve && new THREE.Vector3(0, 0, 1).applyQuaternion(valve.getWorldQuaternion(new THREE.Quaternion())).toArray(), air,
      water:circuit(`a6-room-${index + 1}`).value,
      pipes:pipes.length,
      supply:supply?.points.map(point => point.toArray()), returning:returning?.points.map(point => point.toArray()),
      labelBounds:room.children.find(child => child.isCSS2DObject)?.element.getBoundingClientRect().toJSON(),
      label:room.children.filter(child => child.isCSS2DObject).map(child => child.element.innerText).join(' ')};
  });
  return {rooms, anchors:Object.fromEntries(Object.entries(__lib.LIB.plan.cloudAnchors()).map(([key,value]) =>
      [key, Array.isArray(value) ? {point:value} : {visible:visible(value), room:rooms.find(room => within(value, root.getObjectByName(room.name)))?.name}])),
    phase:document.querySelector('.cloud-interaction').dataset.phase,
    tracks:Array.from(document.querySelectorAll('.cloud-interaction > svg > path')).map(path => ({display:path.style.display,d:path.getAttribute('d')})),
    text:document.body.innerText};
}'''


def check(condition, message):
    if not condition:
        failures.append(message)


with sync_playwright() as api:
    browser = api.chromium.launch(headless=True, channel='chromium', args=['--enable-webgl', '--ignore-gpu-blocklist'])
    page = browser.new_page(viewport={'width': 1600, 'height': 1000}, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda message: errors.append(message.text) if '每帧更新出错' in message.text else None)
    page.goto(f'{args.url}/?node=47', wait_until='domcontentloaded')
    page.wait_for_function('document.querySelector("main iframe")?.contentWindow?.__lib?.LIB.open && !document.querySelector("main iframe").contentDocument.querySelector(".lib-veil")', timeout=120000)
    frame = page.locator('main iframe').element_handle().content_frame()
    frame.evaluate('window.__libSnap=true; __lib.pausePlayback(); __lib.S.tour.auto=false;')
    for count in map(int, args.counts.split(',')):
        for way in map(int, args.ways.split(',')):
            page.locator('[data-ui="scale"] input').first.fill(str(count))
            page.locator('[data-ui="scale"] input').first.press('Tab')
            label = f'{count} room(s), way {way + 1}'
            frame.evaluate('(way) => { __lib.setWay(way); __lib.setStage(5); }', way)
            page.wait_for_timeout(800)
            samples = []
            for time in [.5, 2.4, 3.8, 5.4]:
                frame.evaluate('(time)=>{__lib.LIB.fxT=time;__lib.LIB.fxStop=time;__lib.LIB.fxHold=true;}', time)
                page.wait_for_timeout(1200)
                sample = frame.evaluate(SNAPSHOT)
                samples.append(sample)
                check(len(sample['rooms']) == count, f'{label}: expected exactly {count} visible rooms')
                check(any(track['display'] != 'none' and track['d'] for track in sample['tracks']), f'{label}: {sample["phase"]} cloud path is missing')
                check(all(anchor.get('visible') and anchor.get('room') for anchor in sample['anchors'].values()), f'{label}: anchors must belong to visible rooms')
                for first_index, first in enumerate(sample['rooms']):
                    for second in sample['rooms'][first_index + 1:]:
                        a, b = first['labelBounds'], second['labelBounds']
                        overlap = min(a['right'], b['right']) - max(a['left'], b['left']) > 1 and min(a['bottom'], b['bottom']) - max(a['top'], b['top']) > 1
                        check(not overlap, f'{label}: {sample["phase"]} labels overlap between {first["name"]} and {second["name"]}')
                if count == 1:
                    check('4F' not in sample['text'], f'{label}: nonexistent 4F room is still described')
            before, after = samples[0], samples[-1]
            for index, (initial, final) in enumerate(zip(before['rooms'], after['rooms'])):
                check(len(initial['panels']) == len(final['panels']) == 1, f'{label}: room {index + 1} must show one thermostat')
                if not initial['panels'] or not final['panels']:
                    continue
                check(initial['panels'][0]['setpoint'] == (16 if index == 0 else 24) and initial['panels'][0]['running'], f'{label}: room {index + 1} initial display disagrees with the scenario')
                check(final['panels'][0]['powered'] and final['panels'][0]['running'] == (index == 0), f'{label}: room {index + 1} final display has the wrong run state')
                if index == 0:
                    check(final['panels'][0]['setpoint'] == 26, f'{label}: occupied room must be set to 26 C')
                check(initial['fan'] is not None and final['fan'] is not None, f'{label}: room {index + 1} fan animation is absent')
                check(initial['valve'] is not None and final['valve'] is not None, f'{label}: room {index + 1} water valve is absent')
                check(initial['pipes'] >= 2, f'{label}: room {index + 1} supply and return branches are absent')
                x = [-8.05, -8.05, -12.15, -12.15, -16.25, -16.25][index]
                close = lambda actual, wanted: actual is not None and all(abs(a - b) < .0001 for a, b in zip(actual, wanted))
                check(bool(initial.get('supply')) and close(initial['supply'][-1], [x, 2.82, -2.8]), f'{label}: room {index + 1} supply must flow into the coil supply port')
                check(bool(initial.get('returning')) and close(initial['returning'][0], [x, 2.82, -2.5]), f'{label}: room {index + 1} return must flow out of the coil return port')
                check(bool(initial.get('valveDirection')) and abs(initial['valveDirection'][0]) > .99, f'{label}: room {index + 1} open valve pointer must align with its x-axis pipe')
                check(bool(initial['air']) and min(initial['air']) > .9, f'{label}: room {index + 1} has no initial supply air')
                check(bool(final['air']) and (min(final['air']) > .9 if index == 0 else max(final['air']) < .02), f'{label}: room {index + 1} final airflow is incorrect')
                check(final['water'] > .9 if index == 0 else final['water'] < .06, f'{label}: room {index + 1} final water flow is incorrect')
                check(('26' in final['label'] and '运行' in final['label']) if index == 0 else ('停风' in final['label'] and '关阀' in final['label']), f'{label}: room {index + 1} label disagrees with equipment')
            page.wait_for_timeout(300)
            later = frame.evaluate(SNAPSHOT)
            for index, (final, next_frame) in enumerate(zip(after['rooms'], later['rooms'])):
                if final['fan'] is not None:
                    check(abs(next_frame['fan'] - final['fan']) > .01 if index == 0 else next_frame['fan'] == final['fan'], f'{label}: fan motion is inconsistent with occupancy')
                if final['valve'] is not None:
                    check(abs(final['valve']) < .01 if index == 0 else abs(final['valve'] - 1.5707963267948966) < .01, f'{label}: valve position is inconsistent with occupancy')
                    check(abs(final['valveDirection'][0 if index == 0 else 2]) > .99, f'{label}: room {index + 1} final valve pointer has the wrong mechanical direction')
            page.screenshot(path=str(args.output / f'47-{count}-way-{way + 1}.png'))
            records.append({'count':count, 'way':way, 'samples':samples})
            frame.evaluate('__lib.setStage(4); __lib.setStep(__lib.LIB.plan.steps.length - 1);')
            page.wait_for_timeout(1200)
            installation_labels = frame.locator('.tag-rule:visible').all_text_contents()
            thermostat_labels = [text for text in installation_labels if 'F16G' in text]
            check(len(thermostat_labels) == count, f'{label}: completed installation must label only the configured thermostats, got {thermostat_labels}')
            records[-1]['installationLabels'] = thermostat_labels
            if count == 6:
                page.locator('[data-ui="scale"] input').first.fill('1')
                page.locator('[data-ui="scale"] input').first.press('Tab')
                page.wait_for_timeout(1500)
                remaining_labels = [text for text in frame.locator('.tag-rule:visible').all_text_contents() if 'F16G' in text]
                check(len(remaining_labels) == 1, f'{label}: shrinking 6 to 1 leaves installation labels: {remaining_labels}')
                frame.evaluate('__lib.setStage(5)')
                page.wait_for_timeout(800)
                shrink_samples = []
                for time in [.5, 2.4, 3.8, 5.4]:
                    frame.evaluate('(time)=>{__lib.LIB.fxT=time;__lib.LIB.fxStop=time;__lib.LIB.fxHold=true;}', time)
                    page.wait_for_timeout(1200)
                    sample = frame.evaluate(SNAPSHOT)
                    shrink_samples.append(sample)
                    check([room['name'] for room in sample['rooms']] == ['scaled-guest-room-1'], f'{label}: shrinking 6 to 1 leaves extra visible rooms')
                    check(any(track['display'] != 'none' and track['d'] for track in sample['tracks']), f'{label}: after shrinking, {sample["phase"]} cloud path is missing')
                    check(all(anchor.get('visible') and anchor.get('room') == 'scaled-guest-room-1' for anchor in sample['anchors'].values()), f'{label}: cloud anchors retain a removed room after shrinking')
                    check('4F' not in sample['text'] and not any(f'房间 {number}' in sample['text'] for number in range(2, 7)), f'{label}: shrinking leaves removed-room labels')
                page.screenshot(path=str(args.output / f'47-shrink-6-to-1-way-{way + 1}.png'))
                records.append({'count':1, 'fromCount':6, 'way':way, 'installationLabels':remaining_labels, 'samples':shrink_samples})
    check(not errors, f'browser errors: {errors}')
    browser.close()

(args.output / 'evidence.json').write_text(json.dumps({'records':records, 'failures':failures, 'errors':errors}, ensure_ascii=False, indent=2), encoding='utf-8')
for failure in failures:
    print(f'FAIL: {failure}')
print(f'{len(records)} cases, {len(failures)} failures')
raise SystemExit(bool(failures))
