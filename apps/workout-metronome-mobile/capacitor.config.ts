import type { CapacitorConfig } from '@capacitor/cli';

export default {
  appId: 'com.minotree.workoutmetronome',
  appName: '모두의 비트',
  webDir: 'dist',
  plugins: {
    SystemBars: { style: 'DARK', insetsHandling: 'native' },
  },
} satisfies CapacitorConfig;
