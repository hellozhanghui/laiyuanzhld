#!/usr/bin/env python3
"""
真实设备测试脚本
模拟真实设备连接和通信
"""

import paho.mqtt.client as mqtt
import json
import time
import threading
import sys

class RealDevice:
    def __init__(self, device_id, device_name, broker_host="localhost", broker_port=1883):
        self.device_id = device_id
        self.device_name = device_name
        self.broker_host = broker_host
        self.broker_port = broker_port
        self.client = mqtt.Client(device_id)
        self.client.username_pw_set("admin", "123456")
        self.client.on_connect = self.on_connect
        self.client.on_message = self.on_message
        self.client.on_disconnect = self.on_disconnect

        # 设备状态
        self.power_status = False
        self.brightness = 100
        self.color = {"r": 255, "g": 255, "b": 255}
        self.is_connected = False

    def on_connect(self, client, userdata, flags, rc):
        if rc == 0:
            print(f"✅ 设备 {self.device_name} 已连接到MQTT服务器")
            self.is_connected = True

            # 订阅控制主题
            control_topic = f"lantern/{self.device_id}/control"
            client.subscribe(control_topic)
            print(f"📡 已订阅控制主题: {control_topic}")

            # 发送设备发现
            self.send_discovery()

            # 开始定期状态更新
            self.start_status_updates()
        else:
            print(f"❌ 连接失败，错误代码: {rc}")

    def on_disconnect(self, client, userdata, rc):
        print(f"🔌 设备已断开连接，错误代码: {rc}")
        self.is_connected = False

    def on_message(self, client, userdata, msg):
        try:
            data = json.loads(msg.payload.decode())
            print(f"\n🎯 收到控制命令:")
            print(f"主题: {msg.topic}")
            print(f"内容: {json.dumps(data, indent=2, ensure_ascii=False)}")

            # 处理控制命令
            if data.get("action") == "on":
                self.power_status = True
                print("💡 设备已开启")
            elif data.get("action") == "off":
                self.power_status = False
                print("🌙 设备已关闭")

            if "brightness" in data:
                self.brightness = data["brightness"]
                print(f"🔆 亮度已设置为: {self.brightness}%")

            if "color" in data:
                self.color = data["color"]
                print(f"🎨 颜色已设置为: {self.color}")

            # 发送控制响应
            self.send_control_response(data)

        except Exception as e:
            print(f"❌ 处理消息失败: {e}")

    def send_discovery(self):
        """发送设备发现消息"""
        discovery_data = {
            "deviceId": self.device_id,
            "deviceName": self.device_name,
            "deviceType": "lantern",
            "location": "测试实验室",
            "capabilities": ["power", "brightness", "color", "mode"],
            "status": "online",
            "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S.000Z")
        }

        topic = f"lantern/discovery/{self.device_id}"
        self.client.publish(topic, json.dumps(discovery_data))
        print(f"📤 设备发现消息已发送: {discovery_data}")

    def send_status_update(self):
        """发送状态更新"""
        if not self.is_connected:
            return

        status_data = {
            "deviceId": self.device_id,
            "power": self.power_status,
            "brightness": self.brightness,
            "color": self.color,
            "temperature": 25,
            "voltage": 220,
            "current": 0.5 if self.power_status else 0,
            "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S.000Z")
        }

        topic = f"lantern/{self.device_id}/status"
        self.client.publish(topic, json.dumps(status_data))
        print(f"📤 状态更新: 电源={'开' if self.power_status else '关'}, 亮度={self.brightness}%")

    def send_control_response(self, command):
        """发送控制响应"""
        response_data = {
            "deviceId": self.device_id,
            "action": command.get("action"),
            "result": "success",
            "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S.000Z"),
            "currentState": {
                "power": self.power_status,
                "brightness": self.brightness,
                "color": self.color
            }
        }

        topic = f"lantern/{self.device_id}/response"
        self.client.publish(topic, json.dumps(response_data))
        print(f"📤 控制响应已发送")

    def start_status_updates(self):
        """开始定期状态更新"""
        def status_loop():
            while self.is_connected:
                time.sleep(10)  # 每10秒发送一次状态
                if self.is_connected:
                    self.send_status_update()

        thread = threading.Thread(target=status_loop, daemon=True)
        thread.start()

    def start(self):
        """启动设备"""
        print(f"🚀 启动真实设备模拟器")
        print(f"📋 设备ID: {self.device_id}")
        print(f"📋 设备名称: {self.device_name}")
        print(f"📋 MQTT服务器: {self.broker_host}:{self.broker_port}")
        print(f"💡 初始状态: 关闭")
        print("按 Ctrl+C 退出设备")
        print("-" * 50)

        try:
            self.client.connect(self.broker_host, self.broker_port, 60)
            self.client.loop_forever()
        except KeyboardInterrupt:
            print("\n🛑 设备正在关闭...")
            self.client.disconnect()
        except Exception as e:
            print(f"❌ 设备启动失败: {e}")

def main():
    if len(sys.argv) < 3:
        print("使用方法: python real-device-test.py <设备ID> <设备名称> [MQTT服务器地址] [端口]")
        print("示例: python real-device-test.py REAL_DEVICE_002 真实设备_002 localhost 1883")
        sys.exit(1)

    device_id = sys.argv[1]
    device_name = sys.argv[2]
    broker_host = sys.argv[3] if len(sys.argv) > 3 else "localhost"
    broker_port = int(sys.argv[4]) if len(sys.argv) > 4 else 1883

    device = RealDevice(device_id, device_name, broker_host, broker_port)
    device.start()

if __name__ == "__main__":
    main()


