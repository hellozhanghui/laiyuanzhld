// MQTT连接测试和修复脚本
import mqtt from 'mqtt';

console.log('MQTT.js版本:', mqtt.VERSION || '未知');
console.log('Node.js版本:', process.version);

// 测试不同的连接方式
const testConnections = [
    {
        name: '本地MQTT服务器',
        url: 'mqtt://localhost:1883',
        options: {
            clientId: 'test_local_001',
            connectTimeout: 5000,
            reconnectPeriod: 0,
            keepalive: 60,
            clean: true
        }
    },
    {
        name: '外部IP MQTT服务器',
        url: 'mqtt://220.195.5.245:1883',
        options: {
            clientId: 'test_external_001',
            connectTimeout: 10000,
            reconnectPeriod: 0,
            keepalive: 60,
            clean: true
        }
    },
    {
        name: '外部IP MQTT服务器 (TCP)',
        url: 'tcp://220.195.5.245:1883',
        options: {
            clientId: 'test_external_tcp_001',
            connectTimeout: 10000,
            reconnectPeriod: 0,
            keepalive: 60,
            clean: true
        }
    }
];

async function testConnection(config) {
    return new Promise((resolve) => {
        console.log(`\n测试连接: ${config.name}`);
        console.log(`URL: ${config.url}`);
        console.log(`选项:`, JSON.stringify(config.options, null, 2));

        const client = mqtt.connect(config.url, config.options);

        const timeout = setTimeout(() => {
            console.log(`❌ ${config.name} - 连接超时`);
            client.end();
            resolve({ success: false, error: '连接超时' });
        }, 15000);

        client.on('connect', () => {
            clearTimeout(timeout);
            console.log(`✅ ${config.name} - 连接成功`);
            client.end();
            resolve({ success: true });
        });

        client.on('error', (error) => {
            clearTimeout(timeout);
            console.log(`❌ ${config.name} - 连接错误:`, error.message);
            resolve({ success: false, error: error.message });
        });

        client.on('close', () => {
            console.log(`🔌 ${config.name} - 连接关闭`);
        });
    });
}

async function runTests() {
    console.log('开始MQTT连接测试...\n');

    for (const config of testConnections) {
        const result = await testConnection(config);
        if (result.success) {
            console.log(`✅ ${config.name} 测试通过`);
        } else {
            console.log(`❌ ${config.name} 测试失败: ${result.error}`);
        }

        // 等待一秒再进行下一个测试
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log('\n测试完成！');
}

// 运行测试
runTests().catch(console.error);
