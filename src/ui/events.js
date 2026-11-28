export function bindEvents(ui, actions) {
  ui.source.addEventListener('input', actions.source);
  ui.source.addEventListener('paste', actions.paste);
  ui.limit.addEventListener('input', actions.config);
  ui.position.addEventListener('change', actions.config);
  ui.format.addEventListener('change', actions.config);
  ui.generate.addEventListener('click', actions.generate);
  ui.example.addEventListener('click', actions.example);
  ui.add.addEventListener('click', actions.add);
  ui.previous.addEventListener('click', () => actions.page(-1));
  ui.next.addEventListener('click', () => actions.page(1));
  ui['copy-all'].addEventListener('click', actions.copyAll);
  ui['post-list'].addEventListener('input', (event) => {
    const post = event.target.closest('[data-index]');
    if (post && event.target.matches('.post-text')) {
      actions.edit(Number(post.dataset.index), event.target.value, post);
    }
  });
  ui['post-list'].addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const post = button.closest('[data-index]');
    actions.post(button.dataset.action, Number(post.dataset.index), button);
  });

  ui['settings-open'].addEventListener('click', () => ui.settings.showModal());
  ui.theme.addEventListener('change', actions.theme);
  ui['clear-open'].addEventListener('click', actions.clear);
  ui['export-open'].addEventListener('click', () => {
    ui['export-dialog'].returnValue = '';
    ui['export-dialog'].showModal();
  });
  ui['export-dialog'].addEventListener('close', () => {
    const type = ui['export-dialog'].returnValue;
    if (['txt', 'md', 'json'].includes(type)) actions.export(type);
  });
  ui['clipboard-dialog'].addEventListener('close', () => { ui['clipboard-text'].value = ''; });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') actions.flush();
  });
  window.addEventListener('pagehide', actions.flush);
  window.addEventListener('storage', actions.storageChanged);
}

export function confirmAction(ui, { title, detail, action }) {
  ui['confirm-title'].textContent = title;
  ui['confirm-detail'].textContent = detail;
  ui['confirm-action'].textContent = action;
  ui.confirm.returnValue = '';
  ui.confirm.showModal();
  return new Promise((resolve) => {
    ui.confirm.addEventListener('close', () => resolve(ui.confirm.returnValue === 'confirm'), { once: true });
  });
}
