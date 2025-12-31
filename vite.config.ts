import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import fs from 'node:fs'
import path from 'node:path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 8889,
    host: true,
    https: {
      key: fs.readFileSync(path.resolve(process.cwd(), 'certs/dev.key')),
      cert: fs.readFileSync(path.resolve(process.cwd(), 'certs/dev.crt')),
    },
    proxy: {
      '/api': {
        target: 'http://localhost:3005',
        changeOrigin: true,
        // 保留 /api 前缀，后端路由已挂载在 /api 下
      },
      '/ws': {
        // Use HTTP scheme; Vite handles WS upgrades when ws: true
        target: 'http://localhost:3005',
        changeOrigin: true,
        ws: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false, // 生产环境关闭sourcemap以减小包大小
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // 移除console.log
        drop_debugger: true,
      },
    },
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          antd: ['antd', '@ant-design/icons'],
          router: ['react-router-dom'],
          query: ['@tanstack/react-query', '@tanstack/react-query-devtools'],
          charts: ['echarts', 'echarts-for-react', 'recharts'],
          utils: ['lodash-es', 'dayjs', 'axios'],
        },
      },
    },
    chunkSizeWarningLimit: 1000, // 增加chunk大小警告阈值
  },
})
