import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Users, Building2, Briefcase, Handshake,
  FileBarChart, Activity, User, Calendar, Bell, PlusCircle,
  ClipboardList, LogOut, Mountain, Shield, Star, History, Settings as SettingsIcon
} from 'lucide-react';

const iconMap: Record<string, React.ElementType> = {
  LayoutDashboard, Users, Building2, Briefcase, Handshake,
  FileBarChart, Activity, User, Calendar, Bell, PlusCircle,
  ClipboardList, Shield, Star, History, Settings: SettingsIcon
};

interface SidebarProps {
  items: { label: string; href: string; icon: string }[];
  currentPath: string;
  onNavigate: (href: string) => void;
  onLogout: () => void;
  onLogoClick?: () => void;
}

export function Sidebar({ items, currentPath, onNavigate, onLogout, onLogoClick }: SidebarProps) {
  const { currentUser, isAdmin, isGuide, isAgency } = useAuth();

  const getRoleLabel = () => {
    if (isAdmin) return 'Administrator';
    if (isGuide) return 'Tour Guide';
    if (isAgency) return 'Travel Agency';
    return '';
  };

  const getRoleBadge = () => {
    if (isAdmin) return 'bg-primary/10 text-primary';
    if (isGuide) return 'bg-accent/10 text-accent-dark';
    if (isAgency) return 'bg-primary/10 text-primary';
    return 'bg-neutral/10 text-neutral';
  };

  return (
    <div className="w-64 h-full bg-white/95 backdrop-blur-xl border-r border-black/5 flex flex-col shadow-elevated">
      <div className="p-5 border-b border-black/5">
        <button
          type="button"
          onClick={() => onLogoClick?.()}
          className="flex items-center gap-3 mb-3 w-full text-left rounded-xl p-1 -m-1 hover:bg-cream/60 transition-colors duration-200 group focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label="Go to dashboard"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shadow-glow-primary group-hover:scale-105 transition-transform duration-200">
            <Mountain className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-heading font-bold text-base text-dark tracking-tight">GUIDER-LANKA</span>
            <p className="text-[10px] text-neutral uppercase tracking-wider font-medium">{getRoleLabel()} Portal</p>
          </div>
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {items.map((item, index) => {
          const Icon = iconMap[item.icon] || LayoutDashboard;
          const isActive = currentPath === item.href;
          return (
            <motion.button
              key={item.href}
              onClick={() => onNavigate(item.href)}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05, duration: 0.3 }}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ease-spring relative overflow-hidden',
                isActive
                  ? 'bg-primary text-white shadow-glow-primary'
                  : 'text-dark hover:bg-cream/80 hover:shadow-sm'
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="sidebar-active"
                  className="absolute inset-0 bg-primary rounded-xl"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
              <span className="relative z-10">
                <Icon className={cn("w-4 h-4", isActive ? "text-white" : "text-neutral")} />
              </span>
              <span className="relative z-10">{item.label}</span>
            </motion.button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-black/5">
        <div className={cn("px-3 py-2.5 mb-2 rounded-xl", getRoleBadge())}>
          <p className="text-sm font-semibold text-dark truncate">{currentUser?.name}</p>
          <p className="text-xs text-neutral truncate">{currentUser?.email}</p>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-danger hover:bg-danger/10 transition-all duration-200 ease-spring hover:shadow-sm"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );
}
