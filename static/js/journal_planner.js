/* ==========================================================================
   LAVENDER LO-FI - JOURNAL & PLANNER SYSTEM
   Saves thoughts, manages calendars, organizes tasks, and drag-syncs notes.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    const path = window.location.pathname;

    if (path === "/journal" || path.includes("journal")) {
        initJournalModule();
        initMoodCalendar();
    }
    
    if (path === "/planner" || path.includes("planner")) {
        initPlannerModule();
        initStickyNotesBoard();
    }
});

/* ==========================================================================
   1. Journal & Mood History Module
   ========================================================================== */
let activeSelectedMood = "😌"; // default calm

function initJournalModule() {
    const saveBtn = document.getElementById("btn-save-journal");
    if (!saveBtn) return;

    // Mood Emoji selection bindings
    const emojiBtns = document.querySelectorAll(".mood-emoji-btn");
    emojiBtns.forEach(btn => {
        // highlight default
        if (btn.dataset.mood === activeSelectedMood) btn.classList.add("active");

        btn.addEventListener("click", () => {
            emojiBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            activeSelectedMood = btn.dataset.mood;
        });
    });

    saveBtn.addEventListener("click", () => {
        const thoughts = document.getElementById("journal-thoughts").value.trim();
        const goals = document.getElementById("journal-goals").value.trim();
        
        if (!thoughts) {
            alert("Please write down your thoughts before saving.");
            return;
        }

        const payload = {
            mood: activeSelectedMood,
            text: thoughts,
            goals: goals,
            date: new Date().toISOString().split('T')[0] // local ISO YYYY-MM-DD
        };

        fetch('/api/journal', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
        .then(res => res.json())
        .then(() => {
            // Reset editor
            document.getElementById("journal-thoughts").value = "";
            document.getElementById("journal-goals").value = "";
            
            // Reload logs & calendar
            loadJournalEntries();
            renderCalendarGrid();
            alert("Journal entry saved successfully!");
        });
    });

    // Load initial entries list
    loadJournalEntries();
}

function loadJournalEntries() {
    const historyContainer = document.getElementById("journal-entries-history");
    if (!historyContainer) return;

    fetch('/api/journal')
        .then(res => res.json())
        .then(entries => {
            historyContainer.innerHTML = "";
            if (entries.length === 0) {
                historyContainer.innerHTML = '<p style="text-align: center; color: var(--text-muted); font-style: italic;">No journal entries saved yet. Write one above!</p>';
                updateMoodEncouragement([]);
                return;
            }

            updateMoodEncouragement(entries);

            // Render from newest to oldest
            entries.slice().reverse().forEach(entry => {
                const item = document.createElement("div");
                item.className = "task-item";
                item.style.flexDirection = "column";
                item.style.alignItems = "stretch";
                item.style.gap = "8px";
                item.style.background = "rgba(255,255,255,0.25)";
                
                item.innerHTML = `
                    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed rgba(0,0,0,0.05); padding-bottom: 5px;">
                        <div>
                            <span style="font-size: 1.3rem;">${entry.mood}</span>
                            <strong style="font-size: 0.85rem; color: var(--text-primary); margin-left: 5px;">${entry.date} (${entry.time})</strong>
                        </div>
                        <button class="task-delete-btn delete-journal-btn" data-id="${entry.id}" title="Delete Entry"><i class="fa-solid fa-trash-can"></i></button>
                    </div>
                    <p style="font-size: 0.95rem; line-height: 1.4; color: var(--text-primary); white-space: pre-line;">${entry.text}</p>
                    ${entry.goals ? `<div style="font-size: 0.8rem; color: var(--text-muted); background: rgba(var(--accent-rgb), 0.05); padding: 6px 10px; border-radius: 8px;">🎯 <strong>Goals:</strong> ${entry.goals}</div>` : ''}
                `;
                
                historyContainer.appendChild(item);
            });

            // Attach delete listeners
            document.querySelectorAll(".delete-journal-btn").forEach(btn => {
                btn.addEventListener("click", () => {
                    const id = btn.dataset.id;
                    if (confirm("Are you sure you want to delete this journal entry?")) {
                        fetch(`/api/journal/${id}`, { method: 'DELETE' })
                            .then(() => {
                                loadJournalEntries();
                                renderCalendarGrid();
                            });
                    }
                });
            });
        });
}

function updateMoodEncouragement(entries) {
    const encBox = document.getElementById("mood-encouragement-box");
    if (!encBox) return;

    if (entries.length === 0) {
        encBox.innerHTML = '<p>"Every day is a fresh beginning. Take a deep breath and start again." 🌸</p>';
        return;
    }

    // Tally frequencies of moods in last 10 entries
    const recent = entries.slice(-10);
    const tallies = {};
    recent.forEach(e => {
        tallies[e.mood] = (tallies[e.mood] || 0) + 1;
    });

    // Find dominant mood
    let dominantMood = "😌";
    let maxCount = 0;
    Object.keys(tallies).forEach(m => {
        if (tallies[m] > maxCount) {
            maxCount = tallies[m];
            dominantMood = m;
        }
    });

    let message = "";
    if (dominantMood === "😔") {
        message = "It is completely okay to have low days. You are doing the absolute best you can, and that is more than enough. Be extra gentle with your heart today. 💜";
    } else if (dominantMood === "😴") {
        message = "You seem a bit tired recently. Make sure to rest well, turn off the screens early, and let yourself unwind. Sleep is the best meditation. 🌙";
    } else if (dominantMood === "😊" || dominantMood === "😄") {
        message = "Your energy is bright and peaceful! Carry this positive warmth with you. Don't forget to spread a little smile around. 🌸";
    } else {
        message = "You are maintaining a beautiful sense of calm and balance. Continue taking deep breaths and focusing on the small beauties around you. 🌱";
    }

    encBox.innerHTML = `<p>${message}</p>`;
}

/* ==========================================================================
   2. Mood Calendar View
   ========================================================================== */
let calendarCurrentDate = new Date();

function initMoodCalendar() {
    const prevMonthBtn = document.getElementById("btn-prev-month");
    const nextMonthBtn = document.getElementById("btn-next-month");
    if (!prevMonthBtn) return;

    prevMonthBtn.addEventListener("click", () => {
        calendarCurrentDate.setMonth(calendarCurrentDate.getMonth() - 1);
        renderCalendarGrid();
    });

    nextMonthBtn.addEventListener("click", () => {
        calendarCurrentDate.setMonth(calendarCurrentDate.getMonth() + 1);
        renderCalendarGrid();
    });

    renderCalendarGrid();
}

function renderCalendarGrid() {
    const grid = document.getElementById("mood-calendar-grid");
    const headerTitle = document.getElementById("calendar-month-year");
    if (!grid) return;

    const year = calendarCurrentDate.getFullYear();
    const month = calendarCurrentDate.getMonth();
    
    // Update Month Title header
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    if (headerTitle) headerTitle.innerText = `${monthNames[month]} ${year}`;
    
    grid.innerHTML = ""; // Clear grid
    
    // Create Weekday Headers
    const daysHeader = ["S", "M", "T", "W", "T", "F", "S"];
    daysHeader.forEach(d => {
        const h = document.createElement("div");
        h.className = "calendar-header-day";
        h.innerText = d;
        grid.appendChild(h);
    });
    
    // Fetch journal logs to map days
    fetch('/api/journal')
        .then(res => res.json())
        .then(entries => {
            const firstDayIndex = new Date(year, month, 1).getDay();
            const totalDays = new Date(year, month + 1, 0).getDate();
            
            // Render blank padding boxes for previous month overlap
            for (let i = 0; i < firstDayIndex; i++) {
                const blank = document.createElement("div");
                blank.className = "calendar-day-box";
                blank.style.borderStyle = "none";
                blank.style.background = "none";
                grid.appendChild(blank);
            }
            
            // Draw actual month calendar squares
            for (let day = 1; day <= totalDays; day++) {
                const box = document.createElement("div");
                box.className = "calendar-day-box";
                box.innerText = day;
                
                // Format current date comparison string (YYYY-MM-DD)
                const monthStr = (month + 1) < 10 ? '0' + (month + 1) : (month + 1);
                const dayStr = day < 10 ? '0' + day : day;
                const matchDate = `${year}-${monthStr}-${dayStr}`;
                
                // Search for matching journal logs
                const matchedLog = entries.find(e => e.date === matchDate);
                
                if (matchedLog) {
                    box.classList.add("filled");
                    box.innerHTML = `
                        ${day}
                        <span style="position: absolute; bottom: 3px; font-size: 0.95rem;">${matchedLog.mood}</span>
                        <div class="day-tooltip">
                            <strong>Thoughts:</strong> ${matchedLog.text.substring(0, 30)}...
                        </div>
                    `;
                }
                
                grid.appendChild(box);
            }
        });
}

/* ==========================================================================
   3. Daily Planner (Checklist)
   ========================================================================== */
function initPlannerModule() {
    const addBtn = document.getElementById("btn-add-task");
    if (!addBtn) return;

    addBtn.addEventListener("click", () => {
        const title = document.getElementById("task-title-input").value.trim();
        const priority = document.getElementById("task-priority-input").value;
        const deadline = document.getElementById("task-deadline-input").value;
        
        if (!title) {
            alert("Please input a task title.");
            return;
        }

        const payload = { title, priority, deadline };
        
        fetch('/api/tasks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
        .then(res => res.json())
        .then(() => {
            // Reset input
            document.getElementById("task-title-input").value = "";
            document.getElementById("task-deadline-input").value = "";
            loadPlannerTasks();
        });
    });

    // Load initial tasks
    loadPlannerTasks();
}

function loadPlannerTasks() {
    const container = document.getElementById("tasks-container");
    if (!container) return;

    fetch('/api/tasks')
        .then(res => res.json())
        .then(tasks => {
            container.innerHTML = "";
            if (tasks.length === 0) {
                container.innerHTML = '<li style="text-align: center; color: var(--text-muted); font-style: italic; padding: 20px 0;">No tasks scheduled for today. Take a break!</li>';
                return;
            }

            tasks.forEach(task => {
                const li = document.createElement("li");
                li.className = `task-item ${task.completed ? 'completed' : ''}`;
                
                li.innerHTML = `
                    <div class="task-checkbox-wrap">
                        <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} data-id="${task.id}">
                        <span>${task.title}</span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span class="priority-badge ${task.priority}">${task.priority}</span>
                        ${task.deadline ? `<span class="task-deadline"><i class="fa-regular fa-clock"></i> ${task.deadline}</span>` : ''}
                        <button class="task-delete-btn delete-task-btn" data-id="${task.id}"><i class="fa-solid fa-trash-can"></i></button>
                    </div>
                `;
                
                container.appendChild(li);
            });

            // Bind checkbox toggles
            document.querySelectorAll(".task-checkbox").forEach(check => {
                check.addEventListener("change", (e) => {
                    const id = check.dataset.id;
                    const completed = e.target.checked;
                    
                    // Simple completion animation trigger (muffle sound or tiny chime)
                    if (completed && lofiAudio.ctx) {
                        // chime
                        const osc = lofiAudio.ctx.createOscillator();
                        const gain = lofiAudio.ctx.createGain();
                        osc.frequency.setValueAtTime(523.25, lofiAudio.ctx.currentTime); // C5 note
                        gain.gain.setValueAtTime(0, lofiAudio.ctx.currentTime);
                        gain.gain.linearRampToValueAtTime(0.015, lofiAudio.ctx.currentTime + 0.05);
                        gain.gain.exponentialRampToValueAtTime(0.0001, lofiAudio.ctx.currentTime + 0.5);
                        osc.connect(gain);
                        gain.connect(lofiAudio.ctx.destination);
                        osc.start();
                        osc.stop(lofiAudio.ctx.currentTime + 0.6);
                    }

                    fetch(`/api/tasks/${id}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ completed })
                    }).then(() => loadPlannerTasks());
                });
            });

            // Bind delete clicks
            document.querySelectorAll(".delete-task-btn").forEach(btn => {
                btn.addEventListener("click", () => {
                    const id = btn.dataset.id;
                    fetch(`/api/tasks/${id}`, { method: 'DELETE' })
                        .then(() => loadPlannerTasks());
                });
            });
        });
}

/* ==========================================================================
   4. Draggable Sticky Notes Board
   ========================================================================== */
function initStickyNotesBoard() {
    const board = document.getElementById("sticky-notes-board");
    const addNoteBtn = document.getElementById("btn-add-note");
    if (!board) return;

    addNoteBtn.addEventListener("click", () => {
        // Spawn a new default note in the center
        const boardWidth = board.clientWidth;
        const boardHeight = board.clientHeight;
        
        const note = {
            id: "note-" + Date.now(),
            content: "Double-click to write!",
            color: "lavender",
            pin: false,
            left: Math.floor(Math.random() * (boardWidth - 200) + 10),
            top: Math.floor(Math.random() * (boardHeight - 200) + 10)
        };

        saveNewStickyNoteOnServer(note);
    });

    // Load initial stickies
    loadStickyNotes();
}

function loadStickyNotes() {
    const board = document.getElementById("sticky-notes-board");
    if (!board) return;

    fetch('/api/notes')
        .then(res => res.json())
        .then(notes => {
            board.innerHTML = "";
            notes.forEach(note => renderStickyNoteElement(note, board));
        });
}

function renderStickyNoteElement(note, board) {
    const el = document.createElement("div");
    el.className = `sticky-note ${note.color} ${note.pin ? 'pinned' : ''}`;
    el.id = note.id;
    el.style.left = note.left + "px";
    el.style.top = note.top + "px";
    
    el.innerHTML = `
        <textarea class="sticky-content" ${note.pin ? 'readonly' : ''}>${note.content}</textarea>
        <div class="sticky-actions">
            <!-- Palette Cycle Color -->
            <button class="sticky-palette-btn btn-color-cycle" title="Change Color"><i class="fa-solid fa-palette"></i></button>
            <div style="display: flex; gap: 8px;">
                <!-- Pin Toggle -->
                <button class="sticky-palette-btn btn-pin-toggle" title="Pin / Lock"><i class="fa-solid ${note.pin ? 'fa-thumbtack' : 'fa-thumbtack'}"></i></button>
                <!-- Delete -->
                <button class="sticky-palette-btn btn-delete-sticky" title="Delete"><i class="fa-solid fa-trash"></i></button>
            </div>
        </div>
    `;

    board.appendChild(el);

    // Attach interaction listeners
    const text = el.querySelector(".sticky-content");
    const colorBtn = el.querySelector(".btn-color-cycle");
    const pinBtn = el.querySelector(".btn-pin-toggle");
    const delBtn = el.querySelector(".btn-delete-sticky");

    // Save content changes on blur/focusout
    text.addEventListener("blur", () => {
        updateNoteField(note.id, "content", text.value);
    });

    // Color cyclerPink -> Blue -> Green -> Yellow -> Lavender
    const colors = ["pink", "blue", "green", "yellow", "lavender"];
    colorBtn.addEventListener("click", () => {
        let currentIdx = colors.indexOf(note.color);
        let nextIdx = (currentIdx + 1) % colors.length;
        updateNoteField(note.id, "color", colors[nextIdx]);
    });

    // Pin lock
    pinBtn.addEventListener("click", () => {
        updateNoteField(note.id, "pin", !note.pin);
    });

    // Delete
    delBtn.addEventListener("click", () => {
        deleteStickyNoteFromServer(note.id);
    });

    // Implement Note Drags (Only if note isn't pinned!)
    if (!note.pin) {
        makeNoteDraggable(el, note.id, board);
    }
}

function makeNoteDraggable(el, id, board) {
    let startX = 0, startY = 0;
    let offsetX = 0, offsetY = 0;
    let isDragging = false;

    el.addEventListener("mousedown", (e) => {
        // Skip drag if user is actively writing text or clicking action buttons
        if (e.target.className === "sticky-content" || e.target.closest(".sticky-actions")) return;
        
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        offsetX = el.offsetLeft;
        offsetY = el.offsetTop;
        
        el.style.zIndex = 1000; // bring to front
        
        // Add global mousemove/mouseup
        document.addEventListener("mousemove", onMouseMove);
        document.addEventListener("mouseup", onMouseUp);
        e.preventDefault();
    });

    function onMouseMove(e) {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        
        // Boundaries checks relative to notes board
        let nextX = offsetX + dx;
        let nextY = offsetY + dy;
        
        const maxX = board.clientWidth - el.clientWidth - 10;
        const maxY = board.clientHeight - el.clientHeight - 10;
        
        nextX = Math.max(10, Math.min(nextX, maxX));
        nextY = Math.max(10, Math.min(nextY, maxY));
        
        el.style.left = nextX + "px";
        el.style.top = nextY + "px";
    }

    function onMouseUp() {
        if (!isDragging) return;
        isDragging = false;
        el.style.zIndex = 10;
        
        // Save current note coordinates to server database
        const left = el.offsetLeft;
        const top = el.offsetTop;
        
        updateNotePosition(id, left, top);
        
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
    }
}

// REST Sync Helpers for Stickies
function saveNewStickyNoteOnServer(note) {
    fetch('/api/notes')
        .then(res => res.json())
        .then(notes => {
            notes.push(note);
            return fetch('/api/notes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(notes)
            });
        })
        .then(() => loadStickyNotes());
}

function updateNoteField(id, field, value) {
    fetch('/api/notes')
        .then(res => res.json())
        .then(notes => {
            const matched = notes.find(n => n.id === id);
            if (matched) {
                matched[field] = value;
                return fetch('/api/notes', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(notes)
                });
            }
        })
        .then(() => loadStickyNotes());
}

function updateNotePosition(id, left, top) {
    fetch('/api/notes')
        .then(res => res.json())
        .then(notes => {
            const matched = notes.find(n => n.id === id);
            if (matched) {
                matched.left = left;
                matched.top = top;
                return fetch('/api/notes', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(notes)
                });
            }
        });
}

function deleteStickyNoteFromServer(id) {
    fetch('/api/notes')
        .then(res => res.json())
        .then(notes => {
            const filtered = notes.filter(n => n.id !== id);
            return fetch('/api/notes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(filtered)
            });
        })
        .then(() => loadStickyNotes());
}
