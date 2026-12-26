import React, { useState, useEffect } from 'react';
import { useAppStore } from '../../store/useStore';
import { DataTable } from '../../components/ui/DataTable';
import type { Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ReferralBadge } from '../../components/ui/ReferralBadge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import {
  UserPlus,
  Users,
  Star,
  MapPin,
  TrendingUp,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle,
  FileText
} from 'lucide-react';

export const StaffAgents: React.FC = () => {
  const { currentUser, staffList, students, applications, createConsultantAgent, fetchConsultantAgents } = useAppStore();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [agentsWithLiveStats, setAgentsWithLiveStats] = useState<any[]>([]);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    office: 'Lahore HQ',
    city: 'Lahore',
    liveLocation: '',
    password: '',
    designation: 'Education Agent'
  });

  const loadAgents = async () => {
    try {
      const data = await fetchConsultantAgents();
      if (Array.isArray(data) && data.length > 0) {
        setAgentsWithLiveStats(data);
      } else {
        // Fallback filter from store
        const myName = currentUser?.name || '';
        const myId = currentUser?.id || '';
        const fallback = staffList.filter(s =>
          s.role?.toLowerCase() === 'agent' &&
          (s.consultantId === myId || (s.consultantName && s.consultantName.toLowerCase() === myName.toLowerCase()))
        );
        setAgentsWithLiveStats(fallback);
      }
    } catch {
      // Fallback filter from store
      const myName = currentUser?.name || '';
      const myId = currentUser?.id || '';
      const fallback = staffList.filter(s =>
        s.role?.toLowerCase() === 'agent' &&
        (s.consultantId === myId || (s.consultantName && s.consultantName.toLowerCase() === myName.toLowerCase()))
      );
      setAgentsWithLiveStats(fallback);
    }
  };

  useEffect(() => {
    loadAgents();
  }, [staffList, currentUser]);

  const handleCreateAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const newAgent = await createConsultantAgent({
        ...form,
        liveLocation: form.liveLocation.trim() || `${form.office} (${form.city})`
      });

      alert(`✅ Education Agent "${newAgent.name}" created successfully!\nReferral Code: ${newAgent.referralNumber}`);
      setIsAddOpen(false);
      setForm({
        name: '',
        email: '',
        phone: '',
        office: 'Lahore HQ',
        city: 'Lahore',
        liveLocation: '',
        password: '',
        designation: 'Education Agent'
      });
      await loadAgents();
    } catch (err: any) {
      alert(`Failed to create agent: ${err.message || 'Error occurred'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Calculate high-level stats
  const totalAgents = agentsWithLiveStats.length;
  const activeAgents = agentsWithLiveStats.filter(a => a.status === 'active').length;
  const totalAgentClients = agentsWithLiveStats.reduce((sum, a) => {
    const clientsCount = a.totalClients ?? students.filter(s => s.referralNumber === a.referralNumber).length;
    return sum + clientsCount;
  }, 0);

  const totalAgentApps = agentsWithLiveStats.reduce((sum, a) => {
    const appsCount = a.totalApplications ?? applications.filter(app => app.referralNumber === a.referralNumber).length;
    return sum + appsCount;
  }, 0);

  const columns: Column<any>[] = [
    {
      header: 'Agent Profile',
      accessor: (item) => (
        <div className="flex items-center gap-3">
          <img
            src={item.profileImage || item.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250'}
            alt={item.fullName || item.name}
            className="w-10 h-10 rounded-full object-cover ring-2 ring-indigo-200"
          />
          <div>
            <div className="font-bold text-slate-900 flex items-center gap-1.5">
              <span>{item.fullName || item.name}</span>
              <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded font-semibold">
                Agent
              </span>
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              {item.designation || 'Education Agent'}
            </div>
          </div>
        </div>
      )
    },
    {
      header: 'Referral Code',
      accessor: (item) => <ReferralBadge code={item.referralNumber} />
    },
    {
      header: 'Live Location & Branch',
      accessor: (item) => (
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
            <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <span>{item.liveLocation || `${item.office} (${item.city})`}</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">{item.office || 'Lahore HQ'} • {item.city || 'Lahore'}</div>
        </div>
      )
    },
    {
      header: 'Admin Rating',
      accessor: (item) => {
        const rating = item.rating !== undefined ? Number(item.rating) : 5;
        return (
          <div>
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-bold text-xs">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>{rating.toFixed(1)} / 5.0</span>
            </div>
            {item.ratingFeedback && (
              <div className="text-[10px] text-slate-500 mt-1 max-w-[140px] truncate" title={item.ratingFeedback}>
                "{item.ratingFeedback}"
              </div>
            )}
          </div>
        );
      }
    },
    {
      header: 'Client Progress',
      accessor: (item) => {
        const clients = item.totalClients ?? students.filter(s => s.referralNumber === item.referralNumber).length;
        const apps = item.totalApplications ?? applications.filter(a => a.referralNumber === item.referralNumber).length;
        return (
          <div className="text-xs space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-800">{clients}</span>
              <span className="text-[11px] text-slate-500">Students</span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-blue-600 font-medium">
              <FileText className="w-3 h-3" />
              <span>{apps} Applications</span>
            </div>
          </div>
        );
      }
    },
    {
      header: 'Contact Details',
      accessor: (item) => (
        <div className="text-xs space-y-1">
          <div className="flex items-center gap-1.5 text-slate-700">
            <Mail className="w-3 h-3 text-slate-400" />
            <span>{item.email}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-700 font-mono text-[11px]">
            <Phone className="w-3 h-3 text-slate-400" />
            <span>{item.phone}</span>
          </div>
        </div>
      )
    },
    {
      header: 'Status',
      accessor: (item) => <StatusBadge status={item.status || 'active'} />
    }
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <span>My Education Agents Team</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 border border-indigo-200">
              {totalAgents} Agents
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Create and track your sub-agents, monitor their client conversions, view live locations, and check Admin quality ratings.
          </p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} icon={<UserPlus className="w-4 h-4" />}>
          Create New Agent
        </Button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Total Agents</div>
            <div className="text-xl font-bold text-slate-900">{totalAgents}</div>
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Active Agents</div>
            <div className="text-xl font-bold text-emerald-700">{activeAgents}</div>
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Agent Clients</div>
            <div className="text-xl font-bold text-blue-700">{totalAgentClients}</div>
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-500">
            <Star className="w-5 h-5 fill-amber-400" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Applications</div>
            <div className="text-xl font-bold text-amber-600">{totalAgentApps}</div>
          </div>
        </div>
      </div>

      {/* Agents Table */}
      <DataTable
        columns={columns}
        data={agentsWithLiveStats}
        keyExtractor={(item) => item._id || item.id}
        searchField={(item) => `${item.fullName || item.name} ${item.email} ${item.referralNumber} ${item.liveLocation || ''}`}
        searchPlaceholder="Search your agents by name, email, code or location..."
      />

      {/* MODAL: Create New Agent */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Create New Education Agent"
      >
        <form onSubmit={handleCreateAgent} className="space-y-4 text-xs">
          <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-900 flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <p>
              This agent will be registered under your consultant profile (<strong>{currentUser?.name}</strong>). A sequential unique referral code (e.g., <strong>i3AGT...</strong>) will be auto-generated.
            </p>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Agent Full Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Asad Malik"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Agent Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="agent@example.com"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                placeholder="+92 300 1234567"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Branch / Office</label>
              <input
                type="text"
                value={form.office}
                onChange={e => setForm({ ...form, office: e.target.value })}
                placeholder="e.g. Lahore HQ, Multan Branch"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={form.city}
                onChange={e => setForm({ ...form, city: e.target.value })}
                placeholder="e.g. Lahore"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Live Location / Processing Hub
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-rose-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={form.liveLocation}
                onChange={e => setForm({ ...form, liveLocation: e.target.value })}
                placeholder="e.g. Gulberg III, Lahore, Pakistan"
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Login Password *</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                placeholder="At least 6 characters"
                className="w-full pl-9 pr-10 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-0.5 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" type="button" onClick={() => setIsAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              Create & Assign Agent
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default StaffAgents;

