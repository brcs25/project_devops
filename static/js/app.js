document.addEventListener('DOMContentLoaded', loadTasks);

async function loadTasks() {
    const response = await fetch('/api/tasks');
    const tasks = await response.json();
    const taskList = document.getElementById('task-list');
    taskList.innerHTML = '';
    tasks.forEach(task => {
        const li = document.createElement('li');
        li.className = task.completed ? 'completed' : '';
        li.innerHTML = `
            <h3>${task.title}</h3>
            <p>${task.description}</p>
            <p>Создано: ${new Date(task.created_at).toLocaleString()}</p>
            ${!task.completed ? `<button onclick="completeTask(${task.id})">Завершить</button>` : ''}
            <button onclick="deleteTask(${task.id})">Удалить</button>
        `;
        taskList.appendChild(li);
    });
}

async function addTask() {
    const title = document.getElementById('title').value;
    const description = document.getElementById('description').value;
    if (!title) return;
    const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description })
    });
    if (response.ok) {
        document.getElementById('title').value = '';
        document.getElementById('description').value = '';
        loadTasks();
    }
}

async function completeTask(id) {
    await fetch(`/api/tasks/${id}`, { method: 'PUT' });
    loadTasks();
}

async function deleteTask(id) {
    await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
    loadTasks();
}