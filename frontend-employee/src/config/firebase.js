// ============================================================
// Auth Configuration — Backend API (Phase 1 Containment)
// ============================================================
import api from '../services/api';

export const app = null;
export const auth = null;
export const googleProvider = null;
export const FIREBASE_CONFIGURED = false;

export async function signInWithGooglePlatform() {
  return {
    success: false,
    error: 'Google authentication is temporarily unavailable pending server-side token verification.',
  };
}

export async function loginWithEmail(email, password) {
  try {
    const { data } = await api.post('/auth/login', { email, password });
    return {
      success: true,
      user: {
        uid: data.user._id,
        email: data.user.email,
        displayName: data.user.name,
        name: data.user.name,
        role: data.user.role,
        department: data.user.department,
        designation: data.user.designation,
        employeeId: data.user.employeeId,
        photoURL: data.user.avatar || null,
        ...data.user,
      },
      token: data.token,
      refreshToken: null,
    };
  } catch (error) {
    const msg = error.response?.data?.error || 'Login failed. Check your credentials.';
    return { success: false, error: msg };
  }
}

export async function registerWithEmail() {
  return {
    success: false,
    error: 'Public self-registration is temporarily disabled pending invitation-based onboarding.',
  };
}

export async function loginWithMicrosoft() {
  return { success: false, error: 'Microsoft login is not available. Please use email/password.' };
}

export async function resetPassword() {
  return {
    success: false,
    error: 'Self-service password reset is not available in this legacy build. Contact an administrator.',
  };
}

export async function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('auth-storage');
  localStorage.removeItem('employee-data');
  return { success: true };
}

export async function handleAuthRedirectResult() {
  return { success: true, user: null };
}

export async function getUserData() {
  try {
    const { data } = await api.get('/auth/me');
    return { success: true, data: data.user };
  } catch {
    return { success: false, error: 'Failed to fetch user data.' };
  }
}

export async function updateUserProfile(uid, profileData) {
  try {
    await api.put(`/employees/${uid}`, profileData);
    return { success: true };
  } catch {
    return { success: false, error: 'Failed to update profile.' };
  }
}

export default app;
