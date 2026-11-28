
let goals = JSON.parse(localStorage.getItem("goals")) || [];

goals = goals.map(function(goal) {
    if (typeof goal === "string") {
        return {
            text: goal,
            completed: false
        };
    }

    return goal;
});

const goalsList = document.getElementById("goals-list");
const goalForm = document.getElementById("goal-form");
const goalInput = document.getElementById("goal");

function saveGoals() {
    localStorage.setItem("goals", JSON.stringify(goals));
}

function createTaskEditor(currentText, onSave, onCancel) {
    const form = document.createElement("form");
    form.className = "task-edit-form";

    const input = document.createElement("input");
    input.type = "text";
    input.value = currentText;
    input.required = true;
    input.setAttribute("aria-label", "Edit task");

    const saveButton = document.createElement("button");
    saveButton.type = "submit";
    saveButton.textContent = "Save";

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.textContent = "Cancel";
    cancelButton.addEventListener("click", onCancel);

    form.addEventListener("submit", function(event) {
        event.preventDefault();
        const updatedText = input.value.trim();

        if (updatedText === "") {
            input.value = "";
            input.reportValidity();
            return;
        }

        onSave(updatedText);
    });

    form.appendChild(input);
    form.appendChild(saveButton);
    form.appendChild(cancelButton);
    return form;
}

function createSvgIcon(paths, size) {
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("width", String(size));
    icon.setAttribute("height", String(size));
    icon.setAttribute("fill", "none");
    icon.setAttribute("stroke", "currentColor");
    icon.setAttribute("stroke-width", "1.8");
    icon.setAttribute("stroke-linecap", "round");
    icon.setAttribute("stroke-linejoin", "round");
    icon.setAttribute("aria-hidden", "true");

    paths.forEach(function(pathData) {
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", pathData);
        icon.appendChild(path);
    });

    return icon;
}

function createEditButton(taskText) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "task-edit-button";
    button.setAttribute("aria-label", "Edit " + taskText);
    button.title = "Edit task";
    button.appendChild(createSvgIcon([
        "M12 20h9",
        "M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"
    ], 18));
    return button;
}

function displayGoals() {
    goalsList.innerHTML = "";

    if (goals.length === 0) {
        const emptyState = document.createElement("li");
        emptyState.className = "empty-goal";
        emptyState.textContent = "No goals yet. Add one above.";
        goalsList.appendChild(emptyState);
        return;
    }

    goals.forEach(function(goal, index) {
        const listItem = document.createElement("li");
        let swipeStart = null;
        const deleteAction = document.createElement("div");
        deleteAction.className = "swipe-delete";
        deleteAction.textContent = "Delete";
        deleteAction.setAttribute("aria-hidden", "true");

        const completeAction = document.createElement("div");
        completeAction.className = "swipe-complete";
        completeAction.textContent = "Done";
        completeAction.setAttribute("aria-hidden", "true");

        const content = document.createElement("div");
        content.className = "goal-content";

        listItem.classList.toggle("completed", goal.completed);

        const statusDot = document.createElement("button");
        statusDot.type = "button";
        statusDot.className = "goal-dot";
        statusDot.setAttribute("aria-pressed", String(goal.completed));
        statusDot.setAttribute(
            "aria-label",
            goal.completed ? "Mark " + goal.text + " as not done" : "Mark " + goal.text + " as done"
        );

        function setGoalCompleted(completed) {
            goals[index].completed = completed;
            listItem.classList.toggle("completed", completed);
            statusDot.setAttribute("aria-pressed", String(completed));
            statusDot.setAttribute(
                "aria-label",
                completed ? "Mark " + goal.text + " as not done" : "Mark " + goal.text + " as done"
            );
            saveGoals();
        }

        statusDot.addEventListener("click", function() {
            setGoalCompleted(!goals[index].completed);
        });

        const goalText = document.createElement("span");
        goalText.className = "goal-text";
        goalText.textContent = goal.text;

        const editButton = createEditButton(goal.text);
        editButton.addEventListener("click", function() {
            const editor = createTaskEditor(
                goal.text,
                function(updatedText) {
                    goals[index].text = updatedText;
                    saveGoals();
                    displayGoals();
                },
                displayGoals
            );
            goalText.replaceWith(editor);
            editButton.remove();
            editor.querySelector("input").focus();
        });

        listItem.addEventListener("pointerdown", function(event) {
            if (event.button !== 0 || event.target.closest("button, input")) {
                return;
            }

            swipeStart = {
                x: event.clientX,
                y: event.clientY
            };
            content.classList.add("dragging");
            listItem.setPointerCapture(event.pointerId);
        });

        listItem.addEventListener("pointermove", function(event) {
            if (!swipeStart) {
                return;
            }

            const deltaX = event.clientX - swipeStart.x;
            const deltaY = event.clientY - swipeStart.y;

            if (Math.abs(deltaX) > Math.abs(deltaY)) {
                listItem.classList.toggle("swiping-left", deltaX < 0);
                listItem.classList.toggle("swiping-right", deltaX > 0);
                const maxRightSwipe = listItem.clientWidth * 0.4;
                const offset = Math.max(-listItem.clientWidth, Math.min(deltaX, maxRightSwipe));
                content.style.transform = "translateX(" + offset + "px)";
            }
        });

        listItem.addEventListener("pointerup", function(event) {
            if (!swipeStart) {
                return;
            }

            const deltaX = event.clientX - swipeStart.x;
            const deltaY = event.clientY - swipeStart.y;
            swipeStart = null;
            content.classList.remove("dragging");
            listItem.classList.remove("swiping-left", "swiping-right");

            if (Math.abs(deltaX) < 60 || Math.abs(deltaX) < Math.abs(deltaY)) {
                content.style.transform = "";
                return;
            }

            if (deltaX > 0) {
                setGoalCompleted(true);
                content.style.transform = "";
                return;
            }

            if (Math.abs(deltaX) >= listItem.clientWidth * 0.4) {
                goals.splice(index, 1);
                saveGoals();
                displayGoals();
            } else {
                content.style.transform = "";
            }
        });

        listItem.addEventListener("pointercancel", function() {
            swipeStart = null;
            content.classList.remove("dragging");
            listItem.classList.remove("swiping-left", "swiping-right");
            content.style.transform = "";
        });

        content.appendChild(statusDot);
        content.appendChild(goalText);
        content.appendChild(editButton);
        listItem.appendChild(completeAction);
        listItem.appendChild(deleteAction);
        listItem.appendChild(content);

        goalsList.appendChild(listItem);
    });
}

let weeklyTasks = JSON.parse(localStorage.getItem("weeklyTasks")) || [];
let displayedWeekOffset = 0;

const weeklyTaskForm = document.getElementById("weekly-task-form");
const weeklyTaskInput = document.getElementById("weekly-task");
const weeklySchedule = document.getElementById("weekly-schedule");
const weekLabel = document.getElementById("week-label");
const weeklyError = document.getElementById("weekly-error");
const weekdayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const defaultDay = (new Date().getDay() + 6) % 7;
weeklyTaskForm.querySelector('input[name="schedule-day"][value="' + defaultDay + '"]').checked = true;

weeklyTasks.forEach(function(task) {
    if (!Array.isArray(task.completedDates)) {
        task.completedDates = [];
    }

    if (typeof task.repeatWeekly !== "boolean") {
        task.repeatWeekly = false;
    }
});

function saveWeeklyTasks() {
    localStorage.setItem("weeklyTasks", JSON.stringify(weeklyTasks));
}

function getDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return year + "-" + month + "-" + day;
}

function getWeekDates(offset) {
    const monday = new Date();
    monday.setHours(0, 0, 0, 0);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + offset * 7);

    return weekdayNames.map(function() {
        const date = new Date(monday);
        monday.setDate(monday.getDate() + 1);
        return date;
    });
}

function formatScheduleDate(date) {
    return date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric"
    });
}

function addWeeklyTask(text, date, repeatWeekly) {
    weeklyTasks.push({
        id: Date.now() + "-" + Math.random().toString(36).slice(2),
        text: text,
        date: getDateKey(date),
        weekday: (date.getDay() + 6) % 7,
        repeatWeekly: repeatWeekly,
        completedDates: []
    });
}

function getTasksForDate(date) {
    const dateKey = getDateKey(date);
    const weekday = (date.getDay() + 6) % 7;

    return weeklyTasks.filter(function(task) {
        return task.repeatWeekly ? task.weekday === weekday : task.date === dateKey;
    });
}

function renderWeeklySchedule() {
    const dates = getWeekDates(displayedWeekOffset);
    const openDates = new Set(
        Array.from(weeklySchedule.querySelectorAll(".day-section[open]")).map(function(section) {
            return section.dataset.date;
        })
    );
    const hasOpenDateInWeek = dates.some(function(date) {
        return openDates.has(getDateKey(date));
    });
    const todayKey = getDateKey(new Date());
    const start = formatScheduleDate(dates[0]);
    const end = formatScheduleDate(dates[6]);
    weekLabel.textContent = displayedWeekOffset === 0
        ? "This week: " + start + "–" + end
        : start + "–" + end;
    weeklySchedule.innerHTML = "";

    dates.forEach(function(date, weekday) {
        const dateKey = getDateKey(date);
        const dayTasks = getTasksForDate(date);
        const daySection = document.createElement("details");
        daySection.className = "day-section";
        if (dateKey === todayKey) {
            daySection.classList.add("is-today");
        }
        daySection.dataset.date = dateKey;
        daySection.open = openDates.has(dateKey) || (
            !hasOpenDateInWeek &&
            (dateKey === todayKey || (displayedWeekOffset !== 0 && weekday === 0))
        );

        const heading = document.createElement("summary");
        heading.className = "day-heading";

        const dayName = document.createElement("h3");
        dayName.textContent = weekdayNames[weekday];

        const dateLabel = document.createElement("span");
        dateLabel.textContent = formatScheduleDate(date);

        const headingText = document.createElement("div");
        headingText.appendChild(dayName);
        headingText.appendChild(dateLabel);
        heading.appendChild(headingText);

        const dayMeta = document.createElement("div");
        dayMeta.className = "day-meta";

        if (dateKey === todayKey) {
            const todayLabel = document.createElement("span");
            todayLabel.className = "today-label";
            todayLabel.textContent = "Today";
            dayMeta.appendChild(todayLabel);
        }

        const taskCount = document.createElement("span");
        taskCount.className = "day-task-count";
        taskCount.textContent = dayTasks.length === 1 ? "1 task" : dayTasks.length + " tasks";
        dayMeta.appendChild(taskCount);
        heading.appendChild(dayMeta);

        const disclosureIcon = document.createElement("span");
        disclosureIcon.className = "day-disclosure-icon";
        disclosureIcon.appendChild(createSvgIcon(["m6 9 6 6 6-6"], 18));
        heading.appendChild(disclosureIcon);
        daySection.appendChild(heading);

        const taskList = document.createElement("ul");
        taskList.className = "schedule-list";

        dayTasks.forEach(function(task) {
            const taskItem = document.createElement("li");
            taskItem.className = "scheduled-task";

            const isCompleted = task.completedDates.indexOf(dateKey) !== -1;
            taskItem.classList.toggle("completed", isCompleted);

            const statusDot = document.createElement("button");
            statusDot.type = "button";
            statusDot.className = "goal-dot";
            statusDot.setAttribute("aria-pressed", String(isCompleted));
            statusDot.setAttribute(
                "aria-label",
                isCompleted ? "Mark " + task.text + " as not done" : "Mark " + task.text + " as done"
            );
            statusDot.addEventListener("click", function() {
                const completedIndex = task.completedDates.indexOf(dateKey);

                if (completedIndex === -1) {
                    task.completedDates.push(dateKey);
                } else {
                    task.completedDates.splice(completedIndex, 1);
                }

                const completed = completedIndex === -1;
                taskItem.classList.toggle("completed", completed);
                statusDot.setAttribute("aria-pressed", String(completed));
                statusDot.setAttribute(
                    "aria-label",
                    completed ? "Mark " + task.text + " as not done" : "Mark " + task.text + " as done"
                );
                saveWeeklyTasks();
            });

            const taskText = document.createElement("span");
            taskText.className = "schedule-task-text";
            taskText.textContent = task.text;

            const editButton = createEditButton(task.text);
            editButton.addEventListener("click", function() {
                const editor = createTaskEditor(
                    task.text,
                    function(updatedText) {
                        task.text = updatedText;
                        saveWeeklyTasks();
                        renderWeeklySchedule();
                    },
                    renderWeeklySchedule
                );
                taskText.replaceWith(editor);
                editButton.remove();
                editor.querySelector("input").focus();
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "schedule-delete";
            deleteButton.setAttribute("aria-label", "Delete " + task.text);
            deleteButton.title = "Delete task";
            deleteButton.appendChild(createSvgIcon([
                "M3 6h18",
                "M8 6V4h8v2",
                "m19 6-1 14H6L5 6",
                "M10 11v5",
                "M14 11v5"
            ], 18));
            deleteButton.addEventListener("click", function() {
                weeklyTasks = weeklyTasks.filter(function(item) {
                    return item.id !== task.id;
                });
                saveWeeklyTasks();
                renderWeeklySchedule();
            });

            taskItem.appendChild(statusDot);
            taskItem.appendChild(taskText);
            taskItem.appendChild(editButton);
            taskItem.appendChild(deleteButton);
            taskList.appendChild(taskItem);
        });

        if (taskList.children.length === 0) {
            const emptyDay = document.createElement("li");
            emptyDay.className = "empty-day";
            emptyDay.textContent = "No tasks scheduled";
            taskList.appendChild(emptyDay);
        }

        daySection.appendChild(taskList);

        const addDetails = document.createElement("details");
        addDetails.className = "day-add";

        const addSummary = document.createElement("summary");
        addSummary.appendChild(createSvgIcon(["M12 5v14", "M5 12h14"], 16));
        addSummary.appendChild(document.createTextNode("Add a task"));
        addDetails.appendChild(addSummary);

        const addForm = document.createElement("form");
        addForm.className = "day-task-form";

        const addInput = document.createElement("input");
        addInput.type = "text";
        addInput.placeholder = "Task";
        addInput.required = true;
        addInput.setAttribute("aria-label", "Task for " + weekdayNames[weekday]);

        const repeatLabel = document.createElement("label");
        repeatLabel.className = "repeat-option";

        const repeatInput = document.createElement("input");
        repeatInput.type = "checkbox";
        repeatLabel.appendChild(repeatInput);
        repeatLabel.appendChild(document.createTextNode("Every week"));

        const addButton = document.createElement("button");
        addButton.type = "submit";
        addButton.textContent = "Add";

        addForm.appendChild(addInput);
        addForm.appendChild(repeatLabel);
        addForm.appendChild(addButton);
        addForm.addEventListener("submit", function(event) {
            event.preventDefault();
            const text = addInput.value.trim();

            if (text === "") {
                addInput.value = "";
                addInput.reportValidity();
                return;
            }

            addWeeklyTask(text, date, repeatInput.checked);
            saveWeeklyTasks();
            renderWeeklySchedule();
        });

        addDetails.appendChild(addForm);
        daySection.appendChild(addDetails);
        weeklySchedule.appendChild(daySection);
    });
}

weeklyTaskForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const selectedDays = Array.from(
        weeklyTaskForm.querySelectorAll('input[name="schedule-day"]:checked')
    );

    if (selectedDays.length === 0) {
        weeklyError.textContent = "Choose at least one day.";
        return;
    }

    const text = weeklyTaskInput.value.trim();
    if (text === "") {
        weeklyError.textContent = "Enter a task.";
        weeklyTaskInput.value = "";
        weeklyTaskInput.reportValidity();
        return;
    }

    weeklyError.textContent = "";
    const dates = getWeekDates(displayedWeekOffset);
    const repeatWeekly = document.getElementById("repeat-weekly").checked;

    selectedDays.forEach(function(dayInput) {
        addWeeklyTask(
            text,
            dates[Number(dayInput.value)],
            repeatWeekly
        );
    });

    weeklyTaskInput.value = "";
    saveWeeklyTasks();
    renderWeeklySchedule();
});

document.getElementById("previous-week").addEventListener("click", function() {
    displayedWeekOffset -= 1;
    renderWeeklySchedule();
});

document.getElementById("next-week").addEventListener("click", function() {
    displayedWeekOffset += 1;
    renderWeeklySchedule();
});

goalForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const goal = goalInput.value.trim();

    if (goal !== "") {
        goals.push({
            text: goal,
            completed: false
        });

        saveGoals();
        displayGoals();

        goalInput.value = "";
    }
});

const themeToggle = document.getElementById("theme-toggle");

let savedTheme = localStorage.getItem("theme") || "light";

function setTheme(theme) {
    const isDark = theme === "dark";

    document.body.classList.toggle("dark-theme", isDark);

    themeToggle.setAttribute("aria-pressed", isDark);

    themeToggle.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
    );

    localStorage.setItem("theme", theme);
}

themeToggle.addEventListener("click", function() {
    const isDark = document.body.classList.contains("dark-theme");

    setTheme(isDark ? "light" : "dark");
});

const menuToggle = document.getElementById("menu-toggle");
const mainMenu = document.getElementById("main-menu");
const todayView = document.getElementById("today-view");
const weeklyView = document.getElementById("weekly-view");

function setMenuOpen(isOpen) {
    mainMenu.hidden = !isOpen;
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
}

function showPageView(view) {
    const showWeekly = view === "weekly";
    todayView.hidden = showWeekly;
    weeklyView.hidden = !showWeekly;
}

function showPageFromHash() {
    const showWeekly = location.hash === "#weekly-view" || location.hash === "#weekly-heading";
    showPageView(showWeekly ? "weekly" : "today");
}

menuToggle.addEventListener("click", function() {
    setMenuOpen(mainMenu.hidden);
});

mainMenu.addEventListener("click", function(event) {
    const link = event.target.closest("a[data-view]");
    if (!link) {
        return;
    }

    showPageView(link.dataset.view);
    setMenuOpen(false);
});

document.addEventListener("click", function(event) {
    if (!mainMenu.hidden && !mainMenu.contains(event.target) && !menuToggle.contains(event.target)) {
        setMenuOpen(false);
    }
});

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape" && !mainMenu.hidden) {
        setMenuOpen(false);
        menuToggle.focus();
    }
});

window.addEventListener("hashchange", showPageFromHash);

saveGoals();
displayGoals();
renderWeeklySchedule();
setTheme(savedTheme);
showPageFromHash();
