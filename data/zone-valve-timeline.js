export const ZONE_VALVE_TIMELINE = { duration: 5.8, upload: 1.8, decide: 3.2, command: 4.2, execute: 5 };

export function zoneValveProgress(progress) {
  const timing = ZONE_VALVE_TIMELINE;
  const time = progress * timing.duration;
  const stops = [[0, 0], [timing.upload, .2], [timing.decide, .36], [timing.command, .52], [timing.execute, .8], [timing.duration, 1]];
  for (let index = 1; index < stops.length; index++) {
    const [end, value] = stops[index];
    const [start, previous] = stops[index - 1];
    if (time < end) return previous + (time - start) / (end - start) * (value - previous);
  }
  return 1;
}
