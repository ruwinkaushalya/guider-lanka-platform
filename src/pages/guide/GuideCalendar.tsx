import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { guideDB, allocationDB, blockedDateDB } from '@/services/mockDatabase';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, CalendarDays, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, addMonths, subMonths } from 'date-fns';
import { generateId } from '@/lib/id';

export function GuideCalendar() {
  const [refreshKey, setRefreshKey] = useState(0);
  const { currentUser } = useAuth();
  const guide = guideDB.getByUserId(currentUser?.id || '');
  const [currentDate, setCurrentDate] = useState(new Date());

  if (!guide) return <EmptyState title="Profile not found" message="Could not load your profile." />;

  // Read from DB via useMemo keyed by refreshKey so localStorage changes trigger re-render
  const blockedDates = useMemo(() => blockedDateDB.getByGuideId(guide.id), [guide.id, refreshKey]);
  const allocations = useMemo(() => allocationDB.getByGuideId(guide.id), [guide.id, refreshKey]);

  const confirmedAllocations = allocations.filter(a => a.status === 'confirmed');
  const appliedAllocations = allocations.filter(a => a.status === 'applied');

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const calStart = startOfWeek(monthStart);
  const calEnd = endOfWeek(monthEnd);

  const days: Date[] = [];
  let day = calStart;
  while (day <= calEnd) {
    days.push(day);
    day = addDays(day, 1);
  }

  // Helper: convert any date to local yyyy-MM-dd string to avoid timezone issues
  const toDateStr = (d: Date | string) => {
    const dateObj = typeof d === 'string' ? new Date(d) : d;
    return format(dateObj, 'yyyy-MM-dd');
  };

  const getDayStatus = (date: Date) => {
    const dateStr = toDateStr(date);

    // 1. Blocked dates take highest priority
    if (blockedDates.some(b => b.date === dateStr)) return 'blocked';

    // 2. Confirmed job
    const confirmedAlloc = confirmedAllocations.find(a => {
      const startStr = toDateStr(a.startDate);
      const endStr = toDateStr(a.endDate);
      return dateStr >= startStr && dateStr <= endStr;
    });
    if (confirmedAlloc) return 'confirmed';

    // 3. Applied job
    const appliedAlloc = appliedAllocations.find(a => {
      const startStr = toDateStr(a.startDate);
      const endStr = toDateStr(a.endDate);
      return dateStr >= startStr && dateStr <= endStr;
    });
    if (appliedAlloc) return 'applied';

    return 'available';
  };

  const toggleDate = (date: Date) => {
    if (!guide) return;

    const dateStr = toDateStr(date);
    const existing = blockedDateDB.getByGuideAndDate(guide.id, dateStr);

    // Only prevent creating new blocked dates that overlap with jobs; unblocking is always allowed
    if (!existing) {
      const overlappingAlloc = [...confirmedAllocations, ...appliedAllocations].find(a => {
        const startStr = toDateStr(a.startDate);
        const endStr = toDateStr(a.endDate);
        return dateStr >= startStr && dateStr <= endStr;
      });
      if (overlappingAlloc) {
        toast.error(
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Cannot block: you have a {overlappingAlloc.status} job on this date. Contact the agency to make changes.</span>
          </div>,
          { duration: 4000 }
        );
        return;
      }
    }

    if (existing) {
      blockedDateDB.deleteByGuideAndDate(guide.id, dateStr);
    } else {
      blockedDateDB.create({
        id: generateId('bd'),
        guideId: guide.id,
        date: dateStr,
        reason: 'Personal',
        createdAt: new Date(),
      });
    }
    // Force re-render so the calendar updates immediately
    setRefreshKey(k => k + 1);
  };

  // Styling map for each status
  const statusStyles: Record<string, string> = {
    blocked: 'bg-red-50 text-red-600',
    confirmed: 'bg-amber-50 text-amber-600',
    applied: 'bg-blue-50 text-blue-600',
    available: 'bg-emerald-50 text-emerald-600',
  };

  const upcomingJobs = [...confirmedAllocations, ...appliedAllocations]
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      <h1 className="font-heading text-2xl font-bold text-slate-900">Availability Calendar</h1>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <motion.div
          className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-elevated border border-slate-200/60"
          whileHover={{ y: -2 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        >
          <div className="flex items-center justify-between mb-6">
            <Button variant="ghost" size="icon" onClick={() => setCurrentDate(subMonths(currentDate, 1))} className="hover:bg-slate-50 transition-all duration-300 hover:scale-110">
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <h2 className="font-heading font-semibold text-lg text-slate-900">{format(currentDate, 'MMMM yyyy')}</h2>
            <Button variant="ghost" size="icon" onClick={() => setCurrentDate(addMonths(currentDate, 1))} className="hover:bg-slate-50 transition-all duration-300 hover:scale-110">
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-3 mb-4 text-xs">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-emerald-500" /> Available</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500" /> Blocked</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-amber-500" /> Confirmed Job</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-blue-500" /> Applied</span>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} className="text-center text-xs font-medium text-slate-500 py-2">{d}</div>
            ))}
          </div>

          {/* Days */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((d, i) => {
              const status = getDayStatus(d);
              const isCurrentMonth = isSameMonth(d, currentDate);
              const isToday = isSameDay(d, new Date());
              const style = isCurrentMonth ? statusStyles[status] || '' : '';
              return (
                <motion.button
                  key={`${i}-${refreshKey}`}
                  onClick={() => isCurrentMonth && toggleDate(d)}
                  whileHover={isCurrentMonth ? { scale: 1.1 } : {}}
                  whileTap={isCurrentMonth ? { scale: 0.95 } : {}}
                  className={`
                    aspect-square rounded-lg flex flex-col items-center justify-center text-sm transition-all
                    ${!isCurrentMonth ? 'text-slate-300 cursor-default' : 'cursor-pointer'}
                    ${style}
                    ${isToday ? 'ring-2 ring-primary' : ''}
                  `}
                  disabled={!isCurrentMonth}
                >
                  {format(d, 'd')}
                </motion.button>
              );
            })}
          </div>

          <p className="text-xs text-slate-400 mt-4">
            Click any day in the current month to block or unblock it.
          </p>
        </motion.div>

        {/* Upcoming Jobs */}
        <motion.div
          className="bg-white rounded-2xl p-6 shadow-elevated border border-slate-200/60"
          whileHover={{ y: -2 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        >
          <h3 className="font-heading font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-primary" /> Upcoming Jobs
          </h3>
          {upcomingJobs.length === 0 ? (
            <p className="text-sm text-slate-500">No upcoming jobs</p>
          ) : (
            <div className="space-y-3">
              {upcomingJobs.map(alloc => (
                <motion.div
                  key={alloc.id}
                  className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/60"
                  whileHover={{ scale: 1.02 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                >
                  <div className="flex items-start justify-between">
                    <p className="font-medium text-sm text-slate-900">{alloc.jobTitle}</p>
                    {alloc.status === 'confirmed' ? (
                      <span className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3" /> Confirmed
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                        <Clock className="w-3 h-3" /> Applied
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{alloc.agencyName}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {new Date(alloc.startDate).toLocaleDateString()} - {new Date(alloc.endDate).toLocaleDateString()}
                  </p>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
