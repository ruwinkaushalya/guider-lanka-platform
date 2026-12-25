import { useState, useEffect, useCallback, useRef } from 'react';
import {
  collection,
  query,
  where,
  onSnapshot,
  updateDoc,
  doc,
  writeBatch,
  getDocs,
  type Timestamp,
} from 'firebase/firestore';
import { db, isFirebaseInitialized } from '@/services/firebase';
import { notificationDB } from '@/services/mockDatabase';
import type { Notification } from '@/types';
import { toast } from 'react-hot-toast';

function fromFirestoreData<T>(
  docId: string,
  data: Record<string, unknown>
): T {
  const result: Record<string, unknown> = { id: docId };
  for (const [key, value] of Object.entries(data)) {
    if (
      value &&
      typeof value === 'object' &&
      'toDate' in value &&
      typeof (value as Timestamp).toDate === 'function'
    ) {
      result[key] = (value as Timestamp).toDate();
    } else {
      result[key] = value;
    }
  }
  return result as T;
}

export interface UseRealtimeNotificationsReturn {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  markAsRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

export function useRealtimeNotifications(
  recipientId: string | undefined
): UseRealtimeNotificationsReturn {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const isInitialLoadRef = useRef(true);

  useEffect(() => {
    if (!recipientId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      isInitialLoadRef.current = true;
      return;
    }

    if (!isFirebaseInitialized) {
      isInitialLoadRef.current = true;
      Promise.resolve().then(() => {
        const notifs = notificationDB.getByRecipientId(recipientId);
        // Sort client-side for consistency with Firebase path
        notifs.sort((a, b) => {
          const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return dateB - dateA;
        });
        setNotifications(notifs);
        setUnreadCount(notifs.filter((n) => !n.isRead).length);
        setLoading(false);
      });
      return;
    }

    const q = query(
      collection(db, 'notifications'),
      where('recipientId', '==', recipientId)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const notifs: Notification[] = [];
        snapshot.forEach((docSnap) => {
          notifs.push(fromFirestoreData<Notification>(docSnap.id, docSnap.data()));
        });

        if (!isInitialLoadRef.current) {
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const newNotif = fromFirestoreData<Notification>(change.doc.id, change.doc.data());
              if (!newNotif.isRead) {
                toast(newNotif.title, {
                  duration: 5000,
                  icon: '🔔',
                });
              }
            }
          });
        } else {
          isInitialLoadRef.current = false;
        }

        // Sort client-side to avoid requiring a composite index
        notifs.sort((a, b) => {
          const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return dateB - dateA;
        });
        setNotifications(notifs);
        setUnreadCount(notifs.filter((n) => !n.isRead).length);
        setLoading(false);
      },
      (error) => {

        console.error('[useRealtimeNotifications] Snapshot error:', error);
        const notifs = notificationDB.getByRecipientId(recipientId);
        // Sort client-side
        notifs.sort((a, b) => {
          const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return dateB - dateA;
        });
        setNotifications(notifs);
        setUnreadCount(notifs.filter((n) => !n.isRead).length);
        setLoading(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [recipientId]);

  const markAsRead = useCallback(
    async (id: string) => {
      if (isFirebaseInitialized) {
        try {
          await updateDoc(doc(db, 'notifications', id), { isRead: true });
        } catch (err) {
          console.error('markAsRead error:', err);
          notificationDB.update(id, { isRead: true });
        }
      } else {
        notificationDB.update(id, { isRead: true });
      }
    },
    []
  );

  const markAllRead = useCallback(async () => {
    if (!recipientId) return;
    if (isFirebaseInitialized) {
      try {
        const unreadQ = query(
          collection(db, 'notifications'),
          where('recipientId', '==', recipientId),
          where('isRead', '==', false)
        );
        const snapshot = await getDocs(unreadQ);
        const docs = snapshot.docs;
        if (docs.length === 1) {
          await updateDoc(doc(db, 'notifications', docs[0].id), { isRead: true });
        } else if (docs.length > 1) {
          const BATCH_LIMIT = 500;
          for (let i = 0; i < docs.length; i += BATCH_LIMIT) {
            const chunk = docs.slice(i, i + BATCH_LIMIT);
            const batch = writeBatch(db);
            chunk.forEach((d) => {
              batch.update(doc(db, 'notifications', d.id), { isRead: true });
            });
            await batch.commit();
          }
        }
      } catch (err) {
        console.error('markAllRead error:', err);
        notificationDB.markAllRead(recipientId);
      }
    } else {
      notificationDB.markAllRead(recipientId);
    }
  }, [recipientId]);

  return { notifications, unreadCount, loading, markAsRead, markAllRead };
}
