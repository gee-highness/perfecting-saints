import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.biblereader.offline',
  appName: 'Bible Reader',
  webDir: 'dist',
  server: { androidScheme: 'https', iosScheme: 'capacitor' },
  android: { allowMixedContent: false },
  plugins: {
    SplashScreen: { launchShowDuration: 0, backgroundColor: '#1a1614' },
  },
};

export default config;
