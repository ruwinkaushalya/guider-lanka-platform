import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { useState } from 'react';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';

export function DashboardLayout() {
  const { logout, isAdmin, isGuide, isAgency } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleLogoClick = () => {
    if (isAdmin) navigate('/admin/dashboard');
    else if (isGuide) navigate('/guide/dashboard');
    else if (isAgency) navigate('/agency/dashboard');
    else navigate('/');
  };

  const getMenuItems = () => {
    if (isAdmin) return [
      { label: 'Dashboard', href: '/admin/dashboard', icon: 'LayoutDashboard' },
      { label: 'Manage Admins', href: '/admin/admins', icon: 'Shield' },
      { label: 'Manage Guides', href: '/admin/guides', icon: 'Users' },
      { label: 'Manage Agencies', href: '/admin/agencies', icon: 'Building2' },
      { label: 'Manage Jobs', href: '/admin/jobs', icon: 'Briefcase' },
      { label: 'Allocations', href: '/admin/allocations', icon: 'Handshake' },
      { label: 'Reviews', href: '/admin/reviews', icon: 'Star' },
      { label: 'Activity Log', href: '/admin/activity-log', icon: 'History' },
      { label: 'System Settings', href: '/admin/settings', icon: 'Settings' },
      { label: 'Reports', href: '/admin/reports', icon: 'FileBarChart' },
      { label: 'System Check', href: '/admin/system-check', icon: 'Activity' },
    ];
    if (isGuide) return [
      { label: 'Dashboard', href: '/guide/dashboard', icon: 'LayoutDashboard' },
      { label: 'My Profile', href: '/guide/profile', icon: 'User' },
      { label: 'Calendar', href: '/guide/calendar', icon: 'Calendar' },
      { label: 'My Jobs', href: '/guide/jobs', icon: 'Briefcase' },
      { label: 'Notifications', href: '/guide/notifications', icon: 'Bell' },
    ];
    if (isAgency) return [
      { label: 'Dashboard', href: '/agency/dashboard', icon: 'LayoutDashboard' },
      { label: 'My Profile', href: '/agency/profile', icon: 'Building2' },
      { label: 'Post Tour', href: '/agency/post-tour', icon: 'PlusCircle' },
      { label: 'My Postings', href: '/agency/my-postings', icon: 'ClipboardList' },
      { label: 'Notifications', href: '/agency/notifications', icon: 'Bell' },
    ];
    return [];
  };

  return (
    <div className="min-h-screen bg-cream flex">
      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <div className={`fixed lg:static inset-y-0 left-0 z-50 transform ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      } lg:translate-x-0 transition-transform duration-300 ease-spring`}>
        <Sidebar
          items={getMenuItems()}
          currentPath={location.pathname}
          onNavigate={(href) => {
            navigate(href);
            setSidebarOpen(false);
          }}
          onLogout={handleLogout}
          onLogoClick={() => {
            handleLogoClick();
            setSidebarOpen(false);
          }}
        />
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden mr-2 hover:bg-cream/80"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </Button>
        </Navbar>
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] as const }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
