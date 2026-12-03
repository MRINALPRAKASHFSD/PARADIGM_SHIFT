import { io } from 'socket.io-client';

const isLocal = typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const SOCKET_URL = isLocal ? 'http://localhost:5050' : '/';

export const socket = io(SOCKET_URL, {
  autoConnect: false,
  reconnection: true,
  auth: (cb) => {
    cb({ token: localStorage.getItem('token') || '' });
  },
});

export default socket;
