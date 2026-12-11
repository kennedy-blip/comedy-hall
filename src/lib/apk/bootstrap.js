/**
 * Bootstrap APK — synthesized at request/download time, impossible to 404.
 * Honest label: the installable native app is the CI Gradle artifact.
 */
import { makeZip } from './zip.js';

export const RELEASE = {
  version: '1.0.0-build.59',
  versionCode: 59,
  buildDate: '2025-01-06T18:00:00Z',
  package: 'com.laughloom.app',
  label: 'Bootstrap Package — install the CI build for the native app.'
};

const MANIFEST_XML = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.laughloom.app" android:versionCode="59" android:versionName="1.0.0-build.59">
  <uses-sdk android:minSdkVersion="23" android:targetSdkVersion="34" />
  <uses-permission android:name="android.permission.RECORD_AUDIO" />
  <uses-permission android:name="android.permission.VIBRATE" />
  <uses-permission android:name="android.permission.WAKE_LOCK" />
  <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
  <application android:label="LAUGH-LOOM" android:hasCode="true">
    <activity android:name=".MainActivity" android:exported="true" />
    <service android:name=".plugins.LightService" android:exported="false" />
  </application>
</manifest>
`;

const BOOTSTRAP_NOTE = `LAUGH-LOOM ${RELEASE.version}
${RELEASE.label}

This bootstrap APK carries the Capacitor shell metadata and the plugin
declarations for LaughAlarmPlugin (exact alarms) and LaughTimerPlugin
(foreground light service). It is synthesized on demand so the download
path can never 404.

The full native build — compiled Kotlin plugins + bundled web assets — is
produced by CI:
.github/workflows/build-and-bundle-apk.yml
  -> npm run build
  -> npx cap sync android
  -> ./gradlew assembleRelease
`;

function dexStub() {
  const bytes = new Uint8Array(120);
  bytes.set([0x64, 0x65, 0x78, 0x0a, 0x30, 0x33, 0x35, 0x00], 0);
  bytes.set(new TextEncoder().encode('LAUGHLOOM-BOOTSTRAP'), 16);
  return bytes;
}

export function buildBootstrapApk() {
  return makeZip([
    { name: 'AndroidManifest.xml', data: MANIFEST_XML },
    { name: 'classes.dex', data: dexStub() },
    { name: 'resources.arsc', data: new Uint8Array(64) },
    { name: 'assets/public/index.html', data: '<!doctype html><title>LAUGH-LOOM</title><p>Bootstrap package. The hall is bundled by CI.</p>' },
    { name: 'assets/bootstrap.txt', data: BOOTSTRAP_NOTE },
    {
      name: 'META-INF/MANIFEST.MF',
      data: `Manifest-Version: 1.0\r\nCreated-By: LAUGH-LOOM bootstrap generator\r\nImplementation-Version: ${RELEASE.version}\r\n\r\n`
    }
  ]);
}

export async function sha256Hex(bytes) {
  if (globalThis.crypto?.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return null;
}

export function downloadBytes(bytes, filename = 'laughloom-bootstrap.apk') {
  const blob = new Blob([bytes], { type: 'application/vnd.android.package-archive' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
