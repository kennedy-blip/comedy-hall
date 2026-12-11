# Android shell — LAUGH-LOOM

The native layer is two Capacitor plugins plus a `BridgeActivity` registration:

| File | Responsibility |
| --- | --- |
| `plugins/LaughAlarmPlugin.kt` | Exact alarms (`setExactAndAllowWhileIdle`), persisted alarm store, boot reschedule, high-importance bucket-call notifications. |
| `plugins/LaughTimerPlugin.kt` | Foreground `LightService`: `PARTIAL_WAKE_LOCK`, persistent chronometer notification, `VibrationEffect` zone patterns (green pulse / yellow double / red long), `lightZone` events to JS. |
| `MainActivity.kt` | Registers both plugins before `super.onCreate`. |
| `src/main/AndroidManifest.xml` | Permissions (`RECORD_AUDIO`, `VIBRATE`, `WAKE_LOCK`, `FOREGROUND_SERVICE`, `SCHEDULE_EXACT_ALARM`, `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`), service + receivers. |

## How CI assembles it

The web build is the source of truth. CI runs `npx cap add android`, then copies
this plugin directory + `MainActivity.kt` + `AndroidManifest.xml` into the generated
project, then `./gradlew assembleRelease`. That keeps the repo free of a checked-in
Gradle wrapper while the plugins themselves are complete implementations.

`bootstrap APK` downloads from the Download Hub are the honest bootstrap package —
the real native build is the CI artifact.
