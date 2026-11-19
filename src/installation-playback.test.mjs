import test from 'node:test';
import assert from 'node:assert/strict';
import { createInstallationPlayback } from './installation-playback.js';

function scene(context, stage, step = 0) {
  let now = 0, moving = false;
  const previousDocument = globalThis.document;
  const document = Object.assign(new EventTarget(), { hidden: false });
  globalThis.document = document;
  context.after(() => {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  });
  context.mock.method(performance, 'now', () => now);
  const state = { stage, step };
  const library = { open: true };
  const plan = { stages: { 2: { say: '确认现场' } }, steps: [{ duration: 3, show: ['sensor'] }, { duration: 4, show: ['valve'] }] };
  const setStep = next => {
    state.stage = 4;
    state.step = next;
    playback.reset(true);
  };
  const playback = createInstallationPlayback(state, library, {
    stages: [2, 4], plan: () => plan, setStep,
    advance: () => setStep(0), finish: () => { state.stage = 6; },
    refresh: () => {}, isMoving: () => moving,
  });
  playback.reset(true);
  return {
    state, library, playback, document, setStep,
    move: value => { moving = value; },
    tick: seconds => { now += seconds * 1000; playback.tick(); },
  };
}

test('现场预设等待手动进入施工，不按时间跳转', context => {
  const view = scene(context, 2);
  view.tick(60);
  assert.equal(view.state.stage, 2);
  view.setStep(0);
  assert.equal(view.state.stage, 4);
  assert.equal(view.state.step, 0);
});

test('当前安装动作自动完成，停留至用户手动选择下一步', context => {
  const view = scene(context, 4);
  view.tick(.5);
  assert.ok(view.library.installElapsed > 0);
  view.tick(60);
  assert.equal(view.state.stage, 4);
  assert.equal(view.state.step, 0);
  assert.ok(view.library.installElapsed >= 3);
  assert.equal(view.state.playback.complete, true);
  const completedTime = view.library.installElapsed;
  view.tick(60);
  assert.equal(view.library.installElapsed, completedTime);
  view.setStep(1);
  view.tick(.5);
  assert.equal(view.state.step, 1);
  assert.ok(view.library.installElapsed > 0 && view.library.installElapsed < 4);
});

test('最后一个安装动作完成后不跳到配套数量', context => {
  const view = scene(context, 4, 1);
  view.tick(60);
  assert.equal(view.state.stage, 4);
  assert.equal(view.state.step, 1);
  assert.equal(view.state.playback.complete, true);
});

test('暂停和继续只影响当前动作，重放保持当前步骤', context => {
  const view = scene(context, 4, 1);
  view.tick(.5);
  view.playback.toggle();
  const pausedTime = view.library.installElapsed;
  view.tick(30);
  assert.equal(view.library.installElapsed, pausedTime);
  view.playback.toggle();
  view.tick(.5);
  assert.ok(view.library.installElapsed > pausedTime);
  view.tick(60);
  view.playback.toggle();
  assert.equal(view.state.stage, 4);
  assert.equal(view.state.step, 1);
  assert.equal(view.library.installElapsed, 0);
});

test('镜头定位和后台页面不跳过安装动作', context => {
  const view = scene(context, 4);
  view.move(true);
  view.tick(60);
  assert.equal(view.library.installElapsed, 0);
  view.move(false);
  view.tick(.3);
  view.document.hidden = true;
  view.tick(60);
  assert.equal(view.library.installElapsed, 0);
  view.document.hidden = false;
  view.tick(.5);
  assert.ok(view.library.installElapsed > 0 && view.library.installElapsed < 3);
  assert.equal(view.state.step, 0);
});

for (const status of ['paused', 'complete']) {
  test(`${status} 时手动调整视角后，定位状态正常结束`, context => {
    const view = scene(context, 4);
    if (status === 'complete') view.tick(60);
    else view.playback.pause();
    const elapsed = view.library.installElapsed;
    view.move(true);
    view.playback.holdForView();
    view.tick(1);
    assert.equal(view.library.presentationMoving, true);
    view.move(false);
    view.tick(.3);
    view.tick(.1);
    assert.equal(view.library.presentationMoving, false);
    assert.equal(view.library.installElapsed, elapsed);
    assert.equal(view.state.step, 0);
  });
}
