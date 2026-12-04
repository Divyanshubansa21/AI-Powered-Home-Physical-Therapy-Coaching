# AI Physio Coach

## Standalone phone apps

**Android:** transfer `release/Physio-Coach.apk` to an Android phone running Android 8 or newer with a current Android System WebView. Open the APK, approve installation and allow camera access when starting a workout. The app includes the pose model and saves history on that phone. It requests only camera permission. You can turn the PC off before the first workout.

**iPhone home screen:** start `.\start.cmd mobile` for initial setup. Connect to the PC's Wi-Fi, trust its public certificate as described below, and open the printed **iPhone offline setup** link in Safari. Choose Share → Add to Home Screen, enable **Open as Web App** if offered, and launch the new icon while the PC is still running. Wait for **Ready offline** in the home-screen app. You can then shut down the PC. If iOS clears site data, repeat the download. Workout history stays in the installed app's storage.

**Native iPhone build:** extract `release/Physio-Coach-iPhone-Xcode.zip` on a Mac. Open `PhysioCoach.xcodeproj` in Xcode, choose your signing team and a unique bundle identifier, select your iPhone, then Run. The SwiftUI app uses Apple's built-in Vision pose detection and supports iOS 16 or newer. [Apple device signing guide](https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices)

The standalone versions start with their own workout history. The desktop and connected mobile dashboard below continue to use the PC database.

### Rebuild the Android package

Install the frontend dependencies with `npm --prefix frontend ci`, then run `npm --prefix frontend/standalone ci` and `npm --prefix frontend/standalone run build`. Run `python mobile/android/build.py --jdk <JDK-17-directory> --tools <Android-SDK-build-tools-35.0.0-directory> --platform <path-to-android-35/android.jar>` on Windows. The APK is written to `release`. Keep a private backup of the app's signing identity in `%LOCALAPPDATA%\AI Physio Coach\android-signing` to sign future updates.

## Run on Windows

Install Python 3.11 and Node.js 22 or newer with npm. From the project folder run:

```powershell
.\start.cmd
```

The launcher installs the project dependencies and starts both servers. Open [the dashboard](http://localhost:3000) and wait for **Backend Online**. Keep the launcher running while using the dashboard. Press Ctrl+C in its terminal to stop it.

1. Select **Squat** or **Bicep Curl** and click **Start Session**. Allow browser camera access when prompted. **Start Camera** lets you check the framing first.
2. For squats, keep your hip, knee and ankle visible. For curls, keep your shoulder, elbow and wrist visible. A repetition counts when you return from the bent position.
3. Click **Stop Session** to save your workout. **Stop Camera** also finishes an active session. The history shows completed repetitions, their average score, duration and feedback count. **Reset** clears the idle dashboard.

The browser sends frames to the local Python API on port 8000. MediaPipe processes them in memory. Workout summaries are stored in `physio_coach.db` at the project root.

## Use a phone on the same Wi-Fi

Run `.\start.cmd mobile` on the PC. Mobile mode uses OpenSSL from Git for Windows or PATH. It builds the dashboard, starts an HTTPS listener on port 3443, and uses the same workout database as the desktop dashboard.

1. Connect the phone and PC to the same Wi-Fi.
2. Transfer the public `phone-ca.crt` file printed by the launcher to the phone. On Android, search Settings for **Install a certificate**, choose **CA certificate**, and select the file. On iPhone, install the downloaded profile in Settings, then enable **AI Physio Coach phone access** under **Settings > General > About > Certificate Trust Settings**. [Apple certificate instructions](https://support.apple.com/en-us/102390)
3. Open the launcher's private phone link in Safari or Chrome, select an exercise, and tap **Start Session**. Allow camera access.
4. Press Ctrl+C in the mobile launcher to stop phone access. Each launch prints a fresh private link. You can reuse the certificate while the PC's Wi-Fi address and certificate remain the same.

If your PC has a VPN or multiple adapters, pass its Wi-Fi IPv4 address explicitly, for example `.\start.cmd mobile 192.168.1.20`. If the phone cannot connect, check whether the Wi-Fi permits connections between devices and whether Windows Firewall allows TCP 3443 on that network.

### Install on Android

Open the trusted private phone link in Chrome. Tap **Install** in the dashboard when offered, or use Chrome's menu and choose **Add to home screen** then **Install** if prompted. Launch **Physio Coach** from your home screen. Camera analysis and history need a connection to the running PC. After restarting mobile mode, open the fresh private link in Chrome to pair again.

## Standalone camera mode

The existing desktop camera workflow is also available. With the servers running and the browser camera stopped, run `.\.venv\Scripts\python.exe -m ai_engine.pose.pose_detector` in a second terminal. Press Esc in the camera window to finish. The idle dashboard displays updates from this mode.

