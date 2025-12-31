const { ipcRenderer } = require('electron');

// DOM元素
const elements = {
    // 连接相关
    brokerUrl: document.getElementById('brokerUrl'),
    clientId: document.getElementById('clientId'),
    connectionStatus: document.getElementById('connectionStatus'),
    connectionText: document.getElementById('connectionText'),
    connectBtn: document.getElementById('connectBtn'),
    disconnectBtn: document.getElementById('disconnectBtn'),

    // 设备信息
    deviceId: document.getElementById('deviceId'),
    deviceName: document.getElementById('deviceName'),
    installLocation: document.getElementById('installLocation'),
    registerBtn: document.getElementById('registerBtn'),

    // 设备控制
    powerSwitch: document.getElementById('powerSwitch'),
    brightnessSlider: document.getElementById('brightnessSlider'),
    brightnessValue: document.getElementById('brightnessValue'),
    temperatureSlider: document.getElementById('temperatureSlider'),
    temperatureValue: document.getElementById('temperatureValue'),
    voltageSlider: document.getElementById('voltageSlider'),
    voltageValue: document.getElementById('voltageValue'),
    sendStatusBtn: document.getElementById('sendStatusBtn'),

    // 自动发送
    autoSendCheckbox: document.getElementById('autoSendCheckbox'),
    autoSendInterval: document.getElementById('autoSendInterval'),

    // 消息日志
    messagesContainer: document.getElementById('messagesContainer'),
    clearMessagesBtn: document.getElementById('clearMessagesBtn')
};

// 状态变量
let isConnected = false;
let autoSendTimer = null;
let deviceStatus = {
    power: true,
    brightness: 50,
    temperature: 25,
    voltage: 220
};

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
    updateUI();
});

// 事件监听器
function initializeEventListeners() {
    // 连接按钮
    elements.connectBtn.addEventListener('click', connectMQTT);
    elements.disconnectBtn.addEventListener('click', disconnectMQTT);

    // 设备注册
    elements.registerBtn.addEventListener('click', registerDevice);

    // 设备控制
    elements.powerSwitch.addEventListener('change', updateDeviceStatus);
    elements.brightnessSlider.addEventListener('input', updateBrightnessValue);
    elements.brightnessSlider.addEventListener('change', updateDeviceStatus);
    elements.temperatureSlider.addEventListener('input', updateTemperatureValue);
    elements.temperatureSlider.addEventListener('change', updateDeviceStatus);
    elements.voltageSlider.addEventListener('input', updateVoltageValue);
    elements.voltageSlider.addEventListener('change', updateDeviceStatus);

    // 发送状态
    elements.sendStatusBtn.addEventListener('click', sendDeviceStatus);

    // 自动发送
    elements.autoSendCheckbox.addEventListener('change', toggleAutoSend);
    elements.autoSendInterval.addEventListener('change', updateAutoSendInterval);

    // 清空日志
    elements.clearMessagesBtn.addEventListener('click', clearMessages);

    // 监听MQTT消息
    ipcRenderer.on('mqtt-message', (event, data) => {
        addMessage('接收', data.topic, data.message, data.timestamp);
    });
}

// MQTT连接
async function connectMQTT() {
    const config = {
        brokerUrl: elements.brokerUrl.value,
        clientId: elements.clientId.value
    };

    try {
        elements.connectBtn.disabled = true;
        elements.connectBtn.textContent = '连接中...';

        const result = await ipcRenderer.invoke('mqtt-connect', config);

        if (result.success) {
            isConnected = true;
            updateConnectionStatus(true);
            addMessage('系统', '连接', `成功连接到 ${config.brokerUrl}`, new Date().toISOString());

            // 订阅控制主题
            await ipcRenderer.invoke('mqtt-subscribe', `lantern/${config.clientId}/control`);
            addMessage('系统', '订阅', `lantern/${config.clientId}/control`, new Date().toISOString());
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        addMessage('错误', '连接', error.message, new Date().toISOString());
        alert('连接失败: ' + error.message);
    } finally {
        elements.connectBtn.disabled = false;
        elements.connectBtn.textContent = '连接';
    }
}

// MQTT断开连接
async function disconnectMQTT() {
    try {
        const result = await ipcRenderer.invoke('mqtt-disconnect');

        if (result.success) {
            isConnected = false;
            updateConnectionStatus(false);
            addMessage('系统', '断开', '连接已断开', new Date().toISOString());
            stopAutoSend();
        }
    } catch (error) {
        addMessage('错误', '断开', error.message, new Date().toISOString());
    }
}

// 设备注册
async function registerDevice() {
    const deviceInfo = {
        deviceId: elements.deviceId.value,
        deviceName: elements.deviceName.value,
        installLocation: elements.installLocation.value
    };

    try {
        const result = await ipcRenderer.invoke('register-device', deviceInfo);

        if (result.success) {
            addMessage('设备', '发现', JSON.stringify(result.data, null, 2), new Date().toISOString());
            alert('设备发现成功！');
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        addMessage('错误', '注册', error.message, new Date().toISOString());
        alert('设备发现失败: ' + error.message);
    }
}

// 发送设备状态
async function sendDeviceStatus() {
    const statusData = {
        power: elements.powerSwitch.checked,
        brightness: parseInt(elements.brightnessSlider.value),
        temperature: parseInt(elements.temperatureSlider.value),
        voltage: parseInt(elements.voltageSlider.value)
    };

    try {
        const result = await ipcRenderer.invoke('send-device-status', statusData);

        if (result.success) {
            addMessage('设备', '状态', JSON.stringify(result.data, null, 2), new Date().toISOString());
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        addMessage('错误', '状态', error.message, new Date().toISOString());
    }
}

// 更新设备状态
function updateDeviceStatus() {
    deviceStatus = {
        power: elements.powerSwitch.checked,
        brightness: parseInt(elements.brightnessSlider.value),
        temperature: parseInt(elements.temperatureSlider.value),
        voltage: parseInt(elements.voltageSlider.value)
    };
}

// 更新亮度值显示
function updateBrightnessValue() {
    elements.brightnessValue.textContent = elements.brightnessSlider.value;
}

// 更新温度值显示
function updateTemperatureValue() {
    elements.temperatureValue.textContent = elements.temperatureSlider.value;
}

// 更新电压值显示
function updateVoltageValue() {
    elements.voltageValue.textContent = elements.voltageSlider.value;
}

// 切换自动发送
function toggleAutoSend() {
    if (elements.autoSendCheckbox.checked) {
        startAutoSend();
    } else {
        stopAutoSend();
    }
}

// 开始自动发送
function startAutoSend() {
    if (!isConnected) {
        elements.autoSendCheckbox.checked = false;
        alert('请先连接MQTT服务器');
        return;
    }

    const interval = parseInt(elements.autoSendInterval.value) * 1000;
    autoSendTimer = setInterval(() => {
        sendDeviceStatus();
    }, interval);

    addMessage('系统', '自动发送', `已启动，间隔 ${elements.autoSendInterval.value} 秒`, new Date().toISOString());
}

// 停止自动发送
function stopAutoSend() {
    if (autoSendTimer) {
        clearInterval(autoSendTimer);
        autoSendTimer = null;
        addMessage('系统', '自动发送', '已停止', new Date().toISOString());
    }
}

// 更新自动发送间隔
function updateAutoSendInterval() {
    if (elements.autoSendCheckbox.checked && autoSendTimer) {
        stopAutoSend();
        startAutoSend();
    }
}

// 更新连接状态
function updateConnectionStatus(connected) {
    isConnected = connected;

    if (connected) {
        elements.connectionStatus.className = 'status-indicator status-connected';
        elements.connectionText.textContent = '已连接';
        elements.connectBtn.disabled = true;
        elements.disconnectBtn.disabled = false;
        elements.registerBtn.disabled = false;
        elements.sendStatusBtn.disabled = false;
    } else {
        elements.connectionStatus.className = 'status-indicator status-disconnected';
        elements.connectionText.textContent = '未连接';
        elements.connectBtn.disabled = false;
        elements.disconnectBtn.disabled = true;
        elements.registerBtn.disabled = true;
        elements.sendStatusBtn.disabled = true;
    }
}

// 添加消息到日志
function addMessage(type, topic, content, timestamp) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message-item';

    const time = new Date(timestamp).toLocaleTimeString();
    messageDiv.innerHTML = `
        <div class="message-time">${time}</div>
        <div class="message-topic">[${type}] ${topic}</div>
        <div class="message-content">${content}</div>
    `;

    elements.messagesContainer.insertBefore(messageDiv, elements.messagesContainer.firstChild);

    // 限制消息数量
    const messages = elements.messagesContainer.querySelectorAll('.message-item');
    if (messages.length > 100) {
        elements.messagesContainer.removeChild(messages[messages.length - 1]);
    }
}

// 清空消息
function clearMessages() {
    elements.messagesContainer.innerHTML = '<div class="message-item"><div class="message-time">日志已清空</div></div>';
}

// 更新UI
function updateUI() {
    updateConnectionStatus(false);
    updateBrightnessValue();
    updateTemperatureValue();
    updateVoltageValue();
}

// 键盘快捷键
document.addEventListener('keydown', (event) => {
    if (event.ctrlKey) {
        switch (event.key) {
            case 'Enter':
                if (isConnected) {
                    sendDeviceStatus();
                } else {
                    connectMQTT();
                }
                break;
            case 'r':
                if (isConnected) {
                    registerDevice();
                }
                break;
            case 'l':
                clearMessages();
                break;
        }
    }
});

// 窗口关闭时清理
window.addEventListener('beforeunload', () => {
    if (isConnected) {
        disconnectMQTT();
    }
    stopAutoSend();
});
