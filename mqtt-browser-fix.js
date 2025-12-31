// 浏览器环境MQTT连接修复脚本
// 解决 "n.createConnection is not a function" 错误

console.log('🔧 MQTT浏览器连接修复工具已加载');

// 检测MQTT.js版本
const mqttVersion = mqtt.VERSION || '未知';
console.log(`📦 使用MQTT.js版本: ${mqttVersion}`);

// 修复连接函数
function createFixedConnection(url, options = {}) {
    console.log(`🔌 开始连接到 ${url}...`);
    console.log(`📋 客户端ID: ${options.clientId || 'default'}`);
    console.log(`⚙️ 连接选项:`, JSON.stringify(options, null, 2));

    try {
        // 方法1: 标准连接
        const client = mqtt.connect(url, options);

        // 添加错误处理
        client.on('error', (error) => {
            console.error(`❌ 连接错误:`, error);

            // 如果是createConnection错误，尝试替代方案
            if (error.message && error.message.includes('createConnection')) {
                console.log('🔄 尝试使用WebSocket连接...');
                return createWebSocketConnection(url, options);
            }
        });

        return client;

    } catch (error) {
        console.error(`❌ 创建连接时出错:`, error);

        // 尝试替代连接方案
        if (error.message && error.message.includes('createConnection')) {
            console.log('🔄 尝试使用WebSocket连接...');
            return createWebSocketConnection(url, options);
        }

        throw error;
    }
}

// WebSocket连接替代方案
function createWebSocketConnection(url, options = {}) {
    // 将mqtt://转换为ws://
    const wsUrl = url.replace('mqtt://', 'ws://').replace('tcp://', 'ws://');

    console.log(`🌐 使用WebSocket连接: ${wsUrl}`);

    try {
        const client = mqtt.connect(wsUrl, {
            ...options,
            protocol: 'ws',
            protocolVersion: 4
        });

        return client;

    } catch (error) {
        console.error(`❌ WebSocket连接失败:`, error);
        throw error;
    }
}

// 测试连接函数
function testConnection(url, options = {}) {
    return new Promise((resolve, reject) => {
        const client = createFixedConnection(url, options);

        const timeout = setTimeout(() => {
            console.log(`⏰ 连接超时`);
            client.end();
            reject(new Error('连接超时'));
        }, 15000);

        client.on('connect', () => {
            clearTimeout(timeout);
            console.log(`✅ 连接成功!`);
            resolve(client);
        });

        client.on('error', (error) => {
            clearTimeout(timeout);
            console.error(`❌ 连接失败:`, error);
            reject(error);
        });

        client.on('close', () => {
            console.log(`🔌 连接已关闭`);
        });
    });
}

// 导出修复函数
window.mqttFix = {
    createConnection: createFixedConnection,
    createWebSocketConnection: createWebSocketConnection,
    testConnection: testConnection
};

console.log('✅ MQTT修复工具已准备就绪');
console.log('💡 使用方法: mqttFix.testConnection("mqtt://220.195.5.245:1883", {clientId: "test_001"})');

