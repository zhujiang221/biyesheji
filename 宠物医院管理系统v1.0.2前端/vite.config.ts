import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path' // 导入path模块，规范路径解析

// 提取代理目标常量，简化配置，便于后续维护
const PROXY_TARGET = 'http://localhost:8186'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      // 关键：使用path.resolve规范路径，避免不同系统的路径问题
      '@': path.resolve(__dirname, 'src')
    }
  },
  server: {
    host: '0.0.0.0', // 允许局域网访问（手机/其他电脑可访问）
    port: 5173, // 优先使用5173端口
    strictPort: false, // 端口被占用时自动切换到空闲端口（解决端口占用问题）
    // 确保前端资源不被代理拦截
    fs: {
      strict: false
    },
    proxy: {
      // Login and authentication
      '/login': {
        target: PROXY_TARGET,
        changeOrigin: true
      },
      '/logout': {
        target: PROXY_TARGET,
        changeOrigin: true
      },
      '/regist': {
        target: PROXY_TARGET,
        changeOrigin: true
      },
      '/doRegist': {
        target: PROXY_TARGET,
        changeOrigin: true
      },
      '/sendEmailCode': {
        target: PROXY_TARGET,
        changeOrigin: true
      },
      '/sendResetPasswordCode': {
        target: PROXY_TARGET,
        changeOrigin: true
      },
      '/resetPassword': {
        target: PROXY_TARGET,
        changeOrigin: true
      },
      '/captcha': {
        target: PROXY_TARGET,
        changeOrigin: true
      },
      // Admin APIs（排除前端路由）
      '^/admin/(?!roles$|pages$|users$|user-role$).*': {
        target: PROXY_TARGET,
        changeOrigin: true
      },
      // User APIs（排除前端路由）
      '^/user/(?!pets$|apply$|standards$|pet-daily$|notices$|diagnosis$|tj-apply$|tj-daily$|assess$|profile$|change-password$).*': {
        target: PROXY_TARGET,
        changeOrigin: true
      },
      // Doctor APIs（排除前端路由）
      '^/doctor/(?!apply$|diagnosis$|pet-daily$|notices$|standards$|tj-apply$|tj-daily$|free-time$).*': {
        target: PROXY_TARGET,
        changeOrigin: true
      },
      // Health APIs
      '/health': {
        target: PROXY_TARGET,
        changeOrigin: true
      },
      // File upload
      '/upload': {
        target: PROXY_TARGET,
        changeOrigin: true
      },
      // Static resources from backend
      '/imgs': {
        target: PROXY_TARGET,
        changeOrigin: true,
        bypass(req, res, options) {
          if (req.url && (req.url.includes('?import') || req.url.includes('?url') || req.url.includes('?raw'))) {
            return req.url;
          }
          const accept = req.headers.accept || '';
          if (accept.includes('text/javascript') || accept.includes('application/javascript') || accept.includes('module')) {
            return req.url;
          }
        }
      },
      '/css': {
        target: PROXY_TARGET,
        changeOrigin: true
      },
      '/js': {
        target: PROXY_TARGET,
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
})