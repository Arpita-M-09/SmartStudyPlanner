// Utility to generate a unique timestamp ID for tasks
function generateTaskId() {
  return Date.now();
}

// Save tasks array to localStorage
function saveTasks(tasks) {
  localStorage.setItem('studyTasks', JSON.stringify(tasks));
}

// Load tasks array from localStorage
function loadTasks() {
  const tasks = localStorage.getItem('studyTasks');
  return tasks ? JSON.parse(tasks) : [];
}

// Request permission for browser notifications if not already granted
function requestNotificationPermission() {
  if (Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

// Show notification if permission granted
function showNotification(title, options) {
  if (Notification.permission === 'granted') {
    new Notification(title, options);
  }
}

// Check for tasks with approaching deadlines and notify
function checkReminders() {
  const tasks = loadTasks();
  const now = Date.now();

  tasks.forEach(task => {
    if (!task.completed) {
      const taskDeadline = new Date(task.deadline).getTime();
      const diff = taskDeadline - now;

      // Notify if less than 30 minutes remaining and not notified yet
      if (diff > 0 && diff <= 30 * 60 * 1000 && !task.notified) {
        showNotification('Task Deadline Soon', {
          body: `Task "${task.title}" is due at ${new Date(task.deadline).toLocaleTimeString()}`,
          icon: 'https://cdn-icons-png.flaticon.com/512/2921/2921822.png', // example icon
        });

        // Update notified flag
        task.notified = true;
      }
    }
  });

  saveTasks(tasks);
}

// Render the progress bar showing % completion
function renderProgressBar() {
  const progressBarContainer = document.getElementById('progressContainer');
  const tasks = loadTasks();
  const total = tasks.length;
  if (total === 0) {
    progressBarContainer.innerHTML = '';
    return;
  }
  const completed = tasks.filter(t => t.completed).length;
  const percent = Math.round((completed / total) * 100);

  progressBarContainer.innerHTML = `
    <div class="progress-label">Progress: ${percent}% completed</div>
    <div class="progress-bar">
      <div class="progress-bar-filled" style="width: ${percent}%;"></div>
    </div>
  `;
}

// Render the timeline view for tasks
function renderTimeline() {
  const timeline = document.getElementById('timelineView');
  const tasks = loadTasks();

  if (tasks.length === 0) {
    timeline.innerHTML = '<p>No tasks to show on timeline.</p>';
    return;
  }

  // Sort tasks by deadline ascending
  tasks.sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

  timeline.innerHTML = ''; 
  const minDate = new Date(tasks[0].deadline).getTime();
  const maxDate = new Date(tasks[tasks.length - 1].deadline).getTime();
  const range = maxDate - minDate || 1;

  tasks.forEach(task => {
    const taskDate = new Date(task.deadline).getTime();
    const posPercent = ((taskDate - minDate) / range) * 100;

    const taskElem = document.createElement('div');
    taskElem.className = `timeline-task priority-${task.priority} ${task.completed ? 'completed' : ''}`;
    taskElem.style.left = posPercent + '%';
    taskElem.title = `${task.title} - Due: ${new Date(task.deadline).toLocaleString()}`;

    taskElem.textContent = task.title;
    timeline.appendChild(taskElem);
  });
}

// Render the tasks to the DOM with edit and completion options
function renderTasks() {
  const tasks = loadTasks();
  const taskList = document.getElementById('taskList');
  taskList.innerHTML = '';

  if (tasks.length === 0) {
    taskList.innerHTML = '<p>No study tasks added yet.</p>';
    return;
  }

  tasks.forEach(task => {
    const taskElem = document.createElement('div');
    taskElem.className = `task priority-${task.priority}`;

    // Checkbox for completion
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed || false;
    checkbox.title = 'Mark task as completed';
    checkbox.onchange = () => {
      task.completed = checkbox.checked;
      saveTasks(tasks);
      renderTasks();
      renderProgressBar();
      renderTimeline();
    };

    const taskInfo = document.createElement('div');
    taskInfo.className = 'task-info';

    const title = document.createElement('h3');
    title.textContent = task.title;

    // Edit title input (hidden by default)
    const editTitleInput = document.createElement('input');
    editTitleInput.type = 'text';
    editTitleInput.value = task.title;
    editTitleInput.style.display = 'none';
    editTitleInput.className = 'edit-input';

    const deadline = new Date(task.deadline);
    const deadlineStr = deadline.toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const deadlineElem = document.createElement('small');
    deadlineElem.textContent = `Deadline: ${deadlineStr}`;

    // Edit deadline input (hidden by default)
    const editDeadlineInput = document.createElement('input');
    editDeadlineInput.type = 'datetime-local';
    editDeadlineInput.value = task.deadline;
    editDeadlineInput.style.display = 'none';
    editDeadlineInput.className = 'edit-input';

    // Show and hide normal info / edit inputs on edit mode toggle
    function toggleEdit(editing) {
      if (editing) {
        title.style.display = 'none';
        deadlineElem.style.display = 'none';
        editTitleInput.style.display = '';
        editDeadlineInput.style.display = '';
        prioritySelect.style.display = '';
        saveBtn.style.display = '';
        cancelBtn.style.display = '';
        editBtn.style.display = 'none';
      } else {
        title.style.display = '';
        deadlineElem.style.display = '';
        editTitleInput.style.display = 'none';
        editDeadlineInput.style.display = 'none';
        prioritySelect.style.display = 'none';
        saveBtn.style.display = 'none';
        cancelBtn.style.display = 'none';
        editBtn.style.display = '';
      }
    }

    // Priority select for editing
    const prioritySelect = document.createElement('select');
    ['low', 'medium', 'high'].forEach(level => {
      const opt = document.createElement('option');
      opt.value = level;
      opt.textContent = level.charAt(0).toUpperCase() + level.slice(1);
      prioritySelect.appendChild(opt);
    });
    prioritySelect.value = task.priority;
    prioritySelect.style.display = 'none';

    // Buttons container
    const actions = document.createElement('div');
    actions.className = 'actions';

    // Edit button
    const editBtn = document.createElement('button');
    editBtn.textContent = 'Edit';
    editBtn.onclick = () => toggleEdit(true);
    editBtn.title = 'Edit Task';
    actions.appendChild(editBtn);

    // Save button
    const saveBtn = document.createElement('button');
    saveBtn.textContent = 'Save';
    saveBtn.style.display = 'none';
    saveBtn.onclick = () => {
      // Save edits
      const newTitle = editTitleInput.value.trim();
      const newDeadline = editDeadlineInput.value;
      const newPriority = prioritySelect.value;
      if (!newTitle || !newDeadline || !newPriority) {
        alert('Please fill all fields');
        return;
      }
      task.title = newTitle;
      task.deadline = newDeadline;
      task.priority = newPriority;
      saveTasks(tasks);
      renderTasks();
      renderProgressBar();
      renderTimeline();
    };
    saveBtn.title = 'Save Changes';
    actions.appendChild(saveBtn);

    // Cancel button
    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.display = 'none';
    cancelBtn.onclick = () => {
      // Cancel editing
      toggleEdit(false);
    };
    cancelBtn.title = 'Cancel Changes';
    actions.appendChild(cancelBtn);

    // Delete button
    const delBtn = document.createElement('button');
    delBtn.innerHTML = '&#10006;';
    delBtn.title = 'Delete Task';
    delBtn.onclick = () => {
      deleteTask(task.id);
    };
    actions.appendChild(delBtn);

    taskInfo.appendChild(title);
    taskInfo.appendChild(editTitleInput);
    taskInfo.appendChild(deadlineElem);
    taskInfo.appendChild(editDeadlineInput);
    taskInfo.appendChild(prioritySelect);

    taskElem.appendChild(checkbox);
    taskElem.appendChild(taskInfo);
    taskElem.appendChild(actions);
    taskList.appendChild(taskElem);
  });
}

// Add a new task
function addTask(event) {
  event.preventDefault();

  const titleInput = document.getElementById('taskTitle');
  const deadlineInput = document.getElementById('taskDeadline');
  const priorityInput = document.getElementById('taskPriority');

  const title = titleInput.value.trim();
  const deadline = deadlineInput.value;
  const priority = priorityInput.value;

  if (!title || !deadline || !priority) return alert('Please fill all fields');

  const tasks = loadTasks();
  const newTask = {
    id: generateTaskId(),
    title,
    deadline,
    priority,
    completed: false,
    notified: false,
  };

  tasks.push(newTask);
  saveTasks(tasks);
  renderTasks();
  renderProgressBar();
  renderTimeline();

  titleInput.value = '';
  deadlineInput.value = '';
  priorityInput.value = '';
}

// Delete a task by ID
function deleteTask(id) {
  let tasks = loadTasks();
  tasks = tasks.filter(task => task.id !== id);
  saveTasks(tasks);
  renderTasks();
  renderProgressBar();
  renderTimeline();
}

// Initialization on page load
document.addEventListener('DOMContentLoaded', () => {
  requestNotificationPermission();
  renderTasks();
  renderProgressBar();
  renderTimeline();
  document.getElementById('taskForm').addEventListener('submit', addTask);

  // Check reminders every minute
  setInterval(checkReminders, 60000);
});
