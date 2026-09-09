PLAN BUDDY — SETTINGS NULLABILITY FIX

Apply on top of the flexible-space lifecycle patch.

This fixes TypeScript closure narrowing in SettingsPage by snapshotting the
already-validated workspace value instead of using non-null assertions.

Apply:
Expand-Archive -Path C:\Users\Predator\Downloads\plan-buddy-settings-nullability-fix.zip -DestinationPath . -Force

Then run:
npm run typecheck
npm run lint
npm run build
