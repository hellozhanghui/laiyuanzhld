const mqtt = require('mqtt');

console.log('🔧 完整MQTT功能测试工具');
console.log('========================');
console.log('目标服务器: 220.195.5.245:1883');
console.log('');

// 测试配置
const config = {
    clientId: 'complete_test_' + Date.now(),
    connectTimeout: 10000,
    reconnectPeriod: 0,
    keepalive: 60,
    clean: true,
    protocolVersion: 4
};

console.log('配置:', JSON.stringify(config, null, 2));

const client = mqtt.connect('mqtt://220.195.5.245:1883', config);
let testStep = 0;
const totalSteps = 4;

client.on('connect', () => {
    console.log('\n✅ 连接成功！');
    console.log('开始完整功能测试...\n');

    // 步骤1: 设备发现测试
    testDeviceDiscovery();
});

function testDeviceDiscovery() {
    testStep = 1;
    console.log(`🧪 步骤 ${testStep}/${totalSteps}: 设备发现测试`);

    const deviceId = 'test_device_' + Date.now();
    const discoveryTopic = `lantern/discovery/${deviceId}`;
    const discoveryMessage = JSON.stringify({
        deviceId: deviceId,
        deviceName: '完整测试设备',
        deviceType: 'lantern',
        location: '测试位置',
        firmware: '1.0.0',
        capabilities: ['power', 'brightness', 'color'],
        timestamp: new Date().toISOString()
    });

    client.publish(discoveryTopic, discoveryMessage, { qos: 0 }, (err) => {
        if (!err) {
            console.log(`📤 设备发现消息发送成功: ${discoveryTopic}`);
            setTimeout(testDeviceStatus, 2000);
        } else {
            console.log('❌ 设备发现消息发送失败:', err.message);
            setTimeout(testDeviceStatus, 2000);
        }
    });
}

function testDeviceStatus() {
    testStep = 2;
    console.log(`\n🧪 步骤 ${testStep}/${totalSteps}: 设备状态测试`);

    const deviceId = 'test_device_' + Date.now();
    const statusTopic = `lantern/${deviceId}/status`;
    const statusMessage = JSON.stringify({
        deviceId: deviceId,
        name: '状态测试设备',
        status: 'online',
        power: true,
        brightness: 75,
        color: '#FF6600',
        mode: 'manual',
        lastSeen: new Date().toISOString(),
        location: { lat: 39.9042, lng: 116.4074 },
        street: '测试街道',
        ip: '192.168.1.100'
    });

    client.publish(statusTopic, statusMessage, { qos: 0 }, (err) => {
        if (!err) {
            console.log(`📤 设备状态消息发送成功: ${statusTopic}`);
            setTimeout(testDeviceResponse, 2000);
        } else {
            console.log('❌ 设备状态消息发送失败:', err.message);
            setTimeout(testDeviceResponse, 2000);
        }
    });
}

function testDeviceResponse() {
    testStep = 3;
    console.log(`\n🧪 步骤 ${testStep}/${totalSteps}: 设备响应测试`);

    const deviceId = 'test_device_' + Date.now();
    const responseTopic = `lantern/${deviceId}/response`;
    const responseMessage = JSON.stringify({
        deviceId: deviceId,
        requestId: 'req_' + Date.now(),
        action: 'control',
        result: 'success',
        message: '控制指令执行成功',
        timestamp: new Date().toISOString(),
        data: {
            power: true,
            brightness: 100,
            color: '#00FF00'
        }
    });

    client.publish(responseTopic, responseMessage, { qos: 0 }, (err) => {
        if (!err) {
            console.log(`📤 设备响应消息发送成功: ${responseTopic}`);
            setTimeout(testSubscription, 2000);
        } else {
            console.log('❌ 设备响应消息发送失败:', err.message);
            setTimeout(testSubscription, 2000);
        }
    });
}

function testSubscription() {
    testStep = 4;
    console.log(`\n🧪 步骤 ${testStep}/${totalSteps}: 订阅测试`);

    const testTopic = 'lantern/test_subscription/status';
    const testMessage = JSON.stringify({
        deviceId: 'test_subscription',
        name: '订阅测试设备',
        status: 'online',
        power: false,
        brightness: 50,
        color: '#0000FF',
        mode: 'auto',
        lastSeen: new Date().toISOString()
    });

    // 先订阅主题
    client.subscribe(testTopic, { qos: 0 }, (err) => {
        if (!err) {
            console.log(`📥 订阅成功: ${testTopic}`);

            // 然后发布消息
            client.publish(testTopic, testMessage, { qos: 0 }, (err) => {
                if (!err) {
                    console.log(`📤 测试消息发送成功: ${testTopic}`);
                    setTimeout(completeTest, 2000);
                } else {
                    console.log('❌ 测试消息发送失败:', err.message);
                    setTimeout(completeTest, 2000);
                }
            });
        } else {
            console.log('❌ 订阅失败:', err.message);
            setTimeout(completeTest, 2000);
        }
    });
}

function completeTest() {
    console.log('\n🎉 完整功能测试完成！');
    console.log('==================');
    console.log('✅ 设备发现功能: 已测试');
    console.log('✅ 设备状态功能: 已测试');
    console.log('✅ 设备响应功能: 已测试');
    console.log('✅ 消息订阅功能: 已测试');
    console.log('\n💡 请检查平台的数据分析页面查看消息记录');
    console.log('📊 API端点: http://220.195.5.245:3005/api/mqtt/messages');

    client.end();
}

client.on('error', (err) => {
    console.log('❌ 连接错误:', err.message);
});

client.on('close', () => {
    console.log('\n🔌 连接关闭');
});

client.on('message', (topic, message) => {
    console.log(`📨 收到消息: ${topic} - ${message.toString()}`);
});

client.on('disconnect', () => {
    console.log('🔌 连接断开');
});

client.on('offline', () => {
    console.log('📴 客户端离线');
});

client.on('reconnect', () => {
    console.log('🔄 重新连接');
});
