# Changelog

## 1.1.1 (2026-12-30)

### Fixed

- The installed `secretsweep` command (`npx secretsweep`, or a script in `package.json`) now runs on macOS and Linux. npm starts it through a link, which the command did not recognise, so it printed nothing, scanned nothing and exited with code 0. If you relied on it in a check, run it again with this version. The library functions were not affected.
- Type declarations now cover the CommonJS entry point and pattern-only detectors under node16 module resolution.
