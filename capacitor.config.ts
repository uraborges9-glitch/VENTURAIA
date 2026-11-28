import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'br.com.venturaia.terminal',
  appName: 'VenturIA',
  webDir: 'out',
  server: {
    // Aponta diretamente para o motor central VenturIA hospedado em produção
    url: process.env.VENTURA_API_URL || 'https://venturaai-94ei87.app.builtwithrocket.new/terminal',
    cleartext: false,
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
