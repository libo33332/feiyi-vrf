export const BA_ROOM_POINTS = ['室温', '设定温度', '开关命令', '风速命令', '水阀命令', '温控器状态'];

const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => { const amount = clamp(value); return amount * amount * (3 - 2 * amount); };

export function baRoomFrame(progress, roomCount = 4) {
  const count = Math.max(1, Math.min(12, Math.round(Number(roomCount) || 4)));
  const normalized = clamp(progress), cycle = normalized < .5 ? 0 : 1;
  const local = Math.min(1, normalized * 2 - cycle);
  const action = smooth((local - .52) / .28);
  const rooms = Array.from({ length: count }, (_, index) => {
    const groupIndex = Math.floor(index / 2);
    const selected = groupIndex === 0;
    const output = selected ? cycle ? action : 1 - action : 1;
    const setpoint = selected && !(cycle && local >= .52) ? 24 + index % 2 : 26;
    const temperature = selected ? cycle ? 28 - 1.2 * action : 26.5 + action : 26.8;
    const status = !selected ? '其他组 · 保持运行'
      : output < .02 ? cycle ? '等待群组开启' : '群组已关闭'
      : output > .98 ? cycle ? '群组开启 · 26℃' : '等待群组关闭'
      : cycle ? '同组同步开启' : '同组同步关闭';
    return { index, name: `${3 + groupIndex}0${index % 2 + 1}`, groupIndex, groupName: `${3 + groupIndex}F 客房组`, selected, temperature, setpoint, output, valveOpening: output, fanRunning: output > .02, status };
  });
  return { cycle, local, action, rooms, target: 0, targets: rooms.filter(room => room.selected).map(room => room.index), groupCount: Math.ceil(count / 2), groupName: '3F 客房组', pointCount: count * BA_ROOM_POINTS.length, runningCount: rooms.filter(room => room.fanRunning).length };
}
