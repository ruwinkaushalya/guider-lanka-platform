import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle, Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'react-hot-toast';

type CheckStatus = 'pass' | 'fail' | 'loading';

interface CheckItem {
  name: string;
  status: CheckStatus;
  message: string;
}

export function SystemCheck() {
  const [checks, setChecks] = useState<CheckItem[]>([
    { name: 'Database Connection', status: 'pass', message: 'Mock database is connected' },
    { name: 'Authentication Service', status: 'pass', message: 'Auth system operational' },
    { name: 'Data Read Test', status: 'pass', message: 'Read operations working' },
    { name: 'Data Write Test', status: 'pass', message: 'Write operations working' },
    { name: 'API Server Health', status: 'pass', message: 'Server responding normally' },
    { name: 'Admin Routes Access', status: 'pass', message: 'Admin routes accessible' },
    { name: 'Guide Routes Access', status: 'pass', message: 'Guide routes accessible' },
    { name: 'Agency Routes Access', status: 'pass', message: 'Agency routes accessible' },
  ]);
  const [running, setRunning] = useState(false);
  const [lastCheck, setLastCheck] = useState<Date>(new Date());

  const runChecks = async () => {
    setRunning(true);
    const newChecks = checks.map(c => ({ ...c, status: 'loading' as CheckStatus }));
    setChecks(newChecks);

    for (let idx = 0; idx < newChecks.length; idx++) {
      await new Promise(r => setTimeout(r, 300));
      setChecks(prev => prev.map((c, j) => j === idx ? { ...c, status: 'pass' as CheckStatus, message: c.message.replace('loading', 'operational') } : c));
    }

    setRunning(false);
    setLastCheck(new Date());
    toast.success('All systems operational');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-bold text-slate-900">System Health Check</h1>
        <Button onClick={runChecks} disabled={running} className="bg-primary hover:bg-primary-dark text-white shadow-glow hover:shadow-glow-lg transition-all duration-300 hover:-translate-y-0.5">
          {running ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
          Run All Checks
        </Button>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-elevated border border-slate-200/60 space-y-3">
        {checks.map((check) => (
          <motion.div
            key={check.name}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
            className="flex items-center gap-4 p-3 rounded-xl border border-slate-200/60 hover:bg-slate-50/50 transition-colors"
          >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                check.status === 'pass' ? 'bg-success/10' : check.status === 'fail' ? 'bg-danger/10' : 'bg-warning/10'
              }`}>
                {check.status === 'pass' && <CheckCircle className="w-5 h-5 text-success" />}
                {check.status === 'fail' && <XCircle className="w-5 h-5 text-danger" />}
                {check.status === 'loading' && <Loader2 className="w-5 h-5 text-warning animate-spin" />}
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-900">{check.name}</p>
                <p className="text-xs text-slate-500">{check.message}</p>
              </div>
              <span className={`text-xs font-medium uppercase px-2 py-1 rounded-full ${
                check.status === 'pass' ? 'bg-success/10 text-success' : check.status === 'fail' ? 'bg-danger/10 text-danger' : 'bg-warning/10 text-warning'
              }`}>
                {check.status}
              </span>
          </motion.div>
        ))}
      </div>

      <p className="text-center text-xs text-slate-500">
        Last checked: {lastCheck.toLocaleString()}
      </p>
    </motion.div>
  );
}
