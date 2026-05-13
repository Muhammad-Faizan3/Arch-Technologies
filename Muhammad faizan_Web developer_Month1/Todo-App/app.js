  // ── State ──────────────────────────────────────────────────
  let tasks = [];
  let filter = 'all';
  let editingId = null;
  const STORAGE_KEY = 'mytasks_v1';

  // ── Persistence ────────────────────────────────────────────
  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) tasks = JSON.parse(raw);
    } catch (e) { tasks = []; }
  }

  function saveTasks() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); } catch (e) {}
  }

  // ── Helpers ────────────────────────────────────────────────
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  function escHtml(s) {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDate(ts) {
    return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  }

  // ── CRUD ───────────────────────────────────────────────────
  function addTask() {
    const input = document.getElementById('new-task');
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    const priority = document.getElementById('priority-select').value;
    tasks.unshift({ id: uid(), text, done: false, priority, created: Date.now() });
    saveTasks();
    input.value = '';
    input.focus();
    render();
  }

  function toggleDone(id) {
    const t = tasks.find(t => t.id === id);
    if (t) { t.done = !t.done; saveTasks(); render(); }
  }

  function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    if (editingId === id) editingId = null;
    render();
  }

  function startEdit(id) {
    editingId = id;
    render();
    setTimeout(() => {
      const el = document.getElementById('edit-' + id);
      if (el) { el.focus(); el.select(); }
    }, 0);
  }

  function saveEdit(id) {
    const el = document.getElementById('edit-' + id);
    if (!el) return;
    const val = el.value.trim();
    if (val) {
      const t = tasks.find(t => t.id === id);
      if (t) t.text = val;
      saveTasks();
    }
    editingId = null;
    render();
  }

  function clearDone() {
    tasks = tasks.filter(t => !t.done);
    saveTasks();
    render();
  }

  // ── Filtering ──────────────────────────────────────────────
  function setFilter(f, btn) {
    filter = f;
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    render();
  }

  function filteredTasks() {
    if (filter === 'all')     return tasks;
    if (filter === 'pending') return tasks.filter(t => !t.done);
    if (filter === 'done')    return tasks.filter(t => t.done);
    return tasks.filter(t => t.priority === filter);
  }

  // ── Render ─────────────────────────────────────────────────
  function render() {
    const list = document.getElementById('task-list');
    const visible = filteredTasks();
    const done = tasks.filter(t => t.done);

    // Update stats
    document.getElementById('stat-total').textContent   = tasks.length;
    document.getElementById('stat-pending').textContent = tasks.filter(t => !t.done).length;
    document.getElementById('stat-done').textContent    = done.length;
    document.getElementById('clear-done-row').style.display = done.length > 0 ? 'block' : 'none';

    if (!visible.length) {
      list.innerHTML = '<div class="empty-state">No tasks here yet — add one above.</div>';
      return;
    }

    list.innerHTML = visible.map(t => {
      const isEditing = editingId === t.id;
      return `
        <div class="task-card${t.done ? ' done' : ''}" data-id="${t.id}">
          <div class="priority-dot p-${t.priority}"></div>

          <div class="checkbox${t.done ? ' checked' : ''}"
               onclick="toggleDone('${t.id}')"
               role="checkbox" aria-checked="${t.done}"
               tabindex="0"
               onkeydown="if(event.key==='Enter'||event.key===' ')toggleDone('${t.id}')">
            <svg width="11" height="9" viewBox="0 0 11 9" fill="none">
              <path d="M1 4L4 7.5L10 1" stroke="#faf9f6" stroke-width="2"
                    stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>

          <div class="task-body">
            ${isEditing
              ? `<input class="task-edit-input" id="edit-${t.id}"
                        value="${escHtml(t.text)}"
                        onblur="saveEdit('${t.id}')"
                        onkeydown="if(event.key==='Enter')saveEdit('${t.id}');
                                   if(event.key==='Escape'){editingId=null;render();}" />`
              : `<div class="task-text">${escHtml(t.text)}</div>`
            }
            <div class="task-meta">
              <span class="task-date">${formatDate(t.created)}</span>
              <span class="priority-badge pb-${t.priority}">
                ${t.priority.charAt(0).toUpperCase() + t.priority.slice(1)}
              </span>
            </div>
          </div>

          <div class="task-actions">
            ${!isEditing ? `
              <button class="icon-btn" onclick="startEdit('${t.id}')"
                      title="Edit" aria-label="Edit task">
                <svg width="13" height="13" viewBox="0 0 14 14" fill="none"
                     stroke="currentColor" stroke-width="1.6"
                     stroke-linecap="round" stroke-linejoin="round">
                  <path d="M10 2l2 2-7 7H3v-2L10 2z"/>
                </svg>
              </button>` : ''}
            <button class="icon-btn del" onclick="deleteTask('${t.id}')"
                    title="Delete" aria-label="Delete task">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none"
                   stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
                <line x1="1" y1="1" x2="11" y2="11"/>
                <line x1="11" y1="1" x2="1" y2="11"/>
              </svg>
            </button>
          </div>
        </div>`;
    }).join('');
  }

  // ── Init ───────────────────────────────────────────────────
  document.getElementById('new-task').addEventListener('keydown', e => {
    if (e.key === 'Enter') addTask();
  });

  document.getElementById('today-date').textContent = new Date().toLocaleDateString('en-GB', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  loadTasks();
  render();