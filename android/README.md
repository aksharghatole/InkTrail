# InkTrail Android

Local-first Brave chapter tracker. Approve exact website hostnames and enable InkTrail in Android Accessibility settings. The app checks the address bar on Brave window/content changes, throttled to one scan per second. No scroll events, reading time, page-body inspection or internet permission. Opening a chapter is not proof of completion.

## Install and update

Debug APKs are available in Android detection probe Actions artifacts. Debug signing keys may differ across runs. Export a library backup before uninstalling or switching signing keys. Android may require Allow restricted settings in app info for sideloaded apps.

For stable updates, use the **Android signed APK** workflow on main. Generate and retain your own private signing key on a trusted computer:

```sh
keytool -genkeypair -keystore inktrail-release.p12 -storetype PKCS12 -alias inktrail -keyalg RSA -keysize 3072 -validity 10000
```

In repository Settings → Secrets and variables → Actions, add:
- INKTRAIL_KEYSTORE_BASE64: base64 encoding of the keystore file (PowerShell: [Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path 'inktrail-release.p12'))))
- INKTRAIL_STORE_PASSWORD: keystore password
- INKTRAIL_KEY_PASSWORD: key password (same for PKCS12)
- INKTRAIL_KEY_ALIAS: inktrail

Never commit the keystore or passwords. Keep an encrypted offline copy. Run the signed workflow on main and download InkTrail-signed. Use the same key for all subsequent updates. The first switch from a debug APK requires backup, uninstall, install and restore. Reapprove websites and enable Accessibility again. Do not share signing secrets in chat.

## Library

Search, rename, correct last chapter, delete, view visited chapters and open last chapter in Brave. Export/restore JSON through Android's document picker. Restore replaces the library after confirmation, not approved hosts. Backups are plaintext. UUID-only and query-only chapter URLs are not supported yet; live compatibility varies by website. Desktop synchronization is not implemented.

### Database migration staging

A SQLite storage prototype stores each series separately, preserving its complete JSON payload. Snapshot import is transactional and the original preferences are not modified. It is deliberately not connected to live tracking yet. Before activation, verify round-trip equivalence, rollback, interrupted migration, and upgrades on Android; then route all reads and writes through a single repository. Do not delete the legacy library until migration is verified. Chapter history normalization is a later step.
