const taskInput = document.querySelector(".task-input input"),
filters = document.querySelectorAll(".filters span"),
clearAll = document.querySelector(".clear-btn"),
taskBox = document.querySelector(".task-box");

let editId,
isEditTask = false,
// FIX: default to [] instead of null so later .splice()/.forEach() calls
// never crash when localStorage is empty (e.g. first visit, then "Clear All").
todos = JSON.parse(localStorage.getItem("todo-list")) || [];

// FIX: escape untrusted text before it's ever placed into innerHTML,
// so a task like <img src=x onerror=alert(1)> is rendered as plain text
// instead of being executed. This closes the stored-XSS hole.
function escapeHTML(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

filters.forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelector("span.active").classList.remove("active");
        btn.classList.add("active");
        showTodo(btn.id);
    });
});

function showTodo(filter) {
    let liTag = "";
    todos.forEach((todo, id) => {
        let completed = todo.status == "completed" ? "checked" : "";
        if (filter == todo.status || filter == "all") {
            // FIX: task name is escaped, and edit/delete no longer rely on
            // building a JS string with the task name inside an inline
            // onclick attribute (that broke on quotes and was another
            // injection point). We use data-id + event delegation instead.
            liTag += `<li class="task" data-id="${id}">
                        <label for="${id}">
                            <input type="checkbox" id="${id}" class="status-check" ${completed}>
                            <p class="${completed}">${escapeHTML(todo.name)}</p>
                        </label>
                        <div class="settings">
                            <i class="uil uil-ellipsis-h menu-toggle"></i>
                            <ul class="task-menu">
                                <li class="edit-btn"><i class="uil uil-pen"></i>Edit</li>
                                <li class="delete-btn"><i class="uil uil-trash"></i>Delete</li>
                            </ul>
                        </div>
                    </li>`;
        }
    });
    taskBox.innerHTML = liTag || `<span>You don't have any task here</span>`;
    let checkTask = taskBox.querySelectorAll(".task");
    !checkTask.length ? clearAll.classList.remove("active") : clearAll.classList.add("active");
    taskBox.offsetHeight >= 300 ? taskBox.classList.add("overflow") : taskBox.classList.remove("overflow");
}
showTodo("all");

// FIX: one delegated listener instead of adding a new document-level
// click listener every time a menu is opened (previous version leaked
// a listener per click, which got slower the longer the app was used).
taskBox.addEventListener("click", e => {
    const taskLi = e.target.closest(".task");
    if (!taskLi) return;
    const id = Number(taskLi.dataset.id);
    const filter = document.querySelector("span.active").id;

    if (e.target.classList.contains("menu-toggle")) {
        const menu = taskLi.querySelector(".task-menu");
        const wasOpen = menu.classList.contains("show");
        document.querySelectorAll(".task-menu.show").forEach(m => m.classList.remove("show"));
        if (!wasOpen) menu.classList.add("show");
        return;
    }

    if (e.target.classList.contains("status-check")) {
        updateStatus(e.target, id);
        return;
    }

    if (e.target.closest(".edit-btn")) {
        editTask(id, todos[id].name);
        return;
    }

    if (e.target.closest(".delete-btn")) {
        deleteTask(id, filter);
        return;
    }
});

// Close any open task menu when clicking outside of it.
document.addEventListener("click", e => {
    if (!e.target.closest(".settings")) {
        document.querySelectorAll(".task-menu.show").forEach(menu => menu.classList.remove("show"));
    }
});

function updateStatus(checkbox, id) {
    const taskName = checkbox.parentElement.lastElementChild;
    if (checkbox.checked) {
        taskName.classList.add("checked");
        todos[id].status = "completed";
    } else {
        taskName.classList.remove("checked");
        todos[id].status = "pending";
    }
    localStorage.setItem("todo-list", JSON.stringify(todos));
}

function editTask(taskId, textName) {
    editId = taskId;
    isEditTask = true;
    taskInput.value = textName;
    taskInput.focus();
    taskInput.classList.add("active");
}

function deleteTask(deleteId, filter) {
    isEditTask = false;
    todos.splice(deleteId, 1);
    localStorage.setItem("todo-list", JSON.stringify(todos));
    showTodo(filter);
}

clearAll.addEventListener("click", () => {
    isEditTask = false;
    todos.splice(0, todos.length);
    localStorage.setItem("todo-list", JSON.stringify(todos));
    showTodo("all");
});

taskInput.addEventListener("keyup", e => {
    let userTask = taskInput.value.trim();
    if (e.key == "Enter" && userTask) {
        if (!isEditTask) {
            let taskInfo = { name: userTask, status: "pending" };
            todos.push(taskInfo);
        } else {
            isEditTask = false;
            todos[editId].name = userTask;
        }
        taskInput.value = "";
        taskInput.classList.remove("active");
        localStorage.setItem("todo-list", JSON.stringify(todos));
        showTodo(document.querySelector("span.active").id);
    }
});