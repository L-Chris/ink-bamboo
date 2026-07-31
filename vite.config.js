import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '0.0.0.0', // 监听所有网卡，局域网其他设备可访问
    port: 5173,
    // 允许任意 Host 头访问（含其他机器的 IP / hostname）。
    // 注意：这会关闭 Vite 的 DNS-rebinding 保护，仅适用于受信任的开发/内网环境。
    allowedHosts: true,
  },
  build: {
    target: 'es2020',
  },
});
