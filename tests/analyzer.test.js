import assert from 'node:assert/strict';
import test from 'node:test';
import { createAnalyzer } from '../src/services/analyzer.js';

test('worker failure reports the active request and preserves the newest queued request', (t) => {
  const workers = [];
  class FakeWorker {
    constructor() { workers.push(this); }
    postMessage(request) { this.active = request; }
    terminate() { this.terminated = true; }
  }
  const original = Object.getOwnPropertyDescriptor(globalThis, 'Worker');
  globalThis.Worker = FakeWorker;
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'Worker', original);
    else delete globalThis.Worker;
  });

  const results = [];
  const failures = [];
  const analyze = createAnalyzer((result) => results.push(result), (id) => failures.push(id));
  analyze({ id: 1 });
  analyze({ id: 2 });
  analyze({ id: 3 });

  assert.equal(workers.length, 1);
  assert.equal(workers[0].active.id, 1);
  workers[0].onerror();
  assert.deepEqual(failures, [1]);
  assert.equal(workers[0].terminated, true);
  assert.equal(workers[1].active.id, 3);
  workers[1].onmessage({ data: { id: 3 } });
  assert.deepEqual(results, [{ id: 3 }]);
});
