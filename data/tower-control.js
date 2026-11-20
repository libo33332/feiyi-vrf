import { towerStaging } from './tower-staging.js';

const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => { const amount = clamp(value); return amount * amount * (3 - 2 * amount); };

// Stull (2011), near sea-level pressure. Used only for labelled demonstration inputs.
export function wetBulbTemperature(temperature, humidity) {
  if (!Number.isFinite(temperature) || temperature < -20 || temperature > 50
    || !Number.isFinite(humidity) || humidity < 5 || humidity > 99) return NaN;
  return temperature * Math.atan(.151977 * Math.sqrt(humidity + 8.313659))
    + Math.atan(temperature + humidity) - Math.atan(humidity - 1.676331)
    + .00391838 * humidity ** 1.5 * Math.atan(.023101 * humidity) - 4.686035;
}

export function towerControlDecision({ temperature, humidity, wetBulb = wetBulbTemperature(temperature, humidity), outletTemperature, capacity, protectionReady }) {
  const approach = outletTemperature - wetBulb;
  const outletLimit = 31, approachTarget = 5, approachLimit = 4.5;
  const valid = Number.isFinite(wetBulb) && Number.isFinite(outletTemperature) && approach >= 0;
  const permitted = valid && !!capacity && !!protectionReady && outletTemperature <= outletLimit && approach <= approachLimit;
  return { temperature, humidity, wetBulb, outletTemperature, approach, outletLimit, approachTarget, approachLimit, valid, capacity, permitted };
}

export function towerControlFrame(line, progress, quantity = {}) {
  const staging = towerStaging(quantity);
  const cycle = progress < .5 ? 0 : 1;
  const sampleTime = Math.min(1, progress * 2 - cycle);
  const variableSpeed = Number(line) === 169;
  const capacity = variableSpeed || staging.standby.length > 0;
  const outletTemperature = cycle ? 28 + 4.5 * smooth(sampleTime / .2) : 32 - 4 * smooth(sampleTime / .36);
  const decision = towerControlDecision({
    temperature: 30, humidity: 60, ...(variableSpeed ? { wetBulb: 24 } : {}),
    outletTemperature, capacity, protectionReady: true,
  });
  const previous = towerControlDecision({ temperature: 30, humidity: 60, ...(variableSpeed ? { wetBulb: 24 } : {}), outletTemperature: 28, capacity, protectionReady: true });
  const recovery = cycle === 1 && !decision.permitted;
  const action = cycle
    ? previous.permitted ? 1 - smooth((sampleTime - .2) / .32) : 0
    : decision.permitted ? smooth((sampleTime - .52) / .28) : 0;
  // Recovery is a local protection action; remap its interval to the shared signal phases.
  const local = !cycle ? sampleTime : sampleTime < .2 ? sampleTime
    : sampleTime < .52 ? .52 + (sampleTime - .2) / .32 * .28
    : .8 + (sampleTime - .52) / .48 * .2;
  return { ...decision, cycle, local, action, recovery, variableSpeed, frequency: 50 - 10 * action, staging };
}
