const mqtt = require('mqtt');

console.log('🌐 外网MQTT连接测试工具');
console.log('========================');
console.log('目标服务器: 220.195.5.245:1883');
console.log('');

// 测试不同的客户端配置
const testConfigs = [
    {
        name: '标准MQTT客户端',
        options: {
            clientId: 'external_test_standard_' + Date.now(),
            connectTimeout: 10000,
            reconnectPeriod: 0,
            keepalive: 60,
            clean: true,
            protocolVersion: 4
        }
    },
    {
        name: '兼容性客户端（MQTT 3.1.1）',
        options: {
            clientId: 'external_test_311_' + Date.now(),
            connectTimeout: 10000,
            reconnectPeriod: 0,
            keepalive: 30,
            clean: true,
            protocolVersion: 4,
            protocol: 'mqtt'
        }
    },
    {
        name: '最小配置客户端',
        options: {
            clientId: 'external_test_minimal_' + Date.now(),
            connectTimeout: 5000,
            reconnectPeriod: 0,
            clean: true
        }
    },
    {
        name: '长连接客户端',
        options: {
            clientId: 'external_test_persistent_' + Date.now(),
            connectTimeout: 10000,
            reconnectPeriod: 0,
            keepalive: 60,
            clean: false,
            protocolVersion: 4
        }
    }
];

let currentTest = 0;
let successCount = 0;
let totalTests = testConfigs.length;

function runTest() {
    if (currentTest >= testConfigs.length) {
        console.log('\n📊 测试总结');
        console.log('==========');
        console.log(`总测试数: ${totalTests}`);
        console.log(`成功连接: ${successCount}`);
        console.log(`成功率: ${((successCount / totalTests) * 100).toFixed(1)}%`);

        if (successCount === 0) {
            console.log('\n❌ 所有连接测试都失败了！');
            console.log('可能的原因:');
            console.log('1. 网络防火墙阻止了连接');
            console.log('2. MQTT服务器配置问题');
            console.log('3. 客户端协议不兼容');
            console.log('4. 服务器负载过高');
        } else if (successCount < totalTests) {
            console.log('\n⚠️  部分连接成功，建议使用成功的配置');
        } else {
            console.log('\n✅ 所有连接测试都成功！');
        }
        return;
    }

    const config = testConfigs[currentTest];
    console.log(`\n🧪 测试 ${currentTest + 1}/${totalTests}: ${config.name}`);
    console.log('配置:', JSON.stringify(config.options, null, 2));

    const client = mqtt.connect('mqtt://220.195.5.245:1883', config.options);
    let testCompleted = false;

    const timeout = setTimeout(() => {
        if (!testCompleted) {
            testCompleted = true;
            console.log('⏰ 连接超时');
            client.end();
        }
    }, 15000);

    client.on('connect', () => {
        if (testCompleted) return;
        testCompleted = true;
        clearTimeout(timeout);
        successCount++;
        console.log('✅ 连接成功！');

        // 测试发布消息 - 使用lantern主题前缀
        const testTopic = 'lantern/test_device_' + Date.now() + '/status';
        const testMessage = JSON.stringify({
            deviceId: 'test_device_' + Date.now(),
            name: '测试设备_' + config.name,
            status: 'online',
            power: true,
            brightness: 80,
            color: '#00FF00',
            mode: 'test',
            lastSeen: new Date().toISOString(),
            timestamp: new Date().toISOString(),
            clientId: config.options.clientId,
            test: 'external_connection_test'
        });

        client.publish(testTopic, testMessage, { qos: 0 }, (err) => {
            if (!err) {
                console.log(`📤 消息发布成功: ${testTopic}`);
            } else {
                console.log('❌ 消息发布失败:', err.message);
            }

            // 测试订阅
            client.subscribe(testTopic, { qos: 0 }, (err) => {
                if (!err) {
                    console.log(`📥 订阅成功: ${testTopic}`);
                } else {
                    console.log('❌ 订阅失败:', err.message);
                }

                // 等待一下然后断开
                setTimeout(() => {
                    client.end();
                }, 2000);
            });
        });
    });

    client.on('error', (err) => {
        if (testCompleted) return;
        testCompleted = true;
        clearTimeout(timeout);
        console.log('❌ 连接错误:', err.message);
        console.log('错误代码:', err.code);
        console.log('错误详情:', err);
    });

    client.on('close', () => {
        console.log('🔌 连接关闭');
        currentTest++;
        setTimeout(runTest, 2000);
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
}

// 开始测试
runTest();
