// ============================================================
// Legacy Root Auth Configuration — Contained (Phase 1)
// ============================================================
export const app = null;
export const auth = null;
export const googleProvider = null;
export const FIREBASE_CONFIGURED = false;

export async function signInWithGooglePlatform() {
  return { success: false, error: 'Google authentication is temporarily unavailable.' };
}

export async function loginWithEmail() {
  return { success: false, error: 'Legacy root frontend is deprecated; use frontend-employee.' };
}

export async function registerWithEmail() {
  return { success: false, error: 'Public self-registration is temporarily disabled.' };
}

export async function loginWithGoogle() {
  return { success: false, error: 'Google authentication is temporarily unavailable.' };
}

export async function loginWithMicrosoft() {
  return { success: false, error: 'Microsoft login is not available.' };
}

export async function resetPassword() {
  return { success: false, error: 'Self-service password reset is not available.' };
}

export async function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('auth-storage');
  return { success: true };
}

export async function handleAuthRedirectResult() {
  return { success: true, user: null };
}

export default app;
