// ==================== GLOBAL STATE MANAGEMENT ====================
let dailyTasks = {}; // Object to store tasks for each day: { "2026-01-01": [{id, name, status}] }
let currentMonthIndex = 0; // Current month being viewed (0 = January)
let currentEditingDay = null; // Track which day is being edited
const currentYear = 2026;

// Month names for display
const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

// Days in each month (2026 is not a leap year)
const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    loadFromLocalStorage();
    setupEventListeners();
    renderCalendar();
    updateAllStats();
});

// ==================== LOCAL STORAGE FUNCTIONS ====================
function saveToLocalStorage() {
    localStorage.setItem('dailyDisciplineTasks', JSON.stringify(dailyTasks));
}

function loadFromLocalStorage() {
    const savedData = localStorage.getItem('dailyDisciplineTasks');
    
    if (savedData) {
        dailyTasks = JSON.parse(savedData);
    }
}

// ==================== EVENT LISTENERS SETUP ====================
function setupEventListeners() {
    // Month navigation
    document.getElementById('prevMonth').addEventListener('click', () => {
        currentMonthIndex = (currentMonthIndex - 1 + 12) % 12;
        renderCalendar();
    });
    
    document.getElementById('nextMonth').addEventListener('click', () => {
        currentMonthIndex = (currentMonthIndex + 1) % 12;
        renderCalendar();
    });

    // Modal task input - Add button
    document.getElementById('modalAddTaskBtn').addEventListener('click', addTaskToCurrentDay);
    
    // Modal task input - Enter key
    document.getElementById('modalTaskInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addTaskToCurrentDay();
        }
    });
}

// ==================== CALENDAR RENDERING ====================
function renderCalendar() {
    const calendarGrid = document.getElementById('calendarGrid');
    const currentMonthEl = document.getElementById('currentMonth');
    
    // Update month display
    currentMonthEl.textContent = `${monthNames[currentMonthIndex]} ${currentYear}`;
    
    // Clear calendar
    calendarGrid.innerHTML = '';
    
    // Get number of days in current month
    const numDays = daysInMonth[currentMonthIndex];
    
    // Generate day cards
    for (let day = 1; day <= numDays; day++) {
        const dayCard = createDayCard(currentMonthIndex, day);
        calendarGrid.appendChild(dayCard);
    }
    
    // Render monthly summary
    renderMonthlySummary();
}

function createDayCard(monthIndex, day) {
    const dateKey = `${currentYear}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    
    const dayCard = document.createElement('div');
    dayCard.className = 'day-card';
    dayCard.onclick = () => openDayModal(dateKey, day);
    
    // Get tasks for this day
    const tasks = dailyTasks[dateKey] || [];
    const percentage = calculateDailyPercentage(dateKey);
    const percentageClass = tasks.length === 0 ? 'not-started' : getPercentageClass(percentage);
    
    dayCard.innerHTML = `
        <div class="day-number">Day ${day}</div>
        <div class="day-percentage ${percentageClass}">${percentage}%</div>
        <div class="day-task-count">${tasks.length} task${tasks.length !== 1 ? 's' : ''}</div>
    `;
    
    return dayCard;
}

// ==================== DAY MODAL FUNCTIONS ====================
function openDayModal(dateKey, day) {
    currentEditingDay = dateKey;
    const modal = document.getElementById('dayModal');
    const modalTitle = document.getElementById('modalTitle');
    
    // Get month name and format title
    const date = new Date(dateKey);
    const monthName = monthNames[date.getMonth()];
    modalTitle.textContent = `Tasks for Day ${day} - ${monthName} ${date.getDate()}`;
    
    // Show modal
    modal.classList.remove('hidden');
    
    // Render tasks for this day
    renderModalTaskList();
    updateModalStats();
    
    // Focus on input
    document.getElementById('modalTaskInput').focus();
}

function closeDayModal() {
    const modal = document.getElementById('dayModal');
    modal.classList.add('hidden');
    currentEditingDay = null;
    document.getElementById('modalTaskInput').value = '';
    
    // Update calendar and stats
    renderCalendar();
    updateAllStats();
}

function addTaskToCurrentDay() {
    if (!currentEditingDay) return;
    
    const taskInput = document.getElementById('modalTaskInput');
    const taskName = taskInput.value.trim();
    
    if (taskName === '') {
        alert('Please enter a task name!');
        return;
    }
    
    // Initialize day tasks if not exists
    if (!dailyTasks[currentEditingDay]) {
        dailyTasks[currentEditingDay] = [];
    }
    
    // Check if task already exists for this day
    if (dailyTasks[currentEditingDay].some(task => task.name.toLowerCase() === taskName.toLowerCase())) {
        alert('This task already exists for this day!');
        return;
    }
    
    const newTask = {
        id: Date.now().toString(),
        name: taskName,
        status: 'none' // Can be: 'none', 'complete', 'incomplete'
    };
    
    dailyTasks[currentEditingDay].push(newTask);
    taskInput.value = '';
    
    saveToLocalStorage();
    renderModalTaskList();
    updateModalStats();
    renderCalendar(); // Update calendar card
}

function deleteTaskFromDay(taskId) {
    if (!currentEditingDay) return;
    
    if (!confirm('Delete this task?')) return;
    
    dailyTasks[currentEditingDay] = dailyTasks[currentEditingDay].filter(task => task.id !== taskId);
    
    saveToLocalStorage();
    renderModalTaskList();
    updateModalStats();
    renderCalendar();
}

function trackDayTask(taskId, status) {
    if (!currentEditingDay) return;
    
    const task = dailyTasks[currentEditingDay].find(t => t.id === taskId);
    if (!task) return;
    
    // Toggle status: if clicking same status, remove it
    if (task.status === status) {
        task.status = 'none';
    } else {
        task.status = status;
    }
    
    saveToLocalStorage();
    renderModalTaskList();
    updateModalStats();
    renderCalendar();
    checkWarnings(currentEditingDay);
}

function renderModalTaskList() {
    if (!currentEditingDay) return;
    
    const modalTaskList = document.getElementById('modalTaskList');
    const tasks = dailyTasks[currentEditingDay] || [];
    
    if (tasks.length === 0) {
        modalTaskList.innerHTML = '<p style="color: #999; text-align: center; padding: 40px;">No tasks for this day. Add your first task above!</p>';
        return;
    }
    
    modalTaskList.innerHTML = tasks.map(task => {
        let itemClass = 'modal-task-item';
        if (task.status === 'complete') itemClass += ' completed';
        if (task.status === 'incomplete') itemClass += ' incomplete';
        
        return `
            <div class="${itemClass}">
                <span class="modal-task-text">${task.name}</span>
                <div class="modal-task-actions">
                    <button class="track-btn track-btn-complete ${task.status === 'complete' ? 'active' : ''}" 
                            onclick="trackDayTask('${task.id}', 'complete')">✓</button>
                    <button class="track-btn track-btn-incomplete ${task.status === 'incomplete' ? 'active' : ''}" 
                            onclick="trackDayTask('${task.id}', 'incomplete')">✗</button>
                    <button class="btn btn-danger" onclick="deleteTaskFromDay('${task.id}')">Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

function updateModalStats() {
    if (!currentEditingDay) return;
    
    const tasks = dailyTasks[currentEditingDay] || [];
    const completedTasks = tasks.filter(t => t.status === 'complete').length;
    const percentage = calculateDailyPercentage(currentEditingDay);
    
    document.getElementById('modalDailyScore').textContent = `${percentage}%`;
    document.getElementById('modalCompleted').textContent = `${completedTasks}/${tasks.length}`;
}

// ==================== PERCENTAGE CALCULATIONS ====================
function calculateDailyPercentage(dateKey) {
    const tasks = dailyTasks[dateKey] || [];
    
    if (tasks.length === 0) return 0;
    
    const completedTasks = tasks.filter(task => task.status === 'complete').length;
    
    return Math.round((completedTasks / tasks.length) * 100);
}

function getPercentageClass(percentage) {
    if (percentage >= 80) return 'excellent';
    if (percentage >= 60) return 'good';
    if (percentage >= 40) return 'needs-improvement';
    return 'danger';
}

function getStatusText(percentage) {
    if (percentage >= 80) return 'Excellent';
    if (percentage >= 60) return 'Good';
    if (percentage >= 40) return 'Needs Improvement';
    return 'Danger';
}

// ==================== MONTHLY SUMMARY ====================
function renderMonthlySummary() {
    const summaryEl = document.getElementById('monthlySummary');
    
    const numDays = daysInMonth[currentMonthIndex];
    let totalPercentage = 0;
    let trackedDays = 0;
    
    // Calculate average for the month
    for (let day = 1; day <= numDays; day++) {
        const dateKey = `${currentYear}-${String(currentMonthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const tasks = dailyTasks[dateKey] || [];
        
        if (tasks.length > 0 && tasks.some(t => t.status !== 'none')) {
            const percentage = calculateDailyPercentage(dateKey);
            totalPercentage += percentage;
            trackedDays++;
        }
    }
    
    const avgPercentage = trackedDays > 0 ? Math.round(totalPercentage / trackedDays) : 0;
    const status = getStatusText(avgPercentage);
    
    summaryEl.innerHTML = `
        <h3>📊 Monthly Summary - ${monthNames[currentMonthIndex]}</h3>
        <div class="summary-grid">
            <div class="summary-item">
                <div class="summary-item-label">Days Tracked</div>
                <div class="summary-item-value">${trackedDays}/${numDays}</div>
            </div>
            <div class="summary-item">
                <div class="summary-item-label">Average Percentage</div>
                <div class="summary-item-value">${avgPercentage}%</div>
            </div>
            <div class="summary-item">
                <div class="summary-item-label">Status</div>
                <div class="summary-item-value">${status}</div>
            </div>
            <div class="progress-bar-container">
                <div class="summary-item-label">Monthly Progress</div>
                <div class="progress-bar">
                    <div class="progress-bar-fill" style="width: ${avgPercentage}%">
                        ${avgPercentage}%
                    </div>
                </div>
            </div>
        </div>
    `;
}

// ==================== STREAK CALCULATION ====================
function calculateStreaks() {
    const allDates = getAllDatesInYear();
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    
    // Sort dates chronologically
    allDates.sort();
    
    let lastStreakDate = null;
    
    for (let i = allDates.length - 1; i >= 0; i--) {
        const dateKey = allDates[i];
        const tasks = dailyTasks[dateKey] || [];
        
        // Check if day has tracked tasks
        if (tasks.length > 0 && tasks.some(t => t.status !== 'none')) {
            const percentage = calculateDailyPercentage(dateKey);
            
            if (percentage >= 70) {
                tempStreak++;
                longestStreak = Math.max(longestStreak, tempStreak);
                
                // Check if this is part of current streak
                if (lastStreakDate === null) {
                    lastStreakDate = new Date(dateKey);
                    currentStreak = tempStreak;
                } else {
                    const checkDate = new Date(dateKey);
                    const dayDiff = Math.floor((lastStreakDate - checkDate) / (1000 * 60 * 60 * 24));
                    
                    if (dayDiff === 1) {
                        currentStreak = tempStreak;
                    }
                }
            } else {
                tempStreak = 0;
            }
        }
    }
    
    return { currentStreak, longestStreak };
}

function getAllDatesInYear() {
    const dates = [];
    for (let month = 0; month < 12; month++) {
        const numDays = daysInMonth[month];
        for (let day = 1; day <= numDays; day++) {
            const dateKey = `${currentYear}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            dates.push(dateKey);
        }
    }
    return dates;
}

// ==================== ACHIEVEMENT BADGES ====================
function updateBadges() {
    const badgesListEl = document.getElementById('badgesList');
    const { currentStreak, longestStreak } = calculateStreaks();
    const yearlyAvg = calculateYearlyAverage();
    
    const badges = [
        {
            name: 'Consistent Beginner',
            condition: longestStreak >= 7,
            class: 'badge-beginner',
            icon: '🎯'
        },
        {
            name: 'Discipline Warrior',
            condition: longestStreak >= 30,
            class: 'badge-warrior',
            icon: '⚔️'
        },
        {
            name: 'Elite Performer',
            condition: yearlyAvg >= 80,
            class: 'badge-elite',
            icon: '👑'
        }
    ];
    
    badgesListEl.innerHTML = badges.map(badge => {
        const unlocked = badge.condition;
        const badgeClass = unlocked ? badge.class : 'badge-locked';
        return `<div class="badge ${badgeClass}">${badge.icon} ${badge.name}</div>`;
    }).join('');
}

// ==================== WARNING SYSTEM ====================
function checkWarnings(dateKey) {
    const percentage = calculateDailyPercentage(dateKey);
    const tasks = dailyTasks[dateKey] || [];
    
    // Only show warnings if day has tracked tasks
    if (tasks.length === 0 || !tasks.some(t => t.status !== 'none')) {
        return;
    }
    
    // Check for low performance
    if (percentage < 40 && percentage > 0) {
        showWarning(`⚠️ Low performance alert! You scored ${percentage}% today. Get back on track!`);
    }
    
    // Check for 3 consecutive low days
    const consecLowDays = checkConsecutiveLowDays(dateKey);
    if (consecLowDays >= 3) {
        showWarning(`🚨 CRITICAL: ${consecLowDays} consecutive low-performance days! Time to take action!`);
    }
}

function checkConsecutiveLowDays(currentDateKey) {
    const currentDate = new Date(currentDateKey);
    let consecutiveCount = 0;
    
    for (let i = 0; i < 7; i++) {
        const checkDate = new Date(currentDate);
        checkDate.setDate(checkDate.getDate() - i);
        
        const dateKey = checkDate.toISOString().split('T')[0];
        const tasks = dailyTasks[dateKey] || [];
        
        // Only count days with tracked tasks
        if (tasks.length > 0 && tasks.some(t => t.status !== 'none')) {
            const percentage = calculateDailyPercentage(dateKey);
            
            if (percentage < 40) {
                consecutiveCount++;
            } else {
                break;
            }
        }
    }
    
    return consecutiveCount;
}

function showWarning(message) {
    const warningAlertEl = document.getElementById('warningAlert');
    warningAlertEl.textContent = message;
    warningAlertEl.classList.remove('hidden');
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        warningAlertEl.classList.add('hidden');
    }, 5000);
}

// ==================== YEARLY STATISTICS ====================
function calculateYearlyAverage() {
    const allDates = getAllDatesInYear();
    let totalPercentage = 0;
    let trackedDays = 0;
    
    allDates.forEach(dateKey => {
        const tasks = dailyTasks[dateKey] || [];
        
        if (tasks.length > 0 && tasks.some(t => t.status !== 'none')) {
            totalPercentage += calculateDailyPercentage(dateKey);
            trackedDays++;
        }
    });
    
    return trackedDays > 0 ? Math.round(totalPercentage / trackedDays) : 0;
}

function getMonthlyAverages() {
    const monthlyAvgs = [];
    
    for (let month = 0; month < 12; month++) {
        const numDays = daysInMonth[month];
        let totalPercentage = 0;
        let trackedDays = 0;
        
        for (let day = 1; day <= numDays; day++) {
            const dateKey = `${currentYear}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const tasks = dailyTasks[dateKey] || [];
            
            if (tasks.length > 0 && tasks.some(t => t.status !== 'none')) {
                totalPercentage += calculateDailyPercentage(dateKey);
                trackedDays++;
            }
        }
        
        const avg = trackedDays > 0 ? Math.round(totalPercentage / trackedDays) : 0;
        monthlyAvgs.push({ month: monthNames[month], avg, trackedDays });
    }
    
    return monthlyAvgs;
}

function updateYearlyDashboard() {
    const yearlyStatsEl = document.getElementById('yearlyStats');
    const yearlyAvg = calculateYearlyAverage();
    const monthlyAvgs = getMonthlyAverages();
    
    // Find best and worst months
    const trackedMonths = monthlyAvgs.filter(m => m.trackedDays > 0);
    const bestMonth = trackedMonths.length > 0 
        ? trackedMonths.reduce((max, m) => m.avg > max.avg ? m : max)
        : { month: 'N/A', avg: 0 };
    const worstMonth = trackedMonths.length > 0 
        ? trackedMonths.reduce((min, m) => m.avg < min.avg ? m : min)
        : { month: 'N/A', avg: 0 };
    
    // Count total tracked days
    const totalTrackedDays = getAllDatesInYear().filter(dateKey => {
        const tasks = dailyTasks[dateKey] || [];
        return tasks.length > 0 && tasks.some(t => t.status !== 'none');
    }).length;
    
    yearlyStatsEl.innerHTML = `
        <div class="yearly-stat-card">
            <h4>📅 Total Days Tracked</h4>
            <p>${totalTrackedDays}/365</p>
        </div>
        <div class="yearly-stat-card">
            <h4>📊 Overall Yearly Score</h4>
            <p>${yearlyAvg}%</p>
        </div>
        <div class="yearly-stat-card">
            <h4>🏆 Best Month</h4>
            <p>${bestMonth.month} (${bestMonth.avg}%)</p>
        </div>
        <div class="yearly-stat-card">
            <h4>📉 Worst Month</h4>
            <p>${worstMonth.month} (${worstMonth.avg}%)</p>
        </div>
        <div class="yearly-stat-card">
            <h4>🎯 Final Status</h4>
            <p>${getStatusText(yearlyAvg)}</p>
        </div>
        <div class="yearly-stat-card">
            <h4>📈 Completion Rate</h4>
            <p>${Math.round((totalTrackedDays / 365) * 100)}%</p>
        </div>
    `;
}

// ==================== UPDATE ALL STATS ====================
function updateAllStats() {
    // Update streaks
    const { currentStreak, longestStreak } = calculateStreaks();
    document.getElementById('currentStreak').textContent = `${currentStreak} days`;
    document.getElementById('longestStreak').textContent = `${longestStreak} days`;
    
    // Update yearly progress
    const yearlyAvg = calculateYearlyAverage();
    document.getElementById('yearlyProgress').textContent = `${yearlyAvg}%`;
    
    // Update badges
    updateBadges();
    
    // Update yearly dashboard
    updateYearlyDashboard();
}