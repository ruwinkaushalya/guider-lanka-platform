import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: string;
  className?: string;
  size?: 'sm' | 'md';
}

const statusStyles: Record<string, string> = {
  pending: 'bg-warning/10 text-warning border-warning/20 shadow-sm',
  approved: 'bg-success/10 text-success border-success/20 shadow-sm',
  rejected: 'bg-danger/10 text-danger border-danger/20 shadow-sm',
  deactivated: 'bg-neutral/10 text-neutral border-neutral/20 shadow-sm',
  open: 'bg-primary/10 text-primary border-primary/20 shadow-sm',
  assigned: 'bg-primary/10 text-primary border-primary/20 shadow-sm',
  completed: 'bg-success/10 text-success border-success/20 shadow-sm',
  cancelled: 'bg-danger/10 text-danger border-danger/20 shadow-sm',
  confirmed: 'bg-success/10 text-success border-success/20 shadow-sm',
  available: 'bg-success/10 text-success border-success/20 shadow-sm',
  unavailable: 'bg-danger/10 text-danger border-danger/20 shadow-sm',
  info: 'bg-primary/10 text-primary border-primary/20 shadow-sm',
  success: 'bg-success/10 text-success border-success/20 shadow-sm',
  warning: 'bg-warning/10 text-warning border-warning/20 shadow-sm',
  error: 'bg-danger/10 text-danger border-danger/20 shadow-sm',
};

const statusDot: Record<string, string> = {
  pending: 'bg-warning',
  approved: 'bg-success',
  rejected: 'bg-danger',
  deactivated: 'bg-neutral',
  open: 'bg-primary',
  assigned: 'bg-primary',
  completed: 'bg-success',
  cancelled: 'bg-danger',
  confirmed: 'bg-success',
  available: 'bg-success',
  unavailable: 'bg-danger',
  info: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-danger',
};

export function StatusBadge({ status, className, size = 'md' }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border font-semibold capitalize transition-all duration-200',
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs',
        statusStyles[status] || 'bg-neutral/10 text-neutral border-neutral/20 shadow-sm',
        className
      )}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full', statusDot[status] || 'bg-neutral')} />
      {status}
    </span>
  );
}
