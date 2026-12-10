# Gesture Wand

Gesture Wand is a camera-assisted pointer prototype designed to track a physical wand and map its movement to an on-screen pointer.

## Branches

- `main`: preserved V5.2 prototype.
- `release/android-v6`: isolated V6 development and Android packaging scaffold.

## V6 development status

The V6 branch now connects a foreground-shape tracker to the live camera pipeline. It captures a clean background frame, segments foreground changes, finds elongated connected components, estimates the object's two axis endpoints, and draws a confidence overlay. The UI is still based on the V5.2 interface; calibration validation and reliable physical-tip identification remain under development. The tracker has automated unit tests and web/Android build workflows, but a successful Actions run and on-device validation have not yet been confirmed.

See:
- [V6 implementation plan](docs/V6_IMPLEMENTATION_PLAN.md)
- [Android bootstrap guide](docs/ANDROID_BOOTSTRAP.md)
- [Android phone visual test](docs/PHONE_VISION_TEST.md)

## Local development

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Create the production web build:

```bash
npm run build
```

Generate and open the native Android project:

```bash
npx cap add android
npx cap sync android
npx cap open android
```

The generated Android project must be reviewed and committed before native builds can be reproduced by the team. Never commit signing keys, passwords, or local SDK paths.

## Release status

This repository does not yet contain a validated V6 Android app or a signed Play Store AAB. A successful web build alone is not a release candidate.


## Gesture Wand V7.1 · laboratorio de prueba

La rama `feature/v7.1-precision-calibration` incorpora un laboratorio dentro de la app para probar selección con la varita, botones y menús, volumen visual simulado y marcador de llamada ficticia. No controla el volumen del sistema ni realiza llamadas reales.

El APK Android de depuración se publica como artefacto de GitHub Actions cuando el flujo Android termina correctamente. Mantén instalada la versión V6 hasta validar V7.1 en el dispositivo.

El proceso de generación Android utiliza el runner Ubuntu 24.04 para mejorar la compatibilidad del SDK.

CI Android fija explícitamente platform-tools, Android API 35 y Build Tools 35.0.0.
