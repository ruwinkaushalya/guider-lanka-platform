import type {
  User, Guide, Agency, JobPosting, GuideAllocation, Notification, BlockedDate, Feedback
} from '@/types';
import { generateId } from '@/lib/id';
import {
  createUser, updateUser, deleteUser,
  createGuide, updateGuide, deleteGuide,
  createAgency, updateAgency, deleteAgency,
  createJob, updateJob, deleteJob,
  createAllocation, updateAllocation, deleteAllocation,
  createNotification, updateNotification, markAllNotificationsRead, deleteNotification,
  createBlockedDate, deleteBlockedDate,
  createFeedback as createFeedbackInFS,
  getAllGuides, getAllAgencies, getAllJobs, getAllAllocations,
  getAllNotifications, getAllBlockedDates, getAllUsers, getAllFeedback,
} from './firestoreDB';

const STORAGE_KEYS = {
  users: 'gl_users',
  guides: 'gl_guides',
  agencies: 'gl_agencies',
  jobs: 'gl_jobs',
  allocations: 'gl_allocations',
  notifications: 'gl_notifications',
  blockedDates: 'gl_blockedDates',
  feedback: 'gl_feedback',
  currentUser: 'gl_currentUser',
};

function getItem<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(key);
    if (!item) return defaultValue;
    const parsed = JSON.parse(item, (k, v) => {
      if (k.toLowerCase().includes('date') || k === 'createdAt' || k === 'updatedAt') {
        if (typeof v === 'string' && !isNaN(Date.parse(v))) return new Date(v);
        if (typeof v === 'number') return new Date(v);
      }
      return v;
    });
    return parsed;
  } catch {
    return defaultValue;
  }
}

function setItem<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

// Firestore sync tracking
let _syncTimers: Record<string, number> = {};
const SYNC_INTERVAL_MS = 30_000;
let _periodicSyncId: ReturnType<typeof setInterval> | null = null;

function startPeriodicSync() {
  if (_periodicSyncId) return;
  _periodicSyncId = setInterval(() => {
    import('./firebase').then(({ isFirebaseInitialized }) => {
      if (!isFirebaseInitialized) return;
      syncAllFromFirestore().catch(() => {});
    });
  }, SYNC_INTERVAL_MS);
}

// Generic CRUD operations
function getAll<T>(key: string): T[] {
  return getItem<T[]>(key, []);
}

async function getAllFromFirestore<T extends { id: string }>(
  fsGetter: () => Promise<T[]>,
  storageKey: string,
  label: string
): Promise<T[]> {
  try {
    const data = await fsGetter();
    if (data.length > 0) {
      // MERGE with existing localStorage data instead of replacing
      // This preserves demo/local records that aren't in Firestore
      const existing = getItem<T[]>(storageKey, []);
      const existingMap = new Map(existing.map(item => [item.id, item]));
      for (const item of data) {
        existingMap.set(item.id, item); // Firestore data is authoritative
      }
      const merged = Array.from(existingMap.values());
      setItem(storageKey, merged);
      console.log(`[FIRESTORE] ✅ Synced ${data.length} ${label} from Firestore (merged ${merged.length} total)`);
    }
    return data;
  } catch (e) {
    console.warn(`[FIRESTORE] ⚠️ Failed to sync ${label}:`, e);
    return [];
  }
}

async function writeToFirestore<T>(
  fsWriter: () => Promise<T>,
  label: string
): Promise<T | null> {
  try {
    const result = await fsWriter();
    console.log(`[FIRESTORE] ✅ Written to Firestore collection '${label}'`);
    return result;
  } catch (e) {
    console.error(`[FIRESTORE] ❌ Failed to write to '${label}':`, e);
    return null;
  }
}

function getById<T extends { id: string }>(key: string, id: string): T | undefined {
  return getAll<T>(key).find(item => item.id === id);
}

function create<T extends { id: string }>(key: string, item: T): T {
  const items = getAll<T>(key);
  items.push(item);
  setItem(key, items);
  return item;
}

function update<T extends { id: string }>(key: string, id: string, updates: Partial<T>): T | undefined {
  const items = getAll<T>(key);
  const index = items.findIndex(item => item.id === id);
  if (index === -1) return undefined;
  items[index] = { ...items[index], ...updates, updatedAt: new Date() };
  setItem(key, items);
  return items[index];
}

function remove<T extends { id: string }>(key: string, id: string): boolean {
  const items = getAll<T>(key);
  const filtered = items.filter(item => item.id !== id);
  if (filtered.length === items.length) return false;
  setItem(key, filtered);
  return true;
}

const STORAGE_VERSION = '2';

// Seed initial data
export function seedDatabase(): void {
  // Always ensure demo account passwords exist (in case localStorage was cleared or corrupted)
  ensureDefaultPasswords();

  const version = localStorage.getItem('gl_version');
  if (version !== STORAGE_VERSION) {
    // Clear all stale gl_* data from prior versions
    const keys = Object.keys(localStorage).filter(k => k.startsWith('gl_'));
    keys.forEach(k => localStorage.removeItem(k));
    localStorage.setItem('gl_version', STORAGE_VERSION);
  }

  const seeded = localStorage.getItem('gl_seeded');
  if (seeded) return;

  const users: User[] = [
    {
      id: 'admin-1',
      name: 'System Admin',
      email: 'admin@guiderlanka.lk',
      role: 'admin',
      status: 'approved',
      createdAt: new Date('2025-01-01'),
      updatedAt: new Date('2025-01-01'),
    },
    { id: 'guide-1', name: 'Kasun Perera', email: 'kasun.perera@gmail.com', role: 'guide', status: 'approved', createdAt: new Date('2025-01-15'), updatedAt: new Date('2025-01-15') },
    { id: 'guide-2', name: 'Amara Silva', email: 'amara.silva@gmail.com', role: 'guide', status: 'approved', createdAt: new Date('2025-02-10'), updatedAt: new Date('2025-02-10') },
    { id: 'guide-3', name: 'Nimal Fernando', email: 'nimal.fernando@gmail.com', role: 'guide', status: 'approved', createdAt: new Date('2025-01-20'), updatedAt: new Date('2025-01-20') },
    { id: 'guide-4', name: 'Priya Jayawardena', email: 'priya.j@gmail.com', role: 'guide', status: 'approved', createdAt: new Date('2025-03-05'), updatedAt: new Date('2025-03-05') },
    { id: 'guide-5', name: 'Mohamed Rizwan', email: 'rizwan.m@gmail.com', role: 'guide', status: 'approved', createdAt: new Date('2025-04-01'), updatedAt: new Date('2025-04-01') },
    { id: 'guide-6', name: 'Saman Kumara', email: 'saman.kumara@gmail.com', role: 'guide', status: 'approved', createdAt: new Date('2025-01-05'), updatedAt: new Date('2025-01-05') },
    { id: 'agency-1', name: 'Ceylon Trails Pvt Ltd', email: 'info@ceylontrails.com', role: 'agency', status: 'approved', createdAt: new Date('2025-01-10'), updatedAt: new Date('2025-01-10') },
    { id: 'agency-2', name: 'Lanka Explorer Tours', email: 'bookings@lankaexplorer.com', role: 'agency', status: 'approved', createdAt: new Date('2025-02-01'), updatedAt: new Date('2025-02-01') },
    { id: 'agency-3', name: 'Island Horizons Travel', email: 'hello@islandhorizons.com', role: 'agency', status: 'approved', createdAt: new Date('2025-03-15'), updatedAt: new Date('2025-03-15') },
  ];

  const guides: Guide[] = [
    {
      id: 'guide-1', userId: 'guide-1', name: 'Kasun Perera', email: 'kasun.perera@gmail.com',
      phone: '+94 77 123 4567', NIC: '851234567V', licenseNo: 'TG-2018-001',
      languages: ['English', 'Sinhala', 'Arabic'], fluency: { English: 0.95, Sinhala: 1.0, Arabic: 0.65 },
      specializations: ['Cultural', 'Historical', 'Religious'], district: 'Colombo',
      districts: ['Colombo', 'Gampaha', 'Kalutara', 'Matale', 'Kandy'], regions: ['Western', 'Central'],
      profilePhoto: '', bio: 'Experienced tour guide with over 10 years of expertise in cultural and historical tours around Sri Lanka. Arabic-speaking guide passionate about sharing Sri Lanka\'s rich heritage.',
      availabilityStatus: 'available', totalJobsCompleted: 12, averageRating: 4.8, status: 'approved',
      createdAt: new Date('2025-01-15'), updatedAt: new Date('2025-01-15'),
    },
    {
      id: 'guide-2', userId: 'guide-2', name: 'Amara Silva', email: 'amara.silva@gmail.com',
      phone: '+94 76 234 5678', NIC: '902345678V', licenseNo: 'TG-2019-045',
      languages: ['English', 'Arabic', 'French'], fluency: { English: 0.9, Arabic: 0.75, French: 0.85 },
      specializations: ['Cultural', 'Historical', 'Religious'], district: 'Kandy',
      districts: ['Kandy', 'Matale', 'Nuwara Eliya', 'Sigiriya'], regions: ['Central'],
      profilePhoto: '', bio: 'Specialized in religious, cultural, and historical tours in the hill country. Fluent in Arabic, French, and English with deep knowledge of Buddhist temples and ancient sites.',
      availabilityStatus: 'available', totalJobsCompleted: 8, averageRating: 4.9, status: 'approved',
      createdAt: new Date('2025-02-10'), updatedAt: new Date('2025-02-10'),
    },
    {
      id: 'guide-3', userId: 'guide-3', name: 'Nimal Fernando', email: 'nimal.fernando@gmail.com',
      phone: '+94 71 345 6789', NIC: '783456789V', licenseNo: 'TG-2017-089',
      languages: ['English', 'German'], fluency: { English: 0.88, German: 0.75 },
      specializations: ['Adventure', 'Wildlife', 'Cultural'], district: 'Galle',
      districts: ['Galle', 'Matara', 'Hambantota'], regions: ['Southern'],
      profilePhoto: '', bio: 'Adventure and wildlife enthusiast specializing in cultural tours along the southern coast. German-speaking guide with extensive knowledge of Sri Lankan heritage.',
      availabilityStatus: 'available', totalJobsCompleted: 15, averageRating: 4.7, status: 'approved',
      createdAt: new Date('2025-01-20'), updatedAt: new Date('2025-01-20'),
    },
    {
      id: 'guide-4', userId: 'guide-4', name: 'Priya Jayawardena', email: 'priya.j@gmail.com',
      phone: '+94 75 456 7890', NIC: '954567890V', licenseNo: 'TG-2020-112',
      languages: ['English', 'Japanese', 'Arabic'], fluency: { English: 0.92, Japanese: 0.8, Arabic: 0.6 },
      specializations: ['Wildlife', 'Adventure', 'Cultural'], district: 'Badulla',
      districts: ['Badulla', 'Monaragala', 'Matale'], regions: ['Uva', 'Central'],
      profilePhoto: '', bio: 'Wildlife expert, adventure guide, and cultural tour leader. Arabic-speaking guide with expertise in nature trails, bird watching, and heritage tours across central Sri Lanka.',
      availabilityStatus: 'available', totalJobsCompleted: 5, averageRating: 4.9, status: 'approved',
      createdAt: new Date('2025-03-05'), updatedAt: new Date('2025-03-05'),
    },
    {
      id: 'guide-5', userId: 'guide-5', name: 'Mohamed Rizwan', email: 'rizwan.m@gmail.com',
      phone: '+94 78 567 8901', NIC: '885678901V', licenseNo: 'TG-2019-156',
      languages: ['English', 'Tamil', 'Arabic'], fluency: { English: 0.85, Tamil: 1.0, Arabic: 0.9 },
      specializations: ['Cultural', 'Historical', 'Religious', 'Wildlife', 'Adventure'], district: 'Jaffna',
      districts: ['Jaffna', 'Kilinochchi', 'Mannar', 'Mullaitivu', 'Vavuniya', 'Matale'], regions: ['Northern', 'Central'],
      profilePhoto: '', bio: 'Multi-specialty cultural guide with expertise across Northern and Central Sri Lanka. Fluent Arabic speaker with deep knowledge of Islamic, Buddhist, and colonial heritage.',
      availabilityStatus: 'available', totalJobsCompleted: 3, averageRating: 4.6, status: 'approved',
      createdAt: new Date('2025-04-01'), updatedAt: new Date('2025-04-01'),
    },
    {
      id: 'guide-6', userId: 'guide-6', name: 'Saman Kumara', email: 'saman.kumara@gmail.com',
      phone: '+94 77 890 1234', NIC: '861234567V', licenseNo: 'TG-2016-210',
      languages: ['English', 'Arabic', 'Sinhala'], fluency: { English: 0.92, Arabic: 0.8, Sinhala: 1.0 },
      specializations: ['Cultural', 'Historical', 'Religious', 'Wildlife', 'Adventure'],
      district: 'Matale', districts: ['Matale', 'Kandy', 'Sigiriya', 'Dambulla', 'Polonnaruwa', 'Anuradhapura'],
      regions: ['Central', 'North Central'],
      profilePhoto: '', bio: 'Premium all-round guide specializing in Sri Lanka\'s Cultural Triangle. Fluent in Arabic and English with 10+ years guiding at Sigiriya, Dambulla, and Polonnaruwa. Expert in wildlife safaris, heritage walks, and adventure treks.',
      availabilityStatus: 'available', totalJobsCompleted: 28, averageRating: 4.9, status: 'approved',
      createdAt: new Date('2025-01-05'), updatedAt: new Date('2025-01-05'),
    },
  ];

  const agencies: Agency[] = [
    {
      id: 'agency-1', userId: 'agency-1', agencyName: 'Ceylon Trails Pvt Ltd', email: 'info@ceylontrails.com',
      phone: '+94 11 234 5678', registrationNo: 'TRV-2021-001', address: '42 Galle Road, Colombo 03',
      district: 'Colombo', logo: '', status: 'approved',
      createdAt: new Date('2025-01-10'), updatedAt: new Date('2025-01-10'),
    },
    {
      id: 'agency-2', userId: 'agency-2', agencyName: 'Lanka Explorer Tours', email: 'bookings@lankaexplorer.com',
      phone: '+94 81 345 6789', registrationNo: 'TRV-2020-045', address: '15 Temple Road, Kandy',
      district: 'Kandy', logo: '', status: 'approved',
      createdAt: new Date('2025-02-01'), updatedAt: new Date('2025-02-01'),
    },
    {
      id: 'agency-3', userId: 'agency-3', agencyName: 'Island Horizons Travel', email: 'hello@islandhorizons.com',
      phone: '+94 91 456 7890', registrationNo: 'TRV-2022-088', address: '8 Rampart Street, Galle Fort',
      district: 'Galle', logo: '', status: 'approved',
      createdAt: new Date('2025-03-15'), updatedAt: new Date('2025-03-15'),
    },
  ];

  const jobs: JobPosting[] = [
    {
      id: 'job-1', agencyId: 'agency-1', agencyName: 'Ceylon Trails Pvt Ltd', title: 'Sigiriya Heritage Tour',
      destination: 'Sigiriya', district: 'Matale', region: 'Central',
      startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000),
      requiredLanguages: ['English'], requiredSpecializations: ['Cultural', 'Historical'],
      guidesNeeded: 2, requirements: 'Guide must have experience with ancient history and be able to handle groups of 15-20 tourists.',
      description: 'A comprehensive 3-day tour of the Sigiriya Rock Fortress and surrounding ancient cities.',
      budget: 'LKR 12,000 per day', coverImage: '', status: 'open',
      responseWindowMinutes: 120,
      createdAt: new Date(), updatedAt: new Date(),
    },
    {
      id: 'job-2', agencyId: 'agency-2', agencyName: 'Lanka Explorer Tours', title: 'Southern Coast Adventure',
      destination: 'Galle & Mirissa', district: 'Galle', region: 'Southern',
      startDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      requiredLanguages: ['English', 'German'], requiredSpecializations: ['Beach', 'Adventure'],
      guidesNeeded: 1, requirements: 'Must be comfortable with water activities and have knowledge of marine wildlife.',
      description: '5-day coastal adventure including whale watching, surfing lessons, and Galle Fort exploration.',
      budget: 'LKR 15,000 per day', coverImage: '', status: 'open',
      responseWindowMinutes: 120,
      createdAt: new Date(), updatedAt: new Date(),
    },
    {
      id: 'job-3', agencyId: 'agency-3', agencyName: 'Island Horizons Travel', title: 'Kandy Temple Circuit',
      destination: 'Kandy', district: 'Kandy', region: 'Central',
      startDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + 16 * 24 * 60 * 60 * 1000),
      requiredLanguages: ['English', 'French'], requiredSpecializations: ['Religious', 'Cultural'],
      guidesNeeded: 1, requirements: 'Deep knowledge of Buddhist culture and French language skills preferred.',
      description: '3-day immersive temple circuit including Temple of the Tooth and surrounding cultural sites.',
      budget: 'LKR 10,000 per day', coverImage: '', status: 'open',
      responseWindowMinutes: 60,
      createdAt: new Date(), updatedAt: new Date(),
    },
  ];

  const allocations: GuideAllocation[] = [
    {
      id: 'alloc-1', jobId: 'job-completed-1', guideId: 'guide-1', agencyId: 'agency-1',
      guideName: 'Kasun Perera', agencyName: 'Ceylon Trails Pvt Ltd', jobTitle: 'Colombo City Walk',
      status: 'completed',
      allocationDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000),
      createdAt: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000),
    },
    {
      id: 'alloc-2', jobId: 'job-completed-2', guideId: 'guide-3', agencyId: 'agency-3',
      guideName: 'Nimal Fernando', agencyName: 'Island Horizons Travel', jobTitle: 'Galle Fort Tour',
      status: 'completed',
      allocationDate: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
      startDate: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() - 19 * 24 * 60 * 60 * 1000),
      createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(Date.now() - 19 * 24 * 60 * 60 * 1000),
    },
  ];

  const notifications: Notification[] = [
    {
      id: 'notif-1', recipientId: 'guide-1', recipientRole: 'guide', title: 'New Job Offer',
      message: 'You have a new job offer from Ceylon Trails Pvt Ltd for Sigiriya Heritage Tour - ' + new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString() + ' to ' + new Date(Date.now() + 9 * 24 * 60 * 60 * 1000).toLocaleDateString() + '. Please accept or reject.',
      type: 'info', isRead: false, createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    },
    {
      id: 'notif-2', recipientId: 'agency-1', recipientRole: 'agency', title: 'Job Posted',
      message: 'Your job posting "Sigiriya Heritage Tour" has been submitted for matching.',
      type: 'success', isRead: false, createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
    },
  ];

  // Helper to create local date string (yyyy-MM-dd) consistently
  const localDateStr = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const blockedDates: BlockedDate[] = [
    {
      id: 'bd-1', guideId: 'guide-1',
      date: localDateStr(new Date(Date.now() + 1 * 24 * 60 * 60 * 1000)),
      reason: 'Family event', createdAt: new Date(),
    },
    {
      id: 'bd-2', guideId: 'guide-1',
      date: localDateStr(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)),
      reason: 'Family event', createdAt: new Date(),
    },
  ];

  setItem(STORAGE_KEYS.users, users);
  setItem(STORAGE_KEYS.guides, guides);
  setItem(STORAGE_KEYS.agencies, agencies);
  setItem(STORAGE_KEYS.jobs, jobs);
  setItem(STORAGE_KEYS.allocations, allocations);
  setItem(STORAGE_KEYS.notifications, notifications);
  setItem(STORAGE_KEYS.blockedDates, blockedDates);
  localStorage.setItem('gl_seeded', 'true');
}

// Auth
export function setCurrentUser(user: User | null): void {
  if (user) {
    localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(user));
  } else {
    localStorage.removeItem(STORAGE_KEYS.currentUser);
  }
}

export function getCurrentUser(): User | null {
  try {
    const item = localStorage.getItem(STORAGE_KEYS.currentUser);
    if (!item) return null;
    return JSON.parse(item, (k, v) => {
      if (k === 'createdAt' || k === 'updatedAt') return new Date(v);
      return v;
    });
  } catch {
    return null;
  }
}

// User operations
export const userDB = {
  getAll: () => getAll<User>(STORAGE_KEYS.users),
  getById: (id: string) => getById<User>(STORAGE_KEYS.users, id),
  getByEmail: (email: string) => getAll<User>(STORAGE_KEYS.users).find(u => u.email === email),
  create: (user: User) => {
    writeToFirestore(() => createUser(user), 'users');
    create(STORAGE_KEYS.users, user);
    return user;
  },
  update: (id: string, updates: Partial<User>) => {
    writeToFirestore(() => updateUser(id, updates), 'users');
    return update<User>(STORAGE_KEYS.users, id, updates);
  },
  delete: (id: string) => {
    writeToFirestore(() => deleteUser(id), 'users');
    return remove<User>(STORAGE_KEYS.users, id);
  },
};

// Guide operations
export const guideDB = {
  getAll: () => getAll<Guide>(STORAGE_KEYS.guides),
  getById: (id: string) => getById<Guide>(STORAGE_KEYS.guides, id),
  getByUserId: (userId: string) => getAll<Guide>(STORAGE_KEYS.guides).find(g => g.userId === userId),
  getByStatus: (status: string) => getAll<Guide>(STORAGE_KEYS.guides).filter(g => g.status === status),
  create: (guide: Guide) => {
    writeToFirestore(() => createGuide(guide), 'guides');
    create(STORAGE_KEYS.guides, guide);
    return guide;
  },
  update: (id: string, updates: Partial<Guide>) => {
    writeToFirestore(() => updateGuide(id, updates), 'guides');
    return update<Guide>(STORAGE_KEYS.guides, id, updates);
  },
  delete: (id: string) => {
    writeToFirestore(() => deleteGuide(id), 'guides');
    return remove<Guide>(STORAGE_KEYS.guides, id);
  },
};

// Agency operations
export const agencyDB = {
  getAll: () => getAll<Agency>(STORAGE_KEYS.agencies),
  getById: (id: string) => getById<Agency>(STORAGE_KEYS.agencies, id),
  getByUserId: (userId: string) => getAll<Agency>(STORAGE_KEYS.agencies).find(a => a.userId === userId),
  getByStatus: (status: string) => getAll<Agency>(STORAGE_KEYS.agencies).filter(a => a.status === status),
  create: (agency: Agency) => {
    writeToFirestore(() => createAgency(agency), 'agencies');
    create(STORAGE_KEYS.agencies, agency);
    return agency;
  },
  update: (id: string, updates: Partial<Agency>) => {
    writeToFirestore(() => updateAgency(id, updates), 'agencies');
    return update<Agency>(STORAGE_KEYS.agencies, id, updates);
  },
  delete: (id: string) => {
    writeToFirestore(() => deleteAgency(id), 'agencies');
    return remove<Agency>(STORAGE_KEYS.agencies, id);
  },
};

// Job operations
export const jobDB = {
  getAll: () => getAll<JobPosting>(STORAGE_KEYS.jobs),
  getById: (id: string) => getById<JobPosting>(STORAGE_KEYS.jobs, id),
  getByAgencyId: (agencyId: string) => getAll<JobPosting>(STORAGE_KEYS.jobs).filter(j => j.agencyId === agencyId),
  getByStatus: (status: string) => getAll<JobPosting>(STORAGE_KEYS.jobs).filter(j => j.status === status),
  create: (job: JobPosting) => {
    writeToFirestore(() => createJob(job), 'jobs');
    create(STORAGE_KEYS.jobs, job);
    return job;
  },
  update: (id: string, updates: Partial<JobPosting>) => {
    writeToFirestore(() => updateJob(id, updates), 'jobs');
    return update<JobPosting>(STORAGE_KEYS.jobs, id, updates);
  },
  delete: (id: string) => {
    writeToFirestore(() => deleteJob(id), 'jobs');
    return remove<JobPosting>(STORAGE_KEYS.jobs, id);
  },
};

// Allocation operations
export const allocationDB = {
  getAll: () => getAll<GuideAllocation>(STORAGE_KEYS.allocations),
  getById: (id: string) => getById<GuideAllocation>(STORAGE_KEYS.allocations, id),
  getByGuideId: (guideId: string) => getAll<GuideAllocation>(STORAGE_KEYS.allocations).filter(a => a.guideId === guideId),
  getByAgencyId: (agencyId: string) => getAll<GuideAllocation>(STORAGE_KEYS.allocations).filter(a => a.agencyId === agencyId),
  getByJobId: (jobId: string) => getAll<GuideAllocation>(STORAGE_KEYS.allocations).filter(a => a.jobId === jobId),
  getByStatus: (status: string) => getAll<GuideAllocation>(STORAGE_KEYS.allocations).filter(a => a.status === status),
  create: (allocation: GuideAllocation) => {
    writeToFirestore(() => createAllocation(allocation), 'allocations');
    create(STORAGE_KEYS.allocations, allocation);
    return allocation;
  },
  update: (id: string, updates: Partial<GuideAllocation>) => {
    writeToFirestore(() => updateAllocation(id, updates), 'allocations');
    return update<GuideAllocation>(STORAGE_KEYS.allocations, id, updates);
  },
  delete: (id: string) => {
    writeToFirestore(() => deleteAllocation(id), 'allocations');
    return remove<GuideAllocation>(STORAGE_KEYS.allocations, id);
  },
};

// Notification operations
export const notificationDB = {
  getAll: () => getAll<Notification>(STORAGE_KEYS.notifications),
  getById: (id: string) => getById<Notification>(STORAGE_KEYS.notifications, id),
  getByRecipientId: (recipientId: string) => getAll<Notification>(STORAGE_KEYS.notifications)
    .filter(n => n.recipientId === recipientId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
  getUnreadCount: (recipientId: string) => getAll<Notification>(STORAGE_KEYS.notifications)
    .filter(n => n.recipientId === recipientId && !n.isRead).length,
  create: (notification: Notification) => {
    writeToFirestore(() => createNotification(notification), 'notifications');
    create(STORAGE_KEYS.notifications, notification);
    return notification;
  },
  update: (id: string, updates: Partial<Notification>) => {
    writeToFirestore(() => updateNotification(id, updates), 'notifications');
    return update<Notification>(STORAGE_KEYS.notifications, id, updates);
  },
  markAllRead: (recipientId: string) => {
    const items = getAll<Notification>(STORAGE_KEYS.notifications);
    items.forEach(item => {
      if (item.recipientId === recipientId) item.isRead = true;
    });
    setItem(STORAGE_KEYS.notifications, items);
    writeToFirestore(() => markAllNotificationsRead(recipientId), 'notifications');
  },
  delete: (id: string) => {
    writeToFirestore(() => deleteNotification(id), 'notifications');
    return remove<Notification>(STORAGE_KEYS.notifications, id);
  },
};

// Blocked date operations
export const blockedDateDB = {
  getAll: () => getAll<BlockedDate>(STORAGE_KEYS.blockedDates),
  getById: (id: string) => getById<BlockedDate>(STORAGE_KEYS.blockedDates, id),
  getByGuideId: (guideId: string) => getAll<BlockedDate>(STORAGE_KEYS.blockedDates).filter(b => b.guideId === guideId),
  getByGuideAndDate: (guideId: string, date: string) => getAll<BlockedDate>(STORAGE_KEYS.blockedDates)
    .find(b => b.guideId === guideId && b.date === date),
  create: (blockedDate: BlockedDate) => {
    writeToFirestore(() => createBlockedDate(blockedDate), 'blockedDates');
    create(STORAGE_KEYS.blockedDates, blockedDate);
    return blockedDate;
  },
  delete: (id: string) => {
    writeToFirestore(() => deleteBlockedDate(id), 'blockedDates');
    return remove<BlockedDate>(STORAGE_KEYS.blockedDates, id);
  },
  deleteByGuideAndDate: (guideId: string, date: string) => {
    const items = getAll<BlockedDate>(STORAGE_KEYS.blockedDates);
    const filtered = items.filter(b => !(b.guideId === guideId && b.date === date));
    setItem(STORAGE_KEYS.blockedDates, filtered);
  },
};

// Feedback operations
export const feedbackDB = {
  getAll: () => getAll<Feedback>(STORAGE_KEYS.feedback),
  getById: (id: string) => getById<Feedback>(STORAGE_KEYS.feedback, id),
  getByGuideId: (guideId: string) => getAll<Feedback>(STORAGE_KEYS.feedback)
    .filter(f => f.guideId === guideId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
  getByAllocationId: (allocationId: string) => getAll<Feedback>(STORAGE_KEYS.feedback)
    .find(f => f.allocationId === allocationId),
  create: (feedback: Feedback) => {
    writeToFirestore(() => createFeedbackInFS(feedback), 'feedback');
    create(STORAGE_KEYS.feedback, feedback);
    // Update guide's average rating based on ALL feedback for this guide
    const allFeedback = getAll<Feedback>(STORAGE_KEYS.feedback);
    const guideFeedback = allFeedback.filter(f => f.guideId === feedback.guideId);
    const avgRating = guideFeedback.length > 0
      ? guideFeedback.reduce((sum, f) => sum + f.rating, 0) / guideFeedback.length
      : 0;
    const guide = guideDB.getById(feedback.guideId);
    if (guide) {
      guideDB.update(feedback.guideId, { averageRating: Math.round(avgRating * 10) / 10 });
    }
    return feedback;
  },
};

// Send SMS notification via backend Twilio endpoint
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api';
const SMS_API_KEY = 'guider-lanka-dev-key';

export function sendSmsNotification(phone: string, message: string): void {
  // Fire-and-forget call to backend SMS endpoint
  fetch(`${API_BASE}/sms/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ to: phone, message, apiKey: SMS_API_KEY }),
  }).then(res => res.json()).then(data => {
    if (data.success) {
      console.log(`[SMS] Sent to ${phone} via Twilio (SID: ${data.sid})`);
    } else {
      console.warn(`[SMS] Backend returned error:`, data.message);
    }
  }).catch(err => {
    // Backend may not be running — fall back to console logging
    console.log(`[SMS-FALLBACK] To: ${phone} | Message: ${message}`);
    console.warn(`[SMS] Could not reach backend SMS endpoint:`, err.message);
  });
}

// ─── SMS Notification Helpers (Full Lifecycle) ─────────────────

export function smsGuideApproved(guide: Guide): void {
  if (guide.phone) {
    sendSmsNotification(
      guide.phone,
      `GUIDER-LANKA: Congratulations ${guide.name}! Your guide account has been approved. You can now accept tour assignments. Login to update your profile.`
    );
  }
}

export function smsGuideRejected(guide: Guide): void {
  if (guide.phone) {
    sendSmsNotification(
      guide.phone,
      `GUIDER-LANKA: Hi ${guide.name}, your guide registration was not approved at this time. Please contact support for more information.`
    );
  }
}

export function smsGuideDeactivated(guide: Guide): void {
  if (guide.phone) {
    sendSmsNotification(
      guide.phone,
      `GUIDER-LANKA: Hi ${guide.name}, your guide account has been deactivated. Please contact support to reactivate.`
    );
  }
}

export function smsAgencyApproved(agency: Agency): void {
  if (agency.phone) {
    sendSmsNotification(
      agency.phone,
      `GUIDER-LANKA: Your agency "${agency.agencyName}" has been approved. You can now post tour requirements and hire guides. Login to get started.`
    );
  }
}

export function smsAgencyRejected(agency: Agency): void {
  if (agency.phone) {
    sendSmsNotification(
      agency.phone,
      `GUIDER-LANKA: Your agency "${agency.agencyName}" registration was not approved. Please contact support for details.`
    );
  }
}

export function smsAgencyDeactivated(agency: Agency): void {
  if (agency.phone) {
    sendSmsNotification(
      agency.phone,
      `GUIDER-LANKA: Your agency "${agency.agencyName}" has been deactivated. Please contact support to reactivate.`
    );
  }
}

export function smsGuideSelectedForJob(guide: Guide, job: JobPosting, agency: Agency): void {
  if (guide.phone) {
    sendSmsNotification(
      guide.phone,
      `GUIDER-LANKA: You've been selected for "${job.title}" at ${job.destination} by ${agency.agencyName}. ${new Date(job.startDate).toLocaleDateString()} to ${new Date(job.endDate).toLocaleDateString()}. Please accept or reject this offer.`
    );
  }
}

export function smsAllocationAccepted(guide: Guide, allocation: GuideAllocation): void {
  if (guide.phone) {
    sendSmsNotification(
      guide.phone,
      `GUIDER-LANKA: You've accepted the job "${allocation.jobTitle}". Tour starts on ${new Date(allocation.startDate).toLocaleDateString()}. Please be prepared!`
    );
  }
}

export function smsAllocationRejected(guide: Guide, allocation: GuideAllocation): void {
  if (guide.phone) {
    sendSmsNotification(
      guide.phone,
      `GUIDER-LANKA: You've declined the job "${allocation.jobTitle}". The agency will be notified to select another guide.`
    );
  }
}

export function smsAllocationCompleted(guide: Guide, allocation: GuideAllocation): void {
  if (guide.phone) {
    sendSmsNotification(
      guide.phone,
      `GUIDER-LANKA: Great work! The job "${allocation.jobTitle}" has been marked as completed. Thank you for your service!`
    );
  }
}

export function smsFeedbackReceived(guide: Guide, feedback: Feedback): void {
  if (guide.phone) {
    const stars = '★'.repeat(feedback.rating) + '☆'.repeat(5 - feedback.rating);
    sendSmsNotification(
      guide.phone,
      `GUIDER-LANKA: You received new feedback from ${feedback.guestName}!\nRating: ${stars}\n"${feedback.comment.slice(0, 120)}${feedback.comment.length > 120 ? '...' : ''}"`
    );
  }
}

import {
  filterEligibleGuides,
  rankEligibleGuides,
  giniCoefficient,
  recentJobsCount,
  type RankedGuide,
} from '@/lib/fairnessScoring';

/**
 * Find and score guides who match a job's requirements.
 * Uses the fairness scoring engine: 0.6·fairness + 0.25·suitability + 0.15·rating
 * Returns guides ranked by composite score (highest first).
 */
export function findMatchedGuides(job: JobPosting): Guide[] {
  const guides = guideDB.getAll();
  const allocations = allocationDB.getAll();
  const blockedDates = blockedDateDB.getAll();

  const eligible = filterEligibleGuides(guides, job, allocations, blockedDates);
  const ranked = rankEligibleGuides(eligible, job, allocations);
  return ranked.map(r => r.guide);
}

/**
 * Find and score guides with full breakdown for the MatchedGuides UI.
 * Returns ranked guides with composite scores and breakdowns.
 */
export function findMatchedGuidesWithScores(job: JobPosting): RankedGuide[] {
  const guides = guideDB.getAll();
  const allocations = allocationDB.getAll();
  const blockedDates = blockedDateDB.getAll();

  const eligible = filterEligibleGuides(guides, job, allocations, blockedDates);
  return rankEligibleGuides(eligible, job, allocations);
}

/**
 * Get fairness stats for the admin panel.
 */
export function getFairnessStats() {
  const guides = guideDB.getAll();
  const allocations = allocationDB.getAll();
  const recentCounts = guides.map(g => recentJobsCount(g.id, allocations));
  const gini = giniCoefficient(recentCounts);
  const maxRecent = Math.max(0, ...recentCounts);
  const avgRecent = recentCounts.length > 0 ? recentCounts.reduce((a, b) => a + b, 0) / recentCounts.length : 0;

  return { gini, maxRecent, avgRecent, guideCounts: guides.map((g, i) => ({ guide: g, recentCount: recentCounts[i] })) };
}

/**
 * Create a fair offer for the top-ranked guide.
 * Returns the allocation (offer) created, or null if no eligible guides.
 */
export function createFairOffer(job: JobPosting): GuideAllocation | null {
  const guides = guideDB.getAll();
  const allocations = allocationDB.getAll();
  const blockedDates = blockedDateDB.getAll();
  const eligible = filterEligibleGuides(guides, job, allocations, blockedDates);
  const ranked = rankEligibleGuides(eligible, job, allocations);

  if (ranked.length === 0) return null;

  const top = ranked[0];
  const responseWindow = job.responseWindowMinutes || 120;
  const offerExpiry = new Date(Date.now() + responseWindow * 60 * 1000);

  const allocation: GuideAllocation = {
    id: generateId('alloc'),
    jobId: job.id,
    guideId: top.guide.id,
    agencyId: job.agencyId,
    guideName: top.guide.name,
    agencyName: job.agencyName,
    jobTitle: job.title,
    status: 'offered',
    allocationDate: new Date(),
    startDate: job.startDate,
    endDate: job.endDate,
    compositeScore: top.breakdown.composite,
    scoreBreakdown: top.breakdown,
    offerExpiry,
    offerRound: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  allocationDB.create(allocation);

  // Notify the top guide
  notificationDB.create({
    id: generateId('notif'),
    recipientId: top.guide.id,
    recipientRole: 'guide',
    title: 'New Job Offer',
    message: `You have a priority job offer from ${job.agencyName} for ${job.title} — ${new Date(job.startDate).toLocaleDateString()} to ${new Date(job.endDate).toLocaleDateString()}. You have ${responseWindow} minutes to respond.`,
    link: `/guide/jobs?jobId=${job.id}`,
    data: { jobId: job.id, jobTitle: job.title, agencyId: job.agencyId, agencyName: job.agencyName, offerExpiry: offerExpiry.toISOString() },
    type: 'info',
    isRead: false,
    createdAt: new Date(),
  });

  if (top.guide.phone) {
    sendSmsNotification(
      top.guide.phone,
      `GUIDER-LANKA: Priority offer! "${job.title}" at ${job.destination} from ${job.agencyName}. You have ${responseWindow} minutes to accept. Score: ${Math.round(top.breakdown.composite * 100)}/100.`
    );
  }

  return allocation;
}

/**
 * When a guide declines or times out, roll to the next ranked guide.
 */
export function rollOverToNextGuide(job: JobPosting, currentRound: number): GuideAllocation | null {
  const guides = guideDB.getAll();
  const allocations = allocationDB.getAll();
  const blockedDates = blockedDateDB.getAll();
  const eligible = filterEligibleGuides(guides, job, allocations, blockedDates);
  const ranked = rankEligibleGuides(eligible, job, allocations);

  // Skip guides who already received an offer for this job
  const offeredGuideIds = allocations
    .filter(a => a.jobId === job.id && ['offered', 'confirmed', 'declined', 'expired'].includes(a.status))
    .map(a => a.guideId);

  const nextRanked = ranked.find(r => !offeredGuideIds.includes(r.guide.id));
  if (!nextRanked) return null; // pool exhausted

  const responseWindow = job.responseWindowMinutes || 120;
  const offerExpiry = new Date(Date.now() + responseWindow * 60 * 1000);
  const nextRound = currentRound + 1;

  const allocation: GuideAllocation = {
    id: generateId('alloc'),
    jobId: job.id,
    guideId: nextRanked.guide.id,
    agencyId: job.agencyId,
    guideName: nextRanked.guide.name,
    agencyName: job.agencyName,
    jobTitle: job.title,
    status: 'offered',
    allocationDate: new Date(),
    startDate: job.startDate,
    endDate: job.endDate,
    compositeScore: nextRanked.breakdown.composite,
    scoreBreakdown: nextRanked.breakdown,
    offerExpiry,
    offerRound: nextRound,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  allocationDB.create(allocation);

  notificationDB.create({
    id: generateId('notif'),
    recipientId: nextRanked.guide.id,
    recipientRole: 'guide',
    title: 'New Job Offer',
    message: `You have a priority job offer from ${job.agencyName} for ${job.title} — ${new Date(job.startDate).toLocaleDateString()} to ${new Date(job.endDate).toLocaleDateString()}. You have ${responseWindow} minutes to respond.`,
    link: `/guide/jobs?jobId=${job.id}`,
    data: { jobId: job.id, jobTitle: job.title, agencyId: job.agencyId, agencyName: job.agencyName, offerExpiry: offerExpiry.toISOString() },
    type: 'info',
    isRead: false,
    createdAt: new Date(),
  });

  if (nextRanked.guide.phone) {
    sendSmsNotification(
      nextRanked.guide.phone,
      `GUIDER-LANKA: Priority offer! "${job.title}" at ${job.destination} from ${job.agencyName}. You have ${responseWindow} minutes to accept.`
    );
  }

  return allocation;
}

/**
 * Check for expired offers and roll to the next guide.
 */
export function processExpiredOffers(): number {
  const expiredOffers = allocationDB.getByStatus('offered').filter(a => {
    return a.offerExpiry && new Date(a.offerExpiry).getTime() < Date.now();
  });

  let rolledCount = 0;

  for (const offer of expiredOffers) {
    allocationDB.update(offer.id, { status: 'expired' });
    const job = jobDB.getById(offer.jobId);
    if (job) {
      const next = rollOverToNextGuide(job, offer.offerRound || 1);
      if (next) rolledCount++;
    }
  }

  return rolledCount;
}

/**
 * Send email notification to a matched guide via backend.
 */
function sendEmailNotification(guide: Guide, job: JobPosting): void {
  const to = guide.email;
  if (!to) return;

  fetch(`${API_BASE}/notifications/send-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      to,
      guideName: guide.name,
      jobTitle: job.title,
      destination: job.destination,
      agencyName: job.agencyName,
      startDate: job.startDate,
      endDate: job.endDate,
    }),
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        console.log(`[Email] ✅ Notification sent to ${guide.name} <${to}> — preview: ${data.previewUrl || 'N/A'}`);
      } else {
        console.warn(`[Email] ⚠️ Failed for ${to}:`, data.message);
      }
    })
    .catch(err => {
      console.log(`[Email-FALLBACK] To: ${to} | Guide: ${guide.name} | Job: ${job.title}`);
      console.warn(`[Email] Could not reach backend email endpoint:`, err.message);
    });
}

/**
 * Notify ONLY matched guides about a new tour posting.
 * Uses the fairness scoring engine to determine matches.
 * Then creates a fair offer for the top-ranked guide.
 */
export function notifyMatchedGuidesAboutJob(job: JobPosting): Guide[] {
  const matched = findMatchedGuides(job);

  // Create fair offer for the top-ranked guide
  createFairOffer(job);

  // Notify all matched guides that a new tour is available (in-app + SMS + email)
  matched.forEach(guide => {
    notificationDB.create({
      id: generateId('notif'),
      recipientId: guide.id,
      recipientRole: 'guide',
      title: 'New Tour Available',
      message: `A new tour "${job.title}" in ${job.destination} (${job.district}) from ${new Date(job.startDate).toLocaleDateString()} to ${new Date(job.endDate).toLocaleDateString()} has been posted by ${job.agencyName}. You've been matched based on your skills, fairness score, and availability.`,
      link: `/guide/jobs?jobId=${job.id}`,
      data: { jobId: job.id, jobTitle: job.title, agencyId: job.agencyId, agencyName: job.agencyName },
      type: 'info',
      isRead: false,
      createdAt: new Date(),
    });
    if (guide.phone) {
      sendSmsNotification(
        guide.phone,
        `GUIDER-LANKA: You've been matched for "${job.title}" in ${job.destination}! ${job.agencyName} needs ${job.guidesNeeded} guide(s) from ${new Date(job.startDate).toLocaleDateString()} to ${new Date(job.endDate).toLocaleDateString()}. Login to see your offer.`
      );
    }
    sendEmailNotification(guide, job);
  });

  return matched;
}

// Keep backward compatibility
export function notifyGuidesAboutJob(job: JobPosting): void {
  notifyMatchedGuidesAboutJob(job);
}

// ─── Firestore Sync ─────────────────────────────────────────────
// When Firebase is initialized, this loads all data from Firestore
// into localStorage so existing sync page reads work seamlessly.
// Called once on app startup.

let _syncStatus: 'idle' | 'syncing' | 'done' | 'error' = 'idle';
let _lastSyncTime: Date | null = null;

export function getSyncStatus() {
  return { status: _syncStatus, lastSyncTime: _lastSyncTime };
}

export async function syncAllFromFirestore(): Promise<void> {
  const { isFirebaseInitialized } = await import('./firebase');
  if (!isFirebaseInitialized) {
    console.log('[Sync] Firebase not initialized, using localStorage only.');
    return;
  }

  _syncStatus = 'syncing';
  console.log('[Sync] Loading data from Firestore...');

  try {
    await Promise.all([
      getAllFromFirestore(getAllUsers, STORAGE_KEYS.users, 'users'),
      getAllFromFirestore(getAllGuides, STORAGE_KEYS.guides, 'guides'),
      getAllFromFirestore(getAllAgencies, STORAGE_KEYS.agencies, 'agencies'),
      getAllFromFirestore(getAllJobs, STORAGE_KEYS.jobs, 'jobs'),
      getAllFromFirestore(getAllAllocations, STORAGE_KEYS.allocations, 'allocations'),
      getAllFromFirestore(getAllNotifications, STORAGE_KEYS.notifications, 'notifications'),
      getAllFromFirestore(getAllBlockedDates, STORAGE_KEYS.blockedDates, 'blockedDates'),
      getAllFromFirestore(getAllFeedback, STORAGE_KEYS.feedback, 'feedback'),
    ]);

    _lastSyncTime = new Date();
    _syncStatus = 'done';
    console.log('[Sync] ✅ Firestore sync complete');

    // Re-seed demo accounts after sync (sync may have overwritten demo profiles)
    ensureSeededAccounts();

    // Start periodic sync
    startPeriodicSync();
  } catch (error) {
    _syncStatus = 'error';
    console.error('[Sync] Failed to load from Firestore:', error);
  }
}

/** Force a refresh from Firestore (e.g. pull-to-refresh, manual sync button) */
export async function refreshFromCloud(): Promise<void> {
  _syncStatus = 'idle';
  await syncAllFromFirestore();
}

// Ensure seeded demo accounts always exist in localStorage (even after Firestore sync overwrites)
// Always ensure demo account passwords exist in localStorage
function ensureDefaultPasswords(): void {
  let passwords: Record<string, string> = {};
  try { passwords = JSON.parse(localStorage.getItem('gl_passwords') || '{}'); } catch { passwords = {}; }
  // Always force-set ALL demo passwords so they survive Firestore syncs and cache clears
  const defaults: Record<string, string> = {
    'admin@guiderlanka.lk': 'Admin@123',
    'kasun.perera@gmail.com': 'Demo@123',
    'amara.silva@gmail.com': 'Demo@123',
    'nimal.fernando@gmail.com': 'Demo@123',
    'priya.j@gmail.com': 'Demo@123',
    'rizwan.m@gmail.com': 'Demo@123',
    'saman.kumara@gmail.com': 'Demo@123',
    'info@ceylontrails.com': 'Demo@123',
    'bookings@lankaexplorer.com': 'Demo@123',
    'hello@islandhorizons.com': 'Demo@123',
  };
  let changed = false;
  for (const [email, pw] of Object.entries(defaults)) {
    if (passwords[email] !== pw) {
      passwords[email] = pw;
      changed = true;
    }
  }
  if (changed) {
    localStorage.setItem('gl_passwords', JSON.stringify(passwords));
  }
}

export function ensureSeededAccounts(): void {
  const users = getAll<User>(STORAGE_KEYS.users);
  const emails = new Set(users.map(u => u.email));

  const seededUsers: User[] = [];
  if (!emails.has('admin@guiderlanka.lk')) {
    seededUsers.push({
      id: 'admin-1', name: 'System Admin', email: 'admin@guiderlanka.lk',
      role: 'admin', status: 'approved',
      createdAt: new Date('2025-01-01'), updatedAt: new Date('2025-01-01'),
    });
  }
  
  const additionalAccounts = [
    { id: 'guide-1', name: 'Kasun Perera', email: 'kasun.perera@gmail.com', role: 'guide' as const, status: 'approved' as const, createdAt: new Date('2025-01-15'), updatedAt: new Date('2025-01-15') },
    { id: 'guide-2', name: 'Amara Silva', email: 'amara.silva@gmail.com', role: 'guide' as const, status: 'approved' as const, createdAt: new Date('2025-02-10'), updatedAt: new Date('2025-02-10') },
    { id: 'guide-3', name: 'Nimal Fernando', email: 'nimal.fernando@gmail.com', role: 'guide' as const, status: 'approved' as const, createdAt: new Date('2025-01-20'), updatedAt: new Date('2025-01-20') },
    { id: 'guide-4', name: 'Priya Jayawardena', email: 'priya.j@gmail.com', role: 'guide' as const, status: 'approved' as const, createdAt: new Date('2025-03-05'), updatedAt: new Date('2025-03-05') },
    { id: 'guide-5', name: 'Mohamed Rizwan', email: 'rizwan.m@gmail.com', role: 'guide' as const, status: 'approved' as const, createdAt: new Date('2025-04-01'), updatedAt: new Date('2025-04-01') },
    { id: 'guide-6', name: 'Saman Kumara', email: 'saman.kumara@gmail.com', role: 'guide' as const, status: 'approved' as const, createdAt: new Date('2025-01-05'), updatedAt: new Date('2025-01-05') },
    { id: 'agency-1', name: 'Ceylon Trails Pvt Ltd', email: 'info@ceylontrails.com', role: 'agency' as const, status: 'approved' as const, createdAt: new Date('2025-01-10'), updatedAt: new Date('2025-01-10') },
    { id: 'agency-2', name: 'Lanka Explorer Tours', email: 'bookings@lankaexplorer.com', role: 'agency' as const, status: 'approved' as const, createdAt: new Date('2025-02-01'), updatedAt: new Date('2025-02-01') },
    { id: 'agency-3', name: 'Island Horizons Travel', email: 'hello@islandhorizons.com', role: 'agency' as const, status: 'approved' as const, createdAt: new Date('2025-03-15'), updatedAt: new Date('2025-03-15') },
  ];

  for (const acc of additionalAccounts) {
    if (!emails.has(acc.email)) {
      seededUsers.push(acc);
    }
  }

  if (seededUsers.length > 0) {
    setItem(STORAGE_KEYS.users, [...users, ...seededUsers]);
  }

  // Also seed guide profiles (demo account IDs: guide-1 through guide-6)
  const existingGuides = getAll<Guide>(STORAGE_KEYS.guides);
  const guideEmails = new Set(existingGuides.map(g => g.email));
  const demoGuides: Guide[] = [
    {
      id: 'guide-1', userId: 'guide-1', name: 'Kasun Perera', email: 'kasun.perera@gmail.com',
      phone: '+94 77 123 4567', NIC: '851234567V', licenseNo: 'TG-2018-001',
      languages: ['English', 'Sinhala', 'Arabic'], fluency: { English: 0.95, Sinhala: 1.0, Arabic: 0.65 },
      specializations: ['Cultural', 'Historical', 'Religious'], district: 'Colombo',
      districts: ['Colombo', 'Gampaha', 'Kalutara', 'Matale', 'Kandy'], regions: ['Western', 'Central'],
      profilePhoto: '', bio: 'Experienced tour guide with over 10 years of expertise in cultural and historical tours around Sri Lanka. Arabic-speaking guide passionate about sharing Sri Lanka\'s rich heritage.',
      availabilityStatus: 'available', totalJobsCompleted: 12, averageRating: 4.8, status: 'approved',
      createdAt: new Date('2025-01-15'), updatedAt: new Date('2025-01-15'),
    },
    {
      id: 'guide-2', userId: 'guide-2', name: 'Amara Silva', email: 'amara.silva@gmail.com',
      phone: '+94 76 234 5678', NIC: '902345678V', licenseNo: 'TG-2019-045',
      languages: ['English', 'Arabic', 'French'], fluency: { English: 0.9, Arabic: 0.75, French: 0.85 },
      specializations: ['Cultural', 'Historical', 'Religious'], district: 'Kandy',
      districts: ['Kandy', 'Matale', 'Nuwara Eliya', 'Sigiriya'], regions: ['Central'],
      profilePhoto: '', bio: 'Specialized in religious, cultural, and historical tours in the hill country. Fluent in Arabic, French, and English with deep knowledge of Buddhist temples and ancient sites.',
      availabilityStatus: 'available', totalJobsCompleted: 8, averageRating: 4.9, status: 'approved',
      createdAt: new Date('2025-02-10'), updatedAt: new Date('2025-02-10'),
    },
    {
      id: 'guide-3', userId: 'guide-3', name: 'Nimal Fernando', email: 'nimal.fernando@gmail.com',
      phone: '+94 71 345 6789', NIC: '783456789V', licenseNo: 'TG-2017-089',
      languages: ['English', 'German'], fluency: { English: 0.88, German: 0.75 },
      specializations: ['Adventure', 'Wildlife', 'Cultural'], district: 'Galle',
      districts: ['Galle', 'Matara', 'Hambantota'], regions: ['Southern'],
      profilePhoto: '', bio: 'Adventure and wildlife enthusiast specializing in cultural tours along the southern coast. German-speaking guide with extensive knowledge of Sri Lankan heritage.',
      availabilityStatus: 'available', totalJobsCompleted: 15, averageRating: 4.7, status: 'approved',
      createdAt: new Date('2025-01-20'), updatedAt: new Date('2025-01-20'),
    },
  ];
  const seededGuides: Guide[] = [];
  for (const g of demoGuides) {
    if (!guideEmails.has(g.email)) seededGuides.push(g);
  }
  if (seededGuides.length > 0) setItem(STORAGE_KEYS.guides, [...existingGuides, ...seededGuides]);

  // Also seed agency profiles (demo account IDs: agency-1 through agency-3)
  const existingAgencies = getAll<Agency>(STORAGE_KEYS.agencies);
  const agencyEmails = new Set(existingAgencies.map(a => a.email));
  const demoAgencies: Agency[] = [
    {
      id: 'agency-1', userId: 'agency-1', agencyName: 'Ceylon Trails Pvt Ltd', email: 'info@ceylontrails.com',
      phone: '+94 11 234 5678', registrationNo: 'TRV-2021-001', address: '42 Galle Road, Colombo 03',
      district: 'Colombo', logo: '', status: 'approved',
      createdAt: new Date('2025-01-10'), updatedAt: new Date('2025-01-10'),
    },
    {
      id: 'agency-2', userId: 'agency-2', agencyName: 'Lanka Explorer Tours', email: 'bookings@lankaexplorer.com',
      phone: '+94 81 345 6789', registrationNo: 'TRV-2020-045', address: '15 Temple Road, Kandy',
      district: 'Kandy', logo: '', status: 'approved',
      createdAt: new Date('2025-02-01'), updatedAt: new Date('2025-02-01'),
    },
    {
      id: 'agency-3', userId: 'agency-3', agencyName: 'Island Horizons Travel', email: 'hello@islandhorizons.com',
      phone: '+94 91 456 7890', registrationNo: 'TRV-2022-088', address: '8 Rampart Street, Galle Fort',
      district: 'Galle', logo: '', status: 'approved',
      createdAt: new Date('2025-03-15'), updatedAt: new Date('2025-03-15'),
    },
  ];
  const seededAgencies: Agency[] = [];
  for (const a of demoAgencies) {
    if (!agencyEmails.has(a.email)) seededAgencies.push(a);
  }
  if (seededAgencies.length > 0) setItem(STORAGE_KEYS.agencies, [...existingAgencies, ...seededAgencies]);

  ensureDefaultPasswords();
}

// Stats
export function getStats() {
  const guides = guideDB.getAll();
  const agencies = agencyDB.getAll();
  const jobs = jobDB.getAll();
  const allocations = allocationDB.getAll();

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
