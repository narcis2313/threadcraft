import { countCharacters } from '../core/count.js';
import { formatPost } from '../core/thread.js';

export function formatThread(posts, config) {
  return posts.map((post, index) => formatPost(post, index, posts.length, config));
}

export function plainThread(posts, config) {
  return formatThread(posts, config).join('\n\n');
}

function markdownPost(text, index) {
  let fenceSize = 3;
  for (const match of text.matchAll(/`+/gu)) fenceSize = Math.max(fenceSize, match[0].length + 1);
  const fence = '`'.repeat(fenceSize);
  return `## Post ${index + 1}\n\n${fence}text\n${text}\n${fence}`;
}

export function createExport(type, posts, config) {
  if (type === 'txt') return { body: plainThread(posts, config), mime: 'text/plain', extension: type };
  const formatted = formatThread(posts, config);
  if (type === 'md') {
    const sections = formatted.map(markdownPost);
    return { body: ['# Thread', ...sections].join('\n\n'), mime: 'text/markdown', extension: type };
  }
  if (type === 'json') {
    const body = JSON.stringify({
      version: 1,
      config,
      posts: formatted.map((text, index) => ({
        number: index + 1,
        content: posts[index],
        text,
        characters: countCharacters(text),
      })),
    }, null, 2);
    return { body, mime: 'application/json', extension: type };
  }
  throw new RangeError('Unsupported export format.');
}

export function downloadExport(file) {
  const url = URL.createObjectURL(new Blob([file.body], { type: `${file.mime};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `threadcraft-thread.${file.extension}`;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
