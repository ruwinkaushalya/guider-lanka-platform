// @ts-nocheck
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { guideDB, agencyDB, jobDB, allocationDB, getStats } from '@/services/mockDatabase';
import { apiAdmin } from '@/services/api';
import { getAuthToken } from '@/services/authToken';
import { Button } from '@/components/ui/button';
import { FileText, BarChart3, Calendar, Download } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface Stats {
  totalGuides: number;
  pendingGuides: number;
  totalAgencies: number;
  pendingAgencies: number;
  activeJobs: number;
  totalJobs: number;
  completedAllocations: number;
  pendingAllocations: number;
  confirmedAllocations: number;
}

export function Reports() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    const loadStats = async () => {
      const hasToken = !!getAuthToken();
      if (hasToken) {
        try {
          const res = await apiAdmin.getStats();
          setStats(res.stats as unknown as Stats);
          return;
        } catch { /* fallback */ }
      }
      setStats(getStats());
    };
    loadStats();
  }, []);

  const downloadCSV = (filename: string, headers: string[], rows: string[][]) => {
    const csv = [headers.join(','), ...rows.map(r => r.map(c => `"${c}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`${filename} downloaded!`);
  };

  const filterByDate = <T extends { createdAt?: Date | string }>(items: T[]): T[] => {
    if (!startDate && !endDate) return items;
    return items.filter(item => {
      const date = new Date(item.createdAt || Date.now());
      if (startDate && date < new Date(startDate)) return false;
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (date > end) return false;
      }
      return true;
    });
  };

  const exportGuides = () => {
    const guides = guideDB.getAll();
    const filtered = filterByDate(guides);
    downloadCSV(
      'guides-report.csv',
      ['Name', 'Email', 'District', 'Languages', 'Specializations', 'Status', 'Jobs Completed', 'Rating', 'Joined Date'],
      filtered.map(g => [
        g.name, g.email, g.district, (g.languages || []).join(';'), (g.specializations || []).join(';'),
        g.status, String(g.totalJobsCompleted || 0), String(g.averageRating || 0), new Date(g.createdAt).toLocaleDateString()
      ])
    );
  };

  const exportAgencies = () => {
    const agencies = agencyDB.getAll();
    const filtered = filterByDate(agencies);
    downloadCSV(
      'agencies-report.csv',
      ['Agency Name', 'Email', 'District', 'Registration No', 'Status', 'Joined Date'],
      filtered.map(a => [
        a.agencyName, a.email, a.district, a.registrationNo, a.status, new Date(a.createdAt).toLocaleDateString()
      ])
    );
  };

  const exportJobs = () => {
    const jobs = jobDB.getAll();
    const filtered = filterByDate(jobs);
    downloadCSV(
      'jobs-report.csv',
      ['Title', 'Agency', 'Destination', 'District', 'Start Date', 'End Date', 'Status', 'Budget', 'Guides Needed'],
      filtered.map(j => [
        j.title, j.agencyName, j.destination, j.district,
        new Date(j.startDate).toLocaleDateString(), new Date(j.endDate).toLocaleDateString(),
        j.status, j.budget, String(j.guidesNeeded)
      ])
    );
  };

  const exportAllocations = () => {
    const allocs = allocationDB.getAll();
    const filtered = filterByDate(allocs);
    downloadCSV(
      'allocations-report.csv',
      ['Guide Name', 'Agency Name', 'Job Title', 'Status', 'Allocation Date', 'Start Date', 'End Date', 'Score'],
      filtered.map(a => [
        a.guideName || '', a.agencyName || '', a.jobTitle || '',
        a.status,
        new Date(a.allocationDate).toLocaleDateString(),
        new Date(a.startDate).toLocaleDateString(),
        new Date(a.endDate).toLocaleDateString(),
        a.compositeScore !== undefined ? String(Math.round(a.compositeScore * 100)) + '%' : ''
      ])
    );
  };

  const exportPDF = (type: string) => {
    let data: string[][];
    let headers: string[];
    let title: string;

    switch (type) {
      case 'guides': {
        const items = guideDB.getAll();
        headers = ['Name', 'Email', 'District', 'Status', 'Jobs', 'Rating'];
        data = items.map(g => [g.name, g.email, g.district, g.status, String(g.totalJobsCompleted), String(g.averageRating)]);
        title = 'Guides Report';
        break;
      }
      case 'agencies': {
        const items = agencyDB.getAll();
        headers = ['Name', 'Email', 'District', 'Status', 'Reg No'];
        data = items.map(a => [a.agencyName, a.email, a.district, a.status, a.registrationNo]);
        title = 'Agencies Report';
        break;
      }
      default: {
        toast.error('PDF export for this type not available');
        return;
      }
    }

    // Generate a simple HTML table for printing
    const tableRows = data.map(row => `<tr>${row.map(c => `<td style="padding:8px 12px;border:1px solid #ddd;font-size:12px">${c}</td>`).join('')}</tr>`).join('');
    const html = `
      <html><head><title>${title}</title>
      <style>body{font-family:Inter,sans-serif;padding:40px}
      h1{font-size:24px;margin-bottom:8px}
      p{color:#666;margin-bottom:24px}
      table{border-collapse:collapse;width:100%}
      th{padding:8px 12px;border:1px solid #0F4C2A;background:#0F4C2A;color:white;font-size:12px;text-align:left}
      td{padding:8px 12px;border:1px solid #ddd;font-size:12px}
      .summary{display:flex;gap:16px;margin-bottom:24px}
      .summary-item{background:#f9f9f9;padding:16px 24px;border-radius:8px;text-align:center}
      .summary-item .num{font-size:24px;font-weight:700;color:#0F4C2A}
      .summary-item .label{font-size:11px;color:#666;margin-top:4px}
      </style></head><body>
      <h1>${title}</h1>
      <p>Generated on ${new Date().toLocaleString()} | ${data.length} records</p>
      <table><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${tableRows}</tbody></table></body></html>`;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}-report.html`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`${title} (HTML) downloaded — open in browser and print to PDF`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shadow-glow-primary">
          <BarChart3 className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-heading text-2xl font-bold text-dark">Reports</h1>
          <p className="text-sm text-neutral">Export and analyze system data</p>
        </div>
      </div>

      {/* Summary Stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Total Guides', value: stats.totalGuides, color: 'text-primary' },
            { label: 'Total Agencies', value: stats.totalAgencies, color: 'text-accent-dark' },
            { label: 'Active Jobs', value: stats.activeJobs, color: 'text-success' },
            { label: 'Completed', value: stats.completedAllocations, color: 'text-primary' },
            { label: 'Pending', value: stats.pendingGuides + stats.pendingAgencies, color: 'text-warning' },
          ].map((item, i) => (
            <div key={i} className="bg-white rounded-xl p-3 text-center shadow-card border border-black/5">
              <p className={`text-xl font-bold font-heading ${item.color}`}>{item.value}</p>
              <p className="text-[10px] text-neutral mt-0.5">{item.label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl p-6 shadow-elevated border border-black/5">
        {/* Date Range Filter */}
        <div className="flex items-center gap-2 mb-6">
          <Calendar className="w-4 h-4 text-neutral" />
          <span className="text-sm font-medium text-dark">Filter by date range (optional)</span>
        </div>
        <div className="grid sm:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="text-sm font-medium text-neutral">Start Date</label>
            <input
              type="date"
              className="mt-1 w-full h-10 rounded-xl border border-black/10 bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-neutral">End Date</label>
            <input
              type="date"
              className="mt-1 w-full h-10 rounded-xl border border-black/10 bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
            />
          </div>
        </div>

        {/* Export Buttons */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-2">
            <Button onClick={exportGuides} variant="outline" className="w-full h-12 border-primary text-primary hover:bg-primary/5 justify-start shadow-sm hover:shadow-glow transition-all">
              <Download className="w-4 h-4 mr-2" /> Export Guides (CSV)
            </Button>
            <Button onClick={() => exportPDF('guides')} size="sm" variant="ghost" className="w-full h-8 text-xs text-primary/70 hover:text-primary hover:bg-primary/5 justify-start">
              <FileText className="w-3.5 h-3.5 mr-1.5" /> Export as PDF (Print)
            </Button>
          </div>
          <div className="space-y-2">
            <Button onClick={exportAgencies} variant="outline" className="w-full h-12 border-accent text-accent-dark hover:bg-accent/5 justify-start shadow-sm">
              <Download className="w-4 h-4 mr-2" /> Export Agencies (CSV)
            </Button>
            <Button onClick={() => exportPDF('agencies')} size="sm" variant="ghost" className="w-full h-8 text-xs text-accent-dark/70 hover:text-accent-dark hover:bg-accent/5 justify-start">
              <FileText className="w-3.5 h-3.5 mr-1.5" /> Export as PDF (Print)
            </Button>
          </div>
          <Button onClick={exportJobs} variant="outline" className="h-12 border-success text-success hover:bg-success/5 justify-start shadow-sm">
            <Download className="w-4 h-4 mr-2" /> Export Jobs (CSV)
          </Button>
          <Button onClick={exportAllocations} variant="outline" className="h-12 border-warning text-warning hover:bg-warning/5 justify-start shadow-sm">
            <Download className="w-4 h-4 mr-2" /> Export Allocations (CSV)
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
