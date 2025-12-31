#!/usr/bin/env node

/**
 * MQTT连接状态检查脚本
 * 检查MQTT服务连接状态并显示详细信息
 */

import http from 'http';

const API_BASE = 'http://localhost:3000/api';

// 颜色定义
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m'
};

function colorize(text, color) {
  return `${colors[color]}${text}${colors.reset}`;
}

function makeRequest(path) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: 'GET',
      timeout: 5000
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve(jsonData);
        } catch (e) {
          reject(new Error('JSON解析失败: ' + e.message));
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('请求超时'));
    });

    req.end();
  });
}

async function checkMQTTStatus() {
  console.log(colorize('🔍 MQTT连接状态检查', 'cyan'));
  console.log('='.repeat(50));
  
  try {
    // 检查MQTT服务状态
    console.log(colorize('\n📡 检查MQTT服务状态...', 'blue'));
    const statusResponse = await makeRequest('/api/mqtt/status');
    
    if (statusResponse.success) {
      const service = statusResponse.data.service;
      const stats = statusResponse.data.stats;
      
      console.log(colorize('✅ MQTT服务响应正常', 'green'));
      console.log(`  连接状态: ${service.connected ? colorize('✅ 已连接', 'green') : colorize('❌ 未连接', 'red')}`);
      console.log(`  客户端ID: ${colorize(service.clientId, 'cyan')}`);
      console.log(`  服务器地址: ${colorize(service.brokerUrl, 'cyan')}`);
      console.log(`  订阅主题数: ${colorize(service.subscriptions, 'yellow')}`);
      console.log(`  最后检查: ${colorize(service.lastCheck || '未知', 'magenta')}`);
      
      if (stats) {
        console.log(`\n📊 连接统计:`);
        console.log(`  总连接数: ${colorize(stats.totalConnections, 'yellow')}`);
        console.log(`  在线设备: ${colorize(stats.onlineDevices, 'green')}`);
        console.log(`  离线设备: ${colorize(stats.offlineDevices, 'red')}`);
        console.log(`  消息总数: ${colorize(stats.totalMessages, 'blue')}`);
      }
      
      // 检查连接稳定性
      if (service.connected) {
        console.log(colorize('\n✅ MQTT连接正常', 'green'));
        console.log('  服务器连接稳定，可以正常收发消息');
      } else {
        console.log(colorize('\n❌ MQTT连接异常', 'red'));
        console.log('  可能的原因:');
        console.log('    1. MQTT服务器未启动');
        console.log('    2. 网络连接问题');
        console.log('    3. 认证失败');
        console.log('    4. 服务器配置错误');
      }
      
    } else {
      console.log(colorize('❌ MQTT服务响应异常', 'red'));
      console.log(`  错误信息: ${statusResponse.message}`);
    }
    
  } catch (error) {
    console.log(colorize('❌ 无法连接到MQTT服务', 'red'));
    console.log(`  错误信息: ${error.message}`);
    console.log('\n🔧 可能的解决方案:');
    console.log('  1. 检查服务器是否启动: make dev');
    console.log('  2. 检查端口是否被占用: netstat -tlnp | grep 3000');
    console.log('  3. 检查防火墙设置');
    console.log('  4. 查看服务器日志: tail -f server_run.log');
  }
  
  try {
    // 检查设备统计
    console.log(colorize('\n📊 检查设备统计...', 'blue'));
    const devicesResponse = await makeRequest('/api/mqtt/devices');
    
    if (devicesResponse.success) {
      const devices = devicesResponse.data;
      console.log(colorize('✅ 设备统计响应正常', 'green'));
      console.log(`  总设备数: ${colorize(devices.length, 'yellow')}`);
      
      const onlineDevices = devices.filter(d => d.isOnline);
      const offlineDevices = devices.filter(d => !d.isOnline);
      
      console.log(`  在线设备: ${colorize(onlineDevices.length, 'green')}`);
      console.log(`  离线设备: ${colorize(offlineDevices.length, 'red')}`);
      
      if (onlineDevices.length > 0) {
        console.log('\n📱 在线设备列表:');
        onlineDevices.forEach(device => {
          console.log(`  - ${colorize(device.deviceId, 'cyan')} (消息数: ${device.messageCount})`);
        });
      }
      
    } else {
      console.log(colorize('❌ 设备统计响应异常', 'red'));
    }
    
  } catch (error) {
    console.log(colorize('❌ 无法获取设备统计', 'red'));
    console.log(`  错误信息: ${error.message}`);
  }
  
  try {
    // 检查消息统计
    console.log(colorize('\n📨 检查消息统计...', 'blue'));
    const messagesResponse = await makeRequest('/api/mqtt/messages');
    
    if (messagesResponse.success) {
      const messages = messagesResponse.data.messages;
      console.log(colorize('✅ 消息统计响应正常', 'green'));
      console.log(`  消息总数: ${colorize(messages.length, 'yellow')}`);
      
      if (messages.length > 0) {
        const recentMessages = messages.slice(-5);
        console.log('\n📨 最近消息:');
        recentMessages.forEach(msg => {
          const time = new Date(msg.timestamp).toLocaleString();
          console.log(`  - ${colorize(time, 'magenta')}: ${msg.topic} (${msg.type})`);
        });
      }
      
    } else {
      console.log(colorize('❌ 消息统计响应异常', 'red'));
    }
    
  } catch (error) {
    console.log(colorize('❌ 无法获取消息统计', 'red'));
    console.log(`  错误信息: ${error.message}`);
  }
  
  console.log(colorize('\n🎯 检查完成', 'cyan'));
  console.log('='.repeat(50));
}

// 运行检查
checkMQTTStatus().catch(error => {
  console.error(colorize('❌ 检查过程中发生错误:', 'red'), error.message);
  process.exit(1);
});
