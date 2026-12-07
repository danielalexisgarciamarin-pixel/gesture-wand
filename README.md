# Gesture Wand

Gesture Wand is a camera-assisted pointer prototype designed to track a physical wand and map its movement to an on-screen pointer.

## Branches

- `main`: preserved V5.2 prototype.
- `release/android-v6`: isolated V6 development and Android packaging scaffold.

## V6 development status

The current V6 branch includes a technical implementation plan, a Vite build setup, a Capacitor Android configuration, and a GitHub Actions web-build workflow. The current user interface is still the V5.2 prototype while the V6 tracking and calibration engine is developed and tested.

See:
- [V6 implementation plan](docs/V6_IMPLEMENTATION_PLAN.md)
- [Android bootstrap guide](docs/ANDROID_BOOTSTRAP.md)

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
