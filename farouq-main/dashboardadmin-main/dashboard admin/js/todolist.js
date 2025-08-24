// Global variables
let tasks = [];
let currentFilter = 'all';
let selectedPriority = 'Medium';
let editingTaskId = null;

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    updateStats();
    renderTasks();
    
    // Form submission handler
    document.getElementById('taskForm').addEventListener('submit', handleFormSubmit);
    
    // Show welcome message
    showNotification('Welcome to TaskMaster Pro!', 'info');
});

// Show notification function
function showNotification(message, type = 'success') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = 'notification ' + type;
    notification.classList.add('show');
    
    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

// Priority selection function
function selectPriority(priority) {
    document.querySelectorAll('.priority-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`.priority-btn.${priority.toLowerCase()}`).classList.add('active');
    selectedPriority = priority;
}

// Filter functions
function setFilter(filter) {
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    currentFilter = filter;
    renderTasks();
}

// Form submission handler
function handleFormSubmit(e) {
    e.preventDefault();
    
    const title = document.getElementById('taskTitle').value.trim();
    const description = document.getElementById('taskDescription').value.trim();
    const dueDate = document.getElementById('taskDueDate').value;

    if (!title) {
        showNotification('Please enter a task title.', 'warning');
        return;
    }

    if (editingTaskId) {
        updateTask(editingTaskId, {
            title,
            description,
            dueDate,
            priority: selectedPriority
        });
        showNotification('Task updated successfully!');
        editingTaskId = null;
        document.getElementById('submitBtn').textContent = 'Add Task';
    } else {
        addTask({
            title,
            description,
            dueDate,
            priority: selectedPriority
        });
        showNotification('Task added successfully!');
    }

    resetForm();
}

// Add new task
function addTask(taskData) {
    const task = {
        id: Date.now(),
        ...taskData,
        completed: false,
        createdAt: new Date().toISOString()
    };

    tasks.unshift(task);
    renderTasks();
    updateStats();
}

// Update existing task
function updateTask(id, updatedData) {
    const taskIndex = tasks.findIndex(task => task.id === id);
    if (taskIndex !== -1) {
        tasks[taskIndex] = { ...tasks[taskIndex], ...updatedData };
        renderTasks();
        updateStats();
    }
}

// Delete task
function deleteTask(id) {
    if (confirm('Are you sure you want to delete this task?')) {
        tasks = tasks.filter(task => task.id !== id);
        renderTasks();
        updateStats();
        showNotification('Task deleted successfully!');
        
        if (editingTaskId === id) {
            resetForm();
            editingTaskId = null;
            document.getElementById('submitBtn').textContent = 'Add Task';
        }
    }
}

// Toggle task completion
function toggleComplete(id) {
    const task = tasks.find(task => task.id === id);
    if (task) {
        task.completed = !task.completed;
        renderTasks();
        updateStats();
        const message = task.completed ? 'Task marked as completed!' : 'Task marked as pending!';
        showNotification(message);
    }
}

// Edit task
function editTask(id) {
    const task = tasks.find(task => task.id === id);
    if (task) {
        document.getElementById('taskTitle').value = task.title;
        document.getElementById('taskDescription').value = task.description;
        document.getElementById('taskDueDate').value = task.dueDate;
        
        selectPriority(task.priority);
        editingTaskId = id;
        document.getElementById('submitBtn').textContent = 'Update Task';
        document.getElementById('taskTitle').focus();
    }
}

// Reset form
function resetForm() {
    document.getElementById('taskForm').reset();
    selectPriority('Medium');
    editingTaskId = null;
    document.getElementById('submitBtn').textContent = 'Add Task';
}

// Get filtered tasks
function getFilteredTasks() {
    switch (currentFilter) {
        case 'pending':
            return tasks.filter(task => !task.completed);
        case 'completed':
            return tasks.filter(task => task.completed);
        case 'high':
            return tasks.filter(task => task.priority === 'High');
        default:
            return tasks;
    }
}

// Render tasks
function renderTasks() {
    const tasksList = document.getElementById('tasksList');
    const filteredTasks = getFilteredTasks();

    if (filteredTasks.length === 0) {
        const filterText = currentFilter === 'all' ? '' : ` ${currentFilter}`;
        tasksList.innerHTML = `
            <div class="empty-state">
                <h3>No${filterText} tasks found</h3>
                <p>${currentFilter === 'all' ? 'Start by creating your first task.' : 'Try a different filter or add some tasks.'}</p>
            </div>
        `;
        return;
    }

    tasksList.innerHTML = filteredTasks.map(task => `
        <div class="task-item ${task.completed ? 'completed' : ''}">
            <div class="task-content">
                <div class="task-title ${task.completed ? 'completed' : ''}">${escapeHtml(task.title)}</div>
                ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ''}
            </div>
            
            <div class="task-meta">
                <div class="task-badges">
                    <span class="task-priority priority-${task.priority.toLowerCase()}">${task.priority} Priority</span>
                </div>
                ${task.dueDate ? `<div class="task-date">Due: ${formatDate(task.dueDate)}</div>` : ''}
            </div>
            
            <div class="task-actions">
                <button class="action-btn complete-btn" onclick="toggleComplete(${task.id})">
                    ${task.completed ? '↶ Undo' : '✓ Complete'}
                </button>
                <button class="action-btn edit-btn" onclick="editTask(${task.id})">✎ Edit</button>
                <button class="action-btn delete-btn" onclick="deleteTask(${task.id})">✕ Delete</button>
            </div>
        </div>
    `).join('');
}

// Update statistics
function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const pending = total - completed;
    const highPriority = tasks.filter(task => task.priority === 'High' && !task.completed).length;

    document.getElementById('totalTasks').textContent = total;
    document.getElementById('completedTasks').textContent = completed;
    document.getElementById('pendingTasks').textContent = pending;
    document.getElementById('highPriorityTasks').textContent = highPriority;
}

// Utility functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}