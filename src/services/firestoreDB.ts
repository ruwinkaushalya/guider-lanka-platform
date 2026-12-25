import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import type {
  User, Guide, Agency, JobPosting, GuideAllocation, Notification, BlockedDate, Feedback
} from '@/types';

function fromFirestore<T>(
  doc: { id: string; data: () => Record<string, unknown> }
): T {
  const data = doc.data();
  const result: Record<string, unknown> = { id: doc.id };

  for (const [key, value] of Object.entries(data)) {
    if (value instanceof Timestamp) {
      result[key] = value.toDate();
    } else {
      result[key] = value;
    }
  }

  return result as T;
}

function toFirestore<T>(data: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    if (value instanceof Date) {
      result[key] = Timestamp.fromDate(value);
    } else if (Array.isArray(value)) {
      result[key] = value;
    } else if (value !== undefined) {
      result[key] = value;
    }
  }
  return result;
}

// Users
export async function getAllUsers(): Promise<User[]> {
  const snapshot = await getDocs(collection(db, 'users'));
  return snapshot.docs.map(doc => fromFirestore<User>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function getUserById(id: string): Promise<User | null> {
  const docSnap = await getDoc(doc(db, 'users', id));
  if (!docSnap.exists()) return null;
  return fromFirestore<User>({ id: docSnap.id, data: () => docSnap.data() as Record<string, unknown> });
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const q = query(collection(db, 'users'), where('email', '==', email));
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  return fromFirestore<User>({ id: snapshot.docs[0].id, data: () => snapshot.docs[0].data() as Record<string, unknown> });
}

export async function createUser(user: User): Promise<User> {
  await setDoc(doc(db, 'users', user.id), toFirestore(user));
  return user;
}

export async function updateUser(id: string, updates: Partial<User>): Promise<void> {
  await updateDoc(doc(db, 'users', id), toFirestore(updates));
}

export async function deleteUser(id: string): Promise<void> {
  await deleteDoc(doc(db, 'users', id));
}

// Guides
export async function getAllGuides(): Promise<Guide[]> {
  const snapshot = await getDocs(collection(db, 'guides'));
  return snapshot.docs.map(doc => fromFirestore<Guide>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function getGuideById(id: string): Promise<Guide | null> {
  const docSnap = await getDoc(doc(db, 'guides', id));
  if (!docSnap.exists()) return null;
  return fromFirestore<Guide>({ id: docSnap.id, data: () => docSnap.data() as Record<string, unknown> });
}

export async function getGuideByUserId(userId: string): Promise<Guide | null> {
  const q = query(collection(db, 'guides'), where('userId', '==', userId));
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  return fromFirestore<Guide>({ id: snapshot.docs[0].id, data: () => snapshot.docs[0].data() as Record<string, unknown> });
}

export async function getGuidesByStatus(status: string): Promise<Guide[]> {
  const q = query(collection(db, 'guides'), where('status', '==', status));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => fromFirestore<Guide>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function createGuide(guide: Guide): Promise<Guide> {
  await setDoc(doc(db, 'guides', guide.id), toFirestore(guide));
  return guide;
}

export async function updateGuide(id: string, updates: Partial<Guide>): Promise<void> {
  await updateDoc(doc(db, 'guides', id), toFirestore(updates));
}

export async function deleteGuide(id: string): Promise<void> {
  await deleteDoc(doc(db, 'guides', id));
}

// Agencies
export async function getAllAgencies(): Promise<Agency[]> {
  const snapshot = await getDocs(collection(db, 'agencies'));
  return snapshot.docs.map(doc => fromFirestore<Agency>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function getAgencyById(id: string): Promise<Agency | null> {
  const docSnap = await getDoc(doc(db, 'agencies', id));
  if (!docSnap.exists()) return null;
  return fromFirestore<Agency>({ id: docSnap.id, data: () => docSnap.data() as Record<string, unknown> });
}

export async function getAgencyByUserId(userId: string): Promise<Agency | null> {
  const q = query(collection(db, 'agencies'), where('userId', '==', userId));
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  return fromFirestore<Agency>({ id: snapshot.docs[0].id, data: () => snapshot.docs[0].data() as Record<string, unknown> });
}

export async function getAgenciesByStatus(status: string): Promise<Agency[]> {
  const q = query(collection(db, 'agencies'), where('status', '==', status));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => fromFirestore<Agency>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function createAgency(agency: Agency): Promise<Agency> {
  await setDoc(doc(db, 'agencies', agency.id), toFirestore(agency));
  return agency;
}

export async function updateAgency(id: string, updates: Partial<Agency>): Promise<void> {
  await updateDoc(doc(db, 'agencies', id), toFirestore(updates));
}

export async function deleteAgency(id: string): Promise<void> {
  await deleteDoc(doc(db, 'agencies', id));
}

// Jobs
export async function getAllJobs(): Promise<JobPosting[]> {
  const snapshot = await getDocs(collection(db, 'jobs'));
  return snapshot.docs.map(doc => fromFirestore<JobPosting>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function getJobById(id: string): Promise<JobPosting | null> {
  const docSnap = await getDoc(doc(db, 'jobs', id));
  if (!docSnap.exists()) return null;
  return fromFirestore<JobPosting>({ id: docSnap.id, data: () => docSnap.data() as Record<string, unknown> });
}

export async function getJobsByAgencyId(agencyId: string): Promise<JobPosting[]> {
  const q = query(collection(db, 'jobs'), where('agencyId', '==', agencyId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => fromFirestore<JobPosting>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function getJobsByStatus(status: string): Promise<JobPosting[]> {
  const q = query(collection(db, 'jobs'), where('status', '==', status));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => fromFirestore<JobPosting>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function createJob(job: JobPosting): Promise<JobPosting> {
  await setDoc(doc(db, 'jobs', job.id), toFirestore(job));
  return job;
}

export async function updateJob(id: string, updates: Partial<JobPosting>): Promise<void> {
  await updateDoc(doc(db, 'jobs', id), toFirestore(updates));
}

export async function deleteJob(id: string): Promise<void> {
  await deleteDoc(doc(db, 'jobs', id));
}

// Allocations
export async function getAllAllocations(): Promise<GuideAllocation[]> {
  const snapshot = await getDocs(collection(db, 'allocations'));
  return snapshot.docs.map(doc => fromFirestore<GuideAllocation>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function getAllocationById(id: string): Promise<GuideAllocation | null> {
  const docSnap = await getDoc(doc(db, 'allocations', id));
  if (!docSnap.exists()) return null;
  return fromFirestore<GuideAllocation>({ id: docSnap.id, data: () => docSnap.data() as Record<string, unknown> });
}

export async function getAllocationsByGuideId(guideId: string): Promise<GuideAllocation[]> {
  const q = query(collection(db, 'allocations'), where('guideId', '==', guideId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => fromFirestore<GuideAllocation>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function getAllocationsByAgencyId(agencyId: string): Promise<GuideAllocation[]> {
  const q = query(collection(db, 'allocations'), where('agencyId', '==', agencyId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => fromFirestore<GuideAllocation>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function getAllocationsByJobId(jobId: string): Promise<GuideAllocation[]> {
  const q = query(collection(db, 'allocations'), where('jobId', '==', jobId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => fromFirestore<GuideAllocation>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function getAllocationsByStatus(status: string): Promise<GuideAllocation[]> {
  const q = query(collection(db, 'allocations'), where('status', '==', status));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => fromFirestore<GuideAllocation>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function createAllocation(allocation: GuideAllocation): Promise<GuideAllocation> {
  await setDoc(doc(db, 'allocations', allocation.id), toFirestore(allocation));
  return allocation;
}

export async function updateAllocation(id: string, updates: Partial<GuideAllocation>): Promise<void> {
  await updateDoc(doc(db, 'allocations', id), toFirestore(updates));
}

export async function deleteAllocation(id: string): Promise<void> {
  await deleteDoc(doc(db, 'allocations', id));
}

// Notifications
export async function getAllNotifications(): Promise<Notification[]> {
  const snapshot = await getDocs(collection(db, 'notifications'));
  return snapshot.docs.map(doc => fromFirestore<Notification>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function getNotificationsByRecipientId(recipientId: string): Promise<Notification[]> {
  const q = query(
    collection(db, 'notifications'),
    where('recipientId', '==', recipientId)
  );
  const snapshot = await getDocs(q);
  const notifications = snapshot.docs.map(doc => fromFirestore<Notification>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
  return notifications.sort((a, b) => {
    const dateA = a.createdAt instanceof Date ? a.createdAt.getTime() : 0;
    const dateB = b.createdAt instanceof Date ? b.createdAt.getTime() : 0;
    return dateB - dateA;
  });
}

export async function getUnreadNotificationCount(recipientId: string): Promise<number> {
  const q = query(
    collection(db, 'notifications'),
    where('recipientId', '==', recipientId),
    where('isRead', '==', false)
  );
  const snapshot = await getDocs(q);
  return snapshot.size;
}

export async function createNotification(notification: Notification): Promise<Notification> {
  await setDoc(doc(db, 'notifications', notification.id), toFirestore(notification));
  return notification;
}

export async function updateNotification(id: string, updates: Partial<Notification>): Promise<void> {
  await updateDoc(doc(db, 'notifications', id), toFirestore(updates));
}

export async function markAllNotificationsRead(recipientId: string): Promise<void> {
  const q = query(collection(db, 'notifications'), where('recipientId', '==', recipientId), where('isRead', '==', false));
  const snapshot = await getDocs(q);
  const updates = snapshot.docs.map(d => updateDoc(doc(db, 'notifications', d.id), { isRead: true, updatedAt: new Date().toISOString() }));
  await Promise.all(updates);
}

export async function deleteNotification(id: string): Promise<void> {
  await deleteDoc(doc(db, 'notifications', id));
}

// Blocked Dates
export async function getAllBlockedDates(): Promise<BlockedDate[]> {
  const snapshot = await getDocs(collection(db, 'blockedDates'));
  return snapshot.docs.map(doc => fromFirestore<BlockedDate>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function getBlockedDatesByGuideId(guideId: string): Promise<BlockedDate[]> {
  const q = query(collection(db, 'blockedDates'), where('guideId', '==', guideId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => fromFirestore<BlockedDate>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function getBlockedDateByGuideAndDate(guideId: string, date: string): Promise<BlockedDate | null> {
  const q = query(collection(db, 'blockedDates'), where('guideId', '==', guideId), where('date', '==', date));
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  return fromFirestore<BlockedDate>({ id: snapshot.docs[0].id, data: () => snapshot.docs[0].data() as Record<string, unknown> });
}

export async function createBlockedDate(blockedDate: BlockedDate): Promise<BlockedDate> {
  await setDoc(doc(db, 'blockedDates', blockedDate.id), toFirestore(blockedDate));
  return blockedDate;
}

export async function deleteBlockedDate(id: string): Promise<void> {
  await deleteDoc(doc(db, 'blockedDates', id));
}

export async function deleteBlockedDateByGuideAndDate(guideId: string, date: string): Promise<void> {
  const q = query(collection(db, 'blockedDates'), where('guideId', '==', guideId), where('date', '==', date));
  const snapshot = await getDocs(q);
  const deletions = snapshot.docs.map(d => deleteDoc(doc(db, 'blockedDates', d.id)));
  await Promise.all(deletions);
}

// Feedback
export async function getAllFeedback(): Promise<Feedback[]> {
  const snapshot = await getDocs(collection(db, 'feedback'));
  return snapshot.docs.map(doc => fromFirestore<Feedback>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
}

export async function getFeedbackByGuideId(guideId: string): Promise<Feedback[]> {
  const q = query(collection(db, 'feedback'), where('guideId', '==', guideId));
  const snapshot = await getDocs(q);
  const feedback = snapshot.docs.map(doc => fromFirestore<Feedback>({ id: doc.id, data: () => doc.data() as Record<string, unknown> }));
  return feedback.sort((a, b) => {
    const dateA = a.createdAt instanceof Date ? a.createdAt.getTime() : 0;
    const dateB = b.createdAt instanceof Date ? b.createdAt.getTime() : 0;
    return dateB - dateA;
  });
}

export async function getFeedbackByAllocationId(allocationId: string): Promise<Feedback | null> {
  const q = query(collection(db, 'feedback'), where('allocationId', '==', allocationId));
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  return fromFirestore<Feedback>({ id: snapshot.docs[0].id, data: () => snapshot.docs[0].data() as Record<string, unknown> });
}

export async function createFeedback(feedback: Feedback): Promise<Feedback> {
  await setDoc(doc(db, 'feedback', feedback.id), toFirestore(feedback));
  return feedback;
}

export async function updateFeedback(id: string, updates: Partial<Feedback>): Promise<void> {
  await updateDoc(doc(db, 'feedback', id), toFirestore(updates));
}

export async function deleteFeedback(id: string): Promise<void> {
  await deleteDoc(doc(db, 'feedback', id));
}

// Stats
export async function getStats() {
  const [guides, agencies, jobs, allocations] = await Promise.all([
    getAllGuides(),
    getAllAgencies(),
    getAllJobs(),
    getAllAllocations(),
  ]);

  return {
    totalGuides: guides.length,
    pendingGuides: guides.filter(g => g.status === 'pending').length,
    totalAgencies: agencies.length,
    pendingAgencies: agencies.filter(a => a.status === 'pending').length,
    activeJobs: jobs.filter(j => j.status === 'open' || j.status === 'assigned').length,
    totalJobs: jobs.length,
    completedAllocations: allocations.filter(a => a.status === 'completed').length,
    pendingAllocations: allocations.filter(a => a.status === 'pending').length,
    confirmedAllocations: allocations.filter(a => a.status === 'confirmed').length,
  };
}
