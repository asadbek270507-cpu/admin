# cam_school_admin (All-in-one)

Expo React Native Admin app + Cloud Functions (us-central1).

## Install (pin versions, avoid ERESOLVE)
```bash
npm install --save-exact @react-navigation/native@6.1.18 @react-navigation/bottom-tabs@6.6.1 @react-navigation/native-stack@6.9.25 react-native-screens@3.31.1 react-native-safe-area-context@4.10.5
npm install
```

If Windows npm still shows ERESOLVE:
```bash
npm config set legacy-peer-deps true
npm install
```

## Firebase config
Edit `firebase.js` and paste your real config.

## Cloud Functions
```bash
firebase deploy --only functions
firebase functions:list
# should show: createTeacherAccount, resetTeacherPassword, setTeacherStatus, deleteTeacherAccount (us-central1)
```

## Run app
```bash
expo start --clear
```
