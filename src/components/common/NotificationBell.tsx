import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useAuth } from '@/context/AuthContext';
import type { Notification } from '@/types';
import { useRealtimeNotifications } from '@/hooks/useRealtimeNotifications';
import { motion, AnimatePresence } from 'framer-motion';

export function NotificationBell() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { notifications, unreadCount, markAsRead, markAllRead } = useRealtimeNotifications(currentUser?.id);

  if (!currentUser) return null;

  const handleNotificationClick = async (notif: Notification) => {
    if (!notif.isRead) {
      await markAsRead(notif.id);
    }
    if (notif.link) {
      navigate(notif.link);
      setOpen(false);
    } else {
      navigate(currentUser.role === 'guide' ? '/guide/notifications' : '/agency/notifications');
      setOpen(false);
    }
  };

  const handleMarkAllRead = async () => {
    await markAllRead();
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5 text-dark" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-danger text-white text-[10px] rounded-full flex items-center justify-center font-medium">
              {unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0 bg-white/95 backdrop-blur-xl border border-black/5 rounded-2xl shadow-elevated" align="end">
        <div className="flex items-center justify-between p-4 border-b border-black/5">
          <h4 className="font-heading font-semibold text-sm">Notifications</h4>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" className="text-xs h-7 text-primary hover:bg-primary/10 rounded-lg" onClick={handleMarkAllRead}>
              Mark all read
            </Button>
          )}
        </div>
        <div className="max-h-64 overflow-y-auto">
          <AnimatePresence>
            {notifications.length === 0 ? (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center text-sm text-neutral py-6"
              >
                No notifications
              </motion.p>
            ) : (
              notifications.slice(0, 5).map((notif, i) => (
                <motion.div
                  key={notif.id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => handleNotificationClick(notif)}
                  className={`p-3.5 border-b border-black/5 hover:bg-cream/50 cursor-pointer transition-colors duration-200 ${
                    !notif.isRead ? 'border-l-[3px] border-l-primary bg-primary/[0.03]' : ''
                  }`}
                >
                  <p className="text-sm font-semibold text-dark">{notif.title}</p>
                  <p className="text-xs text-neutral line-clamp-2 mt-1 leading-relaxed">{notif.message}</p>
                  {notif.link && (
                    <p className="text-[10px] text-primary mt-1 font-medium">Click to view →</p>
                  )}
                  <p className="text-[10px] text-neutral mt-1 font-medium">
                    {new Date(notif.createdAt).toLocaleDateString()}
                  </p>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
        <div className="p-2 border-t border-black/5">
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs text-primary hover:bg-primary/5 rounded-lg"
            onClick={() => {
              navigate(currentUser.role === 'guide' ? '/guide/notifications' : '/agency/notifications');
              setOpen(false);
            }}
          >
            View all notifications
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
