import { motion, AnimatePresence } from 'framer-motion';
import { Building2, LogOut } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useDataStore } from '../store/dataStore';
import { logout as firebaseLogout } from '../config/firebase';
import socket from '../services/socket';

const CompanySetupModal = () => {
  const { user, logout } = useAuthStore();
  const resetStore = useDataStore((s) => s.resetStore);

  if (user?.companyName) return null;

  const handleLogout = async () => {
    await firebaseLogout();
    resetStore();
    if (socket.connected) socket.disconnect();
    logout();
  };

  return (
    <AnimatePresence>
      <div style={overlayStyle} role="dialog" aria-modal="true">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          style={modalStyle}
        >
          <div style={headerStyle}>
            <Building2 size={36} color="#3b82f6" style={{ marginBottom: 12 }} />
            <h2 style={{ fontSize: '22px', fontWeight: 'bold' }}>Organization Assignment Required</h2>
            <p style={{ color: '#94a3b8', fontSize: '14px', marginTop: 8 }}>
              Self-service organization joining is temporarily disabled pending verified invitation onboarding.
              Please contact an administrator to assign your account to an organization.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            style={{ ...submitBtnStyle, background: '#dc2626' }}
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

// ── Styles (Inline for modularity without external bloated CSS) ──
const overlayStyle = {
  position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
  background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)', zIndex: 9999,
  display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
};

const modalStyle = {
  background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: '24px', width: '100%', maxWidth: '440px', padding: '32px',
  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
};

const headerStyle = {
  textAlign: 'center', marginBottom: '24px'
};

const submitBtnStyle = {
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
  background: 'linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)', color: '#fff',
  border: 'none', borderRadius: '12px', padding: '14px', fontSize: '15px', fontWeight: '600',
  cursor: 'pointer', marginTop: '8px'
};

export default CompanySetupModal;
