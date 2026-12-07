# Gesture Wand V6 — Android bootstrap

## Current implementation status

The repository currently contains the V5.2 web prototype. This commit adds the first Android packaging scaffold; it does **not** yet implement the V6 vision engine, nor does it produce a signed APK/AAB.

## Requirements

- Node.js 20 or newer
- npm
- Android Studio and Android SDK
- Java version supported by the installed Android Gradle Plugin

## Local setup

From the repository root:

```bash
npm install
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

The first `cap add android` command generates the native `android/` project. Commit that generated project after reviewing it. Do not commit signing keys, passwords, or `local.properties`.

## Camera and sensor validation

Before release, test on physical Android devices:
- Camera permission request and denial/retry paths
- Front camera preview and lifecycle pause/resume
- Device orientation/motion permission and sensor availability
- App background/foreground transitions
- Camera cleanup when leaving the app
- Offline startup and low-memory behavior

The current HTML prototype requests camera access from its own JavaScript. Confirm the behavior inside the Capacitor WebView and add native permission configuration only after testing the generated Android project.

## Build validation

GitHub Actions runs `npm install` and `npm run build` for pushes and pull requests. A successful web build is not equivalent to a successful Android build.

## Release gate

Do not publish to Google Play until the native Android project is committed, physical-device tests pass, privacy disclosures are complete, and a signed Android App Bundle is produced and reviewed.
