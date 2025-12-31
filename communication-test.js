const mqtt = require('mqtt');

class CommunicationTest {
    constructor() {
        this.client = null;
        this.deviceId = '869455060051542';
        this.deviceName = '和谐路_灯笼_699';
        this.testResults = {
            mqttConnection: false,
            deviceControl: false,
            statusReporting: false,
            platformIntegration: false
        };
    }

    async connect() {
        const brokerUrl = 'mqtt://localhost:1883';
        const options = {
            username: 'admin',
            password: '123456',
            clientId: 'communication_test_' + Date.now()
        };

        console.log('🔌 正在连接MQTT服务器进行通信测试...');
        this.client = mqtt.connect(brokerUrl, options);

        return new Promise((resolve, reject) => {
            this.client.on('connect', () => {
                console.log('✅ MQTT连接成功');
                this.testResults.mqttConnection = true;
                this.subscribeToTopics();
                resolve();
            });

            this.client.on('error', (error) => {
                console.error('❌ MQTT连接失败:', error);
                reject(error);
            });
        });
    }

    subscribeToTopics() {
        const topics = [
            `lantern/${this.deviceId}/status`,
            `lantern/${this.deviceId}/response`,
            `things/10002/${this.deviceName}/property/up`
        ];

        topics.forEach(topic => {
            this.client.subscribe(topic, (err) => {
                if (err) {
                    console.error(`❌ 订阅主题失败 ${topic}:`, err);
                } else {
                    console.log(`📡 已订阅主题: ${topic}`);
                }
            });
        });

        this.client.on('message', (topic, message) => {
            this.handleDeviceResponse(topic, message);
        });
    }

    handleDeviceResponse(topic, message) {
        try {
            const data = JSON.parse(message.toString());
            console.log(`📨 收到设备响应 [${topic}]:`, JSON.stringify(data, null, 2));

            if (topic.includes('/status') || topic.includes('/up')) {
                this.testResults.statusReporting = true;
            }
            if (topic.includes('/response')) {
                this.testResults.deviceControl = true;
            }
        } catch (error) {
            console.log(`📨 收到设备响应 [${topic}]:`, message.toString());
        }
    }

    async testDeviceControl() {
        console.log('\n🧪 测试设备控制...');

        // 测试开启设备
        const onCommand = {
            action: 'on',
            timestamp: Date.now()
        };

        const topic = `lantern/${this.deviceId}/control`;
        this.client.publish(topic, JSON.stringify(onCommand));
        console.log(`📤 发送开启命令到 ${topic}`);

        await new Promise(resolve => setTimeout(resolve, 2000));

        // 测试亮度控制
        const brightnessCommand = {
            action: 'brightness',
            value: 80,
            timestamp: Date.now()
        };

        this.client.publish(topic, JSON.stringify(brightnessCommand));
        console.log(`📤 发送亮度控制命令到 ${topic}`);

        await new Promise(resolve => setTimeout(resolve, 2000));

        // 测试关闭设备
        const offCommand = {
            action: 'off',
            timestamp: Date.now()
        };

        this.client.publish(topic, JSON.stringify(offCommand));
        console.log(`📤 发送关闭命令到 ${topic}`);
    }

    async testPlatformIntegration() {
        console.log('\n🌐 测试平台集成...');

        // 检查平台API是否可访问
        try {
            const response = await fetch('http://localhost:3000/api/health');
            if (response.ok) {
                console.log('✅ 平台API可访问');
                this.testResults.platformIntegration = true;
            } else {
                console.log('⚠️ 平台API响应异常');
            }
        } catch (error) {
            console.log('❌ 平台API不可访问:', error.message);
        }
    }

    async runFullTest() {
        console.log('\n🎯 开始通信测试...\n');

        try {
            await this.connect();
            await this.testDeviceControl();
            await this.testPlatformIntegration();

            // 等待设备响应
            console.log('\n⏳ 等待设备响应... (5秒)');
            await new Promise(resolve => setTimeout(resolve, 5000));

            this.printTestResults();

        } catch (error) {
            console.error('❌ 测试失败:', error);
        } finally {
            this.disconnect();
        }
    }

    printTestResults() {
        console.log('\n📊 通信测试结果:');
        console.log('=' * 50);
        console.log(`🔌 MQTT连接: ${this.testResults.mqttConnection ? '✅ 成功' : '❌ 失败'}`);
        console.log(`🎮 设备控制: ${this.testResults.deviceControl ? '✅ 成功' : '❌ 失败'}`);
        console.log(`📡 状态上报: ${this.testResults.statusReporting ? '✅ 成功' : '❌ 失败'}`);
        console.log(`🌐 平台集成: ${this.testResults.platformIntegration ? '✅ 成功' : '❌ 失败'}`);

        const successCount = Object.values(this.testResults).filter(Boolean).length;
        const totalTests = Object.keys(this.testResults).length;

        console.log(`\n📈 总体结果: ${successCount}/${totalTests} 项测试通过`);

        if (successCount === totalTests) {
            console.log('🎉 所有通信测试通过！设备和平台通信正常！');
        } else {
            console.log('⚠️ 部分测试未通过，请检查相关服务状态');
        }
    }

    disconnect() {
        if (this.client) {
            this.client.end();
            console.log('\n🔌 通信测试已断开连接');
        }
    }
}

// 主程序
async function main() {
    const test = new CommunicationTest();
    await test.runFullTest();
}

if (require.main === module) {
    main();
}

module.exports = CommunicationTest;






