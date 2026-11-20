import test from 'node:test';
import assert from 'node:assert/strict';
import { cloudFrame } from './cloud-scenarios.js';

test('59 holds the branch valve until the execution step, then closes it', () => {
  const waiting = cloudFrame(59, 4.199, 5.8, { zones: 3 });
  assert.equal(waiting.action, 0, 'the decision step must not move the valve');
  assert.equal(waiting.phase, 'command');
  assert.ok(Math.abs(cloudFrame(59, 4.6, 5.8).action - .5) < 1e-9);
  assert.equal(cloudFrame(59, 5, 5.8).action, 1);
  assert.equal(cloudFrame(59, 5, 5.8).phase, 'feedback');
});

test('single-device feedback does not claim that absent rooms or branches are running', () => {
  assert.doesNotMatch(cloudFrame(47, 6, 6, { stats: 1 }).detail, /空房/);
  assert.doesNotMatch(cloudFrame(59, 6, 6, { zones: 1 }).detail, /其余分区/);
  assert.match(cloudFrame(59, 6, 6, { zones: 1 }).detail, /停机|最小流量/);
  assert.doesNotMatch(cloudFrame(237, 6, 6, { thermostats: 1 }).detail, /302/);
  assert.match(cloudFrame(237, 6, 6, { thermostats: 4 }).detail, /3 间/);
});

for (const line of [161, 169]) {
  test(`${line} reduces only with measured cooling margin and restores on high water temperature`, () => {
    const before = cloudFrame(line, 0, 12, { systems: 1, fans: 3 });
    const reduced = cloudFrame(line, 5.4, 12, { systems: 1, fans: 3 });
    const recovered = cloudFrame(line, 12, 12, { systems: 1, fans: 3 });
    assert.ok(reduced.towerControl, 'expose the actual decision inputs, not a timed animation alone');
    assert.equal(before.action, 0);
    assert.ok(Math.abs(reduced.towerControl.wetBulb - 24) < .15);
    assert.ok(Math.abs(reduced.towerControl.approach - 4) < .15);
    assert.equal(reduced.towerControl.permitted, true);
    assert.equal(reduced.action, 1);
    assert.ok(recovered.towerControl.outletTemperature > recovered.towerControl.outletLimit);
    assert.equal(recovered.towerControl.permitted, false);
    assert.equal(recovered.action, 0, 'high water temperature must restore cooling capacity');
    if (line === 169) {
      assert.equal(reduced.towerControl.frequency, 40);
      assert.equal(recovered.towerControl.frequency, 50);
    }
  });
}

test('161 keeps the only fan in each independent water circuit running', () => {
  const result = cloudFrame(161, 5.4, 12, { systems: 3, fans: 3 });
  assert.equal(result.action, 0);
  assert.equal(result.towerControl?.permitted, false);
});

test('cooling-tower reduction preserves every independent water circuit across supported quantities', async () => {
  const { towerStaging } = await import('./tower-staging.js');
  for (const line of [155, 161, 169]) {
    for (let systems = 1; systems <= 6; systems++) {
      for (let fans = systems; fans <= 8; fans++) {
        const quantity = { systems, fans };
        const staging = towerStaging(quantity);
        const reduced = cloudFrame(line, line === 155 ? 10 : 5.4, line === 155 ? 10 : 12, quantity);
        const stopped = line === 169 || reduced.action < .98 ? [] : staging.standby;
        assert.ok(staging.branches.every(branch => branch.some(fan => !stopped.includes(fan))), `${line}/${systems}/${fans}: a water circuit lost all fans`);
        if (line !== 169 && systems === fans) assert.equal(reduced.action, 0);
        if (line !== 155) {
          const restored = cloudFrame(line, 12, 12, quantity);
          assert.equal(restored.action, 0);
          assert.equal(restored.towerControl.frequency, 50);
        }
      }
    }
  }
});
