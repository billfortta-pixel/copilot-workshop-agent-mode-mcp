const STORAGE_KEY = 'todo-list-items';

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const addButton = document.getElementById('add-button');
const list = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const remainingCount = document.getElementById('remaining-count');
const storageError = document.getElementById('storage-error');

let todos = [];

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
  render();
  return true;
}

function render() {
  list.replaceChildren();

  todos.forEach((todo, index) => {
    const item = document.createElement('li');
    item.className = todo.completed ? 'todo-item completed' : 'todo-item';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.completed;
    checkbox.setAttribute('aria-label', `標記「${todo.text}」為完成`);
    checkbox.addEventListener('change', () => {
      const nextTodos = todos.map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, completed: checkbox.checked } : entry
      );
      if (updateTodos(nextTodos)) {
        list.children[index].querySelector('input').focus();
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

  emptyState.hidden = todos.length > 0;
  const remaining = todos.filter((todo) => !todo.completed).length;
  remainingCount.textContent = `未完成:${remaining} 項`;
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

if (loadTodos()) {
  render();
} else {
  input.disabled = true;
  addButton.disabled = true;
  emptyState.hidden = true;
  remainingCount.hidden = true;
}
