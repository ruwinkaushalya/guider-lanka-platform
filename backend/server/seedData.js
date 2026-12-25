/**
 * Seeds the in-memory data store with demo data.
 * Mirrors the data from the frontend mockDatabase.ts so everything stays in sync.
 */

function seedDataStore(memStore) {
  // Users — include admin, guides, AND agencies so dev-login finds them
  memStore._seedCollection('users', [
    { id: 'admin-1', name: 'System Admin', email: 'admin@guiderlanka.lk', role: 'admin', status: 'approved', createdAt: new Date('2025-01-01').toISOString(), updatedAt: new Date('2025-01-01').toISOString() },
    { id: 'guide-1', name: 'Kasun Perera', email: 'kasun.perera@gmail.com', role: 'guide', status: 'approved', createdAt: new Date('2025-01-15').toISOString(), updatedAt: new Date('2025-01-15').toISOString() },
    { id: 'guide-2', name: 'Amara Silva', email: 'amara.silva@gmail.com', role: 'guide', status: 'approved', createdAt: new Date('2025-02-10').toISOString(), updatedAt: new Date('2025-02-10').toISOString() },
    { id: 'guide-3', name: 'Nimal Fernando', email: 'nimal.fernando@gmail.com', role: 'guide', status: 'approved', createdAt: new Date('2025-01-20').toISOString(), updatedAt: new Date('2025-01-20').toISOString() },
    { id: 'guide-4', name: 'Priya Jayawardena', email: 'priya.j@gmail.com', role: 'guide', status: 'approved', createdAt: new Date('2025-03-05').toISOString(), updatedAt: new Date('2025-03-05').toISOString() },
    { id: 'guide-5', name: 'Mohamed Rizwan', email: 'rizwan.m@gmail.com', role: 'guide', status: 'approved', createdAt: new Date('2025-04-01').toISOString(), updatedAt: new Date('2025-04-01').toISOString() },
    { id: 'guide-6', name: 'Saman Kumara', email: 'saman.kumara@gmail.com', role: 'guide', status: 'approved', createdAt: new Date('2025-01-05').toISOString(), updatedAt: new Date('2025-01-05').toISOString() },
    { id: 'agency-1', name: 'Ceylon Trails Pvt Ltd', email: 'info@ceylontrails.com', role: 'agency', status: 'approved', createdAt: new Date('2025-01-10').toISOString(), updatedAt: new Date('2025-01-10').toISOString() },
    { id: 'agency-2', name: 'Lanka Explorer Tours', email: 'bookings@lankaexplorer.com', role: 'agency', status: 'approved', createdAt: new Date('2025-02-01').toISOString(), updatedAt: new Date('2025-02-01').toISOString() },
    { id: 'agency-3', name: 'Island Horizons Travel', email: 'hello@islandhorizons.com', role: 'agency', status: 'approved', createdAt: new Date('2025-03-15').toISOString(), updatedAt: new Date('2025-03-15').toISOString() },
  ]);

  // Guides
  memStore._seedCollection('guides', [
    {
      id: 'guide-1', userId: 'guide-1', name: 'Kasun Perera', email: 'kasun.perera@gmail.com',
      phone: '+94 77 123 4567', NIC: '851234567V', licenseNo: 'TG-2018-001',
      languages: ['English', 'Sinhala', 'Arabic'], fluency: { English: 0.95, Sinhala: 1.0, Arabic: 0.65 },
      specializations: ['Cultural', 'Historical', 'Religious'], district: 'Colombo',
      districts: ['Colombo', 'Gampaha', 'Kalutara', 'Matale', 'Kandy'], regions: ['Western', 'Central'],
      profilePhoto: '', bio: 'Experienced tour guide with over 10 years of expertise...',
      availabilityStatus: 'available', totalJobsCompleted: 12, averageRating: 4.8, status: 'approved',
      createdAt: new Date('2025-01-15').toISOString(), updatedAt: new Date('2025-01-15').toISOString(),
    },
    {
      id: 'guide-2', userId: 'guide-2', name: 'Amara Silva', email: 'amara.silva@gmail.com',
      phone: '+94 76 234 5678', NIC: '902345678V', licenseNo: 'TG-2019-045',
      languages: ['English', 'Arabic', 'French'], fluency: { English: 0.9, Arabic: 0.75, French: 0.85 },
      specializations: ['Cultural', 'Historical', 'Religious'], district: 'Kandy',
      districts: ['Kandy', 'Matale', 'Nuwara Eliya', 'Sigiriya'], regions: ['Central'],
      profilePhoto: '', bio: 'Specialized in religious, cultural, and historical tours...',
      availabilityStatus: 'available', totalJobsCompleted: 8, averageRating: 4.9, status: 'approved',
      createdAt: new Date('2025-02-10').toISOString(), updatedAt: new Date('2025-02-10').toISOString(),
    },
    {
      id: 'guide-3', userId: 'guide-3', name: 'Nimal Fernando', email: 'nimal.fernando@gmail.com',
      phone: '+94 71 345 6789', NIC: '783456789V', licenseNo: 'TG-2017-089',
      languages: ['English', 'German'], fluency: { English: 0.88, German: 0.75 },
      specializations: ['Adventure', 'Wildlife', 'Cultural'], district: 'Galle',
      districts: ['Galle', 'Matara', 'Hambantota'], regions: ['Southern'],
      profilePhoto: '', bio: 'Adventure and wildlife enthusiast specializing in cultural tours...',
      availabilityStatus: 'available', totalJobsCompleted: 15, averageRating: 4.7, status: 'approved',
      createdAt: new Date('2025-01-20').toISOString(), updatedAt: new Date('2025-01-20').toISOString(),
    },
    {
      id: 'guide-4', userId: 'guide-4', name: 'Priya Jayawardena', email: 'priya.j@gmail.com',
      phone: '+94 75 456 7890', NIC: '954567890V', licenseNo: 'TG-2020-112',
      languages: ['English', 'Japanese', 'Arabic'], fluency: { English: 0.92, Japanese: 0.8, Arabic: 0.6 },
      specializations: ['Wildlife', 'Adventure', 'Cultural'], district: 'Badulla',
      districts: ['Badulla', 'Monaragala', 'Matale'], regions: ['Uva', 'Central'],
      profilePhoto: '', bio: 'Wildlife expert, adventure guide, and cultural tour leader...',
      availabilityStatus: 'available', totalJobsCompleted: 5, averageRating: 4.9, status: 'approved',
      createdAt: new Date('2025-03-05').toISOString(), updatedAt: new Date('2025-03-05').toISOString(),
    },
    {
      id: 'guide-5', userId: 'guide-5', name: 'Mohamed Rizwan', email: 'rizwan.m@gmail.com',
      phone: '+94 78 567 8901', NIC: '885678901V', licenseNo: 'TG-2019-156',
      languages: ['English', 'Tamil', 'Arabic'], fluency: { English: 0.85, Tamil: 1.0, Arabic: 0.9 },
      specializations: ['Cultural', 'Historical', 'Religious', 'Wildlife', 'Adventure'], district: 'Jaffna',
      districts: ['Jaffna', 'Kilinochchi', 'Mannar', 'Mullaitivu', 'Vavuniya', 'Matale'], regions: ['Northern', 'Central'],
      profilePhoto: '', bio: 'Multi-specialty cultural guide with expertise across Sri Lanka...',
      availabilityStatus: 'available', totalJobsCompleted: 3, averageRating: 4.6, status: 'approved',
      createdAt: new Date('2025-04-01').toISOString(), updatedAt: new Date('2025-04-01').toISOString(),
    },
    {
      id: 'guide-6', userId: 'guide-6', name: 'Saman Kumara', email: 'saman.kumara@gmail.com',
      phone: '+94 77 890 1234', NIC: '861234567V', licenseNo: 'TG-2016-210',
      languages: ['English', 'Arabic', 'Sinhala'], fluency: { English: 0.92, Arabic: 0.8, Sinhala: 1.0 },
      specializations: ['Cultural', 'Historical', 'Religious', 'Wildlife', 'Adventure'],
      district: 'Matale', districts: ['Matale', 'Kandy', 'Sigiriya', 'Dambulla', 'Polonnaruwa', 'Anuradhapura'],
      regions: ['Central', 'North Central'],
      profilePhoto: '', bio: 'Premium all-round guide specializing in Sri Lanka Cultural Triangle...',
      availabilityStatus: 'available', totalJobsCompleted: 28, averageRating: 4.9, status: 'approved',
      createdAt: new Date('2025-01-05').toISOString(), updatedAt: new Date('2025-01-05').toISOString(),
    },
  ]);

  // Agencies
  memStore._seedCollection('agencies', [
    { id: 'agency-1', userId: 'agency-1', agencyName: 'Ceylon Trails Pvt Ltd', email: 'info@ceylontrails.com', phone: '+94 11 234 5678', registrationNo: 'TRV-2021-001', address: '42 Galle Road, Colombo 03', district: 'Colombo', logo: '', status: 'approved', createdAt: new Date('2025-01-10').toISOString(), updatedAt: new Date('2025-01-10').toISOString() },
    { id: 'agency-2', userId: 'agency-2', agencyName: 'Lanka Explorer Tours', email: 'bookings@lankaexplorer.com', phone: '+94 81 345 6789', registrationNo: 'TRV-2020-045', address: '15 Temple Road, Kandy', district: 'Kandy', logo: '', status: 'approved', createdAt: new Date('2025-02-01').toISOString(), updatedAt: new Date('2025-02-01').toISOString() },
    { id: 'agency-3', userId: 'agency-3', agencyName: 'Island Horizons Travel', email: 'hello@islandhorizons.com', phone: '+94 91 456 7890', registrationNo: 'TRV-2022-088', address: '8 Rampart Street, Galle Fort', district: 'Galle', logo: '', status: 'approved', createdAt: new Date('2025-03-15').toISOString(), updatedAt: new Date('2025-03-15').toISOString() },
  ]);

  // Jobs
  const now = Date.now();
  memStore._seedCollection('jobs', [
    { id: 'job-1', agencyId: 'agency-1', agencyName: 'Ceylon Trails Pvt Ltd', title: 'Sigiriya Heritage Tour', destination: 'Sigiriya', district: 'Matale', region: 'Central', startDate: new Date(now + 7 * 86400000).toISOString(), endDate: new Date(now + 9 * 86400000).toISOString(), requiredLanguages: ['English'], requiredSpecializations: ['Cultural', 'Historical'], guidesNeeded: 2, requirements: 'Guide must have experience with ancient history...', description: 'A comprehensive 3-day tour of the Sigiriya Rock Fortress...', budget: 'LKR 12,000 per day', coverImage: '', status: 'open', responseWindowMinutes: 120, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: 'job-2', agencyId: 'agency-2', agencyName: 'Lanka Explorer Tours', title: 'Southern Coast Adventure', destination: 'Galle & Mirissa', district: 'Galle', region: 'Southern', startDate: new Date(now + 10 * 86400000).toISOString(), endDate: new Date(now + 14 * 86400000).toISOString(), requiredLanguages: ['English', 'German'], requiredSpecializations: ['Beach', 'Adventure'], guidesNeeded: 1, requirements: 'Must be comfortable with water activities...', description: '5-day coastal adventure including whale watching...', budget: 'LKR 15,000 per day', coverImage: '', status: 'open', responseWindowMinutes: 120, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: 'job-3', agencyId: 'agency-3', agencyName: 'Island Horizons Travel', title: 'Kandy Temple Circuit', destination: 'Kandy', district: 'Kandy', region: 'Central', startDate: new Date(now + 14 * 86400000).toISOString(), endDate: new Date(now + 16 * 86400000).toISOString(), requiredLanguages: ['English', 'French'], requiredSpecializations: ['Religious', 'Cultural'], guidesNeeded: 1, requirements: 'Deep knowledge of Buddhist culture...', description: '3-day immersive temple circuit...', budget: 'LKR 10,000 per day', coverImage: '', status: 'open', responseWindowMinutes: 60, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  ]);

  // Allocations
  memStore._seedCollection('allocations', [
    { id: 'alloc-1', jobId: 'job-completed-1', guideId: 'guide-1', agencyId: 'agency-1', guideName: 'Kasun Perera', agencyName: 'Ceylon Trails Pvt Ltd', jobTitle: 'Colombo City Walk', status: 'completed', allocationDate: new Date(now - 30 * 86400000).toISOString(), startDate: new Date(now - 30 * 86400000).toISOString(), endDate: new Date(now - 28 * 86400000).toISOString(), createdAt: new Date(now - 35 * 86400000).toISOString(), updatedAt: new Date(now - 28 * 86400000).toISOString() },
    { id: 'alloc-2', jobId: 'job-completed-2', guideId: 'guide-3', agencyId: 'agency-3', guideName: 'Nimal Fernando', agencyName: 'Island Horizons Travel', jobTitle: 'Galle Fort Tour', status: 'completed', allocationDate: new Date(now - 20 * 86400000).toISOString(), startDate: new Date(now - 20 * 86400000).toISOString(), endDate: new Date(now - 19 * 86400000).toISOString(), createdAt: new Date(now - 25 * 86400000).toISOString(), updatedAt: new Date(now - 19 * 86400000).toISOString() },
  ]);

  // Notifications
  memStore._seedCollection('notifications', [
    { id: 'notif-1', recipientId: 'guide-1', recipientRole: 'guide', title: 'New Job Offer', message: 'You have a new job offer from Ceylon Trails...', type: 'info', isRead: false, createdAt: new Date(now - 2 * 3600000).toISOString() },
    { id: 'notif-2', recipientId: 'agency-1', recipientRole: 'agency', title: 'Job Posted', message: 'Your job posting "Sigiriya Heritage Tour" has been submitted...', type: 'success', isRead: false, createdAt: new Date(now - 4 * 3600000).toISOString() },
  ]);

  // Blocked dates
  const localDateStr = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  memStore._seedCollection('blockedDates', [
    { id: 'bd-1', guideId: 'guide-1', date: localDateStr(new Date(now + 1 * 86400000)), reason: 'Family event', createdAt: new Date().toISOString() },
    { id: 'bd-2', guideId: 'guide-1', date: localDateStr(new Date(now + 2 * 86400000)), reason: 'Family event', createdAt: new Date().toISOString() },
  ]);

  // Passwords store (for dev mode auth)
  memStore._seedCollection('passwords', [
    { email: 'admin@guiderlanka.lk', password: 'Admin@123' },
    { email: 'kasun.perera@gmail.com', password: 'Demo@123' },
    { email: 'amara.silva@gmail.com', password: 'Demo@123' },
    { email: 'nimal.fernando@gmail.com', password: 'Demo@123' },
    { email: 'priya.j@gmail.com', password: 'Demo@123' },
    { email: 'rizwan.m@gmail.com', password: 'Demo@123' },
    { email: 'saman.kumara@gmail.com', password: 'Demo@123' },
    { email: 'info@ceylontrails.com', password: 'Demo@123' },
    { email: 'bookings@lankaexplorer.com', password: 'Demo@123' },
    { email: 'hello@islandhorizons.com', password: 'Demo@123' },
  ]);

  // Feedback (empty)
  memStore._seedCollection('feedback', []);
}

module.exports = { seedDataStore };
