const mqtt = require('mqtt');

console.log('🔍 MQTT连接调试工具');
console.log('========================');

// 测试配置
const configs = [
    {
        name: '配置1: 基础连接',
        options: {
            clientId: 'debug_client_1',
            connectTimeout: 10000,
            reconnectPeriod: 0,
            clean: true
        }
    },
    {
        name: '配置2: 带心跳',
        options: {
            clientId: 'debug_client_2',
            connectTimeout: 10000,
            reconnectPeriod: 0,
            keepalive: 60,
            clean: true
        }
    },
    {
        name: '配置3: 长连接',
        options: {
            clientId: 'debug_client_3',
            connectTimeout: 10000,
            reconnectPeriod: 0,
            keepalive: 30,
            clean: true,
            protocolVersion: 4
        }
    }
];

let currentTest = 0;

function runTest() {
    if (currentTest >= configs.length) {
        console.log('✅ 所有测试完成');
        return;
    }

    const config = configs[currentTest];
    console.log(`\n🧪 测试 ${currentTest + 1}: ${config.name}`);
    console.log('配置:', JSON.stringify(config.options, null, 2));

    const client = mqtt.connect('mqtt://220.195.5.245:1883', config.options);

    let messageCount = 0;
    const maxMessages = 3;

    client.on('connect', () => {
        console.log('✅ 连接成功');
        
        // 订阅测试主题
        client.subscribe('debug/test', (err) => {
            if (!err) {
                console.log('✅ 订阅成功');
                
                // 发送测试消息
                const interval = setInterval(() => {
                    if (messageCount < maxMessages) {
                        const message = `测试消息 ${messageCount + 1}`;
                        client.publish('debug/test', message, (err) => {
                            if (!err) {
                                console.log(`📤 发送: ${message}`);
                                messageCount++;
                            } else {
                                console.log('❌ 发送失败:', err.message);
                            }
                        });
                    } else {
                        clearInterval(interval);
                        setTimeout(() => {
                            client.end();
                        }, 1000);
                    }
                }, 2000);
            } else {
                console.log('❌ 订阅失败:', err.message);
            }
        });
    });

    client.on('error', (err) => {
        console.log('❌ 连接错误:', err.message);
        console.log('错误详情:', err);
    });

    client.on('close', () => {
        console.log('🔌 连接关闭');
        currentTest++;
        setTimeout(runTest, 2000); // 2秒后运行下一个测试
    });

    client.on('message', (topic, message) => {
        console.log(`📨 收到: ${topic} - ${message.toString()}`);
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
