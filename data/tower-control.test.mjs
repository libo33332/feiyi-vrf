import test from 'node:test';
import assert from 'node:assert/strict';

test('wet-bulb and approach calculations gate reduction on actual input conditions', async () => {
  const { wetBulbTemperature, towerControlDecision } = await import('./tower-control.js');
  assert.ok(Math.abs(wetBulbTemperature(30, 60) - 24) < .15);
  const input = { temperature: 30, humidity: 60, outletTemperature: 28, capacity: true, protectionReady: true };
  const safe = towerControlDecision(input);
  assert.equal(safe.permitted, true);
  assert.ok(Math.abs(safe.approach - 4) < .15);
  for (const change of [
    { outletTemperature: 33 }, { outletTemperature: 31 }, { humidity: 0 },
    { temperature: NaN }, { wetBulb: NaN }, { outletTemperature: 22 },
    { capacity: false }, { protectionReady: false },
  ]) assert.equal(towerControlDecision({ ...input, ...change }).permitted, false, JSON.stringify(change));
});
