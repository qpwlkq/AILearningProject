const { app, BrowserWindow, ipcMain, Notification, Menu, Tray } = require('electron');
const path = require('path');
const Store = require('electron-store');

// 初始化数据存储
const store = new Store();

let mainWindow;
let tray;
let isQuitting = false;

// 默认设置
const defaultSettings = {
  workTime: 25, // 工作时间（分钟）
  shortBreak: 5, // 短休息时间（分钟）
  longBreak: 15, // 长休息时间（分钟）
  longBreakInterval: 4, // 长休息间隔
  autoStartBreaks: false,
  autoStartPomodoros: false,
  soundEnabled: true,
  notificationsEnabled: true
};

// 确保设置存在
if (!store.has('settings')) {
  store.set('settings', defaultSettings);
}

function createWindow() {
  // 创建浏览器窗口
  mainWindow = new BrowserWindow({
    width: 400,
    height: 600,
    minWidth: 350,
    minHeight: 500,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    },
    icon: path.join(__dirname, '../assets/icon.png'),
    show: false,
    titleBarStyle: 'default',
    resizable: true
  });

  // 加载应用的 index.html
  mainWindow.loadFile('src/index.html');

  // 当窗口准备好显示时显示窗口
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // 当窗口被关闭时
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  // 创建系统托盘
  createTray();
}

function createTray() {
  tray = new Tray(path.join(__dirname, '../assets/icon.png'));
  
  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示主窗口',
      click: () => {
        mainWindow.show();
        mainWindow.focus();
      }
    },
    {
      label: '退出',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);
  
  tray.setContextMenu(contextMenu);
  tray.setToolTip('番茄钟定时器');
  
  tray.on('double-click', () => {
    mainWindow.show();
    mainWindow.focus();
  });
}

// 当 Electron 完成初始化并准备创建浏览器窗口时调用此方法
app.whenReady().then(createWindow);

// 当所有窗口都被关闭时退出应用
app.on('window-all-closed', () => {
  // 在 macOS 上，应用和菜单栏通常会保持活跃状态，直到用户使用 Cmd + Q 明确退出
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  // 在 macOS 上，当点击 dock 图标并且没有其他窗口打开时，通常会在应用中重新创建窗口
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC 通信处理
ipcMain.handle('get-settings', () => {
  return store.get('settings', defaultSettings);
});

ipcMain.handle('save-settings', (event, settings) => {
  store.set('settings', settings);
  return true;
});

ipcMain.handle('get-stats', () => {
  return store.get('stats', {
    totalPomodoros: 0,
    totalWorkTime: 0,
    totalBreakTime: 0,
    todayPomodoros: 0,
    weeklyPomodoros: 0
  });
});

ipcMain.handle('update-stats', (event, stats) => {
  store.set('stats', stats);
  return true;
});

ipcMain.handle('show-notification', (event, title, body) => {
  const settings = store.get('settings', defaultSettings);
  if (settings.notificationsEnabled) {
    new Notification({
      title: title,
      body: body,
      icon: path.join(__dirname, '../assets/icon.png')
    }).show();
  }
});

ipcMain.handle('update-tray-title', (event, title) => {
  if (tray) {
    tray.setToolTip(title);
  }
});

// 防止应用在 macOS 上显示在 dock 中
if (process.platform === 'darwin') {
  app.dock.hide();
}
