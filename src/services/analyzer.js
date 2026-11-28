export function createAnalyzer(onResult, onError) {
  let worker;
  let queued;
  let active;

  function fail() {
    const failed = active;
    worker?.terminate();
    worker = undefined;
    active = undefined;
    if (failed) onError(failed.id);
    sendNext();
  }

  function sendNext() {
    if (active || !queued) return;
    active = queued;
    queued = undefined;
    try {
      if (!worker) {
        worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data }) => {
          active = undefined;
          onResult(data);
          sendNext();
        };
        worker.onerror = fail;
        worker.onmessageerror = fail;
      }
      worker.postMessage(active);
    } catch {
      fail();
    }
  }

  return (data) => {
    queued = data;
    sendNext();
  };
}
