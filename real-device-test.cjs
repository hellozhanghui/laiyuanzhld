#!/usr/bin/env node
/**
 * 真实设备测试脚本 (Node.js版本)
 * 模拟真实设备连接和通信
 */

const mqtt = require('mqtt');
const dayjs = require('dayjs');
const timezone = require('dayjs/plugin/timezone');
const utc = require('dayjs/plugin/utc');

// 扩展dayjs插件
dayjs.extend(utc);
dayjs.extend(timezone);

// 中国时区常量
const CHINA_TIMEZONE = 'Asia/Shanghai';

// 获取中国时区时间
const getChinaTime = () => {
  return dayjs().tz(CHINA_TIMEZONE);
};

// 获取中国时区的ISO字符串
const getChinaTimeISO = () => {
  return getChinaTime().toISOString();
};
const readline = require('readline');

class RealDevice {
    constructor(deviceId, deviceName, brokerUrl = 'mqtt://localhost:1883') {
        this.deviceId = deviceId;
        this.deviceName = deviceName;
        this.brokerUrl = brokerUrl;
        this.client = null;

        // 设备状态
        this.powerStatus = false;
        this.brightness = 100;
        this.color = { r: 255, g: 255, b: 255 };
        this.isConnected = false;

        // 状态更新定时器
        this.statusTimer = null;
    }

    async connect() {
        return new Promise((resolve, reject) => {
            console.log(`🚀 启动真实设备模拟器`);
            console.log(`📋 设备ID: ${this.deviceId}`);
            console.log(`📋 设备名称: ${this.deviceName}`);
            console.log(`📋 MQTT服务器: ${this.brokerUrl}`);
            console.log(`💡 初始状态: 关闭`);
            console.log('-'.repeat(50));

            this.client = mqtt.connect(this.brokerUrl, {
                username: 'admin',
                password: '123456',
                clientId: this.deviceId,
                clean: true,
                reconnectPeriod: 5000
            });

            this.client.on('connect', () => {
                console.log(`✅ 设备 ${this.deviceName} 已连接到MQTT服务器`);
                this.isConnected = true;

                // 订阅控制主题
                const controlTopic = `lantern/${this.deviceId}/control`;
                this.client.subscribe(controlTopic, (err) => {
                    if (err) {
                        console.error(`❌ 订阅控制主题失败: ${err.message}`);
                    } else {
                        console.log(`📡 已订阅控制主题: ${controlTopic}`);
                    }
                });

                // 发送设备发现
                this.sendDiscovery();

                // 开始定期状态更新
                this.startStatusUpdates();

                resolve();
            });

            this.client.on('message', (topic, message) => {
                this.handleMessage(topic, message);
            });

            this.client.on('error', (err) => {
                console.error(`❌ MQTT连接错误: ${err.message}`);
                reject(err);
            });

            this.client.on('disconnect', () => {
                console.log(`🔌 设备已断开连接`);
                this.isConnected = false;
                this.stopStatusUpdates();
            });

            this.client.on('reconnect', () => {
                console.log(`🔄 设备正在重连...`);
            });
        });
    }

    handleMessage(topic, message) {
        try {
            const data = JSON.parse(message.toString());
            console.log(`\n🎯 收到控制命令:`);
            console.log(`主题: ${topic}`);
            console.log(`内容: ${JSON.stringify(data, null, 2)}`);

            // 处理控制命令
            if (data.action === 'on') {
                this.powerStatus = true;
                console.log('💡 设备已开启');
            } else if (data.action === 'off') {
                this.powerStatus = false;
                console.log('🌙 设备已关闭');
            }

            if (data.brightness !== undefined) {
                this.brightness = data.brightness;
                console.log(`🔆 亮度已设置为: ${this.brightness}%`);
            }

            if (data.color) {
                this.color = data.color;
                console.log(`🎨 颜色已设置为: ${JSON.stringify(this.color)}`);
            }

            // 发送控制响应
            this.sendControlResponse(data);

        } catch (error) {
            console.error(`❌ 处理消息失败: ${error.message}`);
        }
    }

    sendDiscovery() {
        const discoveryData = {
            deviceId: this.deviceId,
            deviceName: this.deviceName,
            deviceType: 'lantern',
            location: '测试实验室',
            capabilities: ['power', 'brightness', 'color', 'mode'],
            status: 'online',
            timestamp: getChinaTimeISO()
        };

        const topic = `lantern/discovery/${this.deviceId}`;
        this.client.publish(topic, JSON.stringify(discoveryData), (err) => {
            if (err) {
                console.error(`❌ 发送设备发现失败: ${err.message}`);
            } else {
                console.log(`📤 设备发现消息已发送: ${JSON.stringify(discoveryData)}`);
            }
        });
    }

    sendStatusUpdate() {
        if (!this.isConnected) return;

        const statusData = {
            deviceId: this.deviceId,
            power: this.powerStatus,
            brightness: this.brightness,
            color: this.color,
            temperature: 25,
            voltage: 220,
            current: this.powerStatus ? 0.5 : 0,
            timestamp: getChinaTimeISO()
        };

        const topic = `lantern/${this.deviceId}/status`;
        this.client.publish(topic, JSON.stringify(statusData), (err) => {
            if (err) {
                console.error(`❌ 发送状态更新失败: ${err.message}`);
            } else {
                console.log(`📤 状态更新: 电源=${this.powerStatus ? '开' : '关'}, 亮度=${this.brightness}%`);
            }
        });
    }

    sendControlResponse(command) {
        const responseData = {
            deviceId: this.deviceId,
            action: command.action,
            result: 'success',
            timestamp: getChinaTimeISO(),
            currentState: {
                power: this.powerStatus,
                brightness: this.brightness,
                color: this.color
            }
        };

        const topic = `lantern/${this.deviceId}/response`;
        this.client.publish(topic, JSON.stringify(responseData), (err) => {
            if (err) {
                console.error(`❌ 发送控制响应失败: ${err.message}`);
            } else {
                console.log(`📤 控制响应已发送`);
            }
        });
    }

    startStatusUpdates() {
        // 每10秒发送一次状态更新
        this.statusTimer = setInterval(() => {
            if (this.isConnected) {
                this.sendStatusUpdate();
            }
        }, 10000);
    }

    stopStatusUpdates() {
        if (this.statusTimer) {
            clearInterval(this.statusTimer);
            this.statusTimer = null;
        }
    }

    disconnect() {
        console.log('\n🛑 设备正在关闭...');
        this.stopStatusUpdates();
        if (this.client) {
            this.client.end();
        }
    }
}

// 主函数
async function main() {
    const args = process.argv.slice(2);

    if (args.length < 2) {
        console.log('使用方法: node real-device-test.js <设备ID> <设备名称> [MQTT服务器地址]');
        console.log('示例: node real-device-test.js REAL_DEVICE_003 真实设备_003 mqtt://localhost:1883');
        process.exit(1);
    }

    const deviceId = args[0];
    const deviceName = args[1];
    const brokerUrl = args[2] || 'mqtt://localhost:1883';

    const device = new RealDevice(deviceId, deviceName, brokerUrl);

    // 处理Ctrl+C退出
    process.on('SIGINT', () => {
        device.disconnect();
        process.exit(0);
    });

    try {
        await device.connect();
        console.log('按 Ctrl+C 退出设备');

        // 保持程序运行
        process.stdin.resume();
    } catch (error) {
        console.error(`❌ 设备启动失败: ${error.message}`);
        process.exit(1);
    }
}

// 运行主函数
if (require.main === module) {
    main().catch(console.error);
}

module.exports = RealDevice;
