const { ipcRenderer } = require('electron');

class PomodoroTimer {
    constructor() {
        this.currentMode = 'work'; // work, shortBreak, longBreak
        this.isRunning = false;
        this.isPaused = false;
        this.timeLeft = 0;
        this.totalTime = 0;
        this.sessionCount = 0;
        this.timerInterval = null;
        this.settings = {};
        this.stats = {};
        
        this.initializeElements();
        this.loadSettings();
        this.loadStats();
        this.setupEventListeners();
        this.updateDisplay();
    }

    initializeElements() {
        // 导航按钮
        this.timerBtn = document.getElementById('timerBtn');
        this.statsBtn = document.getElementById('statsBtn');
        this.settingsBtn = document.getElementById('settingsBtn');
        
        // 页面
        this.timerPage = document.getElementById('timerPage');
        this.statsPage = document.getElementById('statsPage');
        this.settingsPage = document.getElementById('settingsPage');
        
        // 模式按钮
        this.workMode = document.getElementById('workMode');
        this.shortBreakMode = document.getElementById('shortBreakMode');
        this.longBreakMode = document.getElementById('longBreakMode');
        
        // 显示元素
        this.timeDisplay = document.getElementById('timeDisplay');
        this.sessionInfo = document.getElementById('sessionInfo');
        this.progressFill = document.getElementById('progressFill');
        
        // 控制按钮
        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.resetBtn = document.getElementById('resetBtn');
        
        // 设置元素
        this.workTimeInput = document.getElementById('workTime');
        this.shortBreakInput = document.getElementById('shortBreak');
        this.longBreakInput = document.getElementById('longBreak');
        this.longBreakIntervalInput = document.getElementById('longBreakInterval');
        this.autoStartBreaksInput = document.getElementById('autoStartBreaks');
        this.autoStartPomodorosInput = document.getElementById('autoStartPomodoros');
        this.soundEnabledInput = document.getElementById('soundEnabled');
        this.notificationsEnabledInput = document.getElementById('notificationsEnabled');
        this.saveSettingsBtn = document.getElementById('saveSettings');
        this.resetSettingsBtn = document.getElementById('resetSettings');
        
        // 统计元素
        this.todayPomodoros = document.getElementById('todayPomodoros');
        this.weeklyPomodoros = document.getElementById('weeklyPomodoros');
        this.totalPomodoros = document.getElementById('totalPomodoros');
        this.totalWorkTime = document.getElementById('totalWorkTime');
    }

    async loadSettings() {
        this.settings = await ipcRenderer.invoke('get-settings');
        this.updateSettingsDisplay();
        this.setTimerForCurrentMode();
    }

    async loadStats() {
        this.stats = await ipcRenderer.invoke('get-stats');
        this.updateStatsDisplay();
    }

    updateSettingsDisplay() {
        this.workTimeInput.value = this.settings.workTime;
        this.shortBreakInput.value = this.settings.shortBreak;
        this.longBreakInput.value = this.settings.longBreak;
        this.longBreakIntervalInput.value = this.settings.longBreakInterval;
        this.autoStartBreaksInput.checked = this.settings.autoStartBreaks;
        this.autoStartPomodorosInput.checked = this.settings.autoStartPomodoros;
        this.soundEnabledInput.checked = this.settings.soundEnabled;
        this.notificationsEnabledInput.checked = this.settings.notificationsEnabled;
    }

    updateStatsDisplay() {
        this.todayPomodoros.textContent = this.stats.todayPomodoros || 0;
        this.weeklyPomodoros.textContent = this.stats.weeklyPomodoros || 0;
        this.totalPomodoros.textContent = this.stats.totalPomodoros || 0;
        this.totalWorkTime.textContent = Math.round((this.stats.totalWorkTime || 0) / 60 * 10) / 10;
    }

    setupEventListeners() {
        // 导航事件
        this.timerBtn.addEventListener('click', () => this.showPage('timer'));
        this.statsBtn.addEventListener('click', () => this.showPage('stats'));
        this.settingsBtn.addEventListener('click', () => this.showPage('settings'));
        
        // 模式切换事件
        this.workMode.addEventListener('click', () => this.switchMode('work'));
        this.shortBreakMode.addEventListener('click', () => this.switchMode('shortBreak'));
        this.longBreakMode.addEventListener('click', () => this.switchMode('longBreak'));
        
        // 控制按钮事件
        this.startBtn.addEventListener('click', () => this.startTimer());
        this.pauseBtn.addEventListener('click', () => this.pauseTimer());
        this.resetBtn.addEventListener('click', () => this.resetTimer());
        
        // 设置事件
        this.saveSettingsBtn.addEventListener('click', () => this.saveSettings());
        this.resetSettingsBtn.addEventListener('click', () => this.resetSettings());
    }

    showPage(page) {
        // 隐藏所有页面
        this.timerPage.classList.remove('active');
        this.statsPage.classList.remove('active');
        this.settingsPage.classList.remove('active');
        
        // 移除所有导航按钮的活跃状态
        this.timerBtn.classList.remove('active');
        this.statsBtn.classList.remove('active');
        this.settingsBtn.classList.remove('active');
        
        // 显示目标页面
        switch(page) {
            case 'timer':
                this.timerPage.classList.add('active');
                this.timerBtn.classList.add('active');
                break;
            case 'stats':
                this.statsPage.classList.add('active');
                this.statsBtn.classList.add('active');
                this.loadStats(); // 刷新统计数据
                break;
            case 'settings':
                this.settingsPage.classList.add('active');
                this.settingsBtn.classList.add('active');
                break;
        }
    }

    switchMode(mode) {
        if (this.isRunning) {
            this.pauseTimer();
        }
        
        this.currentMode = mode;
        
        // 更新模式按钮状态
        this.workMode.classList.remove('active');
        this.shortBreakMode.classList.remove('active');
        this.longBreakMode.classList.remove('active');
        
        switch(mode) {
            case 'work':
                this.workMode.classList.add('active');
                document.body.className = 'work-mode';
                break;
            case 'shortBreak':
                this.shortBreakMode.classList.add('active');
                document.body.className = 'break-mode';
                break;
            case 'longBreak':
                this.longBreakMode.classList.add('active');
                document.body.className = 'break-mode';
                break;
        }
        
        this.setTimerForCurrentMode();
        this.updateDisplay();
    }

    setTimerForCurrentMode() {
        switch(this.currentMode) {
            case 'work':
                this.totalTime = this.settings.workTime * 60;
                break;
            case 'shortBreak':
                this.totalTime = this.settings.shortBreak * 60;
                break;
            case 'longBreak':
                this.totalTime = this.settings.longBreak * 60;
                break;
        }
        this.timeLeft = this.totalTime;
    }

    startTimer() {
        if (this.isPaused) {
            this.isPaused = false;
        } else {
            this.isRunning = true;
        }
        
        this.timerInterval = setInterval(() => {
            this.timeLeft--;
            this.updateDisplay();
            
            if (this.timeLeft <= 0) {
                this.timerComplete();
            }
        }, 1000);
        
        this.startBtn.disabled = true;
        this.pauseBtn.disabled = false;
        document.body.classList.add('timer-running');
    }

    pauseTimer() {
        this.isPaused = true;
        clearInterval(this.timerInterval);
        this.startBtn.disabled = false;
        this.pauseBtn.disabled = true;
        document.body.classList.remove('timer-running');
    }

    resetTimer() {
        this.isRunning = false;
        this.isPaused = false;
        clearInterval(this.timerInterval);
        this.setTimerForCurrentMode();
        this.updateDisplay();
        this.startBtn.disabled = false;
        this.pauseBtn.disabled = true;
        document.body.classList.remove('timer-running');
    }

    timerComplete() {
        clearInterval(this.timerInterval);
        this.isRunning = false;
        this.isPaused = false;
        
        // 播放提示音
        if (this.settings.soundEnabled) {
            this.playNotificationSound();
        }
        
        // 显示通知
        if (this.settings.notificationsEnabled) {
            this.showNotification();
        }
        
        // 更新统计
        this.updateStats();
        
        // 自动切换模式
        this.autoSwitchMode();
        
        this.startBtn.disabled = false;
        this.pauseBtn.disabled = true;
        document.body.classList.remove('timer-running');
    }

    autoSwitchMode() {
        if (this.currentMode === 'work') {
            this.sessionCount++;
            if (this.sessionCount % this.settings.longBreakInterval === 0) {
                this.switchMode('longBreak');
            } else {
                this.switchMode('shortBreak');
            }
            
            if (this.settings.autoStartBreaks) {
                setTimeout(() => this.startTimer(), 1000);
            }
        } else {
            this.switchMode('work');
            if (this.settings.autoStartPomodoros) {
                setTimeout(() => this.startTimer(), 1000);
            }
        }
    }

    updateDisplay() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        this.timeDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        // 更新进度条
        const progress = ((this.totalTime - this.timeLeft) / this.totalTime) * 100;
        this.progressFill.style.width = `${progress}%`;
        
        // 更新会话信息
        if (this.currentMode === 'work') {
            this.sessionInfo.textContent = `第 ${this.sessionCount + 1} 个番茄钟`;
        } else {
            this.sessionInfo.textContent = this.currentMode === 'shortBreak' ? '短休息时间' : '长休息时间';
        }
        
        // 更新托盘标题
        const modeText = this.currentMode === 'work' ? '工作' : 
                        this.currentMode === 'shortBreak' ? '短休息' : '长休息';
        ipcRenderer.invoke('update-tray-title', `${modeText}: ${this.timeDisplay.textContent}`);
    }

    playNotificationSound() {
        // 创建简单的提示音
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    }

    showNotification() {
        const title = this.currentMode === 'work' ? '工作时间结束！' : '休息时间结束！';
        const body = this.currentMode === 'work' ? '该休息一下了' : '准备开始工作吧';
        ipcRenderer.invoke('show-notification', title, body);
    }

    async updateStats() {
        if (this.currentMode === 'work') {
            this.stats.totalPomodoros = (this.stats.totalPomodoros || 0) + 1;
            this.stats.totalWorkTime = (this.stats.totalWorkTime || 0) + this.settings.workTime;
            this.stats.todayPomodoros = (this.stats.todayPomodoros || 0) + 1;
            this.stats.weeklyPomodoros = (this.stats.weeklyPomodoros || 0) + 1;
            
            await ipcRenderer.invoke('update-stats', this.stats);
            this.updateStatsDisplay();
        } else {
            this.stats.totalBreakTime = (this.stats.totalBreakTime || 0) + 
                (this.currentMode === 'shortBreak' ? this.settings.shortBreak : this.settings.longBreak);
            await ipcRenderer.invoke('update-stats', this.stats);
        }
    }

    async saveSettings() {
        this.settings = {
            workTime: parseInt(this.workTimeInput.value),
            shortBreak: parseInt(this.shortBreakInput.value),
            longBreak: parseInt(this.longBreakInput.value),
            longBreakInterval: parseInt(this.longBreakIntervalInput.value),
            autoStartBreaks: this.autoStartBreaksInput.checked,
            autoStartPomodoros: this.autoStartPomodorosInput.checked,
            soundEnabled: this.soundEnabledInput.checked,
            notificationsEnabled: this.notificationsEnabledInput.checked
        };
        
        await ipcRenderer.invoke('save-settings', this.settings);
        this.setTimerForCurrentMode();
        this.updateDisplay();
        
        // 显示保存成功提示
        alert('设置已保存！');
    }

    async resetSettings() {
        if (confirm('确定要重置所有设置为默认值吗？')) {
            this.settings = {
                workTime: 25,
                shortBreak: 5,
                longBreak: 15,
                longBreakInterval: 4,
                autoStartBreaks: false,
                autoStartPomodoros: false,
                soundEnabled: true,
                notificationsEnabled: true
            };
            
            await ipcRenderer.invoke('save-settings', this.settings);
            this.updateSettingsDisplay();
            this.setTimerForCurrentMode();
            this.updateDisplay();
        }
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new PomodoroTimer();
});
