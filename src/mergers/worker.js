// Runs the full encounter off the main thread, so the page keeps moving while it is worked out.
import { simulate } from './sim.js';

onmessage = (e) => {
  const { id, set, n } = e.data, t0 = performance.now(), s = simulate({ ...set, n });
  postMessage({ id, sim: s, ms: performance.now() - t0 }, [s.pos.buffer, s.owner.buffer, s.start.buffer, s.c1.buffer, s.c2.buffer, s.sep.buffer, s.speed.buffer]);
};
