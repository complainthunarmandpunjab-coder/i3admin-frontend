import React, { useState, useMemo } from 'react';
import { useAppStore } from '../../store/useStore';
import {
  FileText,
  CheckCircle,
  Clock,
  BarChart3,
  ChevronDown,
  Calendar,
  ArrowRight,
  Building2,
  CheckSquare,
  Square,
  ShieldCheck,
  FileCheck2,
  FolderCheck,
  Sliders,
  Pencil,
  Trash2,
  MessageSquare,
  Send,
  AlertCircle,
  Check
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { ApplicationProgressionModal } from '../../components/ui/ApplicationProgressionModal';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import type { ApplicationStatus } from '../../types';

export const ProcessorDashboard: React.FC = () => {
  const { currentUser, students, applications, updateApplicationStatus, updateApplicationDetails, deleteRecord, addApplicationNote } = useAppStore();
  const navigate = useNavigate();

  const [overviewFilter, setOverviewFilter] = useState<'30days' | '7days' | '90days'>('30days');
  const [selectedAppForStatus, setSelectedAppForStatus] = useState<any | null>(null);
  const [selectedAppForEdit, setSelectedAppForEdit] = useState<any | null>(null);
  const [selectedAppForNotes, setSelectedAppForNotes] = useState<any | null>(null);
  const [newNoteText, setNewNoteText] = useState('');
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);
  const [noteSuccessMsg, setNoteSuccessMsg] = useState('');
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    universityName: '',
    programName: '',
    country: '',
    intake: '',
    visaType: ''
  });

  const handleDeleteApp = async (app: any) => {
    if (window.confirm(`Are you sure you want to delete application ${app.id} for ${app.student}? This cannot be undone.`)) {
      try {
        await deleteRecord('application', app.id);
      } catch (err: any) {
        alert(err?.response?.data?.message || err?.message || 'Failed to delete application');
      }
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppForEdit) return;
    try {
      setIsSubmittingEdit(true);
      await updateApplicationDetails(selectedAppForEdit.id, editForm);
      setSelectedAppForEdit(null);
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to update application');
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppForNotes || !newNoteText.trim()) return;
    try {
      setIsSubmittingNote(true);
      await addApplicationNote(selectedAppForNotes.id, newNoteText.trim());
      setNoteSuccessMsg('Note sent successfully! Admin and assigned Consultant/Agent have been notified.');
      setNewNoteText('');
      setTimeout(() => setNoteSuccessMsg(''), 4000);
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to send note');
    } finally {
      setIsSubmittingNote(false);
    }
  };

  // Interactive Verification Tasks for Processor
  const [tasks, setTasks] = useState([
    { id: '1', title: 'Verify Academic Transcripts — Shaista Khan', time: '10:30 AM', completed: false, highlight: true },
    { id: '2', title: 'Submit Application File — Ali Ahmed to Birmingham', time: '01:00 PM', completed: false, highlight: false },
    { id: '3', title: 'Issue CAS / Offer Letter — Asad Ali', time: '03:30 PM', completed: false, highlight: false },
    { id: '4', title: 'Check Visa Financials — Maria Khan', time: '04:30 PM', completed: false, highlight: false }
  ]);

  const toggleTask = (id: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const totalAppsCount = applications.length || 12;
  const inQueueCount = applications.filter(a => ['Draft', 'Documents Pending'].includes(a.status)).length || 4;
  const readyCount = applications.filter(a => a.status === 'Ready for Submission').length || 3;
  const underReviewCount = applications.filter(a => a.status === 'Under Review').length || 3;
  const approvedCount = applications.filter(a => ['Unconditional Offer', 'Visa Approved', 'Completed', 'Approved', 'approved'].includes(a.status)).length || 2;

  // Donut chart status distribution
  const donutProgressData = [
    { name: 'In Queue', value: inQueueCount, color: '#3B82F6' },
    { name: 'Under Review', value: underReviewCount, color: '#F59E0B' },
    { name: 'Approved', value: approvedCount, color: '#10B981' }
  ];

  // Processing activity bar chart data
  const processingActivityData = useMemo(() => {
    return [
      { date: 'Oct 05', count: 4 },
      { date: 'Oct 10', count: 6 },
      { date: 'Oct 15', count: 3 },
      { date: 'Oct 20', count: 7 },
      { date: 'Oct 25', count: 9 },
      { date: 'Oct 30', count: 5 }
    ];
  }, []);

  // Display applications
  const displayApplications = useMemo(() => {
    if (applications && applications.length > 0) {
      return [...applications]
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        .slice(0, 20)
        .map((app, i) => ({
          id: app.id || `app-${i}`,
          student: app.studentName || 'Student',
          avatar: `https://images.unsplash.com/photo-${1534528741775 + (i % 5) * 200}?auto=format&fit=crop&q=80&w=100`,
          university: app.universityName || 'University of Manchester',
          program: app.programName || 'MSc Data Science',
          country: app.country || 'Target Country',
          status: app.status || 'Under Review',
          referral: app.referralNumber || 'AICD000001',
          rawApp: app
        }));
    }
    return [
      {
        id: '1',
        student: 'Shaista Khan',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=100',
        university: 'University of Manchester',
        program: 'MSc Data Science',
        country: 'United Kingdom',
        status: 'Under Review',
        referral: 'AICD000001',
        rawApp: null
      },
      {
        id: '2',
        student: 'Ali Ahmed',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100',
        university: 'University of Birmingham',
        program: 'BSc Computer Science',
        country: 'United Kingdom',
        status: 'Ready',
        referral: 'AICD000002',
        rawApp: null
      },
      {
        id: '3',
        student: 'Asad Ali',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=100',
        university: 'Coventry University',
        program: 'MBA Executive',
        country: 'United Kingdom',
        status: 'Approved',
        referral: 'AICD000003',
        rawApp: null
      }
    ];
  }, [applications]);

  // Display priority queue items
  const displayQueueStudents = useMemo(() => {
    if (students && students.length > 0) {
      return students.slice(0, 3).map((s, i) => ({
        id: s.id || `student-${i}`,
        name: s.name,
        avatar: `https://images.unsplash.com/photo-${1517841905240 + i * 150}?auto=format&fit=crop&q=80&w=100`,
        university: s.preferredUniversity || 'University of Oxford',
        docStage: i === 0 ? 'Transcripts Verification' : i === 1 ? 'Bank Statement Check' : 'English Test Valid'
      }));
    }
    return [
      {
        id: '1',
        name: 'Ayesha Malik',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100',
        university: 'University of Manchester',
        docStage: 'Transcripts Verification'
      },
      {
        id: '2',
        name: 'Usman Ahmed',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100',
        university: 'University of Birmingham',
        docStage: 'Bank Statement Check'
      },
      {
        id: '3',
        name: 'Sara Iqbal',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=100',
        university: 'Coventry University',
        docStage: 'English Test Valid'
      }
    ];
  }, [students]);

  return (
    <div className="space-y-6">
      {/* 1. HERO BANNER: Gothic University with Fluid Wave Gradient & Processor HQ Badge */}
      <div className="relative rounded-2xl overflow-hidden shadow-lg border border-slate-200/80 min-h-[190px] sm:min-h-[220px] flex items-center bg-[#0B0F26]">
        <img
          src="/Students Facing Gothic University Building.png"
          alt="Gothic Campus"
          className="absolute inset-0 w-full h-full object-cover object-right pointer-events-none"
        />

        <div className="absolute inset-0 bg-gradient-to-r from-[#0C0F28] via-[#10143E]/95 via-45% to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-radial-[at_top_left] from-indigo-900/40 via-transparent to-transparent pointer-events-none" />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col justify-center max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-[11px] font-semibold w-fit mb-3">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-300" />
            <span>Application Processing HQ</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
            Welcome back, {currentUser?.name || 'Processing Officer'}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-300/95 mt-1.5 leading-relaxed font-normal">
            Review document queues, process university admissions, and track visa approvals in real time.
          </p>

          <div className="flex items-center gap-3 mt-4">
            <button
              type="button"
              onClick={() => navigate('/processor/students')}
              className="px-4 py-2 bg-white text-slate-900 font-bold rounded-xl text-xs shadow-md hover:bg-slate-100 transition-all cursor-pointer"
            >
              View Processing Queue
            </button>
            <button
              type="button"
              onClick={() => navigate('/processor/applications')}
              className="px-4 py-2 bg-white/10 text-white font-semibold border border-white/20 backdrop-blur-md rounded-xl text-xs hover:bg-white/20 transition-all cursor-pointer"
            >
              Review Applications
            </button>
          </div>
        </div>
      </div>

      {/* 2. TOP 5 STAT CARDS (Processor Metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1: Processing Queue */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shadow-2xs">
              <FolderCheck className="w-5 h-5" />
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Queue Files
              </span>
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight block mt-0.5">
                {inQueueCount}
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-emerald-600 font-semibold flex items-center gap-1">
              ↑ +20% <span className="text-slate-400 font-normal">vs. last week</span>
            </span>
            <svg className="w-16 h-6 text-blue-500" viewBox="0 0 100 30" fill="none">
              <path d="M0 22 Q 25 8, 50 20 T 100 10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Card 2: Ready for Submission */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center shadow-2xs">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Ready Files
              </span>
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight block mt-0.5">
                {readyCount}
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-emerald-600 font-semibold flex items-center gap-1">
              ↑ +15% <span className="text-slate-400 font-normal">vs. last week</span>
            </span>
            <svg className="w-16 h-6 text-purple-500" viewBox="0 0 100 30" fill="none">
              <path d="M0 25 Q 30 10, 60 22 T 100 8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Card 3: Under Review */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shadow-2xs">
              <Clock className="w-5 h-5" />
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Under Review
              </span>
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight block mt-0.5">
                {underReviewCount}
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium flex items-center gap-1">
              — <span className="text-slate-400 font-normal">Active review</span>
            </span>
            <svg className="w-16 h-6 text-amber-500" viewBox="0 0 100 30" fill="none">
              <path d="M0 15 Q 25 24, 50 15 T 100 10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Card 4: Offers Issued */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shadow-2xs">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Offers Issued
              </span>
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight block mt-0.5">
                {approvedCount}
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-emerald-600 font-semibold flex items-center gap-1">
              ↑ +50% <span className="text-slate-400 font-normal">acceptance</span>
            </span>
            <svg className="w-16 h-6 text-emerald-500" viewBox="0 0 100 30" fill="none">
              <path d="M0 22 Q 35 6, 70 20 T 100 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Card 5: Total Processed */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shadow-2xs">
              <FileText className="w-5 h-5" />
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Total Files
              </span>
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight block mt-0.5">
                {totalAppsCount}
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-emerald-600 font-semibold flex items-center gap-1">
              ↑ +30% <span className="text-slate-400 font-normal">vs. last month</span>
            </span>
            <svg className="w-16 h-6 text-indigo-500" viewBox="0 0 100 30" fill="none">
              <path d="M0 20 Q 30 5, 60 18 T 100 8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </div>

      {/* 3. MIDDLE ROW: Processing Activity, Status Breakdown, Verification Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Col 1: Processing Activity Bar Chart (5 cols) */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Application Processing Activity</h3>
            </div>
            <div className="relative">
              <select
                value={overviewFilter}
                onChange={(e: any) => setOverviewFilter(e.target.value)}
                className="text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 pr-6 appearance-none focus:outline-none cursor-pointer"
              >
                <option value="30days">Last 30 Days</option>
                <option value="7days">Last 7 Days</option>
                <option value="90days">Last 90 Days</option>
              </select>
              <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div className="h-52 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={processingActivityData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    color: '#fff',
                    borderRadius: '8px',
                    fontSize: '11px',
                    border: 'none'
                  }}
                />
                <Bar dataKey="count" fill="#6366F1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Col 2: Status Breakdown Donut Chart (4 cols) */}
        <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Application Queue Status</h3>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 h-52">
            <div className="relative w-40 h-40 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutProgressData}
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={68}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {donutProgressData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-black text-slate-900 leading-none">{totalAppsCount}</span>
                <span className="text-[10px] text-slate-400 font-semibold uppercase mt-0.5">Files</span>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" />
                <span className="text-slate-600">In Queue ({inQueueCount})</span>
                <span className="font-bold text-slate-900 ml-auto">45%</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                <span className="text-slate-600">Under Review ({underReviewCount})</span>
                <span className="font-bold text-slate-900 ml-auto">35%</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-slate-600">Approved ({approvedCount})</span>
                <span className="font-bold text-slate-900 ml-auto">20%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Col 3: Today's Verification Queue (3 cols) */}
        <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Today's Tasks</h3>
            </div>
            <button
              type="button"
              onClick={() => navigate('/processor/applications')}
              className="text-xs text-indigo-600 font-semibold hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-2.5 flex-1">
            {tasks.map(task => (
              <div
                key={task.id}
                onClick={() => toggleTask(task.id)}
                className={`p-2.5 rounded-xl border transition-all flex items-center justify-between gap-2.5 cursor-pointer ${
                  task.completed
                    ? 'bg-slate-50/60 border-slate-100 text-slate-400'
                    : 'bg-white border-slate-100 hover:border-indigo-100 hover:bg-indigo-50/30 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {task.completed ? (
                    <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-300 hover:text-indigo-600 shrink-0" />
                  )}
                  <span className={`text-xs font-semibold truncate ${task.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                    {task.title}
                  </span>
                </div>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md shrink-0 flex items-center gap-1 ${
                  task.highlight
                    ? 'bg-purple-50 text-purple-700 border border-purple-100'
                    : 'text-slate-400 bg-slate-50'
                }`}>
                  <Clock className="w-3 h-3" />
                  {task.time}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. BOTTOM ROW: Recent Applications, Priority Documents Queue, Partner Universities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Col 1: Recent Applications Table */}
        <div className="lg:col-span-12 xl:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Applications</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Manage live status, edit details, delete files, or send missing document remarks</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/processor/applications')}
              className="text-xs text-indigo-600 font-semibold hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-2">
                <tr>
                  <th className="pb-2.5 font-semibold">Student / App ID</th>
                  <th className="pb-2.5 font-semibold">University & Country</th>
                  <th className="pb-2.5 font-semibold">Program</th>
                  <th className="pb-2.5 font-semibold">Live Stage</th>
                  <th className="pb-2.5 font-semibold text-right pr-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayApplications.map((app) => {
                  const rawStatus = (app.status || 'Submitted').replace(/_/g, ' ');
                  const isApproved = rawStatus.toLowerCase().includes('approved') || rawStatus.toLowerCase().includes('unconditional');
                  const isUnderReview = rawStatus.toLowerCase().includes('review') || rawStatus.toLowerCase().includes('conditional');
                  const isRejected = rawStatus.toLowerCase().includes('reject') || rawStatus.toLowerCase().includes('withdrawn');
                  const isVisa = rawStatus.toLowerCase().includes('visa') || rawStatus.toLowerCase().includes('cas');

                  const rawAppObj = (app.rawApp as any) || (applications.find(a => a.id === app.id || (a as any)._id === app.id)) || (app as any);
                  const notesList = rawAppObj?.notes || [];

                  return (
                    <tr key={app.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <img
                            src={app.avatar}
                            alt={app.student}
                            className="w-7 h-7 rounded-full object-cover ring-1 ring-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-900 truncate block max-w-[120px]">{app.student}</span>
                            <span className="text-[10px] font-mono text-indigo-600 block">{app.id}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5">
                        <div className="text-slate-800 font-medium truncate max-w-[130px]">{app.university}</div>
                        <div className="text-[10px] text-slate-400 truncate">{app.country}</div>
                      </td>
                      <td className="py-2.5 text-slate-600 truncate max-w-[110px]">{app.program}</td>
                      <td className="py-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                            isApproved
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : isUnderReview
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : isVisa
                              ? 'bg-cyan-50 text-cyan-700 border-cyan-200'
                              : isRejected
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            isApproved ? 'bg-emerald-500' : isUnderReview ? 'bg-amber-500' : isVisa ? 'bg-cyan-500' : isRejected ? 'bg-rose-500' : 'bg-blue-500 animate-pulse'
                          }`} />
                          <span className="truncate max-w-[85px]">{rawStatus}</span>
                        </span>
                      </td>
                      <td className="py-2.5 text-right pr-2">
                        <div className="inline-flex items-center gap-1 justify-end">
                          {/* 1. Status Progression Button */}
                          <button
                            type="button"
                            onClick={() => setSelectedAppForStatus(app)}
                            title="Update Live Stage & Status"
                            className="p-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition-all flex items-center gap-1 cursor-pointer hover:scale-105 active:scale-95 shadow-2xs"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                            <span className="text-[10px] font-bold hidden md:inline">Status</span>
                          </button>

                          {/* 2. Edit Details Button */}
                          <button
                            type="button"
                            onClick={() => {
                              const raw: any = app.rawApp || (applications.find(a => a.id === app.id || (a as any)._id === app.id)) || app;
                              setEditForm({
                                universityName: raw.universityName || app.university || '',
                                programName: raw.programName || app.program || '',
                                country: raw.country || '',
                                intake: raw.intake || 'September 2026',
                                visaType: raw.visaType || 'Student Visa'
                              });
                              setSelectedAppForEdit(app);
                            }}
                            title="Edit University, Program, Intake"
                            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 transition-all flex items-center gap-1 cursor-pointer hover:scale-105 active:scale-95 shadow-2xs"
                          >
                            <Pencil className="w-3.5 h-3.5 text-slate-600" />
                            <span className="text-[10px] font-bold hidden md:inline">Edit</span>
                          </button>

                          {/* 3. Delete Application Button */}
                          <button
                            type="button"
                            onClick={() => handleDeleteApp(app)}
                            title="Delete Application Record"
                            className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 transition-all flex items-center gap-1 cursor-pointer hover:scale-105 active:scale-95 shadow-2xs"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="text-[10px] font-bold hidden md:inline">Del</span>
                          </button>

                          {/* 4. Notes & Missing Documents Button */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAppForNotes(app);
                              setNewNoteText('');
                              setNoteSuccessMsg('');
                            }}
                            title="View/Add Remarks & Notify Consultant / Agent"
                            className="p-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-700 transition-all flex items-center gap-1 cursor-pointer hover:scale-105 active:scale-95 shadow-2xs relative"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-amber-600" />
                            <span className="text-[10px] font-bold hidden md:inline">Notes</span>
                            {notesList.length > 0 && (
                              <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-amber-600 text-white font-extrabold ml-0.5">
                                {notesList.length}
                              </span>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Col 2: Priority Documents Queue */}
        <div className="lg:col-span-6 xl:col-span-3 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">Priority Verification Files</h3>
            <button
              type="button"
              onClick={() => navigate('/processor/students')}
              className="text-xs text-indigo-600 font-semibold hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-3 flex-1">
            {displayQueueStudents.map((st) => (
              <div key={st.id} className="p-2.5 rounded-xl border border-slate-100 hover:border-indigo-100 bg-slate-50/50 hover:bg-indigo-50/30 transition-all flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={st.avatar}
                    alt={st.name}
                    className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200"
                  />
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-slate-900 truncate">{st.name}</h4>
                    <p className="text-[11px] text-slate-500 truncate">{st.university}</p>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">
                  {st.docStage}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Col 3: Explore Partner Universities (3 cols) */}
        <div className="lg:col-span-3 rounded-2xl overflow-hidden shadow-md relative min-h-[220px] flex flex-col justify-end p-5 text-white group">
          <img
            src="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&q=80&w=800"
            alt="Explore Universities"
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0C152E] via-[#0C152E]/80 to-indigo-950/40 pointer-events-none" />

          <div className="relative z-10 space-y-2">
            <div className="w-8 h-8 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center text-white mb-1 shadow-sm">
              <Building2 className="w-4 h-4" />
            </div>
            <h4 className="text-base font-extrabold text-white tracking-tight leading-snug">
              Partner Universities
            </h4>
            <p className="text-xs text-slate-200/90 leading-relaxed font-normal">
              Direct connection with 48+ worldwide university admission desks.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/processor/universities')}
                className="w-full py-2 px-3.5 bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02] active:scale-95"
              >
                <span>Browse Directory</span>
                <ArrowRight className="w-3.5 h-3.5 text-indigo-600" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Application Progression Modal */}
      {selectedAppForStatus && (
        <ApplicationProgressionModal
          isOpen={!!selectedAppForStatus}
          onClose={() => setSelectedAppForStatus(null)}
          applicationId={selectedAppForStatus.id}
          studentName={selectedAppForStatus.student}
          currentStatus={selectedAppForStatus.status}
          universityName={selectedAppForStatus.university}
          country={selectedAppForStatus.country}
          onUpdateStatus={async (newStatus: ApplicationStatus, remarks?: string) => {
            await updateApplicationStatus(
              selectedAppForStatus.id,
              newStatus,
              currentUser?.name || 'Processor',
              remarks
            );
            setSelectedAppForStatus(null);
          }}
        />
      )}

      {/* Edit Application Modal */}
      {selectedAppForEdit && (
        <Modal
          isOpen={!!selectedAppForEdit}
          onClose={() => setSelectedAppForEdit(null)}
          title={`Edit Application — ${selectedAppForEdit.id}`}
          subtitle={`Student: ${selectedAppForEdit.student}`}
          maxWidth="md"
        >
          <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">University Name *</label>
              <input
                type="text"
                required
                value={editForm.universityName}
                onChange={e => setEditForm({ ...editForm, universityName: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Course / Program Name *</label>
              <input
                type="text"
                required
                value={editForm.programName}
                onChange={e => setEditForm({ ...editForm, programName: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Country</label>
                <input
                  type="text"
                  value={editForm.country}
                  onChange={e => setEditForm({ ...editForm, country: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Intake</label>
                <input
                  type="text"
                  value={editForm.intake}
                  onChange={e => setEditForm({ ...editForm, intake: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Visa Type</label>
              <input
                type="text"
                value={editForm.visaType}
                onChange={e => setEditForm({ ...editForm, visaType: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setSelectedAppForEdit(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmittingEdit}>
                {isSubmittingEdit ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Application Remarks & Missing Documents Modal */}
      {selectedAppForNotes && (() => {
        const liveApp = applications.find(a => a.id === selectedAppForNotes.id || (a as any)._id === selectedAppForNotes.id) || selectedAppForNotes.rawApp || selectedAppForNotes;
        const notes = liveApp?.notes || [];

        return (
          <Modal
            isOpen={!!selectedAppForNotes}
            onClose={() => setSelectedAppForNotes(null)}
            title={`Application Remarks & Missing Docs`}
            subtitle={`Student: ${selectedAppForNotes.student} • App: ${selectedAppForNotes.id}`}
            maxWidth="lg"
          >
            <div className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-900 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Automated Notification Alert:</span>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Any note written here (e.g. missing documents, prerequisite requirements) will immediately trigger a high-priority notification to the <strong>Admin</strong> and to the assigned <strong>Consultant / Agent</strong> with the Student Name and ID!
                  </p>
                </div>
              </div>

              {/* Existing Notes List */}
              <div className="space-y-2">
                <label className="block text-slate-700 font-bold">Existing Remarks & Missing Docs Notice ({notes.length})</label>
                <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                  {notes.length === 0 ? (
                    <div className="p-4 text-center text-slate-400 bg-slate-50 rounded-xl border border-dashed">
                      No remarks added yet. Type a note below to notify the team.
                    </div>
                  ) : (
                    notes.map((note: any, idx: number) => (
                      <div key={note.id || idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="font-bold text-slate-800">{note.authorName || 'Processor'}</span>
                          <span className="text-slate-400 font-mono">
                            {note.createdAt ? new Date(note.createdAt).toLocaleString('en-US') : ''}
                          </span>
                        </div>
                        <p className="text-slate-700 text-xs leading-relaxed whitespace-pre-wrap">{note.content}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* New Note Form */}
              <form onSubmit={handleAddNote} className="space-y-2 pt-2 border-t">
                {noteSuccessMsg && (
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>{noteSuccessMsg}</span>
                  </div>
                )}
                <label className="block text-slate-700 font-bold">
                  Write Missing Document / Processing Note *
                </label>
                <textarea
                  required
                  rows={3}
                  value={newNoteText}
                  onChange={e => setNewNoteText(e.target.value)}
                  placeholder="e.g. Matric / FSc transcript copy missing or attested bank statement required. Please upload ASAP..."
                  className="w-full px-3 py-2 border rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <div className="flex justify-end gap-2 pt-1">
                  <Button type="button" variant="outline" onClick={() => setSelectedAppForNotes(null)}>
                    Close
                  </Button>
                  <Button type="submit" disabled={isSubmittingNote || !newNoteText.trim()} className="flex items-center gap-1.5">
                    <Send className="w-3.5 h-3.5" />
                    {isSubmittingNote ? 'Delivering...' : 'Send Remark & Notify'}
                  </Button>
                </div>
              </form>
            </div>
          </Modal>
        );
      })()}
    </div>
  );
};

export default ProcessorDashboard;
