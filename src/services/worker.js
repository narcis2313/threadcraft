import { measureText } from '../core/count.js';
import { splitThread } from '../core/thread.js';

let cached;

self.addEventListener('message', ({ data: { id, source, config, generate } }) => {
  if (cached?.source !== source) cached = { source, stats: measureText(source) };
  const { stats } = cached;
  let posts;
  let error = '';
  if (config) {
    try {
      const key = JSON.stringify(config);
      if (cached.configKey !== key) {
        cached.posts = splitThread(source, config);
        cached.configKey = key;
      }
      posts = cached.posts;
    } catch (failure) {
      error = failure.message;
    }
  }
  self.postMessage({ id, stats, estimate: posts?.length, posts: generate ? posts : undefined, error });
});
