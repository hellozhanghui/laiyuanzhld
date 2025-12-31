const net = require('net');

// 创建一个稳定的MQTT代理
class StableMQTTBroker {
  constructor() {
    this.clients = new Map();
    this.subscriptions = new Map();
    this.keepAliveTimers = new Map();
  }

  handleConnection(socket) {
    const clientId = 'client_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    this.clients.set(clientId, socket);
    console.log('客户端连接:', clientId, '来自:', socket.remoteAddress);
    
    let buffer = Buffer.alloc(0);
    let connected = false;
    
    socket.on('data', (data) => {
      try {
        buffer = Buffer.concat([buffer, data]);
        buffer = this.handleMQTTData(clientId, buffer, socket);
      } catch (error) {
        console.log('处理数据错误:', error.message);
        this.disconnectClient(clientId);
      }
    });
    
    socket.on('close', () => {
      this.disconnectClient(clientId);
    });
    
    socket.on('error', (error) => {
      console.log('Socket错误:', error.message);
      this.disconnectClient(clientId);
    });

    // 设置连接超时
    const connectTimeout = setTimeout(() => {
      if (!connected) {
        console.log('连接超时，断开客户端:', clientId);
        this.disconnectClient(clientId);
      }
    }, 10000); // 10秒超时

    // 存储超时定时器
    this.keepAliveTimers.set(clientId, connectTimeout);
  }

  handleMQTTData(clientId, buffer, socket) {
    while (buffer.length >= 2) {
      const packetType = (buffer[0] >> 4) & 0x0F;
      const remainingLength = buffer[1];
      
      // 检查是否有完整的包
      if (buffer.length < 2 + remainingLength) {
        break;
      }
      
      const packet = buffer.slice(0, 2 + remainingLength);
      buffer = buffer.slice(2 + remainingLength);
      
      if (packetType === 1) { // CONNECT
        console.log('收到CONNECT包，客户端:', clientId);
        this.sendConnAck(clientId, socket);
        // 清除连接超时
        const timeout = this.keepAliveTimers.get(clientId);
        if (timeout) {
          clearTimeout(timeout);
          this.keepAliveTimers.delete(clientId);
        }
      } else if (packetType === 8) { // SUBSCRIBE
        console.log('收到SUBSCRIBE包，客户端:', clientId);
        this.sendSubAck(clientId, socket, packet);
      } else if (packetType === 3) { // PUBLISH
        console.log('收到PUBLISH包，客户端:', clientId);
        this.handlePublish(clientId, packet);
      } else if (packetType === 12) { // PINGREQ
        console.log('收到PINGREQ包，客户端:', clientId);
        this.sendPingResp(clientId, socket);
      } else if (packetType === 14) { // DISCONNECT
        console.log('收到DISCONNECT包，客户端:', clientId);
        this.disconnectClient(clientId);
        return buffer;
      }
    }
    
    return buffer;
  }

  sendConnAck(clientId, socket) {
    if (socket && !socket.destroyed) {
      try {
        const connAck = Buffer.from([0x20, 0x02, 0x00, 0x00]);
        socket.write(connAck);
        console.log('发送CONNACK包，客户端:', clientId);
      } catch (error) {
        console.log('发送CONNACK错误:', error.message);
      }
    }
  }

  sendSubAck(clientId, socket, subscribePacket) {
    if (socket && !socket.destroyed) {
      try {
        // 解析订阅包获取包ID
        const packetId = subscribePacket.readUInt16BE(2);
        const subAck = Buffer.from([0x90, 0x03, packetId >> 8, packetId & 0xFF, 0x00]);
        socket.write(subAck);
        console.log('发送SUBACK包，客户端:', clientId, '包ID:', packetId);
      } catch (error) {
        console.log('发送SUBACK错误:', error.message);
      }
    }
  }

  sendPingResp(clientId, socket) {
    if (socket && !socket.destroyed) {
      try {
        const pingResp = Buffer.from([0xD0, 0x00]);
        socket.write(pingResp);
        console.log('发送PINGRESP包，客户端:', clientId);
      } catch (error) {
        console.log('发送PINGRESP错误:', error.message);
      }
    }
  }

  handlePublish(clientId, packet) {
    console.log('处理PUBLISH消息，客户端:', clientId);
    // 这里可以添加消息转发逻辑
    // 目前只是记录消息
  }

  disconnectClient(clientId) {
    const socket = this.clients.get(clientId);
    if (socket) {
      this.clients.delete(clientId);
      console.log('客户端断开:', clientId);
      
      // 清理定时器
      const timeout = this.keepAliveTimers.get(clientId);
      if (timeout) {
        clearTimeout(timeout);
        this.keepAliveTimers.delete(clientId);
      }
      
      if (!socket.destroyed) {
        socket.destroy();
      }
    }
  }
}

const broker = new StableMQTTBroker();
const server = net.createServer((socket) => broker.handleConnection(socket));

server.on('error', (error) => {
  console.log('服务器错误:', error.message);
});

// 监听所有网络接口
server.listen(1883, '0.0.0.0', () => {
  console.log('稳定MQTT代理启动在 0.0.0.0:1883');
  console.log('支持外网IP: 220.195.5.245:1883');
  console.log('已修复连接循环问题');
});

// 优雅关闭
process.on('SIGINT', () => {
  console.log('正在关闭MQTT代理...');
  server.close(() => {
    console.log('MQTT代理已关闭');
    process.exit(0);
  });
});
