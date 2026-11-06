export function createTimeline({ onReset, onStep, onChange = () => {} }) {
  let story;
  let index = -1;
  let elapsed = 0;
  let status = "idle";
  const snapshot = () => ({ id: story?.id, index, elapsed, status });
  const notify = () => onChange(snapshot());
  function enter(nextIndex) {
    index = nextIndex;
    elapsed = 0;
    onStep(story.steps[index], index, story);
    notify();
  }
  function select(nextStory) {
    story = nextStory;
    index = -1;
    elapsed = 0;
    status = "idle";
    onReset(story);
    notify();
  }
  function play() {
    onReset(story);
    status = "playing";
    enter(0);
  }
  function tick(delta) {
    if (status !== "playing" || !Number.isFinite(delta) || delta <= 0) return;
    elapsed += delta;
    while (status === "playing" && elapsed >= story.steps[index].duration) {
      const remainder = elapsed - story.steps[index].duration;
      if (index === story.steps.length - 1) {
        elapsed = story.steps[index].duration;
        status = "complete";
        notify();
      } else {
        enter(index + 1);
        elapsed = remainder;
      }
    }
  }
  function pause() {
    if (status === "playing" || status === "complete") status = "paused";
    else if (status === "paused") status = "playing";
    notify();
  }
  function next() {
    if (index < 0 || status === "complete" || status === "manual") play();
    else if (index < story.steps.length - 1) enter(index + 1);
    else status = "complete";
    if (status === "playing") status = "paused";
    notify();
  }
  function cancel() {
    status = "manual";
    elapsed = 0;
    notify();
  }
  return { select, play, tick, pause, next, cancel, snapshot };
}
