// Time App Script

// Sound effects
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

function playSound(freq, dur) {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.3, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + dur);
    osc.start(audioContext.currentTime);
    osc.stop(audioContext.currentTime + dur);
}

function playClick() {
    playSound(400, 0.1);
}

function playAlarm() {
    playSound(800, 0.3);
    setTimeout(() => playSound(1000, 0.3), 300);
    setTimeout(() => playSound(800, 0.3), 600);
}

// Activity switching
const activityBtns = document.querySelectorAll('.activity-btn');
const activityContents = document.querySelectorAll('.activity-content');

activityBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        playClick();
        activityBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const activity = btn.dataset.activity;
        
        activityContents.forEach(content => content.classList.add('hidden'));
        document.getElementById(`${activity}-activity`).classList.remove('hidden');
    });
});

// ===== CLOCK ACTIVITY =====
const digitalClock = document.getElementById('digital-clock');
const dateDisplay = document.getElementById('date-display');
const hourHand = document.getElementById('hour-hand');
const minuteHand = document.getElementById('minute-hand');
const secondHand = document.getElementById('second-hand');

function updateClock() {
    const now = new Date();
    
    // Digital clock
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    digitalClock.textContent = `${hours}:${minutes}:${seconds}`;
    
    // Date
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dateDisplay.textContent = now.toLocaleDateString('fr-FR', options);
    
    // Analog clock
    const secondsDegrees = ((now.getSeconds() / 60) * 360) + 90;
    const minutesDegrees = ((now.getMinutes() / 60) * 360) + ((now.getSeconds() / 60) * 6) + 90;
    const hoursDegrees = ((now.getHours() % 12 / 12) * 360) + ((now.getMinutes() / 60) * 30) + 90;
    
    secondHand.style.transform = `rotate(${secondsDegrees}deg)`;
    minuteHand.style.transform = `rotate(${minutesDegrees}deg)`;
    hourHand.style.transform = `rotate(${hoursDegrees}deg)`;
}

// Update clock every second
setInterval(updateClock, 1000);
updateClock();

// ===== TIMER ACTIVITY (STOPWATCH) =====
const timerDisplay = document.getElementById('timer-display');
const startTimerBtn = document.getElementById('start-timer');
const pauseTimerBtn = document.getElementById('pause-timer');
const resetTimerBtn = document.getElementById('reset-timer');

let timerInterval = null;
let timerElapsed = 0; // in milliseconds
let timerRunning = false;

function updateTimerDisplay() {
    const totalSeconds = Math.floor(timerElapsed / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const milliseconds = Math.floor((timerElapsed % 1000) / 10);
    
    timerDisplay.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function startTimer() {
    if (!timerRunning) {
        timerRunning = true;
        startTimerBtn.disabled = true;
        pauseTimerBtn.disabled = false;
        
        const startTime = Date.now() - timerElapsed;
        
        timerInterval = setInterval(() => {
            timerElapsed = Date.now() - startTime;
            updateTimerDisplay();
        }, 10); // Update every 10ms for smooth counting
    }
}

function pauseTimer() {
    if (timerRunning) {
        clearInterval(timerInterval);
        timerRunning = false;
        startTimerBtn.disabled = false;
        pauseTimerBtn.disabled = true;
    }
}

function resetTimer() {
    clearInterval(timerInterval);
    timerRunning = false;
    timerElapsed = 0;
    updateTimerDisplay();
    startTimerBtn.disabled = false;
    pauseTimerBtn.disabled = true;
}

startTimerBtn.addEventListener('click', () => {
    playClick();
    startTimer();
});

pauseTimerBtn.addEventListener('click', () => {
    playClick();
    pauseTimer();
});

resetTimerBtn.addEventListener('click', () => {
    playClick();
    resetTimer();
});

updateTimerDisplay();

// ===== ALARM ACTIVITY =====
const alarmCurrentTime = document.getElementById('alarm-current-time');
const alarmHoursInput = document.getElementById('alarm-hours');
const alarmMinutesInput = document.getElementById('alarm-minutes');
const setAlarmBtn = document.getElementById('set-alarm');
const stopAlarmBtn = document.getElementById('stop-alarm');
const alarmStatus = document.getElementById('alarm-status');
const alarmList = document.getElementById('alarm-list');

let alarms = [];
let alarmCheckInterval = null;
let alarmRinging = false;

function updateAlarmClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    alarmCurrentTime.textContent = `${hours}:${minutes}:${seconds}`;
}

function checkAlarms() {
    const now = new Date();
    const currentHours = now.getHours();
    const currentMinutes = now.getMinutes();
    const currentSeconds = now.getSeconds();
    
    alarms.forEach(alarm => {
        if (alarm.hours === currentHours && alarm.minutes === currentMinutes && currentSeconds === 0 && !alarmRinging) {
            triggerAlarm(alarm);
        }
    });
}

function triggerAlarm(alarm) {
    alarmRinging = true;
    stopAlarmBtn.disabled = false;
    alarmStatus.textContent = `🔔 Alarm ringing! ${String(alarm.hours).padStart(2, '0')}:${String(alarm.minutes).padStart(2, '0')}`;
    alarmStatus.classList.add('active');
    
    // Play alarm sound repeatedly
    const alarmSoundInterval = setInterval(() => {
        if (!alarmRinging) {
            clearInterval(alarmSoundInterval);
        } else {
            playAlarm();
        }
    }, 2000);
}

function stopAlarmRinging() {
    alarmRinging = false;
    stopAlarmBtn.disabled = true;
    alarmStatus.textContent = '';
    alarmStatus.classList.remove('active');
}

function setAlarm() {
    const hours = parseInt(alarmHoursInput.value);
    const minutes = parseInt(alarmMinutesInput.value);
    
    if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
        const alarm = { hours, minutes, id: Date.now() };
        alarms.push(alarm);
        renderAlarms();
        alarmStatus.textContent = `✅ Alarm set for ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
        alarmStatus.classList.add('active');
        
        setTimeout(() => {
            alarmStatus.textContent = '';
            alarmStatus.classList.remove('active');
        }, 3000);
    }
}

function deleteAlarm(id) {
    alarms = alarms.filter(alarm => alarm.id !== id);
    renderAlarms();
}

function renderAlarms() {
    alarmList.innerHTML = '';
    
    if (alarms.length === 0) {
        alarmList.innerHTML = '<p style="text-align: center; color: #999; font-size: 1.3em;">No alarms set</p>';
        return;
    }
    
    alarms.forEach(alarm => {
        const alarmItem = document.createElement('div');
        alarmItem.className = 'alarm-item';
        
        const alarmTime = document.createElement('div');
        alarmTime.className = 'alarm-time';
        alarmTime.textContent = `${String(alarm.hours).padStart(2, '0')}:${String(alarm.minutes).padStart(2, '0')}`;
        
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'alarm-delete';
        deleteBtn.textContent = '🗑️ Delete';
        deleteBtn.addEventListener('click', () => {
            playClick();
            deleteAlarm(alarm.id);
        });
        
        alarmItem.appendChild(alarmTime);
        alarmItem.appendChild(deleteBtn);
        alarmList.appendChild(alarmItem);
    });
}

setAlarmBtn.addEventListener('click', () => {
    playClick();
    setAlarm();
});

stopAlarmBtn.addEventListener('click', () => {
    playClick();
    stopAlarmRinging();
});

// Update alarm clock every second
setInterval(updateAlarmClock, 1000);
updateAlarmClock();

// Check alarms every second
alarmCheckInterval = setInterval(checkAlarms, 1000);

// Initial render
renderAlarms();
