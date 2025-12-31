#!/usr/bin/env node

/**
 * 真实灯笼设备 MQTT 模拟器
 *
 * 用途：
 * - 按真实设备协议模拟上报/控制/OTA，联调后端 RealDeviceMQTTService
 *
 * 主题规范（与 server/services/realDeviceMqttService.js 保持一致）：
 * - 状态上报:   things/10002/{mn}/property/up
 * - 控制下发:   things/10002/{mn}/property/down
 * - OTA 下发:   things/10002/{mn}/property/update
 *
 * 字段语义（简化版）：
 * - mn: 设备名称（真实设备唯一标识）
 * - reportStatus: 'true'|'false' 表示开关；'update' 表示触发 OTA；其他字符串可作版本描述
 */

const mqtt = require('mqtt');

console.log('🏮 真实灯笼设备MQTT模拟器');
console.log('============================');

/**
 * 真实设备协议配置：
 * - 需要用户名/密码连接，保持与实际 Broker 权限一致
 */
const config = {
  brokerUrl: 'mqtt://220.195.5.245:1883',
  username: 'admin',
  password: '123456',
  deviceName: '869455060089535', // 示例设备名
  baseTopic: 'things/10002'
};

/**
 * 设备状态：
 * - reportStatus 为字符串 'true'|'false' 控制开关
 * - version 为固件版本号
 */
let deviceState = {
  mn: config.deviceName,
  reportStatus: 'true', // true为开启，false为关闭
  version: '001.000.001',
  online: true,
  lastReport: new Date().toISOString()
};

console.log(`📡 连接地址: ${config.brokerUrl}`);
console.log(`👤 用户名: ${config.username}`);
console.log(`🆔 设备名: ${config.deviceName}`);
console.log(`📋 版本: ${deviceState.version}`);
console.log('');

/**
 * 建立 MQTT 连接：用户名密码 + 自动重连
 */
const client = mqtt.connect(config.brokerUrl, {
  clientId: config.deviceName,
  username: config.username,
  password: config.password,
  connectTimeout: 10000,
  reconnectPeriod: 5000,
  clean: true
});

/**
 * 连接成功：
 * - 订阅控制下行与 OTA 下行
 * - 首次上报当前状态，随后定时上报与心跳
 */
client.on('connect', () => {
  console.log('✅ MQTT连接成功！');
  console.log('');

  // 订阅控制命令主题
  const controlTopic = `${config.baseTopic}/${config.deviceName}/property/down`;
  client.subscribe(controlTopic, (err) => {
    if (err) {
      console.error('❌ 订阅控制主题失败:', err.message);
    } else {
      console.log(`🔔 已订阅控制主题: ${controlTopic}`);
    }
  });

  // 订阅OTA升级主题
  const otaTopic = `${config.baseTopic}/${config.deviceName}/property/update`;
  client.subscribe(otaTopic, (err) => {
    if (err) {
      console.error('❌ 订阅OTA主题失败:', err.message);
    } else {
      console.log(`🔔 已订阅OTA主题: ${otaTopic}`);
    }
  });

  // 发送初始状态上报
  sendStatusReport();

  // 定期发送状态上报
  setInterval(() => {
    sendStatusReport();
  }, 30000); // 每30秒发送一次状态

  // 定期发送心跳
  setInterval(() => {
    sendHeartbeat();
  }, 10000); // 每10秒发送一次心跳
});

/**
 * 收到下行消息：
 * - property/down -> 控制开/关
 * - property/update -> 触发 OTA 或版本上报
 */
client.on('message', (topic, message) => {
  try {
    const data = JSON.parse(message.toString());
    console.log('📨 收到消息:');
    console.log(`   主题: ${topic}`);
    console.log(`   内容: ${JSON.stringify(data, null, 2)}`);
    console.log('');

    // 处理不同类型的消息
    if (topic.includes('/property/down')) {
      handleControlCommand(data);
    } else if (topic.includes('/property/update')) {
      handleOTACommand(data);
    }

  } catch (error) {
    console.error('❌ 解析消息失败:', error.message);
  }
});

/**
 * 控制命令：更新 reportStatus，并立刻上报一次状态作为确认
 */
function handleControlCommand(command) {
  console.log('🎮 处理控制命令:', command);

  if (command.mn !== config.deviceName) {
    console.log('⚠️ 设备名不匹配，忽略命令');
    return;
  }

  if (command.reportStatus !== undefined) {
    const newStatus = command.reportStatus === 'true' ? 'true' : 'false';
    if (newStatus !== deviceState.reportStatus) {
      deviceState.reportStatus = newStatus;
      console.log(`💡 设备状态已更新: ${newStatus === 'true' ? '开启' : '关闭'}`);

      // 发送状态确认
      sendStatusReport();
    }
  }
}

/**
 * OTA 升级命令：
 * - 当 reportStatus === 'update' 时模拟升级流程
 * - 其他字符串可当作版本信息上报
 */
function handleOTACommand(command) {
  console.log('🔄 处理OTA升级命令:', command);

  if (command.mn !== config.deviceName) {
    console.log('⚠️ 设备名不匹配，忽略命令');
    return;
  }

  if (command.reportStatus === 'update') {
    console.log('📦 收到OTA升级指令');
    // 模拟升级过程
    simulateOTAUpdate();
  } else if (command.reportStatus && command.reportStatus !== 'true' && command.reportStatus !== 'false') {
    // 版本信息
    console.log(`📋 版本信息: ${command.reportStatus}`);
  }
}

/**
 * 模拟 OTA 升级：串行打印“下载→安装→重启”，更新版本并上报状态
 */
function simulateOTAUpdate() {
  console.log('🔄 开始模拟OTA升级...');

  // 模拟升级过程
  setTimeout(() => {
    console.log('📦 下载升级包...');
    setTimeout(() => {
      console.log('🔧 安装升级包...');
      setTimeout(() => {
        console.log('🔄 重启设备...');
        deviceState.version = '001.000.002'; // 更新版本
        console.log(`✅ 升级完成，新版本: ${deviceState.version}`);

        // 发送升级完成状态
        sendStatusReport();
      }, 2000);
    }, 2000);
  }, 1000);
}

/**
 * 发送状态上报：
 * - 主题: things/10002/{mn}/property/up
 * - 字段: mn/reportStatus/version/timestamp
 */
function sendStatusReport() {
  const reportData = {
    mn: deviceState.mn,
    reportStatus: deviceState.reportStatus,
    version: deviceState.version,
    timestamp: new Date().toISOString()
  };

  const topic = `${config.baseTopic}/${config.deviceName}/property/up`;
  client.publish(topic, JSON.stringify(reportData));
  console.log('📊 发送状态上报:');
  console.log(`   主题: ${topic}`);
  console.log(`   状态: ${deviceState.reportStatus === 'true' ? '开启' : '关闭'}`);
  console.log(`   版本: ${deviceState.version}`);
  console.log('');
}

/**
 * 发送心跳：
 * - 真实设备通常复用上报主题；此处简化为轻量上报
 */
function sendHeartbeat() {
  const heartbeatData = {
    mn: deviceState.mn,
    reportStatus: deviceState.reportStatus,
    timestamp: new Date().toISOString()
  };

  const topic = `${config.baseTopic}/${config.deviceName}/property/up`;
  client.publish(topic, JSON.stringify(heartbeatData));
  // 心跳消息不打印，避免日志过多
}

/**
 * 错误与连接事件：便于排查网络稳定性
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
 * 优雅关闭：发送一次关闭状态并断开连接
 */
process.on('SIGINT', () => {
  console.log('\n🛑 收到关闭信号，正在断开连接...');
  deviceState.online = false;

  // 发送离线状态
  const offlineData = {
    mn: deviceState.mn,
    reportStatus: 'false',
    timestamp: new Date().toISOString()
  };

  const topic = `${config.baseTopic}/${config.deviceName}/property/up`;
  client.publish(topic, JSON.stringify(offlineData), () => {
    client.end();
    console.log('✅ 设备已离线，连接已断开');
    process.exit(0);
  });
});

module.exports = { client, deviceState, config };

console.log('🚀 真实设备模拟器已启动，等待MQTT连接...');
console.log('💡 提示: 按 Ctrl+C 可以优雅关闭设备');
console.log('');
