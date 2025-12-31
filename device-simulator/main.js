const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const mqtt = require('mqtt');

let mainWindow;
let mqttClient = null;
let deviceStatus = {
  deviceId: 'lantern_sim_001',
  deviceName: '模拟灯笼设备',
  installLocation: '测试位置',
  power: true,
  brightness: 50,
  temperature: 25,
  voltage: 220,
  connected: false
};

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    },
    icon: path.join(__dirname, 'assets/icon.png'),
    title: '灯笼设备MQTT模拟器'
  });

  mainWindow.loadFile('index.html');

  // 开发模式下打开开发者工具
  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// MQTT连接处理
ipcMain.handle('mqtt-connect', async (event, config) => {
  try {
    if (mqttClient) {
      mqttClient.end();
    }

    const options = {
      clientId: config.clientId || deviceStatus.deviceId,
      connectTimeout: 10000,
      reconnectPeriod: 0,
      keepalive: 60,
      clean: true
    };

    mqttClient = mqtt.connect(config.brokerUrl, options);

    return new Promise((resolve, reject) => {
      mqttClient.on('connect', () => {
        deviceStatus.connected = true;
        console.log('MQTT连接成功');
        resolve({ success: true, message: '连接成功' });
      });

      mqttClient.on('error', (error) => {
        deviceStatus.connected = false;
        console.error('MQTT连接错误:', error);
        reject({ success: false, message: error.message });
      });

      mqttClient.on('close', () => {
        deviceStatus.connected = false;
        console.log('MQTT连接关闭');
      });

      mqttClient.on('message', (topic, message) => {
        console.log('收到消息:', topic, message.toString());
        mainWindow.webContents.send('mqtt-message', {
          topic,
          message: message.toString(),
          timestamp: new Date().toISOString()
        });
      });
    });
  } catch (error) {
    return { success: false, message: error.message };
  }
});

// MQTT断开连接
ipcMain.handle('mqtt-disconnect', async () => {
  try {
    if (mqttClient) {
      mqttClient.end();
      mqttClient = null;
      deviceStatus.connected = false;
    }
    return { success: true, message: '断开连接成功' };
  } catch (error) {
    return { success: false, message: error.message };
  }
});

// 发布消息
ipcMain.handle('mqtt-publish', async (event, topic, message) => {
  try {
    if (!mqttClient || !deviceStatus.connected) {
      throw new Error('MQTT未连接');
    }

    mqttClient.publish(topic, JSON.stringify(message));
    console.log('发布消息:', topic, message);
    return { success: true, message: '消息发送成功' };
  } catch (error) {
    return { success: false, message: error.message };
  }
});

// 订阅主题
ipcMain.handle('mqtt-subscribe', async (event, topic) => {
  try {
    if (!mqttClient || !deviceStatus.connected) {
      throw new Error('MQTT未连接');
    }

    mqttClient.subscribe(topic);
    console.log('订阅主题:', topic);
    return { success: true, message: '订阅成功' };
  } catch (error) {
    return { success: false, message: error.message };
  }
});

// 获取设备状态
ipcMain.handle('get-device-status', async () => {
  return deviceStatus;
});

// 更新设备状态
ipcMain.handle('update-device-status', async (event, newStatus) => {
  deviceStatus = { ...deviceStatus, ...newStatus };
  return deviceStatus;
});

// 设备发现（注册）
ipcMain.handle('register-device', async (event, deviceInfo) => {
  try {
    if (!mqttClient || !deviceStatus.connected) {
      throw new Error('MQTT未连接');
    }

    const discoveryMessage = {
      deviceId: deviceInfo.deviceId,
      deviceName: deviceInfo.deviceName,
      deviceType: 'lantern',
      location: deviceInfo.installLocation,
      firmware: '1.0.0',
      capabilities: ['power', 'brightness', 'color', 'temperature', 'voltage'],
      timestamp: new Date().toISOString(),
      status: 'online'
    };

    const topic = `lantern/discovery/${deviceInfo.deviceId}`;
    mqttClient.publish(topic, JSON.stringify(discoveryMessage));

    // 更新设备状态
    deviceStatus.deviceId = deviceInfo.deviceId;
    deviceStatus.deviceName = deviceInfo.deviceName;
    deviceStatus.installLocation = deviceInfo.installLocation;

    console.log('设备发现:', discoveryMessage);
    return { success: true, message: '设备发现成功', data: discoveryMessage };
  } catch (error) {
    return { success: false, message: error.message };
  }
});

// 发送设备状态
ipcMain.handle('send-device-status', async (event, statusData) => {
  try {
    if (!mqttClient || !deviceStatus.connected) {
      throw new Error('MQTT未连接');
    }

    const statusMessage = {
      deviceId: deviceStatus.deviceId,
      name: deviceStatus.deviceName,
      status: 'online',
      power: statusData.power,
      brightness: statusData.brightness,
      color: '#FFD700', // 默认金色
      mode: 'manual',
      lastSeen: new Date().toISOString(),
      location: { lat: 39.9042, lng: 116.4074 },
      street: deviceStatus.installLocation,
      ip: '192.168.1.100',
      // 扩展数据
      temperature: statusData.temperature,
      voltage: statusData.voltage,
      timestamp: new Date().toISOString()
    };

    const topic = `lantern/${deviceStatus.deviceId}/status`;
    mqttClient.publish(topic, JSON.stringify(statusMessage));

    // 更新本地状态
    deviceStatus = { ...deviceStatus, ...statusData };

    console.log('发送设备状态:', statusMessage);
    return { success: true, message: '状态发送成功', data: statusMessage };
  } catch (error) {
    return { success: false, message: error.message };
  }
});
