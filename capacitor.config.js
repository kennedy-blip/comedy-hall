/** @type {import('@capacitor/cli').CapacitorConfig} */
export default {
  appId: 'com.laughloom.app',
  appName: 'LAUGH-LOOM',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: { allowMixedContent: false, backgroundColor: '#0b0b10' },
  plugins: {
    LaughAlarm: { exactAlarms: true },
    LaughTimer: { foregroundService: true }
  }
};
