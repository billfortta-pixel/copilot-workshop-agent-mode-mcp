const STORAGE_KEY = 'todo-list-items';
const THEME_KEY = 'todo-list-theme';

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const addButton = document.getElementById('add-button');
const list = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const remainingCount = document.getElementById('remaining-count');
const clearCompletedButton = document.getElementById('clear-completed');
const storageError = document.getElementById('storage-error');
const filterNotice = document.getElementById('filter-notice');
const themeError = document.getElementById('theme-error');
const themeButton = document.getElementById('theme-button');
const filterButtons = document.querySelectorAll('.filter-button');
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

let todos = [];
let currentFilter = 'all';
let selectedTheme = null;

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeButton.textContent = theme === 'dark' ? '☀️ 淺色模式' : '🌙 深色模式';
}

function showThemeError(message, error) {
  console.error(message, error);
  themeError.textContent = message;
  themeError.hidden = false;
}

function initializeTheme() {
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme !== null && savedTheme !== 'light' && savedTheme !== 'dark') {
      throw new Error('主題資料格式不正確');
    }
    selectedTheme = savedTheme;
  } catch (error) {
    showThemeError('無法讀取深色模式設定，請確認瀏覽器儲存空間可用且設定格式正確。', error);
    themeButton.disabled = true;
  }
  applyTheme(selectedTheme || (systemTheme.matches ? 'dark' : 'light'));
}

themeButton.addEventListener('click', () => {
  const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(THEME_KEY, nextTheme);
  } catch (error) {
    showThemeError('無法儲存深色模式設定，請確認瀏覽器儲存空間可用後再試。', error);
    return;
  }
  selectedTheme = nextTheme;
  themeError.hidden = true;
  applyTheme(selectedTheme);
});

systemTheme.addEventListener('change', (event) => {
  if (selectedTheme === null) applyTheme(event.matches ? 'dark' : 'light');
});

initializeTheme();

function showStorageError(message, error) {
  console.error(message, error);
  storageError.textContent = message;
  storageError.hidden = false;
}

function loadTodos() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) return true;

    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || !parsed.every((todo) =>
      todo !== null && typeof todo === 'object' &&
      typeof todo.text === 'string' && typeof todo.completed === 'boolean'
    )) {
      throw new Error('待辦清單資料格式不正確');
    }

    todos = parsed;
    return true;
  } catch (error) {
    showStorageError('無法讀取已儲存的待辦清單，請確認瀏覽器儲存空間可用且資料格式正確。', error);
    return false;
  }
}

function updateTodos(nextTodos) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextTodos));
  } catch (error) {
    showStorageError('無法儲存變更，請確認瀏覽器儲存空間可用後再試。', error);
    return false;
  }

  todos = nextTodos;
  storageError.hidden = true;
  filterNotice.textContent = '';
  render();
  return true;
}

function render() {
  list.replaceChildren();

  todos.forEach((todo, index) => {
    if (currentFilter === 'active' && todo.completed) return;
    if (currentFilter === 'completed' && !todo.completed) return;

    const item = document.createElement('li');
    item.className = todo.completed ? 'todo-item completed' : 'todo-item';
    item.dataset.index = index;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.completed;
    checkbox.setAttribute('aria-label', `標記「${todo.text}」為完成`);
    checkbox.addEventListener('change', () => {
      const nextTodos = todos.map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, completed: checkbox.checked } : entry
      );
      if (updateTodos(nextTodos)) {
        const updatedItem = list.querySelector(`[data-index="${index}"] input`);
        if (updatedItem) {
          updatedItem.focus();
        } else {
          filterNotice.textContent = '項目仍在，只是被篩選條件隱藏；切換至「全部」即可查看。';
          document.querySelector('.filter-button[aria-pressed="true"]').focus();
        }
      } else {
        checkbox.checked = todo.completed;
      }
    });

    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '刪除';
    deleteButton.setAttribute('aria-label', `刪除「${todo.text}」`);
    deleteButton.addEventListener('click', () => {
      if (updateTodos(todos.filter((entry, entryIndex) => entryIndex !== index))) {
        input.focus();
      }
    });

    item.append(checkbox, text, deleteButton);
    list.append(item);
  });

  emptyState.hidden = list.children.length > 0;
  if (currentFilter === 'active') {
    emptyState.textContent = '沒有未完成的待辦事項。';
  } else if (currentFilter === 'completed') {
    emptyState.textContent = '沒有已完成的待辦事項。';
  } else {
    emptyState.textContent = '還沒有任何待辦事項,新增一個吧!';
  }
  const remaining = todos.filter((todo) => !todo.completed).length;
  remainingCount.textContent = `未完成:${remaining} 項`;
  clearCompletedButton.disabled = remaining === todos.length;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  if (updateTodos([...todos, { text, completed: false }])) {
    input.value = '';
    input.focus();
  }
});

clearCompletedButton.addEventListener('click', () => {
  if (!todos.some((todo) => todo.completed)) return;
  if (window.confirm('確定要清除所有已完成的待辦事項嗎？此操作無法復原。')) {
    if (updateTodos(todos.filter((todo) => !todo.completed))) input.focus();
  }
});

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;
    filterNotice.textContent = '';
    filterButtons.forEach((filterButton) => {
      filterButton.setAttribute('aria-pressed', String(filterButton === button));
    });
    render();
  });
});

if (loadTodos()) {
  render();
} else {
  input.disabled = true;
  addButton.disabled = true;
  filterButtons.forEach((button) => { button.disabled = true; });
  emptyState.hidden = true;
  remainingCount.hidden = true;
}
