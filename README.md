# Character Forge

An offline-first mobile app for writers who build casts of characters using
classic storytelling archetypes. Create characters, tag them with archetypes
from established narrative frameworks (Jungian 12, Propp's dramatis personae,
Hero's Journey roles, Greek dramatic masks), write freeform notes, define typed
relationships, and explore the relationship web as a pan/zoom force-directed
graph.

Single user, single device. No accounts, no server, no network requests, no
analytics, no AI.

## Stack

- **Expo SDK 57** with prebuild (CNG) + a custom **dev client** (not Expo Go)
- **TypeScript** strict mode, **Expo Router** (typed routes)
- **Zustand** for state (persist middleware backed by a SQLite kv table)
- **expo-sqlite** for all relational data, with a versioned migrations runner
- **@shopify/react-native-skia** for the graph canvas,
  **react-native-gesture-handler** + **react-native-reanimated** for UI-thread
  pan/pinch/drag
- **d3-force** for layout simulation only
- **expo-file-system** / **expo-document-picker** / **expo-sharing** for JSON
  import/export and portrait storage
- **Catppuccin Mocha** design tokens (`src/theme/palette.ts` is the only file
  with hex literals)

## Running it

```bash
npm install
npm run android   # builds the dev client and launches on a device/emulator
npm run ios
```

Requires a normal Expo prebuild toolchain (Android SDK / Xcode). The `android/`
and `ios/` directories are generated — run `npx expo prebuild` if you need to
regenerate them.

## Building an APK

Two options:

- **CI (no local toolchain needed):** run the **Build Android APK** workflow
  (`.github/workflows/build-android.yml`) from the GitHub Actions tab — it runs
  `expo prebuild` + `gradlew assembleRelease` and uploads the APK as a build
  artifact. Pushing a `v*` tag additionally attaches the APK to a GitHub
  release.
- **Locally**, with the Android SDK installed:

  ```bash
  npm ci
  npx expo prebuild --platform android --no-install
  cd android && ./gradlew assembleRelease
  # → android/app/build/outputs/apk/release/app-release.apk
  ```

The release build is signed with the generated debug keystore (the React
Native template default), which is fine for sideloading and testing. For Play
Store distribution you'd need to configure a real upload keystore.

## Scripts

| Script | Purpose |
|---|---|
| `npm run typecheck` | `tsc --noEmit` (strict, no `any`, no `@ts-ignore`) |
| `npm run lint` | `expo lint` (eslint-config-expo) |
| `npm test` | Jest; the data layer runs against real SQLite via `node:sqlite` |

## Architecture notes

- `src/db/` — SqlDriver interface with an expo-sqlite implementation on device
  and a node:sqlite implementation in tests; migrations keyed on
  `PRAGMA user_version`; idempotent seeds for built-in archetype sets and
  relationship types.
- `src/data/` — typed repositories (projects, characters, archetypes,
  relationships, node positions, kv). Undirected relationships are stored in
  canonical order so A→B and B→A are the same edge; a partial unique index
  enforces at most one primary archetype per character.
- `src/graph/` — graph assembly (degree-scaled radii, parallel-edge fan-out),
  d3-force lifecycle (settle → freeze → persist; re-warm only on data change or
  explicit re-layout), fit-to-screen math, and gesture composition. Pan, pinch,
  and node drag never cross the JS bridge per frame.
- `src/io/` — versioned JSON export/import: schema, field-naming validator,
  schemaVersion upgrade path (`src/io/migrations.ts`), share/pick helpers.
- `src/app/` — Expo Router screens; `src/components/` — shared UI.
