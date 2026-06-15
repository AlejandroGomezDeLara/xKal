import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.xkal.app',
  appName: 'xKal Pro',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 300,
      backgroundColor: '#020617',
      showSpinner: false,
    },
  },
};

export default config;
