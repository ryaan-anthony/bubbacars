# BubbaCars
A casual play game for Android and iPhone

Bubba is a puppy who likes cars. Wander an open island, touch any parked car or truck to hop in, and drive around with the other dogs. For young kids: no reading, no losing, no ads, no internet.

## Controls
- Hold a finger anywhere: Bubba, or his car, heads for it. Grab him to drag him directly.
- Tap a vehicle to get in. Tap it again for its trick. Tap Bubba and he barks.
- Tap the ground to hop out. High in the air, Bubba floats down with a parachute; on the water, he swims.
- Planes, helicopters and the balloon rise while he steers and land by themselves when he lets go. Boats stay on the lake.
- The newest finger is in charge, so a thumb that only holds the phone does not get in the way.

## Layout
- `game/` the whole game (Three.js, plain JavaScript, no build step). Serve this folder to play in a browser.
- `android/` a small full-screen app around it, which asks for no permissions.
- `ios/` the same for iPhone and iPad, as an Xcode project.
- `tools/build_sounds.py` rebuilds `game/snd`; sources are listed in `game/snd/CREDITS.txt`.
- `store/` artwork for a store listing.

## Get the app
On your phone, download `BubbaCars.apk` from the [latest release](https://github.com/ryaan-anthony/bubbacars/releases/latest) and open it. Pushing a tag such as `v1.1` tests and publishes a new one.

Every pull request and every push to `main` builds an APK: open the run under **Actions > Android** and download **BubbaCars-apk**. To build it locally, run `./gradlew assembleRelease` in `android/`.

`android/app/sideload.keystore` only signs builds for installing on your own devices, and its password is public. A Google Play release needs a separate private key that is never committed.

## Put it on an iPhone
Apple only allows apps on an iPhone that are signed with your own Apple account, so this takes a Mac with Xcode:
1. Open `ios/BubbaCars.xcodeproj`, select the **BubbaCars** target, and under **Signing & Capabilities** choose your team (a free Apple ID works).
2. Connect the iPhone, pick it at the top of the window, and press Run.
3. The first time, allow it on the phone: turn on **Settings > Privacy & Security > Developer Mode**, then trust your account under **Settings > General > VPN & Device Management**.

With a free Apple ID the app stops opening after 7 days until you press Run again. The paid Apple Developer Program removes that limit and is needed for TestFlight and the App Store.
