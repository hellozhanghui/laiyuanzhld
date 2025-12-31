#!/usr/bin/env node

/**
 * 迎宾灯笼 MQTT 模拟设备
 *
 * 用途：
 * - 在无真实设备时，模拟设备上线、心跳、状态上报与控制响应
 * - 联调后端 MQTTService（主题前缀默认 lantern）与前端设备页面
 *
 * 主题规范（与后端 server/services/mqttService.js 保持一致）：
 * - 设备发现:       lantern/discovery/{deviceId}
 * - 状态上报:       lantern/{deviceId}/status
 * - 心跳:           lantern/{deviceId}/heartbeat
 * - 控制指令下发:   lantern/{deviceId}/control
 * - 控制响应:       lantern/{deviceId}/response
 *
 * 运行：
 *   node device-simulator/lantern-simulator.js
 *   或在本目录 package.json 脚本中配置后运行
 */

const mqtt = require('mqtt');

console.log('🏮 迎宾灯笼MQTT模拟设备');
console.log('========================');

/**
 * 配置参数：
 * - brokerUrl: MQTT 代理地址（可改为本地或内网 Broker）
 * - deviceId:  模拟设备ID
 * - baseTopic: 主题前缀（需与后端 MQTTService 的 baseTopic 一致，默认 lantern）
 */
const config = {
  brokerUrl: 'mqtt://220.195.5.245:1883',
  deviceId: 'lantern_sim_001',
  deviceName: '迎宾灯笼模拟器',
  location: '迎宾大道入口',
  baseTopic: 'lantern'
};

/**
 * 设备状态：
 * - power/brightness/color/mode 等字段用于演示控制参数
 * - online 仅用于优雅下线时通知一次离线
 */
let deviceState = {
  power: false,
  brightness: 100,
  color: '#ffffff',
  mode: 'manual',
  temperature: 25,
  voltage: 220,
  online: true
};

console.log(`📡 连接地址: ${config.brokerUrl}`);
console.log(`🆔 设备ID: ${config.deviceId}`);
console.log(`📍 位置: ${config.location}`);
console.log('');

/**
 * 建立 MQTT 连接：
 * - clean: true 简化会话；reconnectPeriod: 5s 自动重连
 * - clientId 使用设备ID，便于在 Broker 侧识别
 */
const client = mqtt.connect(config.brokerUrl, {
  clientId: config.deviceId,
  connectTimeout: 10000,
  reconnectPeriod: 5000,
  clean: true
});

/**
 * 连接成功：
 * - 发送一次设备发现消息（discovery）
 * - 订阅控制指令主题
 * - 启动周期性状态上报与心跳
 */
client.on('connect', () => {
  console.log('✅ MQTT连接成功！');
  console.log('');

  // 发送设备发现消息
  sendDeviceDiscovery();

  // 订阅控制命令主题
  const controlTopic = `${config.baseTopic}/${config.deviceId}/control`;
  client.subscribe(controlTopic, (err) => {
    if (err) {
      console.error('❌ 订阅控制主题失败:', err.message);
    } else {
      console.log(`🔔 已订阅控制主题: ${controlTopic}`);
    }
  });

  // 定期发送状态更新
  setInterval(() => {
    sendStatusUpdate();
  }, 30000); // 每30秒发送一次状态

  // 定期发送心跳
  setInterval(() => {
    sendHeartbeat();
  }, 10000); // 每10秒发送一次心跳
});

/**
 * 收到控制指令：
 * - 解析 JSON，调用 handleControlCommand 应用到本地状态
 * - 发送响应消息到 {baseTopic}/{deviceId}/response
 */
client.on('message', (topic, message) => {
  try {
    const command = JSON.parse(message.toString());
    console.log('📨 收到控制命令:');
    console.log(`   主题: ${topic}`);
    console.log(`   命令: ${JSON.stringify(command, null, 2)}`);
    console.log('');

    // 处理控制命令
    handleControlCommand(command);

    // 发送响应
    sendCommandResponse(command);

  } catch (error) {
    console.error('❌ 解析控制命令失败:', error.message);
  }
});

/**
 * 根据控制命令更新设备状态：
 * - 支持 action: on/off；brightness/color/mode 的变更
 * - 仅在有变化时打印当前状态
 */
function handleControlCommand(command) {
  let changed = false;

  if (command.action === 'on') {
    if (!deviceState.power) {
      deviceState.power = true;
      changed = true;
      console.log('💡 设备已开启');
    }
  } else if (command.action === 'off') {
    if (deviceState.power) {
      deviceState.power = false;
      changed = true;
      console.log('🔌 设备已关闭');
    }
  }

  if (command.brightness !== undefined && command.brightness !== deviceState.brightness) {
    deviceState.brightness = Math.max(0, Math.min(100, command.brightness));
    changed = true;
    console.log(`🔆 亮度已调整为: ${deviceState.brightness}%`);
  }

  if (command.color !== undefined && command.color !== deviceState.color) {
    deviceState.color = command.color;
    changed = true;
    console.log(`🎨 颜色已调整为: ${deviceState.color}`);
  }

  if (command.mode !== undefined && command.mode !== deviceState.mode) {
    deviceState.mode = command.mode;
    changed = true;
    console.log(`⚙️ 模式已调整为: ${deviceState.mode}`);
  }

  if (changed) {
    console.log('📊 当前设备状态:', JSON.stringify(deviceState, null, 2));
    console.log('');
  }
}

/**
 * 发送设备发现：
 * - 主题: lantern/discovery/{deviceId}
 * - 内容包含设备能力与基础信息
 */
function sendDeviceDiscovery() {
  const discoveryData = {
    deviceId: config.deviceId,
    deviceName: config.deviceName,
    deviceType: 'lantern',
    location: config.location,
    capabilities: ['power', 'brightness', 'color', 'mode'],
    status: 'online',
    timestamp: new Date().toISOString()
  };

  const topic = `${config.baseTopic}/discovery/${config.deviceId}`;
  client.publish(topic, JSON.stringify(discoveryData));
  console.log('📝 发送设备发现消息:');
  console.log(`   主题: ${topic}`);
  console.log(`   内容: ${JSON.stringify(discoveryData, null, 2)}`);
  console.log('');
}

/**
 * 发送状态更新：
 * - 主题: lantern/{deviceId}/status
 * - 随机扰动温度/电压以模拟传感变化
 */
function sendStatusUpdate() {
  const statusData = {
    deviceId: config.deviceId,
    name: config.deviceName,
    status: deviceState.online ? 'online' : 'offline',
    power: deviceState.power,
    brightness: deviceState.brightness,
    color: deviceState.color,
    mode: deviceState.mode,
    temperature: deviceState.temperature + (Math.random() - 0.5) * 2, // 模拟温度变化
    voltage: deviceState.voltage + (Math.random() - 0.5) * 10, // 模拟电压变化
    lastSeen: new Date().toISOString(),
    timestamp: new Date().toISOString()
  };

  const topic = `${config.baseTopic}/${config.deviceId}/status`;
  client.publish(topic, JSON.stringify(statusData));
  console.log('📊 发送状态更新:');
  console.log(`   主题: ${topic}`);
  console.log(`   状态: 功率=${deviceState.power ? '开' : '关'}, 亮度=${deviceState.brightness}%, 颜色=${deviceState.color}`);
  console.log('');
}

/**
 * 发送心跳：
 * - 主题: lantern/{deviceId}/heartbeat
 * - 默认不打印以避免日志过量
 */
function sendHeartbeat() {
  const heartbeatData = {
    deviceId: config.deviceId,
    timestamp: new Date().toISOString(),
    status: 'alive'
  };

  const topic = `${config.baseTopic}/${config.deviceId}/heartbeat`;
  client.publish(topic, JSON.stringify(heartbeatData));
  // 心跳消息不打印，避免日志过多
}

/**
 * 发送命令响应：
 * - 主题: lantern/{deviceId}/response
 * - 回显当前状态，便于平台侧记录“下发→响应”闭环
 */
function sendCommandResponse(command) {
  const responseData = {
    deviceId: config.deviceId,
    requestId: command.requestId,
    action: command.action,
    result: 'success',
    currentState: {
      power: deviceState.power,
      brightness: deviceState.brightness,
      color: deviceState.color,
      mode: deviceState.mode
    },
    timestamp: new Date().toISOString()
  };

  const topic = `${config.baseTopic}/${config.deviceId}/response`;
  client.publish(topic, JSON.stringify(responseData));
  console.log('📤 发送命令响应:');
  console.log(`   主题: ${topic}`);
  console.log(`   响应: ${JSON.stringify(responseData, null, 2)}`);
  console.log('');
}

/**
 * 错误与连接事件：便于定位网络问题
 */
client.on('error', (error) => {
  console.error('❌ MQTT连接错误:', error.message);
});

client.on('close', () => {
  console.log('🔌 MQTT连接已关闭');
});

client.on('reconnect', () => {
  console.log('🔄 正在重新连接MQTT...');
});

/**
 * 优雅关闭：
 * - 将 online 置 false，并发送一次离线状态
 * - 确保响应发送完毕后再断开连接
 */
process.on('SIGINT', () => {
  console.log('\n🛑 收到关闭信号，正在断开连接...');
  deviceState.online = false;

  // 发送离线状态
  const offlineData = {
    deviceId: config.deviceId,
    status: 'offline',
    timestamp: new Date().toISOString()
  };

  const topic = `${config.baseTopic}/${config.deviceId}/status`;
  client.publish(topic, JSON.stringify(offlineData), () => {
    client.end();
    console.log('✅ 设备已离线，连接已断开');
    process.exit(0);
  });
});

console.log('🚀 模拟设备已启动，等待MQTT连接...');
console.log('💡 提示: 按 Ctrl+C 可以优雅关闭设备');
console.log('');
