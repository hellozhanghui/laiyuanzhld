#!/usr/bin/env node

const mqtt = require('mqtt');

console.log('🏮 灯笼设备MQTT连接测试');
console.log('========================');

const brokerUrl = 'mqtt://220.195.5.245:1883';
const clientId = 'test_client_' + Date.now();

console.log(`📡 连接地址: ${brokerUrl}`);
console.log(`🆔 客户端ID: ${clientId}`);
console.log('');

const client = mqtt.connect(brokerUrl, {
    clientId: clientId,
    connectTimeout: 10000,
    reconnectPeriod: 0,
    clean: true
});

client.on('connect', () => {
    console.log('✅ MQTT连接成功！');
    console.log('');

    // 测试设备注册
    const deviceInfo = {
        deviceId: 'test_device_001',
        deviceName: '测试设备',
        installLocation: '测试位置',
        timestamp: new Date().toISOString(),
        status: 'online',
        type: 'lantern'
    };

    const registerTopic = `lantern/${deviceInfo.deviceId}/register`;
    client.publish(registerTopic, JSON.stringify(deviceInfo));
    console.log('📝 发送设备注册消息:');
    console.log(`   主题: ${registerTopic}`);
    console.log(`   内容: ${JSON.stringify(deviceInfo, null, 2)}`);
    console.log('');

    // 测试状态上报
    setTimeout(() => {
        const statusData = {
            deviceId: deviceInfo.deviceId,
            timestamp: new Date().toISOString(),
            power: true,
            brightness: 75,
            temperature: 28,
            voltage: 220
        };

        const statusTopic = `lantern/${deviceInfo.deviceId}/status`;
        client.publish(statusTopic, JSON.stringify(statusData));
        console.log('📊 发送设备状态消息:');
        console.log(`   主题: ${statusTopic}`);
        console.log(`   内容: ${JSON.stringify(statusData, null, 2)}`);
        console.log('');

        // 订阅命令主题
        const commandTopic = `lantern/${deviceInfo.deviceId}/command`;
        client.subscribe(commandTopic);
        console.log(`🔔 订阅命令主题: ${commandTopic}`);
        console.log('');

        // 3秒后断开连接
        setTimeout(() => {
            console.log('🔚 测试完成，断开连接...');
            client.end();
            process.exit(0);
        }, 3000);

    }, 1000);
});

client.on('error', (error) => {
    console.log('❌ MQTT连接错误:');
    console.log(`   错误信息: ${error.message}`);
    console.log('');
    console.log('🔧 可能的解决方案:');
    console.log('   1. 检查MQTT服务器是否运行');
    console.log('   2. 检查网络连接');
    console.log('   3. 检查服务器地址和端口');
    console.log('   4. 检查防火墙设置');
    process.exit(1);
});

client.on('close', () => {
    console.log('🔌 MQTT连接已关闭');
});

client.on('message', (topic, message) => {
    console.log('📨 收到消息:');
    console.log(`   主题: ${topic}`);
    console.log(`   内容: ${message.toString()}`);
    console.log('');
});

// 10秒超时
setTimeout(() => {
    console.log('⏰ 连接超时');
    client.end();
    process.exit(1);
}, 10000);

