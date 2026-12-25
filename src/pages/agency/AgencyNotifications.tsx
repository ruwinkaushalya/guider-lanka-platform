import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useRealtimeNotifications } from '@/hooks/useRealtimeNotifications';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { Info, CheckCircle, AlertTriangle, XCircle, ExternalLink } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'react-hot-toast';
import type { Notification } from '@/types';

const typeIcons = {
  info: Info,
  success: CheckCircle,
  warning: AlertTriangle,
  error: XCircle,
};

const typeColors = {
  info: 'text-blue-600 bg-blue-50',
  success: 'text-success bg-success/10',
  warning: 'text-warning bg-warning/10',
  error: 'text-danger bg-danger/10',
};

export function AgencyNotifications() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { notifications, markAsRead, markAllRead } = useRealtimeNotifications(currentUser?.id);

  const handleMarkAsRead = async (id: string) => {
    await markAsRead(id);
    toast.success('Marked as read');
  };

  const handleMarkAllRead = async () => {
    await markAllRead();
    toast.success('All notifications marked as read');
  };

  const handleNotificationClick = async (notif: Notification) => {
    if (!notif.isRead) {
      await markAsRead(notif.id);
    }
    if (notif.link) {
      navigate(notif.link);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-bold text-slate-900">Notifications</h1>
        <Button variant="outline" size="sm" onClick={handleMarkAllRead} className="border-primary text-primary hover:bg-primary/5 shadow-sm hover:shadow-glow transition-all duration-300 hover:-translate-y-0.5">
          Mark All as Read
        </Button>
      </div>

      {notifications.length === 0 ? (
        <EmptyState title="No notifications" message="You have no notifications yet." />
      ) : (
        <div className="bg-white rounded-2xl shadow-elevated border border-slate-200/60 divide-y divide-slate-200/50">
          {notifications.map((notif, index) => {
            const Icon = typeIcons[notif.type] || Info;
            const clickable = !!notif.link;
            return (
              <motion.div
                key={notif.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                onClick={() => handleNotificationClick(notif)}
                className={`p-4 flex items-start gap-3 transition-colors hover:bg-slate-50/50 ${
                  !notif.isRead ? 'border-l-2 border-l-primary bg-primary/[0.03]' : ''
                } ${clickable ? 'cursor-pointer' : ''}`}
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${typeColors[notif.type]}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-sm ${!notif.isRead ? 'font-semibold' : 'font-medium'} text-slate-900`}>
                      {notif.title}
                    </p>
                    <span className="text-[10px] text-slate-500 whitespace-nowrap">
                      {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mt-0.5">{notif.message}</p>
                  <div className="flex items-center gap-3 mt-2">
                    {clickable && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-primary font-medium">
                        <ExternalLink className="w-3 h-3" />
                        Click to open
                      </span>
                    )}
                    {!notif.isRead && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMarkAsRead(notif.id);
                        }}
                        className="text-[10px] text-slate-400 hover:text-primary transition-colors"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
