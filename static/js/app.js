let currentProject = 'Входящие';

document.addEventListener('DOMContentLoaded', () => {
    loadTasks();
    setupNavigation();
    setupTaskInput();
});

// Навигация по проектам
function setupNavigation() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            currentProject = item.dataset.project;
            document.getElementById('header-title').textContent = item.textContent.trim();
            loadTasks();
        });
    });
}

// Настройка ввода задачи
function setupTaskInput() {
    const titleInput = document.getElementById('title');
    titleInput.addEventListener('focus', () => {
        document.getElementById('task-details').style.display = 'flex';
    });
}

// Обработка нажатия Enter
function handleKeyPress(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        if (event.ctrlKey || event.metaKey) {
            addTask();
        }
    }
}

// Загрузка задач
async function loadTasks() {
    try {
        const response = await fetch(`/api/tasks?project=${encodeURIComponent(currentProject)}`);
        const tasks = await response.json();
        const taskList = document.getElementById('task-list');
        const emptyState = document.getElementById('empty-state');
        
        taskList.innerHTML = '';
        
        if (tasks.length === 0) {
            emptyState.style.display = 'flex';
            taskList.style.display = 'none';
            return;
        }
        
        emptyState.style.display = 'none';
        taskList.style.display = 'block';
        
        // Сортируем задачи: сначала неверезанные, потом по приоритету
        tasks.sort((a, b) => {
            if (a.completed !== b.completed) {
                return a.completed - b.completed;
            }
            return a.priority - b.priority;
        });
        
        tasks.forEach(task => {
            const li = document.createElement('li');
            li.className = task.completed ? 'completed' : '';
            li.innerHTML = createTaskHTML(task);
            taskList.appendChild(li);
            
            // Событие для чекбокса
            li.querySelector('.task-checkbox').addEventListener('change', () => {
                toggleTask(task.id);
            });
            
            // Событие для кнопки удаления
            li.querySelector('.btn-delete').addEventListener('click', () => {
                deleteTask(task.id);
            });
        });
    } catch (error) {
        console.error('Error loading tasks:', error);
    }
}

// Создание HTML для задачи
function createTaskHTML(task) {
    const priorityLabels = {
        1: 'Высокий',
        2: 'Средний',
        3: 'Низкий'
    };
    
    const priorityClasses = {
        1: 'high',
        2: 'medium',
        3: 'low'
    };
    
    const dueDate = task.due_date ? new Date(task.due_date) : null;
    const dueDateStr = dueDate ? dueDate.toLocaleDateString('ru-RU') : '';
    
    return `
        <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
        <div class="task-content">
            <div class="task-title">${escapeHtml(task.title)}</div>
            ${task.description ? `<div class="task-description-text">${escapeHtml(task.description)}</div>` : ''}
            <div class="task-meta-info">
                <span class="task-priority ${priorityClasses[task.priority]}">${priorityLabels[task.priority]}</span>
                ${dueDateStr ? `<span class="task-due-date">📅 ${dueDateStr}</span>` : ''}
                ${task.project && task.project !== 'Входящие' ? `<span class="task-project">${escapeHtml(task.project)}</span>` : ''}
            </div>
        </div>
        <div class="task-actions">
            <button class="btn-delete">🗑️ Удалить</button>
        </div>
    `;
}

// Экранирование HTML
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// Добавление задачи
async function addTask() {
    const title = document.getElementById('title').value.trim();
    const description = document.getElementById('description').value.trim();
    const priority = document.getElementById('priority').value;
    const dueDate = document.getElementById('due-date').value;
    const project = document.getElementById('project').value;
    
    if (!title) {
        alert('Пожалуйста, введите название задачи');
        return;
    }
    
    try {
        const response = await fetch('/api/tasks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title,
                description,
                priority: parseInt(priority),
                due_date: dueDate ? new Date(dueDate).toISOString() : null,
                project
            })
        });
        
        if (response.ok) {
            document.getElementById('title').value = '';
            document.getElementById('description').value = '';
            document.getElementById('priority').value = '3';
            document.getElementById('due-date').value = '';
            document.getElementById('project').value = 'Входящие';
            document.getElementById('task-details').style.display = 'none';
            loadTasks();
        }
    } catch (error) {
        console.error('Error adding task:', error);
    }
}

// Отмена добавления задачи
function cancelAddTask() {
    document.getElementById('title').value = '';
    document.getElementById('description').value = '';
    document.getElementById('task-details').style.display = 'none';
}

// Переключение статуса задачи
async function toggleTask(id) {
    try {
        const response = await fetch(`/api/tasks/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ completed: true })
        });
        
        if (response.ok) {
            loadTasks();
        }
    } catch (error) {
        console.error('Error toggling task:', error);
    }
}

// Удаление задачи
async function deleteTask(id) {
    if (!confirm('Вы уверены, что хотите удалить эту задачу?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/tasks/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            loadTasks();
        }
    } catch (error) {
        console.error('Error deleting task:', error);
    }
}

// Добавление проекта
function addProject() {
    const projectName = prompt('Введите название проекта:');
    if (projectName && projectName.trim()) {
        const projectsList = document.getElementById('projects-list');
        const li = document.createElement('li');
        li.innerHTML = `<a href="#" class="nav-item" data-project="${projectName}">${projectName}</a>`;
        li.querySelector('.nav-item').addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
            e.target.classList.add('active');
            currentProject = projectName;
            document.getElementById('header-title').textContent = projectName;
            loadTasks();
        });
        projectsList.appendChild(li);
        
        // Обновляем select в форме
        const projectSelect = document.getElementById('project');
        if (![...projectSelect.options].some(o => o.value === projectName)) {
            const option = document.createElement('option');
            option.value = projectName;
            option.textContent = projectName;
            projectSelect.appendChild(option);
        }
    }
}

// Переключение фильтра
function toggleFilter() {
    alert('Фильтр будет доступен в будущих версиях');
}