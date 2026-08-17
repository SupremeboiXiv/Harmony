import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';

const authMessages = {
  'auth/email-already-in-use': 'An account already exists for this email address. Try signing in instead.',
  'auth/invalid-credential': 'The email address or password is incorrect.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/missing-password': 'Enter your password.',
  'auth/network-request-failed': 'The network request failed. Check your connection and try again.',
  'auth/operation-not-allowed': 'Email and password sign-in is not enabled in Firebase.',
  'auth/requires-recent-login': 'Please sign out, sign in again, and retry this action.',
  'auth/too-many-requests': 'Too many attempts were made. Wait a little and try again.',
  'auth/user-disabled': 'This account has been disabled. Contact an administrator.',
  'auth/weak-password': 'Use a stronger password with at least 8 characters.',
  'auth/credential-already-in-use': 'This email account is already connected to another user.'
};

export function getAuthErrorMessage(error) {
  return authMessages[error?.code] || error?.message || 'We could not complete that request.';
}

export function signInUser(auth, email, password) {
  return signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
}

export async function createHarmonyUser({ auth, displayName, email, password }) {
  const normalizedName = displayName.trim();
  const normalizedEmail = email.trim().toLowerCase();
  const emailCredential = EmailAuthProvider.credential(normalizedEmail, password);
  const existingUser = auth.currentUser;
  const credential = existingUser?.isAnonymous
    ? await linkWithCredential(existingUser, emailCredential)
    : await createUserWithEmailAndPassword(auth, normalizedEmail, password);

  await updateProfile(credential.user, { displayName: normalizedName });
  await credential.user.getIdToken(true);

  await sendEmailVerification(credential.user);
  return { credential, normalizedName, normalizedEmail };
}

export function resendVerificationEmail(user) {
  if (!user) throw new Error('Sign in before requesting another verification email.');
  return sendEmailVerification(user);
}

export async function refreshSignedInUser(user) {
  if (!user) throw new Error('Your sign-in session is no longer available.');
  await reload(user);
  await user.getIdToken(true);
  return user;
}

export async function requestPasswordReset(auth, email) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) throw Object.assign(new Error('Enter your email address first.'), { code: 'auth/invalid-email' });
  await sendPasswordResetEmail(auth, normalizedEmail);
}
