import { FileQuestion, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';

interface EmptyStateProps {
  title: string;
  message: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export function EmptyState({ title, message, actionLabel, actionHref, onAction }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col items-center justify-center py-16 px-4 text-center"
    >
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center mb-5 shadow-sm ring-1 ring-primary/10">
        <FileQuestion className="w-8 h-8 text-primary/60" />
      </div>
      <h3 className="font-heading text-xl font-semibold text-dark mb-2">{title}</h3>
      <p className="text-neutral text-sm max-w-sm mb-6 leading-relaxed">{message}</p>
      {actionLabel && (actionHref || onAction) && (
        <Button
          onClick={onAction}
          className="bg-primary hover:bg-primary-light text-white shadow-glow-primary transition-all duration-200"
          asChild={!onAction}
        >
          {onAction ? (
            <><Plus className="w-4 h-4 mr-2" />{actionLabel}</>
          ) : (
            <a href={actionHref}><Plus className="w-4 h-4 mr-2" />{actionLabel}</a>
          )}
        </Button>
      )}
    </motion.div>
  );
}
