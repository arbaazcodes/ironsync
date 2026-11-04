import type { CapacitorConfig } from '@capacitor/cli';

// Loopback-only development target. Release packaging rejects this override.
const devServer = process.env.IRONSYNC_DEV_SERVER_URL;
if (devServer && !/^http:\/\/(localhost|127\.0\.0\.1):\d+\/?$/.test(devServer)) {
  throw new Error('Android development server must be a local loopback URL.');
}

const config: CapacitorConfig = {
  appId: 'com.ironsync.app',
  appName: 'IronSync',
  webDir: 'mobile-shell',
  loggingBehavior: 'debug',
  backgroundColor: '#F7F7F5',
  server: {
    url: devServer || 'https://www.ironsync.online/mobile',
    cleartext: Boolean(devServer),
    androidScheme: 'https',
    errorPath: 'offline.html',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#F7F7F5',
      androidSplashResourceName: 'ic_ironsync',
      androidScaleType: 'CENTER_INSIDE',
      showSpinner: false,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#F7F7F5',
    },
  },
};

export default config;
