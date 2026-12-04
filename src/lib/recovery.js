// "Password reset in progress" flag, saved on the phone.
// Verifying a reset code logs the user in, so App.js checks this flag at that moment
// and shows the New Password screen instead of the main app.
// Saved in storage so it also survives the app being closed mid-reset.
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'whatsup_password_reset_pending';

export async function markRecovery(on) {
  try {
    if (on) await AsyncStorage.setItem(KEY, '1');
    else await AsyncStorage.removeItem(KEY);
  } catch {}
}

export async function isRecoveryPending() {
  try {
    return (await AsyncStorage.getItem(KEY)) === '1';
  } catch {
    return false;
  }
}
