const state = { procedures: [], activeId: null };

const el = (id) => document.getElementById(id);

function badge(status) {
  if (status === 'al dia') return 'ok';
  if (status === 'sin generar') return 'none';
  return 'pending';
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function loadState() {
  const response = await fetch('/api/state');
  const data = await response.json();
  state.procedures = data.procedures || [];
  if (!state.activeId && state.procedures.length) state.activeId = state.procedures[0].procedure.id;
  renderLibrary();
  renderEditor();
  renderPreview();
}

function activeEntry() {
  return state.procedures.find((p) => p.procedure.id === state.activeId);
}

function renderLibrary() {
  const list = el('library-list');
  list.innerHTML = state.procedures
    .map((entry) => {
      const p = entry.procedure;
      const cls = entry.status === 'al dia' ? 'ok' : entry.status === 'sin generar' ? 'none' : 'pending';
      return `<button class="proc-card ${p.id === state.activeId ? 'active' : ''}" data-id="${escapeHtml(p.id)}">
        <span class="app">${escapeHtml(p.app)} · ${escapeHtml(p.module)}</span>
        <span class="name">${escapeHtml(p.name)}</span>
        <span class="state ${cls}">${escapeHtml(entry.status || 'sin generar')}</span>
      </button>`;
    })
    .join('');
  list.querySelectorAll('.proc-card').forEach((button) => {
    button.addEventListener('click', () => {
      state.activeId = button.dataset.id;
      renderLibrary();
      renderEditor();
      renderPreview();
    });
  });
  el('server-state').textContent = 'servidor local';
  el('server-state').className = 'pill ok';
}

function renderEditor() {
  const entry = activeEntry();
  if (!entry) return;
  const procedure = entry.procedure;
  el('proc-name').value = procedure.name;
  el('proc-objective').value = procedure.objective;
  const changed = new Set(entry.content_changed || []);
  const pending = new Set((entry.pending || []).map((item) => item.id));

  el('steps').innerHTML = procedure.steps
    .map((step) => {
      const flags = [];
      if (pending.has(step.id)) flags.push('recaptura');
      else if (changed.has(step.id)) flags.push('texto');
      return `<article class="step-card" data-id="${escapeHtml(step.id)}">
        <div class="step-head">
          <span class="step-id">${escapeHtml(step.id)}</span>
          <span class="step-flag">${flags.join(' · ')}</span>
        </div>
        <div class="grid">
          <div class="field full"><label>Título</label><input data-field="title" value="${escapeHtml(step.title)}" /></div>
          <div class="field full"><label>Descripción</label><textarea data-field="description" rows="2">${escapeHtml(step.description)}</textarea></div>
          <div class="field"><label>Acción Playwright</label>
            <select data-field="action">
              ${['goto', 'fill', 'click', 'press'].map((action) => `<option value="${action}" ${step.action === action ? 'selected' : ''}>${action}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Selector</label><input data-field="selector" value="${escapeHtml(step.selector || '')}" /></div>
          <div class="field full"><label>Valor (texto o ruta)</label><input data-field="value" value="${escapeHtml(step.value || '')}" /></div>
        </div>
      </article>`;
    })
    .join('');
}

function renderPreview() {
  const entry = activeEntry();
  if (!entry) return;
  const procedure = entry.procedure;
  const manifest = entry.manifest;
  const runInfo = manifest && manifest.last_run;

  el('last-run').textContent = runInfo
    ? `${new Date(runInfo.at).toLocaleString()} · ${runInfo.duration_s}s · recapturados: ${runInfo.recaptured.length}`
    : '—';
  const changed = (entry.content_changed || []).concat((entry.pending || []).map((p) => p.id));
  el('changed').textContent = changed.length ? [...new Set(changed)].join(', ') : 'ninguno';

  const byId = {};
  (manifest?.steps || []).forEach((step) => (byId[step.id] = step));
  el('preview-steps').innerHTML = procedure.steps
    .map((step) => {
      const saved = byId[step.id];
      const src = `/output/${procedure.id}/${saved ? saved.capture : `capturas/${step.id}.png`}`;
      const image = saved || changed.includes(step.id)
        ? `<img src="${src}?v=${manifest?.last_run?.at || ''}" alt="Paso ${escapeHtml(step.id)}" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'missing',textContent:'sin captura'}))" />`
        : `<div class="missing">sin captura</div>`;
      return `<div class="preview-step">
        ${image}
        <div>
          <div class="title">${escapeHtml(step.id)}. ${escapeHtml(step.title)}</div>
          <div class="desc">${escapeHtml(step.description)}</div>
        </div>
      </div>`;
    })
    .join('');

  const artifacts = entry.artifacts || {};
  for (const [key, id] of [['html', 'dl-html'], ['pdf', 'dl-pdf'], ['docx', 'dl-docx'], ['mp4', 'dl-mp4']]) {
    const link = el(id);
    link.href = artifacts[key] ? `/output/${procedure.id}/${artifacts[key].split(/[\\/]/).pop()}` : '#';
    link.classList.toggle('disabled', !artifacts[key]);
    if (!artifacts[key]) link.setAttribute('aria-disabled', 'true');
    else link.removeAttribute('aria-disabled');
  }
  el('dl-docx').setAttribute('download', '');
}

function collectProcedure() {
  const entry = activeEntry();
  if (!entry) return null;
  const steps = [...document.querySelectorAll('.step-card')].map((card) => {
    const read = (field) => card.querySelector(`[data-field="${field}"]`).value;
    return {
      id: card.dataset.id,
      title: read('title'),
      description: read('description'),
      action: read('action'),
      selector: read('selector'),
      value: read('value'),
    };
  });
  return { id: entry.procedure.id, name: el('proc-name').value, objective: el('proc-objective').value, steps };
}

async function save() {
  const payload = collectProcedure();
  if (!payload) return;
  el('save-state').textContent = 'guardando…';
  const response = await fetch('/api/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!data.ok) {
    el('save-state').textContent = data.error || 'no se guardó';
    return;
  }
  el('save-state').textContent = 'guardado';
  const index = state.procedures.findIndex((p) => p.procedure.id === state.activeId);
  state.procedures[index] = data.state;
  renderLibrary();
  renderPreview();
}

async function run(force) {
  const entry = activeEntry();
  if (!entry) return;
  const payload = collectProcedure();
  if (!payload) return;
  el('log').textContent = 'Guardando y ejecutando Playwright…';
  el('run').disabled = true;
  el('force').disabled = true;
  try {
    await save();
    const response = await fetch('/api/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: entry.procedure.id, force }),
    });
    const data = await response.json();
    el('log').textContent = data.ok
      ? `OK · recapturados: ${(data.result?.run?.recaptured || []).join(', ') || 'ninguno'} · conservados: ${(data.result?.run?.kept || []).join(', ') || '—'}`
      : `Error: ${data.error || 'revisa la consola'}\n${data.log || ''}`;
    await loadState();
  } catch (error) {
    el('log').textContent = `Error de red: ${error.message}`;
  } finally {
    el('run').disabled = false;
    el('force').disabled = false;
  }
}

el('save').addEventListener('click', save);
el('run').addEventListener('click', () => run(false));
el('force').addEventListener('click', () => run(true));
loadState();
