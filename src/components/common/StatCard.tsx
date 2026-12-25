import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';

interface StatCardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  subtitle?: string;
  color?: 'primary' | 'accent' | 'success' | 'warning' | 'danger';
  className?: string;
  index?: number;
}

const colorMap = {
  primary: 'bg-primary/10 text-primary ring-1 ring-primary/20',
  accent: 'bg-accent/10 text-accent-dark ring-1 ring-accent/20',
  success: 'bg-success/10 text-success ring-1 ring-success/20',
  warning: 'bg-warning/10 text-warning ring-1 ring-warning/20',
  danger: 'bg-danger/10 text-danger ring-1 ring-danger/20',
};

const glowMap = {
  primary: 'hover:shadow-glow-primary',
  accent: 'hover:shadow-glow',
  success: 'hover:shadow-sm',
  warning: 'hover:shadow-sm',
  danger: 'hover:shadow-sm',
};

export function StatCard({ title, value, icon: Icon, subtitle, color = 'primary', className, index = 0 }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -2, transition: { duration: 0.2 } }}
      className={cn(
        'bg-white rounded-2xl p-5 shadow-card border border-black/5 hover:shadow-elevated transition-all duration-300 ease-spring cursor-default',
        glowMap[color],
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-sm text-neutral font-body font-medium mb-1.5">{title}</p>
          <p className="text-3xl font-bold font-heading text-dark tracking-tight">{value}</p>
          {subtitle && (
            <p className="text-xs text-neutral mt-2 font-medium">{subtitle}</p>
          )}
        </div>
        <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center shadow-sm', colorMap[color])}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </motion.div>
  );
}
