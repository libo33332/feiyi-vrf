const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => { const amount = clamp(value); return amount * amount * (3 - 2 * amount); };

export function temperatureLinkageFrame(progress) {
  const normalized = clamp(progress);
  const cycle = normalized < .5 ? 0 : 1;
  const local = Math.min(1, normalized * 2 - cycle);
  const valveTravel = smooth((local - .52) / .14);
  const fanTravel = smooth((local - .68) / .12);
  const valveOpening = cycle ? 1 - valveTravel : valveTravel;
  const fanSpeed = cycle ? 1 - fanTravel : fanTravel;
  const temperature = cycle
    ? 26.5 - smooth(local / .2) + .3 * smooth((local - .8) / .2)
    : 28 - 1.5 * smooth((local - .8) / .2);
  return { cycle, local, temperature, humidity: 58, setpoint: 26, deadband: .5, valveOpening, fanSpeed, fanPower: 5.5 * fanSpeed };
}
