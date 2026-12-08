# Dependency patches

Applied automatically by `patch-package` via the `postinstall` script.

- `react-native-css-interop+0.2.7.patch` — NativeWind registers every RN core component,
  including the deprecated `ImageBackground`. Accessing that export logs a deprecation
  warning on every bundle. We never use `ImageBackground` with `className`, so the patch
  removes only that one registration.
