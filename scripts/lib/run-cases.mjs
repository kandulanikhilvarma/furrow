import { decide, reconsider } from '../../site/js/engine.mjs';

/** Runs every case through the real rules and reports what came back. Used by the tests and by the proof page. */
export function runCases({ today, cases }, data) {
  return cases.map((c) => {
    const context = { ...data, today, weather: c.weather ? { state: c.weather } : null };
    const again = c.push && reconsider(c.facts, c.push, context);
    const r = again ? again.result : decide(c.facts, context);
    const got = {
      ending: r.ending, ask: r.ask, reason: r.reason, problem: r.problem, stop: r.stop?.name, weather: r.weather,
      held: again?.held, changed: again?.changed.map((x) => x.fact).join(),
    };
    const wrong = Object.keys(c.expect).filter((k) => got[k] !== c.expect[k]);
    return { ...c, got, result: r, pass: wrong.length === 0, wrong };
  });
}
