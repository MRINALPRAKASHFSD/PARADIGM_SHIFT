import { io } from 'socket.io-client';

const isLocal = typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const SOCKET_URL = isLocal ? 'http://localhost:5050' : '/';

export const socket = io(SOCKET_URL, {
  autoConnect: false,
  reconnection: true,
  auth: (cb) => {
    let token = '';
    try {
      const parsed = JSON.parse(localStorage.getItem('admin-auth-storage') || '{}');
      token = parsed?.state?.token || '';
    } catch {
      token = '';
    }
    cb({ token });
  },
});

export default socket;
