# Karlo — the Android file
A thin shell (Trusted Web Activity): it opens https://karloworld.com/studio.html full screen in the phone's own browser, so site updates reach it by themselves.
Build: `.github/workflows/karlo-android.yml` (on a change here) makes an UNSIGNED file on the branch `app-build`; it is signed by hand with the owner's key and put to `assets/app/karlo.apk`.
The key is never in the repository. `/.well-known/assetlinks.json` holds its public fingerprint: without it the app shows the browser's address line. A new version must have a higher versionCode and the SAME key.
