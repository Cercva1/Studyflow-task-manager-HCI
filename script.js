const DEFAULT_TASKS = [
  {
    id: 'task-1',
    title: 'Submit HCI report draft',
    course: 'Human-Computer Interaction',
    deadline: '2026-04-19',
    status: 'urgent',
    description: 'Finalize the report summary, add screenshots of the interface, and prepare short defense notes.',
    checklist: [
      { text: 'Home page screenshot taken', done: true },
      { text: 'Tasks page screenshot taken', done: true },
      { text: 'Slides edited and checked', done: false },
      { text: 'Presentation practice completed', done: false }
    ]
  },
  {
    id: 'task-2',
    title: 'Prepare math exercises',
    course: 'Mathematics',
    deadline: '2026-04-20',
    status: 'progress',
    description: 'Review formulas and finish the last two practice tasks.',
    checklist: [
      { text: 'Review lecture notes', done: true },
      { text: 'Solve exercise 5', done: false },
      { text: 'Solve exercise 6', done: false }
    ]
  },
  {
    id: 'task-3',
    title: 'Read software engineering chapter',
    course: 'Software Engineering',
    deadline: '2026-04-18',
    status: 'done',
    description: 'Finished chapter notes and highlighted main concepts.',
    checklist: [
      { text: 'Read chapter', done: true },
      { text: 'Write notes', done: true }
    ]
  },
  {
    id: 'task-4',
    title: 'Upload prototype to GitHub',
    course: 'Project Work',
    deadline: '2026-04-19',
    status: 'urgent',
    description: 'Push the final prototype files and copy the repository link to the cover page.',
    checklist: [
      { text: 'Commit latest changes', done: false },
      { text: 'Push repository', done: false },
      { text: 'Copy GitHub link', done: false }
    ]
  }
];

function getTasks() {
  const stored = localStorage.getItem('studyflow_tasks');
  if (!stored) {
    localStorage.setItem('studyflow_tasks', JSON.stringify(DEFAULT_TASKS));
    return [...DEFAULT_TASKS];
  }
  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) && parsed.length ? parsed : [...DEFAULT_TASKS];
  } catch {
    localStorage.setItem('studyflow_tasks', JSON.stringify(DEFAULT_TASKS));
    return [...DEFAULT_TASKS];
  }
}

function saveTasks(tasks) {
  localStorage.setItem('studyflow_tasks', JSON.stringify(tasks));
}

function statusLabel(status) {
  if (status === 'urgent') return 'Urgent';
  if (status === 'progress') return 'In progress';
  return 'Completed';
}

function normalizeStatus(value) {
  const lower = String(value || '').toLowerCase();
  if (lower.includes('urgent')) return 'urgent';
  if (lower.includes('progress')) return 'progress';
  if (lower.includes('complete') || lower.includes('done')) return 'done';
  return 'progress';
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(dateStr) {
  if (!dateStr) return 'No deadline';
  const date = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function renderTaskCard(task) {
  return `
    <div class="task-card" data-status="${escapeHtml(task.status)}" data-id="${escapeHtml(task.id)}">
      <div class="task-top">
        <div>
          <h3>${escapeHtml(task.title)}</h3>
          <p class="muted small">Due ${escapeHtml(formatDate(task.deadline))} • ${escapeHtml(task.course)}</p>
        </div>
        <span class="tag ${escapeHtml(task.status)}">${escapeHtml(statusLabel(task.status))}</span>
      </div>
      <p class="muted">${escapeHtml(task.description)}</p>
      <div class="task-actions-row">
        <label class="task-check-toggle">
          <input type="checkbox" class="complete-checkbox" data-id="${escapeHtml(task.id)}" ${task.status === 'done' ? 'checked' : ''} />
          <span>Completed</span>
        </label>
        <div class="btns" style="margin-top:0">
          <a class="btn btn-secondary" href="task-details.html?id=${encodeURIComponent(task.id)}">Open details</a>
        </div>
      </div>
    </div>
  `;
}

function updateHomeStats() {
  const statsBox = document.getElementById('homeStats');
  if (!statsBox) return;
  const tasks = getTasks();
  const pending = tasks.filter(task => task.status !== 'done').length;
  const urgent = tasks.filter(task => task.status === 'urgent').length;
  const completed = tasks.filter(task => task.status === 'done').length;
  statsBox.innerHTML = `
    <div class="stat">
      <div class="muted small">Pending tasks</div>
      <div class="num">${pending}</div>
    </div>
    <div class="stat">
      <div class="muted small">Urgent</div>
      <div class="num">${urgent}</div>
    </div>
    <div class="stat">
      <div class="muted small">Completed</div>
      <div class="num">${completed}</div>
    </div>
  `;
}

function applyTaskFilters() {
  const search = document.getElementById('taskSearch');
  const q = (search?.value || '').toLowerCase().trim();
  const currentFilter = document.querySelector('[data-filter].active')?.dataset.filter || 'all';
  document.querySelectorAll('.task-card[data-status]').forEach(card => {
    const text = card.innerText.toLowerCase();
    const visibleBySearch = text.includes(q);
    const filterMatch = currentFilter === 'all' || card.dataset.status === currentFilter;
    card.style.display = visibleBySearch && filterMatch ? 'block' : 'none';
  });
}

function renderTasksPage() {
  const container = document.getElementById('tasksContainer');
  if (!container) return;
  const tasks = getTasks();
  if (!tasks.length) {
    container.innerHTML = '<div class="help">No tasks yet. Add a new task using the form.</div>';
    return;
  }
  container.innerHTML = tasks.map(renderTaskCard).join('');
  applyTaskFilters();

  container.querySelectorAll('.complete-checkbox').forEach(box => {
    box.addEventListener('change', () => {
      const tasks = getTasks();
      const task = tasks.find(item => item.id === box.dataset.id);
      if (!task) return;
      task.status = box.checked ? 'done' : 'progress';
      task.checklist = (task.checklist || []).map((item, index) => index === 0 ? { ...item, done: box.checked } : item);
      saveTasks(tasks);
      renderTasksPage();
      updateHomeStats();
    });
  });
}

function attachTaskForm() {
  const form = document.getElementById('taskForm');
  const notice = document.getElementById('successNotice');
  if (!form) return;

  form.addEventListener('reset', () => {
    form.querySelectorAll('.input, select, textarea').forEach(field => {
      field.style.borderColor = 'rgba(255,255,255,0.08)';
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('taskTitle');
    const course = document.getElementById('taskCourse');
    const deadline = document.getElementById('taskDeadline');
    const status = document.getElementById('taskStatus');
    const description = document.getElementById('taskDescription');
    const fields = [title, course, deadline, status, description];

    let valid = true;
    fields.forEach(field => {
      if (!field.value.trim()) {
        valid = false;
        field.style.borderColor = 'rgba(239,68,68,0.65)';
      } else {
        field.style.borderColor = 'rgba(255,255,255,0.08)';
      }
    });

    const submitBtn = document.getElementById('submitBtn');
    if (!valid) return;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';

    setTimeout(() => {
      const tasks = getTasks();
      tasks.unshift({
        id: `task-${Date.now()}`,
        title: title.value.trim(),
        course: course.value.trim(),
        deadline: deadline.value,
        status: normalizeStatus(status.value),
        description: description.value.trim(),
        checklist: [
          { text: 'Task created', done: true },
          { text: 'Main work started', done: false },
          { text: 'Task completed', done: false }
        ]
      });
      saveTasks(tasks);
      form.reset();
      submitBtn.disabled = false;
      submitBtn.textContent = 'Save Task';
      if (notice) {
        notice.textContent = 'Task saved successfully and added to the task list.';
        notice.classList.add('show');
      }
      renderTasksPage();
      updateHomeStats();
    }, 500);
  });
}

function renderTaskDetailsPage() {
  const titleEl = document.getElementById('detailTitle');
  if (!titleEl) return;

  const params = new URLSearchParams(window.location.search);
  const taskId = params.get('id');
  const tasks = getTasks();
  const task = tasks.find(item => item.id === taskId) || tasks[0];
  if (!task) return;

  document.getElementById('detailBadge').className = `tag ${task.status}`;
  document.getElementById('detailBadge').textContent = statusLabel(task.status);
  titleEl.textContent = task.title;
  document.getElementById('detailDescription').textContent = task.description;
  document.getElementById('detailCourse').textContent = task.course;
  document.getElementById('detailDeadline').textContent = formatDate(task.deadline);
  document.getElementById('detailPriority').textContent = statusLabel(task.status);
  document.getElementById('detailTools').textContent = 'Browser, code editor, presentation slides';

  const completeToggle = document.getElementById('detailCompleteToggle');
  completeToggle.checked = task.status === 'done';
  completeToggle.addEventListener('change', () => {
    const tasks = getTasks();
    const currentTask = tasks.find(item => item.id === task.id);
    if (!currentTask) return;
    currentTask.status = completeToggle.checked ? 'done' : 'progress';
    saveTasks(tasks);
    renderTaskDetailsPage();
    updateHomeStats();
  });

  const checklistWrap = document.getElementById('detailChecklist');
  checklistWrap.innerHTML = (task.checklist || []).map((item, index) => `
    <label class="check interactive-check">
      <input type="checkbox" data-index="${index}" ${item.done ? 'checked' : ''} />
      <span>${escapeHtml(item.text)}</span>
    </label>
  `).join('');

  checklistWrap.querySelectorAll('input[type="checkbox"]').forEach(box => {
    box.addEventListener('change', () => {
      const tasks = getTasks();
      const currentTask = tasks.find(item => item.id === task.id);
      if (!currentTask || !currentTask.checklist?.[Number(box.dataset.index)]) return;
      currentTask.checklist[Number(box.dataset.index)].done = box.checked;
      if (currentTask.checklist.every(item => item.done)) {
        currentTask.status = 'done';
      } else if (currentTask.status === 'done') {
        currentTask.status = 'progress';
      }
      saveTasks(tasks);
      renderTaskDetailsPage();
      updateHomeStats();
    });
  });

  const detailNotice = document.getElementById('detailNotice');
  if (detailNotice) {
    detailNotice.textContent = 'You can tick checklist items and mark the whole task as completed.';
  }
}

function attachFiltersAndShortcuts() {
  document.querySelectorAll('[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      applyTaskFilters();
    });
  });

  const search = document.getElementById('taskSearch');
  if (search) {
    search.addEventListener('input', applyTaskFilters);
  }

  document.addEventListener('keydown', (e) => {
    if (e.altKey && e.key.toLowerCase() === 'h') window.location.href = 'index.html';
    if (e.altKey && e.key.toLowerCase() === 't') window.location.href = 'tasks.html';
  });
}

function attachThemeToggle() {
  const toggle = document.getElementById('themeToggle');
  if (!toggle) return;
  const saved = localStorage.getItem('studyflow_high_contrast');
  if (saved === 'off') {
    toggle.checked = false;
    document.body.classList.add('reduced-contrast');
  }
  toggle.addEventListener('change', () => {
    document.body.classList.toggle('reduced-contrast', !toggle.checked);
    localStorage.setItem('studyflow_high_contrast', toggle.checked ? 'on' : 'off');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page || '';

  document.querySelectorAll('.nav-link').forEach(link => {
    const target = link.getAttribute('data-page');
    if (target === page) link.classList.add('active');
  });

  updateHomeStats();
  attachFiltersAndShortcuts();
  attachTaskForm();
  renderTasksPage();
  renderTaskDetailsPage();
  attachThemeToggle();
});
