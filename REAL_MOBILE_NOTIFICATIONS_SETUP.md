# RailOpt AI — Real Mobile Push Notification System Setup & Demonstration Guide

> **Official Specification & Deployment Manual for Real Firebase Cloud Messaging (FCM) Integration**  
> *Targeted at RailOpt AI Hackathon Evaluation, Jury Demonstration, and Production Staging.*

---

## ⚠️ Core Security Mandate

1. **Backend-Only Credentials**: Firebase Admin SDK private keys and service account JSON files **MUST REMAIN STRICTLY ON THE BACKEND**.
2. **Never Commit Secrets**: Never expose `FIREBASE_PRIVATE_KEY` or service account files in Git, frontend Vite bundles, or public repositories.
3. **No Fake / Simulated Popups**: When configured, the system dispatches real FCM push messages directly to Google Cloud FCM servers, waking up registered physical Android phones.

---

## Architecture Flow

```
RailOpt AI Dashboard (Web)
       │
       ▼
Emergency / Alert Detection (Ghat Risk / Track Sensors / AI)
       │
       ▼
Alert Routing Engine (alert_engine.py / fcm_service.py)
       │
       ▼
Human-in-the-Loop Authorization ([REVIEW ALERT] / [AUTHORIZE & SEND])
       │
       ▼
FastAPI Notification API (/api/emergency/trigger)
       │
       ▼
Firebase Admin SDK (Backend Singleton)
       │
       ▼
Firebase Cloud Messaging (Google Cloud Gateway)
       │
       ▼
Registered Physical Android Device (RailOpt Mobile App)
       │
       ▼
System Notification Tray (🚨 RAILOPT AI — CRITICAL ALERT)
       │
       ▼
User Taps Notification → Opens Alert Details Screen
       │
       ▼
User Taps [ACKNOWLEDGE ALERT]
       │
       ▼
Backend Acknowledge API (/api/emergency/alerts/{id}/acknowledge)
       │
       ▼
Live Dashboard Updates Instantly: "2 / 4 ACKNOWLEDGED"
```

---

## 20-Step Exact Setup & Demonstration Workflow

### Step 1: Create Firebase Project
1. Navigate to the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project**.
3. Name your project: `railopt-ai-alerts` (or your preferred name).
4. Click **Continue** and finish project creation.

### Step 2: Enable Firebase Cloud Messaging
1. In Firebase Console, go to **Project Settings** (gear icon) > **Cloud Messaging** tab.
2. Under **Firebase Cloud Messaging API (V1)**, ensure the status is **Enabled**. If disabled, click the three dots and select **Manage API in Google Cloud Console**, then click **Enable**.

### Step 3: Register Android Application in Firebase
1. In the Firebase Console Project Overview, click the **Android** icon (`+ Add app`).
2. Set **Android package name** to:
   ```
   in.gov.indianrailways.railopt
   ```
3. Set App nickname to: `RailOpt AI Field Client`.
4. Click **Register app**.

### Step 4: Configure Firebase Android Application
1. The package name in `android/app/build.gradle.kts` is already set to `in.gov.indianrailways.railopt`.

### Step 5: Download Firebase Android Configuration File
1. In Firebase Console step 2, click **Download google-services.json**.
2. Save the downloaded file to your local computer.

### Step 6: Configure Android Project
1. Move the downloaded `google-services.json` into:
   ```bash
   railopt-ai/android/app/google-services.json
   ```
   *(A reference template is available at `android/app/google-services.json.example`).*

### Step 7: Create Firebase Backend Credentials
1. In Firebase Console, go to **Project Settings** > **Service accounts** tab.
2. Ensure **Firebase Admin SDK** is selected with runtime **Python**.
3. Click **Generate new private key**, then confirm **Generate key**.
4. A `.json` service account file will download (e.g., `railopt-ai-alerts-firebase-adminsdk-xxx.json`).

### Step 8: Add Backend Environment Variables
Open `backend/.env` and configure your credentials using **either** of the two supported methods:

#### Method A: Direct Environment Variables (Recommended for cloud/headless servers)
Open the downloaded `.json` file and copy the three fields into `backend/.env`:
```env
FIREBASE_PROJECT_ID=railopt-ai-alerts
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@railopt-ai-alerts.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC...\n-----END PRIVATE KEY-----\n"
```
*(Keep the quotation marks around the private key so `\n` linebreaks parse properly).*

#### Method B: Path to Service Account JSON
Place the JSON file in a secure location outside Git and set:
```env
FIREBASE_CREDENTIALS_PATH=/absolute/path/to/railopt-service-account.json
```

### Step 9: Install Dependencies
The required `firebase-admin` library is already installed in the virtual environment. To verify or reinstall:
```bash
cd backend
./venv/bin/pip install -r requirements.txt
```

### Step 10: Run Database Migration
The database migration automatically runs on startup. To verify manually:
```bash
cd backend
./venv/bin/python -c "from app.database import init_db; init_db(); print('Database initialized successfully!')"
```

### Step 11: Start RailOpt Backend
```bash
cd backend
./venv/bin/uvicorn app.main:app --port 8000 --host 0.0.0.0 --reload
```

### Step 12: Start RailOpt Frontend
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.

### Step 13: Install RailOpt Android Application
Open the `android/` folder in **Android Studio**:
1. Connect your physical Android phone via USB with **USB Debugging** enabled (or start an Android Virtual Device emulator).
2. Click **Run** (`Shift + F10`) to build and deploy `app-debug.apk` onto the physical device.

### Step 14: Register Device
1. Open the **RailOpt AI Alert** app on your physical phone.
2. If prompted, grant **Notification Permissions** (*Allow*).
3. In the app:
   - Select Role: `Station Master` (or `Section Controller` / `Engineering`).
   - Select Station: `Sakleshpur`.
   - Set Backend URL: `http://<YOUR_COMPUTER_LAN_IP>:8000` (e.g. `http://192.168.1.50:8000` for physical phone on Wi-Fi, or `http://10.0.2.2:8000` if using emulator).
4. Tap **[SYNC / REGISTER DEVICE WITH BACKEND]**.

### Step 15: Verify FCM Token
1. In the Android app, verify that the **FCM REGISTRATION TOKEN** displays a long token string.
2. In the web dashboard at `http://localhost:5173`, look at the **RailOpt AI Emergency & Mobile Push System** panel.
3. Verify that the device count reflects your device and reports `ONLINE`.

### Step 16: Send Test Notification
1. On the web dashboard, click **[TEST MOBILE NOTIFICATION]**.
2. Button updates to `SENDING...`, then displays `FCM SEND SUCCESS`.
3. Within 1–2 seconds, the physical Android phone chimes with:
   ```
   🚨 RAILOPT AI TEST
   Real mobile push notification test successful.
   ```

### Step 17: Trigger DEMO MODE Alert
1. On the web dashboard, click the red **[TRIGGER DEMO ALERT]** button.
2. The **Human-in-the-Loop Safeguard Dialog** opens:
   - Severity: `CRITICAL`
   - Location: `Sakleshpur → Subramanya Road`
   - Infrastructure: `Track / OHE / S&T`
   - Targeted Field Personnel: `4 Authorized Devices`

### Step 18: Verify Physical Phone Notification
1. Click **[AUTHORIZE & SEND REAL NOTIFICATION]** on the web dashboard.
2. The physical Android device vibrates with high-priority alarm sound and displays the heads-up notification:
   ```
   🚨 DEMO / TEST ALERT — RAILOPT AI — CRITICAL ALERT
   Track emergency detected near Sakleshpur–Subramanya Road. Immediate verification required.
   ```

### Step 19: Tap Notification
1. Tap the notification banner on the Android phone.
2. The phone immediately opens **Emergency Alert Details** screen:
   - **Alert ID**: `ALERT-XXXXXX`
   - **Location**: `Sakleshpur → Subramanya Road`
   - **Route**: `KSR Bengaluru → Hassan → Sakleshpur → Subramanya Road → Mangaluru`
   - **Severity**: `CRITICAL`
   - **Required Action**: `IMMEDIATE STOP AND INSPECT • VERIFY BLOCK WITH CONTROL ROOM`

### Step 20: Acknowledge Alert
1. On the physical phone, tap the large green button:
   ```
   [ACKNOWLEDGE ALERT]
   ```
2. The app confirms: `✓ ACKNOWLEDGED BY Station Master AT HH:MM:SS`.
3. Switch back to the web dashboard:
   The notification history ledger and telemetry updates in real-time:
   ```
   ALERT-XXXXXX | CRITICAL | Sakleshpur | 4 sent | 0 failed | 1 / 4 ACKNOWLEDGED
   ```

---

## Troubleshooting Guide

| Issue | Cause | Solution |
|---|---|---|
| **FCM STATUS: NOT CONFIGURED** | Missing `.env` variables or invalid service account JSON. | Open `backend/.env` and verify `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` are present without syntax errors. Restart backend. |
| **Invalid FCM Token / UnregisteredError** | App was uninstalled, re-installed, or token refreshed. | Open the mobile app and tap **[SYNC / REGISTER DEVICE WITH BACKEND]**. The backend automatically deactivates stale tokens and maps the new token. |
| **Notification Permission Denied** | Android 13+ (API 33+) requires explicit notification permission. | Go to Android **Settings > Apps > RailOpt AI Alert > Permissions > Notifications > Allow**. |
| **Phone Not Receiving Notification** | Physical phone not on the same Wi-Fi network as backend, or battery saver is throttling background sync. | 1. Ensure phone has internet access (FCM requires outbound Google Play Services connectivity).<br>2. In Android Settings, disable Battery Optimization for RailOpt AI Alert. |
| **Backend Unavailable from Phone** | Phone is calling `localhost` instead of computer LAN IP. | On physical phones, `localhost` refers to the phone itself. Find your computer's local IP (`ipconfig` on Windows, `ifconfig` or `ip a` on Mac/Linux, e.g. `192.168.1.15`), and enter `http://192.168.1.15:8000` in the app's Backend URL field. |
| **Firebase Authentication Error (`invalid_grant`)** | System clock skew on host computer or revoked service account. | Verify your computer's system time is synchronized with network time (NTP). If revoked, generate a fresh service account key in Firebase Console. |
| **Android Background Notification Issue** | App closed and notification does not sound. | The app implements `RailOptMessagingService` with `PRIORITY_MAX`, `CATEGORY_ALARM`, and a dedicated notification channel with high importance, ensuring notifications ring even when the screen is locked or app is in background. |

---

## Hackathon Jury Demonstration Quick Card

1. **Show Web Dashboard**: Point out `FCM: CONNECTED` and registered devices (`Station Master Sakleshpur`, `Control Room SBC`, `SSE P-Way`, `ERT Subramanya`).
2. **Open Demo Alert**: Click `[TRIGGER DEMO ALERT]` to demonstrate **AI Detection ➔ Risk Assessment ➔ Human Confirmation** pipeline.
3. **Authorize Dispatch**: Click `[AUTHORIZE & SEND REAL NOTIFICATION]`.
4. **Hold up Physical Phone**: Show physical Android device ringing with the notification in real time.
5. **Tap & Acknowledge**: Tap notification, show the detailed railway parameters, tap `[ACKNOWLEDGE ALERT]`.
6. **Live Dashboard Sync**: Point out the dashboard updating to `1 / 4 ACKNOWLEDGED` within seconds.
