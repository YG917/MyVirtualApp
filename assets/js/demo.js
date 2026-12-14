/* Standalone, memory-only model. No SDK, network calls, storage or real credentials. */
(() => {
  const root = document.querySelector('#demo');
  const find = selector => root.querySelector(selector);
  const tasks = find('#tasks');
  const form = find('#new-task');
  const input = form.querySelector('input');
  const picker = find('#scenario');
  const power = find('#power');
  const remove = find('#remove');
  const switches = document.querySelectorAll('[data-space]');
  const undo = [];

  function instance(items) {
    return {
      state: 'running', scenario: 'normal', action: 'launch', draft: '',
      tasks: items.map((label, index) => ({ label, done: index === 0 }))
    };
  }
  function initial() {
    return [
      instance(['整理需求清单', '评审新版设计', '准备周五演示']),
      instance(['给绿植浇水', '去书店取书', '预订周末球场'])
    ];
  }
  let spaces = initial();
  let active = 0;

  // Feedback always belongs to the same user as the displayed list.
  function explain(action) {
    let call, status, note, reference;
    switch (action) {
      case 'stop':
        reference = 'stopClone';
        call = 'ShadowSpace.stopClone(pkg, userId);';
        status = '停止请求已提交';
        note = '保留分身和待办数据。';
        break;
      case 'create':
        reference = 'createClone';
        call = 'CloneInfo clone =\n    ShadowSpace.createClone(pkg, userId);';
        status = '已登记';
        note = '新分身已登记，清单为空。';
        break;
      case 'delete':
        reference = 'deleteClone';
        call = 'ShadowSpace.deleteClone(pkg, userId);\n\n// 稍后重新读取登记列表\nList<CloneInfo> clones = ShadowSpace.getClones();';
        status = '登记已移除';
        note = '该空间的示例清单已清空。';
        break;
      default:
        reference = 'launchCloneWithDecision';
        call = 'LaunchDecision decision =\n    ShadowSpace.launchCloneWithDecision(\n        pkg, userId);';
        if (action === 'queued') {
          status = 'QUEUED';
          note = 'MAINTENANCE_DRAINING · 维护结束后自动提交。';
        } else if (action === 'refused') {
          status = 'REJECTED';
          note = 'STOPPING · 旧进程仍在退出，启动请求被拒绝。';
        } else {
          status = 'SUBMITTED';
          note = '已向系统提交启动请求。';
        }
    }
    const code = find('#demo-code');
    code.textContent = 'String pkg = "dev.example.tasks";\nint userId = ' + active + ';\n\n' + call;
    highlightExample(code);
    find('#outcome').textContent = status;
    find('#outcome').dataset.tone = action === 'queued' || action === 'refused' ? 'warn' : 'ok';
    find('#meaning').textContent = note;
    find('#related').href = 'docs.html#' + reference;
  }

  function renderTasks(model) {
    tasks.replaceChildren();
    for (const task of model.tasks) {
      const row = document.createElement('li');
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = task.done;
      box.addEventListener('change', () => { task.done = box.checked; });
      const name = document.createElement('span');
      name.textContent = task.label;
      label.append(box, name);
      row.append(label);
      tasks.append(row);
    }
    input.value = model.draft;
    form.hidden = model.tasks.length >= 20;
  }

  function render() {
    const model = spaces[active];
    const state = model.state;
    const running = state === 'running';
    for (const button of root.querySelectorAll('[data-space]')) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.space) === active));
    }
    find('#identity').textContent = 'dev.example.tasks · user ' + active;
    const view = {
      running: ['运行中', '停止分身', ''],
      stopped: ['已停止', '启动分身', model.tasks.length + ' 条待办已保留。'],
      created: ['已登记', '启动分身', '新分身已登记。'],
      queued: ['排队中', '结束维护', '维护期间保留启动请求。'],
      deleted: ['未登记', '重新创建', '该空间的清单已清空。']
    }[state];
    find('#state').textContent = view[0];
    find('#state').toggleAttribute('data-idle', !running);
    power.textContent = view[1];
    power.classList.toggle('primary', !running);
    remove.hidden = state === 'queued';
    remove.textContent = state === 'deleted' ? '撤销演示操作' : '删除分身';
    find('#task-area').hidden = !running;
    find('#paused').hidden = running;
    find('#paused-note').textContent = view[2];
    picker.parentElement.hidden = state !== 'stopped' && state !== 'created';
    picker.value = model.scenario;
    renderTasks(model);
    explain(model.action);
  }

  switches.forEach(control => control.addEventListener('click', () => {
    active = Number(control.dataset.space);
    render();
  }));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const model = spaces[active];
    const label = input.value.trim();
    if (!label || model.tasks.length >= 20 || model.state !== 'running') return;
    model.tasks.push({ label, done: false });
    model.draft = '';
    renderTasks(model);
    tasks.scrollTop = tasks.scrollHeight;
    if (!form.hidden) input.focus();
  });
  input.addEventListener('input', () => { spaces[active].draft = input.value; });
  picker.addEventListener('change', () => { spaces[active].scenario = picker.value; });
  power.addEventListener('click', () => {
    const model = spaces[active];
    if (model.state === 'running') {
      model.action = 'stop';
      model.state = 'stopped';
      model.scenario = 'normal';
    } else if (model.state === 'deleted') {
      undo[active] = null;
      model.state = 'created';
      model.action = 'create';
    } else if (model.state === 'queued' || model.scenario === 'normal') {
      model.state = 'running';
      model.action = 'launch';
    } else {
      model.action = model.scenario;
      if (model.scenario === 'queued') model.state = 'queued';
    }
    render();
  });
  remove.addEventListener('click', () => {
    if (spaces[active].state === 'deleted') {
      spaces[active] = undo[active];
      undo[active] = null;
    } else {
      undo[active] = spaces[active];
      spaces[active] = { ...instance([]), state: 'deleted', action: 'delete' };
    }
    render();
    power.focus({ preventScroll: true });
  });
  find('#reset').addEventListener('click', () => {
    active = 0;
    undo.length = 0;
    spaces = initial();
    render();
  });
  render();
  root.querySelectorAll('.js-only').forEach(el => el.classList.remove('js-only'));
})();
