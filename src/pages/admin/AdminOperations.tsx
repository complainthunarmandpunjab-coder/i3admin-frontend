import React, { useState, useEffect, useMemo } from 'react';
import { useAppStore } from '../../store/useStore';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { apiClient } from '../../services/apiClient';
import {
  ClipboardList,
  Laptop,
  UserPlus,
  Plus,
  CheckCircle2,
  Clock,
  Trash2,
  RotateCcw,
  Users,
  Briefcase,
  AlertTriangle
} from 'lucide-react';

interface AdminOperationsProps {
  section?: 'reception' | 'equipment' | 'tasks';
}

export const AdminOperations: React.FC<AdminOperationsProps> = ({ section = 'reception' }) => {
  const { staffList, role, currentUser } = useAppStore();
  const isManager = role === 'manager' || currentUser?.role?.toLowerCase() === 'manager';
  const isReceptionist = role === 'receptionist' || currentUser?.role?.toLowerCase() === 'receptionist';

  const [visitors, setVisitors] = useState<any[]>([]);
  const [equipment, setEquipment] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Reception Modal
  const [isVisitorModalOpen, setIsVisitorModalOpen] = useState(false);
  const [visitorForm, setVisitorForm] = useState({
    visitorName: '',
    visitorType: 'STUDENT',
    phone: '',
    email: '',
    purpose: 'Study Abroad Counseling',
    assignedStaffId: '',
    notes: ''
  });

  // Equipment Modal
  const [isEquipmentModalOpen, setIsEquipmentModalOpen] = useState(false);
  const [equipmentForm, setEquipmentForm] = useState({
    assetName: '',
    assetCode: '',
    category: 'LAPTOP',
    serialNumber: '',
    assignedToStaffId: '',
    condition: 'GOOD',
    notes: ''
  });

  // Task Modal
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assignedToStaffId: '',
    priority: 'MEDIUM',
    dueDate: new Date().toISOString().split('T')[0],
    category: 'Admissions & Follow-up'
  });

  const loadAllOperations = async () => {
    try {
      setIsLoading(true);
      const [visRes, eqRes, tskRes] = await Promise.all([
        apiClient.get<any[]>('/operations/visitors').catch(() => []),
        apiClient.get<any[]>('/operations/equipment').catch(() => []),
        apiClient.get<any[]>('/operations/tasks').catch(() => [])
      ]);
      setVisitors(Array.isArray(visRes) ? visRes : []);
      setEquipment(Array.isArray(eqRes) ? eqRes : []);
      setTasks(Array.isArray(tskRes) ? tskRes : []);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllOperations();
  }, []);

  const kpis = useMemo(() => {
    const waitingVisitors = visitors.filter(v => v.status === 'WAITING').length;
    const inMeeting = visitors.filter(v => v.status === 'IN_MEETING').length;
    const assignedAssets = equipment.filter(e => e.status === 'ASSIGNED').length;
    const pendingTasks = tasks.filter(t => t.status !== 'COMPLETED').length;
    return { waitingVisitors, inMeeting, assignedAssets, pendingTasks };
  }, [visitors, equipment, tasks]);

  const handleCreateVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/operations/visitors', visitorForm);
      setIsVisitorModalOpen(false);
      setVisitorForm({
        visitorName: '',
        visitorType: 'STUDENT',
        phone: '',
        email: '',
        purpose: 'Study Abroad Counseling',
        assignedStaffId: '',
        notes: ''
      });
      await loadAllOperations();
    } catch (err: any) {
      alert(err?.message || 'Failed to check in visitor');
    }
  };

  const handleCreateEquipment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/operations/equipment', equipmentForm);
      setIsEquipmentModalOpen(false);
      setEquipmentForm({
        assetName: '',
        assetCode: '',
        category: 'LAPTOP',
        serialNumber: '',
        assignedToStaffId: '',
        condition: 'GOOD',
        notes: ''
      });
      await loadAllOperations();
    } catch (err: any) {
      alert(err?.message || 'Failed to save equipment');
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/operations/tasks', taskForm);
      setIsTaskModalOpen(false);
      setTaskForm({
        title: '',
        description: '',
        assignedToStaffId: '',
        priority: 'MEDIUM',
        dueDate: new Date().toISOString().split('T')[0],
        category: 'Admissions & Follow-up'
      });
      await loadAllOperations();
    } catch (err: any) {
      alert(err?.message || 'Failed to assign task');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            {section === 'reception' && <UserPlus className="w-5 h-5 text-indigo-600" />}
            {section === 'equipment' && <Laptop className="w-5 h-5 text-sky-600" />}
            {section === 'tasks' && <ClipboardList className="w-5 h-5 text-emerald-600" />}
            <span>
              {section === 'reception'
                ? 'Reception & Office Walk-In Register'
                : section === 'equipment'
                ? 'Company Equipment & Asset Registry'
                : 'Enterprise Staff Task Management'}
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {section === 'reception'
              ? 'Log office walk-in students, parents & partners and route them to consultants'
              : section === 'equipment'
              ? 'Track laptops, official SIMs, ID badges & office keys issued to staff'
              : 'Assign daily/weekly tasks to employees and monitor completion status'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isManager && section === 'reception' && (
            <Button
              type="button"
              onClick={() => setIsVisitorModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Check-In Visitor
            </Button>
          )}
          {!isManager && !isReceptionist && section === 'equipment' && (
            <Button
              type="button"
              onClick={() => setIsEquipmentModalOpen(true)}
              className="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"
            >
              <Laptop className="w-3.5 h-3.5 mr-1" /> Issue Equipment
            </Button>
          )}
          {!isManager && !isReceptionist && section === 'tasks' && (
            <Button
              type="button"
              onClick={() => setIsTaskModalOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              <ClipboardList className="w-3.5 h-3.5 mr-1" /> Assign Staff Task
            </Button>
          )}
        </div>
      </div>

      {/* Section-Specific KPIs */}
      {section === 'reception' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Waiting at Reception</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-xl font-black text-amber-600">{kpis.waitingVisitors}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">In Meeting</span>
              <Briefcase className="w-4 h-4 text-sky-600" />
            </div>
            <div className="text-xl font-black text-sky-700">{kpis.inMeeting}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Walk-Ins</span>
              <Users className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-xl font-black text-slate-900">{visitors.length}</div>
          </div>
        </div>
      )}

      {section === 'equipment' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Issued to Staff</span>
              <Laptop className="w-4 h-4 text-sky-600" />
            </div>
            <div className="text-xl font-black text-sky-700">{kpis.assignedAssets}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Returned / In Store</span>
              <RotateCcw className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-xl font-black text-emerald-700">{equipment.length - kpis.assignedAssets}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Assets</span>
              <Briefcase className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-xl font-black text-slate-900">{equipment.length}</div>
          </div>
        </div>
      )}

      {section === 'tasks' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Open / Pending Tasks</span>
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <div className="text-xl font-black text-rose-600">{kpis.pendingTasks}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Completed Tasks</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-xl font-black text-emerald-700">{tasks.length - kpis.pendingTasks}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Assigned</span>
              <ClipboardList className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-xl font-black text-slate-900">{tasks.length}</div>
          </div>
        </div>
      )}

      {isLoading && <div className="text-xs text-indigo-600 font-semibold">Syncing data...</div>}

      {/* SECTION 1: RECEPTION & WALK-INS */}
      {section === 'reception' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[850px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-bold">Visitor</th>
                <th className="px-4 py-3 font-bold">Type</th>
                <th className="px-4 py-3 font-bold">Contact</th>
                <th className="px-4 py-3 font-bold">Purpose</th>
                <th className="px-4 py-3 font-bold">Assigned To</th>
                <th className="px-4 py-3 font-bold">Time</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visitors.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                    No walk-in visitors logged yet. Click <strong>"Check-In Visitor"</strong> to log an office visit.
                  </td>
                </tr>
              ) : (
                visitors.map(v => (
                  <tr key={v._id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-bold text-slate-900">{v.visitorName}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {v.visitorType}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">{v.phone}</td>
                    <td className="px-4 py-3 text-slate-700">{v.purpose}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{v.assignedStaffName}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">
                      {v.visitDate} • {v.checkInTime}
                      {v.checkOutTime ? ` → ${v.checkOutTime}` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                          v.status === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : v.status === 'IN_MEETING'
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {v.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {!isManager && (
                        <div className="inline-flex items-center gap-1.5">
                          {v.status === 'WAITING' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await apiClient.patch(`/operations/visitors/${v._id}`, { status: 'IN_MEETING' });
                                await loadAllOperations();
                              }}
                              className="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 font-bold text-[11px] cursor-pointer"
                            >
                              Start Meeting
                            </button>
                          )}
                          {v.status !== 'COMPLETED' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await apiClient.patch(`/operations/visitors/${v._id}`, { status: 'COMPLETED' });
                                await loadAllOperations();
                              }}
                              className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[11px] cursor-pointer"
                            >
                              Check-Out
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              if (window.confirm(`Delete visitor log for ${v.visitorName}?`)) {
                                await apiClient.delete(`/operations/visitors/${v._id}`);
                                await loadAllOperations();
                              }
                            }}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* SECTION 2: EQUIPMENT & ASSETS */}
      {section === 'equipment' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[850px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-bold">Asset Code &amp; Name</th>
                <th className="px-4 py-3 font-bold">Category</th>
                <th className="px-4 py-3 font-bold">Serial #</th>
                <th className="px-4 py-3 font-bold">Assigned Staff</th>
                <th className="px-4 py-3 font-bold">Issued / Returned</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {equipment.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    No company equipment recorded yet. Click <strong>"Issue Equipment"</strong> to assign an asset.
                  </td>
                </tr>
              ) : (
                equipment.map(item => (
                  <tr key={item._id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{item.assetName}</div>
                      <div className="text-[10px] font-mono text-indigo-600">{item.assetCode}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700">{item.category}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">{item.serialNumber || '—'}</td>
                    <td className="px-4 py-3 font-bold text-slate-800">{item.assignedToName}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">
                      {item.issuedDate || '—'}
                      {item.returnedDate ? ` (Ret: ${item.returnedDate})` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                          item.status === 'ASSIGNED'
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : item.status === 'RETURNED' || item.status === 'AVAILABLE'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {!isManager && !isReceptionist && (
                        <div className="inline-flex items-center gap-1.5">
                          {item.status === 'ASSIGNED' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await apiClient.patch(`/operations/equipment/${item._id}`, {
                                  assignedToStaffId: '',
                                  status: 'RETURNED'
                                });
                                await loadAllOperations();
                              }}
                              className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" /> Return
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              if (window.confirm(`Delete asset ${item.assetName}?`)) {
                                await apiClient.delete(`/operations/equipment/${item._id}`);
                                await loadAllOperations();
                              }
                            }}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* SECTION 3: STAFF TASKS */}
      {section === 'tasks' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[850px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-bold">Task</th>
                <th className="px-4 py-3 font-bold">Assigned Staff</th>
                <th className="px-4 py-3 font-bold">Priority</th>
                <th className="px-4 py-3 font-bold">Due Date</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    No staff tasks assigned yet.
                  </td>
                </tr>
              ) : (
                tasks.map(t => (
                  <tr key={t._id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{t.title}</div>
                      <div className="text-[11px] text-slate-500">{t.description || t.category}</div>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-800">{t.assignedToName}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                          t.priority === 'URGENT'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : t.priority === 'HIGH'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {t.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">{t.dueDate}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                          t.status === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : t.status === 'IN_PROGRESS'
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {!isManager && (
                        <div className="inline-flex items-center gap-1.5">
                          {t.status !== 'COMPLETED' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await apiClient.patch(`/operations/tasks/${t._id}`, { status: 'COMPLETED' });
                                await loadAllOperations();
                              }}
                              className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Complete
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              if (window.confirm(`Delete task "${t.title}"?`)) {
                                await apiClient.delete(`/operations/tasks/${t._id}`);
                                await loadAllOperations();
                              }
                            }}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL: Check-In Office Visitor */}
      {isVisitorModalOpen && (
        <Modal isOpen={isVisitorModalOpen} onClose={() => setIsVisitorModalOpen(false)} title="Reception Walk-In Check-In" maxWidth="md">
          <form onSubmit={handleCreateVisitor} className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Visitor Name *</label>
                <input
                  type="text"
                  required
                  value={visitorForm.visitorName}
                  onChange={e => setVisitorForm({ ...visitorForm, visitorName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Visitor Type</label>
                <select
                  value={visitorForm.visitorType}
                  onChange={e => setVisitorForm({ ...visitorForm, visitorType: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="STUDENT">Student</option>
                  <option value="PARENT">Parent / Guardian</option>
                  <option value="PARTNER">University / Agent Partner</option>
                  <option value="VISITOR">General Visitor</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={visitorForm.phone}
                  onChange={e => setVisitorForm({ ...visitorForm, phone: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assign To Staff / Consultant</label>
                <select
                  value={visitorForm.assignedStaffId}
                  onChange={e => setVisitorForm({ ...visitorForm, assignedStaffId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="">Front Desk / General</option>
                  {staffList.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.designation})</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Purpose of Visit *</label>
              <input
                type="text"
                required
                value={visitorForm.purpose}
                onChange={e => setVisitorForm({ ...visitorForm, purpose: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setIsVisitorModalOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-indigo-600 text-white">Check-In Visitor</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL: Issue Company Equipment */}
      {isEquipmentModalOpen && (
        <Modal isOpen={isEquipmentModalOpen} onClose={() => setIsEquipmentModalOpen(false)} title="Issue Company Equipment / Asset" maxWidth="md">
          <form onSubmit={handleCreateEquipment} className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Equipment Name *</label>
                <input
                  type="text"
                  required
                  value={equipmentForm.assetName}
                  onChange={e => setEquipmentForm({ ...equipmentForm, assetName: e.target.value })}
                  placeholder="e.g. Dell Latitude 5430 / Office SIM"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={equipmentForm.category}
                  onChange={e => setEquipmentForm({ ...equipmentForm, category: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="LAPTOP">Laptop / PC</option>
                  <option value="PHONE_SIM">Phone / Official SIM</option>
                  <option value="ID_BADGE">Staff ID Badge / Lanyard</option>
                  <option value="OFFICE_KEY">Office Keys / Access Card</option>
                  <option value="ACCESSORY">Headset / Accessory</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Asset Code (Optional)</label>
                <input
                  type="text"
                  value={equipmentForm.assetCode}
                  onChange={e => setEquipmentForm({ ...equipmentForm, assetCode: e.target.value })}
                  placeholder="Auto-generated if empty"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Serial / IMEI Number</label>
                <input
                  type="text"
                  value={equipmentForm.serialNumber}
                  onChange={e => setEquipmentForm({ ...equipmentForm, serialNumber: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Issue To Employee</label>
              <select
                value={equipmentForm.assignedToStaffId}
                onChange={e => setEquipmentForm({ ...equipmentForm, assignedToStaffId: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl bg-white"
              >
                <option value="">Keep in Store (Unassigned)</option>
                {staffList.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.referralNumber || s.designation})</option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setIsEquipmentModalOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-indigo-600 text-white">Save Asset</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL: Assign Staff Task */}
      {isTaskModalOpen && (
        <Modal isOpen={isTaskModalOpen} onClose={() => setIsTaskModalOpen(false)} title="Assign Enterprise Staff Task" maxWidth="md">
          <form onSubmit={handleCreateTask} className="space-y-3.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Task Title *</label>
              <input
                type="text"
                required
                value={taskForm.title}
                onChange={e => setTaskForm({ ...taskForm, title: e.target.value })}
                placeholder="e.g. Call all 20 UK September intake leads"
                className="w-full px-3 py-2 border rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assign To Employee *</label>
                <select
                  required
                  value={taskForm.assignedToStaffId}
                  onChange={e => setTaskForm({ ...taskForm, assignedToStaffId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="">-- Select Employee --</option>
                  {staffList.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.designation})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Priority</label>
                <select
                  value={taskForm.priority}
                  onChange={e => setTaskForm({ ...taskForm, priority: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Due Date *</label>
                <input
                  type="date"
                  required
                  value={taskForm.dueDate}
                  onChange={e => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category</label>
                <input
                  type="text"
                  value={taskForm.category}
                  onChange={e => setTaskForm({ ...taskForm, category: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Instructions / Notes</label>
              <textarea
                rows={2}
                value={taskForm.description}
                onChange={e => setTaskForm({ ...taskForm, description: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setIsTaskModalOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-emerald-600 text-white">Assign Task</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
