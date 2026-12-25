import { NotificationBell } from '@/components/common/NotificationBell';
import { AdminNotificationBell } from '@/components/common/AdminNotificationBell';
import { useAuth } from '@/context/AuthContext';
import { motion } from 'framer-motion';

export function Navbar({ children }: { children?: React.ReactNode }) {
  const { currentUser, isAdmin } = useAuth();

  return (
    <header className="h-16 bg-white/70 backdrop-blur-xl border-b border-black/5 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30 shadow-sm">
      <div className="flex items-center">
        {children}
        <motion.h2
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="font-heading font-semibold text-dark hidden sm:block text-base"
        >
          Welcome{currentUser?.name ? `, ${currentUser.name}` : ''}
        </motion.h2>
      </div>
      <div className="flex items-center gap-2">
        {isAdmin ? <AdminNotificationBell /> : <NotificationBell />}
      </div>
    </header>
  );
}
