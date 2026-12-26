import React, { useState } from 'react';
import { useAppStore } from '../../store/useStore';
import { StatCard } from '../../components/ui/StatCard';
import { Button } from '../../components/ui/Button';
import { Users, FileText, CheckCircle, XCircle, Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line
} from 'recharts';
import type { Staff } from '../../types';

export const StaffReports: React.FC = () => {
  const { currentUser, students, applications } = useAppStore();
  const staffUser = currentUser as Staff;
  const staffReferral = staffUser?.referralNumber || 'AICD000001';

  const [dateRange, setDateRange] = useState('This Year');

  const myClients = students.filter(s => s.referralNumber === staffReferral);
  const myApps = applications.filter(a => a.referralNumber === staffReferral);

  const totalClients = myClients.length;
  const totalApps = myApps.length;
  const approvedApps = myApps.filter(a => ['Unconditional Offer', 'Visa Approved', 'Completed'].includes(a.status)).length;
  const rejectedApps = myApps.filter(a => ['Visa Rejected', 'Withdrawn'].includes(a.status)).length;

  const monthlyTrendsData = [
    { month: 'Jan', applications: 3, approved: 1 },
    { month: 'Feb', applications: 5, approved: 2 },
    { month: 'Mar', applications: 8, approved: 4 },
    { month: 'Apr', applications: 6, approved: 3 },
    { month: 'May', applications: 9, approved: 5 }
  ];

  const countryDist: Record<string, number> = {};
  myApps.forEach(a => {
    countryDist[a.country] = (countryDist[a.country] || 0) + 1;
  });

  const countryChartData = Object.keys(countryDist).map(k => ({
    country: k,
    count: countryDist[k]
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Consultant Reports & Analytics</h1>
          <p className="text-xs text-slate-500 mt-1">Detailed metrics for Referral Code: {staffReferral}</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={dateRange}
            onChange={e => setDateRange(e.target.value)}
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
          >
            <option>This Month</option>
            <option>This Quarter</option>
            <option>This Year</option>
            <option>All Time</option>
          </select>
          <Button size="sm" variant="outline" icon={<Download className="w-4 h-4" />}>
            Export PDF
          </Button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard title="Total Clients" value={totalClients} icon={<Users className="w-5 h-5" />} accentColor="blue" />
        <StatCard title="Total Applications" value={totalApps} icon={<FileText className="w-5 h-5" />} accentColor="purple" />
        <StatCard title="Approved Apps" value={approvedApps} icon={<CheckCircle className="w-5 h-5" />} accentColor="emerald" />
        <StatCard title="Rejected Apps" value={rejectedApps} icon={<XCircle className="w-5 h-5" />} accentColor="rose" />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Monthly Application Trends</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrendsData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="applications" stroke="#2563EB" strokeWidth={2} name="Applications" />
                <Line type="monotone" dataKey="approved" stroke="#10B981" strokeWidth={2} name="Approved" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Applications by Destination Country</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={countryChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="country" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
