import { Routes, Route, Navigate } from 'react-router-dom';
import { Landing } from '@/pages/Landing';
import { Login } from '@/pages/auth/Login';
import { GuideLogin } from '@/pages/auth/GuideLogin';
import { AgencyLogin } from '@/pages/auth/AgencyLogin';
import { AdminLogin } from '@/pages/auth/AdminLogin';
import { GuideRegister } from '@/pages/auth/GuideRegister';
import { AgencyRegister } from '@/pages/auth/AgencyRegister';
import { PendingApproval } from '@/pages/auth/PendingApproval';
import { RejectedPage } from '@/pages/auth/RejectedPage';
import { DeactivatedPage } from '@/pages/auth/DeactivatedPage';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { AuthGuard } from '@/components/common/AuthGuard';
import { GuideDashboard } from '@/pages/guide/GuideDashboard';
import { GuideProfile } from '@/pages/guide/GuideProfile';
import GuestFeedback from '@/pages/GuestFeedback';
import { GuideCalendar } from '@/pages/guide/GuideCalendar';
import { GuideJobs } from '@/pages/guide/GuideJobs';
import { GuideNotifications } from '@/pages/guide/GuideNotifications';
import { AgencyDashboard } from '@/pages/agency/AgencyDashboard';
import { AgencyProfile } from '@/pages/agency/AgencyProfile';
import { PostTour } from '@/pages/agency/PostTour';
import { MyPostings } from '@/pages/agency/MyPostings';
import { MatchedGuides } from '@/pages/agency/MatchedGuides';
import { AgencyNotifications } from '@/pages/agency/AgencyNotifications';
import { AdminDashboard } from '@/pages/admin/AdminDashboard';
import { ManageGuides } from '@/pages/admin/ManageGuides';
import { ManageAgencies } from '@/pages/admin/ManageAgencies';
import { ManageJobs } from '@/pages/admin/ManageJobs';
import { ManageAllocations } from '@/pages/admin/ManageAllocations';
import { ManageAdmins } from '@/pages/admin/ManageAdmins';
import { ManageReviews } from '@/pages/admin/ManageReviews';
import { ActivityLog } from '@/pages/admin/ActivityLog';
import { SystemSettings } from '@/pages/admin/SystemSettings';
import { Reports } from '@/pages/admin/Reports';
import { SystemCheck } from '@/pages/admin/SystemCheck';

export function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/feedback/:allocationId" element={<GuestFeedback />} />
      <Route path="/feedback/guide/:guideId" element={<GuestFeedback />} />
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/login/guide" element={<GuideLogin />} />
      <Route path="/login/agency" element={<AgencyLogin />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/register/guide" element={<GuideRegister />} />
      <Route path="/register/agency" element={<AgencyRegister />} />
      <Route path="/pending-approval" element={<PendingApproval />} />
      <Route path="/rejected" element={<RejectedPage />} />
      <Route path="/deactivated" element={<DeactivatedPage />} />

      {/* Guide routes */}
      <Route element={<AuthGuard allowedRoles={['guide']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/guide/dashboard" element={<GuideDashboard />} />
          <Route path="/guide/profile" element={<GuideProfile />} />
          <Route path="/guide/calendar" element={<GuideCalendar />} />
          <Route path="/guide/jobs" element={<GuideJobs />} />
          <Route path="/guide/notifications" element={<GuideNotifications />} />
        </Route>
      </Route>

      {/* Agency routes */}
      <Route element={<AuthGuard allowedRoles={['agency']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/agency/dashboard" element={<AgencyDashboard />} />
          <Route path="/agency/profile" element={<AgencyProfile />} />
          <Route path="/agency/post-tour" element={<PostTour />} />
          <Route path="/agency/my-postings" element={<MyPostings />} />
          <Route path="/agency/matched/:jobId" element={<MatchedGuides />} />
          <Route path="/agency/notifications" element={<AgencyNotifications />} />
        </Route>
      </Route>

      {/* Admin routes */}
      <Route element={<AuthGuard allowedRoles={['admin']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/guides" element={<ManageGuides />} />
          <Route path="/admin/agencies" element={<ManageAgencies />} />
          <Route path="/admin/jobs" element={<ManageJobs />} />
          <Route path="/admin/allocations" element={<ManageAllocations />} />
          <Route path="/admin/admins" element={<ManageAdmins />} />
          <Route path="/admin/reviews" element={<ManageReviews />} />
          <Route path="/admin/activity-log" element={<ActivityLog />} />
          <Route path="/admin/settings" element={<SystemSettings />} />
          <Route path="/admin/reports" element={<Reports />} />
          <Route path="/admin/system-check" element={<SystemCheck />} />
        </Route>
      </Route>

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
