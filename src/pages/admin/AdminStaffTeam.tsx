import React, { useState } from 'react';
import { useAppStore } from '../../store/useStore';
import { DataTable } from '../../components/ui/DataTable';
import type { Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ReferralBadge } from '../../components/ui/ReferralBadge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { UserPlus, Key, Eye, Trash2, MapPin, Star, UserCheck, Edit, Shield } from 'lucide-react';
import type { Staff } from '../../types';

const AVAILABLE_TABS = [
  { key: 'dashboard', label: 'Dashboard Overview', desc: 'Main dashboard analytics & metrics' },
  { key: 'google-forms', label: 'Google Form Leads', desc: 'Real-time Google Sheet & webhook leads' },
  { key: 'leads', label: 'General Leads', desc: 'CRM inquiries, lead distribution & follow-ups' },
  { key: 'students', label: 'Students / Clients', desc: 'Student client directory & profiles' },
  { key: 'applications', label: 'Applications', desc: 'University application submissions & offers' },
  { key: 'universities', label: 'Universities Catalog', desc: 'Global universities and academic programs' },
  { key: 'accounts', label: 'HR, Payroll & Finance', desc: 'Fee vouchers, slips, salaries, advances & ledgers' },
  { key: 'reception', label: 'Reception & Walk-Ins', desc: 'Office walk-in visitor check-in & routing' },
  { key: 'equipment', label: 'Equipment & Assets', desc: 'Company laptops, SIMs, ID badges & keys' },
  { key: 'tasks', label: 'Staff Tasks', desc: 'Enterprise employee task assignment & tracking' },
  { key: 'team', label: 'Staff / Team Management', desc: 'Team member creation and permission setup' },
  { key: 'documents', label: 'Documents Vault', desc: 'Student passports, transcripts, and offer letters' },
  { key: 'messages', label: 'Team Messages & Chat', desc: 'Internal multi-department live communication' },
  { key: 'notifications', label: 'Notifications Center', desc: 'System alerts, task pings, and updates' },
  { key: 'reports', label: 'Reports & Analytics', desc: 'Staff performance, conversions, and export' },
];

const getDefaultTabsForRole = (role: string): string[] => {
  const r = (role || 'staff').toLowerCase();
  if (r === 'processor') {
    return ['dashboard', 'students', 'applications', 'universities', 'documents', 'messages', 'notifications'];
  }
  if (r === 'agent') {
    return ['dashboard', 'students', 'applications', 'universities', 'documents', 'messages', 'notifications'];
  }
  if (r === 'accountant') {
    return ['dashboard', 'accounts', 'students', 'applications', 'notifications', 'reports'];
  }
  if (r === 'manager' || r === 'admin' || r === 'super_admin') {
    return AVAILABLE_TABS.map(t => t.key);
  }
  if (r === 'receptionist') {
    return ['reception', 'messages', 'notifications'];
  }
  return ['dashboard', 'leads', 'students', 'applications', 'universities', 'documents', 'messages', 'notifications', 'reports'];
};

export const AdminStaffTeam: React.FC = () => {
  const { staffList, students, applications, addStaff, updateStaff, toggleStaffStatus, deleteRecord, rateStaffAgent } = useAppStore();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [isPerfModalOpen, setIsPerfModalOpen] = useState(false);

  // Edit Member state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isEditSubmitting, setIsEditSubmitting] = useState(false);
  const [editForm, setEditForm] = useState({
    id: '',
    name: '',
    phone: '',
    office: '',
    city: '',
    liveLocation: '',
    designation: '',
    avatar: '',
    role: 'staff',
    accessibleTabs: [] as string[]
  });

  // Rating Modal state
  const [ratingAgent, setRatingAgent] = useState<Staff | null>(null);
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [selectedRating, setSelectedRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [ratingFeedback, setRatingFeedback] = useState<string>('');
  const [isRatingSubmitting, setIsRatingSubmitting] = useState(false);

  const [newStaffForm, setNewStaffForm] = useState({
    name: '',
    email: '',
    phone: '',
    office: 'Lahore HQ',
    city: 'Lahore',
    liveLocation: '',
    designation: 'Education Consultant',
    role: 'staff' as 'staff' | 'processor' | 'agent' | 'accountant' | 'manager' | 'receptionist' | 'admin',
    consultantId: '',
    consultantName: '',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
    accessibleTabs: [
      'dashboard',
      'google-forms',
      'leads',
      'students',
      'applications',
      'universities',
      'documents',
      'messages',
      'notifications',
      'reports'
    ] as string[]
  });

  const consultantsList = staffList.filter(s => s.role?.toLowerCase() === 'staff');

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isProcessor = newStaffForm.role === 'processor';
      const isAgent = newStaffForm.role === 'agent';
      const isAccountant = newStaffForm.role === 'accountant';
      const isManager = newStaffForm.role === 'manager';
      const isReceptionist = newStaffForm.role === 'receptionist';
      const isAdmin = newStaffForm.role === 'admin';

      const defaultRoleTitle = isProcessor
        ? 'Application Processor'
        : isAgent
        ? 'Education Agent'
        : isAccountant
        ? 'Accountant / Finance'
        : isManager
        ? 'Operations Manager'
        : isReceptionist
        ? 'Front Desk / Receptionist'
        : isAdmin
        ? 'Enterprise Administrator'
        : 'Education Consultant';

      const designation = newStaffForm.designation.trim() || defaultRoleTitle;

      let parentConsultantName = '';
      if (isAgent && newStaffForm.consultantId) {
        const found = consultantsList.find(c => c.id === newStaffForm.consultantId);
        if (found) parentConsultantName = found.name;
      }

      const created = await addStaff({
        ...newStaffForm,
        designation,
        accessibleTabs: newStaffForm.accessibleTabs,
        consultantId: isAgent ? newStaffForm.consultantId : undefined,
        consultantName: isAgent ? parentConsultantName : undefined,
        liveLocation: newStaffForm.liveLocation.trim() || `${newStaffForm.office} (${newStaffForm.city})`,
        status: 'active'
      });

      alert(`Created ${defaultRoleTitle} ${created.name}! Unique ID: ${created.referralNumber}`);
      setIsAddOpen(false);
      setNewStaffForm({
        name: '',
        email: '',
        phone: '',
        office: 'Lahore HQ',
        city: 'Lahore',
        liveLocation: '',
        designation: 'Education Consultant',
        role: 'staff',
        consultantId: '',
        consultantName: '',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
        accessibleTabs: [
          'dashboard',
          'google-forms',
          'leads',
          'students',
          'applications',
          'universities',
          'documents',
          'messages',
          'notifications',
          'reports'
        ]
      });
    } catch (err: any) {
      alert(`Failed to create team member: ${err.message || 'Error occurred'}`);
    }
  };

  const handleRatingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingAgent) return;
    setIsRatingSubmitting(true);
    try {
      await rateStaffAgent(ratingAgent.id, selectedRating, ratingFeedback);
      alert(`⭐ Agent "${ratingAgent.name}" rated ${selectedRating} stars successfully!`);
      setIsRatingModalOpen(false);
      setRatingAgent(null);
    } catch (err: any) {
      alert(`Failed to rate agent: ${err.message || 'Error occurred'}`);
    } finally {
      setIsRatingSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm.id) return;
    setIsEditSubmitting(true);
    try {
      await updateStaff(editForm.id, {
        name: editForm.name.trim(),
        phone: editForm.phone.trim(),
        office: editForm.office.trim(),
        city: editForm.city.trim(),
        liveLocation: editForm.liveLocation.trim(),
        designation: editForm.designation.trim(),
        avatar: editForm.avatar.trim(),
        role: editForm.role as any,
        accessibleTabs: editForm.accessibleTabs
      });
      alert('Team member details, role, and tab permissions updated successfully!');
      setIsEditOpen(false);
    } catch (err: any) {
      alert(`Failed to update member: ${err.message || 'Error occurred'}`);
    } finally {
      setIsEditSubmitting(false);
    }
  };

  const columns: Column<Staff>[] = [
    {
      header: 'Staff Member',
      accessor: (item) => {
        const roleLower = item.role?.toLowerCase() || '';
        const refUpper = item.referralNumber?.toUpperCase() || '';
        const isProcessor = roleLower ? roleLower === 'processor' : refUpper.startsWith('I3PRO');
        const isAgent = roleLower ? roleLower === 'agent' : refUpper.startsWith('I3AGT');
        const isAccountant = roleLower ? roleLower === 'accountant' : refUpper.startsWith('I3ACC');
        const isManager = roleLower ? roleLower === 'manager' : refUpper.startsWith('I3MGR');
        const isReceptionist = roleLower ? roleLower === 'receptionist' : refUpper.startsWith('I3REC');
        const isAdmin = roleLower ? roleLower === 'admin' : refUpper.startsWith('I3ADM');

        const roleBadgeLabel = isAccountant
          ? 'Accountant'
          : isManager
          ? 'Manager'
          : isReceptionist
          ? 'Reception'
          : isAdmin
          ? 'Admin'
          : isProcessor
          ? 'Processor'
          : isAgent
          ? 'Agent'
          : 'Consultant';

        const roleBadgeColor = isAccountant
          ? 'bg-amber-100 text-amber-800 border-amber-300'
          : isManager
          ? 'bg-cyan-100 text-cyan-800 border-cyan-300'
          : isReceptionist
          ? 'bg-teal-100 text-teal-800 border-teal-300'
          : isAdmin
          ? 'bg-rose-100 text-rose-800 border-rose-300'
          : isProcessor
          ? 'bg-purple-100 text-purple-700 border-purple-200'
          : isAgent
          ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
          : 'bg-blue-100 text-blue-700 border-blue-200';

        const displayDesignation = isAccountant
          ? (item.designation && item.designation !== 'Education Consultant' ? item.designation : 'Accountant')
          : isAdmin
          ? (item.designation && item.designation !== 'Education Consultant' ? item.designation : 'Enterprise Administrator')
          : isProcessor
          ? (item.designation && item.designation !== 'Education Consultant' ? item.designation : 'Application Processor')
          : isAgent
          ? (item.designation && item.designation !== 'Education Consultant' ? item.designation : 'Education Agent')
          : (item.designation || 'Education Consultant');

        return (
          <div className="flex items-center gap-3">
            <img src={item.avatar} alt={item.name} className="w-9 h-9 rounded-full object-cover ring-2 ring-slate-200" />
            <div>
              <div className="font-bold text-slate-900 flex items-center gap-2">
                <span>{item.name}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold border ${roleBadgeColor}`}>
                  {roleBadgeLabel}
                </span>
              </div>
              <div className="text-[11px] font-medium text-slate-500">{displayDesignation}</div>
              {isAgent && (
                <div className="text-[10px] text-indigo-600 font-semibold flex items-center gap-1 mt-0.5">
                  <UserCheck className="w-3 h-3" />
                  <span>Consultant: <strong>{item.consultantName || 'Direct / HQ'}</strong></span>
                </div>
              )}
            </div>
          </div>
        );
      }
    },
    {
      header: 'Referral Number',
      accessor: (item) => <ReferralBadge code={item.referralNumber} />
    },
    {
      header: 'Office / City',
      accessor: (item) => (
        <div>
          <div className="font-medium text-slate-800">{item.office}</div>
          <div className="text-[11px] text-slate-500">{item.city}</div>
        </div>
      )
    },
    {
      header: 'Live Location',
      accessor: (item) => (
        <div className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
          <span className="text-xs font-semibold text-slate-700">
            {item.liveLocation || `${item.office} (${item.city})`}
          </span>
        </div>
      )
    },
    {
      header: 'Admin Rating',
      accessor: (item) => {
        const rating = item.rating !== undefined ? Number(item.rating) : 5;
        const isAgent = item.role?.toLowerCase() === 'agent';
        return (
          <div>
            <div className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span className="font-bold text-xs text-slate-800">{rating.toFixed(1)} / 5</span>
            </div>
            {isAgent ? (
              <button
                type="button"
                onClick={() => {
                  setRatingAgent(item);
                  setSelectedRating(rating);
                  setRatingFeedback(item.ratingFeedback || '');
                  setIsRatingModalOpen(true);
                }}
                className="text-[10px] text-blue-600 font-semibold hover:underline cursor-pointer"
              >
                Rate Agent ⭐
              </button>
            ) : (
              <span className="text-[10px] text-slate-400 font-medium">Verified</span>
            )}
          </div>
        );
      }
    },
    {
      header: 'Contact Email',
      accessor: 'email'
    },
    {
      header: 'Status',
      accessor: (item) => (
        <button onClick={() => toggleStaffStatus(item.id)}>
          <StatusBadge status={item.status} />
        </button>
      )
    },
    {
      header: 'Actions',
      accessor: (item) => {
        const isAgent = item.role?.toLowerCase() === 'agent';
        return (
          <div className="flex items-center gap-1.5">
            {isAgent && (
              <button
                onClick={() => {
                  setRatingAgent(item);
                  setSelectedRating(item.rating || 5);
                  setRatingFeedback(item.ratingFeedback || '');
                  setIsRatingModalOpen(true);
                }}
                className="p-1.5 rounded text-amber-500 hover:bg-amber-50 cursor-pointer"
                title="Rate Agent"
              >
                <Star className="w-4 h-4 fill-amber-400" />
              </button>
            )}
            <button
              onClick={() => {
                setEditForm({
                  id: item.id,
                  name: item.name,
                  phone: item.phone,
                  office: item.office,
                  city: item.city,
                  liveLocation: item.liveLocation || '',
                  designation: item.designation,
                  avatar: item.avatar || '',
                  role: item.role || 'staff',
                  accessibleTabs: (item.accessibleTabs && item.accessibleTabs.length > 0)
                    ? item.accessibleTabs
                    : getDefaultTabsForRole(item.role || 'staff')
                });
                setIsEditOpen(true);
              }}
              className="p-1.5 rounded text-slate-600 hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
              title="Edit Profile Details, Role & Permissions"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setSelectedStaff(item);
                setIsPerfModalOpen(true);
              }}
              className="p-1.5 rounded text-slate-600 hover:bg-slate-100 hover:text-blue-600 cursor-pointer"
              title="View Performance Metrics"
            >
              <Eye className="w-4 h-4" />
            </button>
            <button
              onClick={() => alert(`Reset password email sent to ${item.email}`)}
              className="p-1.5 rounded text-slate-600 hover:bg-slate-100 hover:text-amber-600 cursor-pointer"
              title="Reset Password"
            >
              <Key className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                if (window.confirm('Are you sure you want to delete this staff member?')) {
                  deleteRecord('staff', item.id);
                }
              }}
              className="p-1.5 rounded text-slate-600 hover:bg-slate-100 hover:text-rose-600 cursor-pointer"
              title="Delete Staff"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      }
    }
  ];

  const modalTitle = newStaffForm.role === 'processor'
    ? 'Create Application Processor'
    : newStaffForm.role === 'agent'
    ? 'Create Education Agent'
    : 'Create Education Consultant';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Staff, Agents & Team Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Create education consultants, referral agents, and processors. Track which consultant manages each agent, and assign Admin performance ratings.
          </p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} icon={<UserPlus className="w-4 h-4" />}>
          Add New Member
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={staffList}
        keyExtractor={(item) => item.id}
        searchField={(item) => `${item.name} ${item.email} ${item.referralNumber} ${item.office} ${item.consultantName || ''} ${item.liveLocation || ''}`}
        searchPlaceholder="Search staff by name, email, referral code, consultant or location..."
      />

      {/* MODAL: Add Staff / Agent / Processor / Accountant / Sub-Admin */}
      <Modal 
        isOpen={isAddOpen} 
        onClose={() => setIsAddOpen(false)} 
        title={modalTitle}
      >
        <form onSubmit={handleAddSubmit} className="space-y-4 text-xs max-h-[80vh] overflow-y-auto pr-1">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Access Role & Hierarchy *</label>
            <select
              value={newStaffForm.role}
              onChange={e => {
                const selectedRole = e.target.value as any;
                let defaultDesig = 'Education Consultant';
                let defaultTabs = ['dashboard', 'leads', 'students', 'applications', 'universities', 'documents', 'messages', 'notifications', 'reports'];

                if (selectedRole === 'processor') {
                  defaultDesig = 'Application Processor';
                  defaultTabs = ['dashboard', 'students', 'applications', 'universities', 'documents', 'messages', 'notifications'];
                } else if (selectedRole === 'agent') {
                  defaultDesig = 'Education Agent';
                  defaultTabs = ['dashboard', 'students', 'applications', 'universities', 'documents', 'messages', 'notifications'];
                } else if (selectedRole === 'accountant') {
                  defaultDesig = 'Accountant / Finance Officer';
                  defaultTabs = ['dashboard', 'accounts', 'students', 'applications', 'notifications', 'reports'];
                } else if (selectedRole === 'manager') {
                  defaultDesig = 'Operations Manager';
                  defaultTabs = AVAILABLE_TABS.map(t => t.key);
                } else if (selectedRole === 'receptionist') {
                  defaultDesig = 'Front Desk / Receptionist';
                  defaultTabs = ['reception', 'messages', 'notifications'];
                } else if (selectedRole === 'admin') {
                  defaultDesig = 'Enterprise Co-Admin';
                  defaultTabs = AVAILABLE_TABS.map(t => t.key);
                }

                setNewStaffForm({
                  ...newStaffForm,
                  role: selectedRole,
                  designation: defaultDesig,
                  accessibleTabs: defaultTabs
                });
              }}
              className="w-full px-3 py-2 border rounded-lg font-medium bg-slate-50"
              required
            >
              <option value="staff">Education Consultant (Consultant Desk - i3SC)</option>
              <option value="agent">Education Agent (Referral Partner - i3AGT)</option>
              <option value="processor">Application Processor (Processing Team - i3PRO)</option>
              <option value="accountant">Accountant / Finance (Fee & Accounts - i3ACC)</option>
              <option value="manager">Operations Manager (View-Only Admin + Chat - i3MGR)</option>
              <option value="receptionist">Front Desk / Receptionist (Walk-Ins &amp; Ops - i3REC)</option>
              <option value="admin">Enterprise Co-Admin (Sub-Admin - i3ADM)</option>
            </select>
          </div>

          {/* Quick Tab Permission Presets */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-indigo-600" /> Tab Access Permissions
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNewStaffForm({ ...newStaffForm, accessibleTabs: AVAILABLE_TABS.map(t => t.key) })}
                  className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                >
                  Select All
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => setNewStaffForm({ ...newStaffForm, accessibleTabs: ['dashboard', 'notifications'] })}
                  className="text-[11px] font-semibold text-slate-500 hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              Select which sidebar navigation tabs this team member is allowed to see and open:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {AVAILABLE_TABS.map(tab => {
                const isChecked = newStaffForm.accessibleTabs.includes(tab.key);
                return (
                  <label
                    key={tab.key}
                    className={`flex items-start gap-2 p-2 rounded-lg border transition-colors cursor-pointer select-none ${
                      isChecked
                        ? 'bg-indigo-50/70 border-indigo-200 text-indigo-950 font-medium'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {
                        const current = newStaffForm.accessibleTabs;
                        const next = isChecked
                          ? current.filter(k => k !== tab.key)
                          : [...current, tab.key];
                        setNewStaffForm({ ...newStaffForm, accessibleTabs: next });
                      }}
                      className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5"
                    />
                    <div className="leading-tight">
                      <div className="text-xs">{tab.label}</div>
                      <div className="text-[10px] text-slate-400 font-normal">{tab.desc}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* If Agent role is selected, allow choosing parent consultant */}
          {newStaffForm.role === 'agent' && (
            <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl space-y-1.5">
              <label className="block font-semibold text-indigo-950">
                Assigned Consultant (Parent Consultant)
              </label>
              <select
                value={newStaffForm.consultantId}
                onChange={e => {
                  const selId = e.target.value;
                  const c = consultantsList.find(c => c.id === selId);
                  setNewStaffForm({
                    ...newStaffForm,
                    consultantId: selId,
                    consultantName: c ? c.name : ''
                  });
                }}
                className="w-full px-3 py-2 border border-indigo-200 rounded-lg bg-white text-xs"
              >
                <option value="">-- Direct HQ Agent (No Specific Consultant) --</option>
                {consultantsList.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.referralNumber}) - {c.office}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-indigo-700">
                This agent's leads and progress will be tracked under the selected consultant's dashboard.
              </p>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              value={newStaffForm.name}
              onChange={e => setNewStaffForm({ ...newStaffForm, name: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder="e.g. John Doe"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Designation / Role Title *</label>
            <input
              type="text"
              value={newStaffForm.designation}
              onChange={e => setNewStaffForm({ ...newStaffForm, designation: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder={newStaffForm.role === 'processor' ? 'Application Processor' : newStaffForm.role === 'agent' ? 'Education Agent' : 'Education Consultant'}
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Live Operating Location / Branch *</label>
            <input
              type="text"
              value={newStaffForm.liveLocation}
              onChange={e => setNewStaffForm({ ...newStaffForm, liveLocation: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder="e.g. Lahore HQ - Desk 3, Dubai Office, Islamabad Branch, or Remote Desk"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
              <input
                type="email"
                value={newStaffForm.email}
                onChange={e => setNewStaffForm({ ...newStaffForm, email: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="text"
                value={newStaffForm.phone}
                onChange={e => setNewStaffForm({ ...newStaffForm, phone: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Branch / Office</label>
              <input
                type="text"
                value={newStaffForm.office}
                onChange={e => setNewStaffForm({ ...newStaffForm, office: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={newStaffForm.city}
                onChange={e => setNewStaffForm({ ...newStaffForm, city: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" type="button" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button type="submit">Create Member</Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Admin Rate Agent */}
      <Modal
        isOpen={isRatingModalOpen}
        onClose={() => setIsRatingModalOpen(false)}
        title={`Rate Education Agent: ${ratingAgent?.name || ''}`}
      >
        <form onSubmit={handleRatingSubmit} className="space-y-4 text-xs">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
            <p className="text-amber-900 font-medium">
              Rate this agent's performance, lead quality, and student conversion rate. This rating will be visible on the consultant and admin dashboards.
            </p>
            {ratingAgent?.consultantName && (
              <p className="text-xs text-amber-800 mt-1">
                Parent Consultant: <strong>{ratingAgent.consultantName}</strong>
              </p>
            )}
          </div>

          <div className="text-center py-3">
            <label className="block font-bold text-slate-800 mb-2">Select Performance Rating (1 - 5 Stars)</label>
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setSelectedRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1 cursor-pointer transition-transform hover:scale-125 focus:outline-none"
                >
                  <Star
                    className={`w-8 h-8 ${
                      (hoverRating || selectedRating) >= star
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <div className="mt-2 font-bold text-slate-700 text-sm">
              {selectedRating === 5 && '⭐⭐⭐⭐⭐ Exceptional Performance'}
              {selectedRating === 4 && '⭐⭐⭐⭐ Very Good Performance'}
              {selectedRating === 3 && '⭐⭐⭐ Satisfactory / Average'}
              {selectedRating === 2 && '⭐⭐ Needs Improvement'}
              {selectedRating === 1 && '⭐ Poor Performance'}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Feedback / Quality Note (Optional)</label>
            <textarea
              rows={3}
              value={ratingFeedback}
              onChange={e => setRatingFeedback(e.target.value)}
              placeholder="e.g. Excellent student conversion rate and verified academic documents submitted on time."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" type="button" onClick={() => setIsRatingModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isRatingSubmitting}>
              Save Agent Rating
            </Button>
          </div>
        </form>
      </Modal>

      {/* Performance Modal */}
      <Modal isOpen={isPerfModalOpen} onClose={() => setIsPerfModalOpen(false)} title="Performance Metrics">
        {selectedStaff && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={selectedStaff.avatar}
                  alt={selectedStaff.name}
                  className="w-12 h-12 rounded-full object-cover ring-2 ring-indigo-200 shrink-0"
                  onError={(e: any) => {
                    e.target.src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250';
                  }}
                />
                <div>
                  <div className="font-bold text-slate-900 text-sm">{selectedStaff.name}</div>
                  <div className="text-slate-500 font-mono text-[11px]">{selectedStaff.email}</div>
                  <div className="text-slate-400 text-[10px]">📞 {selectedStaff.phone} • {selectedStaff.office}</div>
                  {selectedStaff.liveLocation && (
                    <div className="text-[10px] text-slate-400">📍 {selectedStaff.liveLocation}</div>
                  )}
                  {selectedStaff.role?.toLowerCase() === 'agent' && selectedStaff.consultantName && (
                    <div className="text-indigo-600 font-semibold mt-0.5">
                      Managed by: {selectedStaff.consultantName}
                    </div>
                  )}
                </div>
              </div>
              <ReferralBadge code={selectedStaff.referralNumber} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 border rounded-lg text-center">
                <div className="text-xl font-bold text-slate-800">
                  {students.filter(s => s.referralNumber === selectedStaff.referralNumber).length}
                </div>
                <div className="text-slate-500">Total Clients / Students</div>
              </div>
              <div className="p-3 border rounded-lg text-center">
                <div className="text-xl font-bold text-blue-600">
                  {applications.filter(a => a.referralNumber === selectedStaff.referralNumber).length}
                </div>
                <div className="text-slate-500">Total Applications</div>
              </div>
              <div className="p-3 border rounded-lg text-center">
                <div className="text-xl font-bold text-emerald-600">
                  {applications.filter(a => a.referralNumber === selectedStaff.referralNumber && ['Unconditional Offer', 'Visa Approved', 'Completed'].includes(a.status)).length}
                </div>
                <div className="text-slate-500">Successful Offers</div>
              </div>
              <div className="p-3 border rounded-lg text-center">
                <div className="text-xl font-bold text-amber-500 flex items-center justify-center gap-1">
                  <Star className="w-4 h-4 fill-amber-400" />
                  <span>{(selectedStaff.rating || 5).toFixed(1)}</span>
                </div>
                <div className="text-slate-500">Admin Quality Rating</div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Member Details & Profile Image Modal */}
      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Edit Member Profile & Image">
        <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
            <img
              src={editForm.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250'}
              alt={editForm.name}
              className="w-14 h-14 rounded-full object-cover ring-2 ring-indigo-400 shrink-0"
              onError={(e: any) => {
                e.target.src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250';
              }}
            />
            <div className="flex-1">
              <label className="block font-semibold text-slate-700 mb-1">Avatar / Profile Image URL</label>
              <input
                type="url"
                value={editForm.avatar}
                onChange={e => setEditForm({ ...editForm, avatar: e.target.value })}
                placeholder="https://res.cloudinary.com/... or image link"
                className="w-full px-3 py-1.5 border rounded-lg text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              value={editForm.name}
              onChange={e => setEditForm({ ...editForm, name: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Designation / Role Title *</label>
            <input
              type="text"
              value={editForm.designation}
              onChange={e => setEditForm({ ...editForm, designation: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
            <input
              type="text"
              value={editForm.phone}
              onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Live Operating Location *</label>
            <input
              type="text"
              value={editForm.liveLocation}
              onChange={e => setEditForm({ ...editForm, liveLocation: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder="e.g. Lahore HQ - Desk 3 or Remote"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Branch / Office</label>
              <input
                type="text"
                value={editForm.office}
                onChange={e => setEditForm({ ...editForm, office: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={editForm.city}
                onChange={e => setEditForm({ ...editForm, city: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">System Role</label>
            <select
              value={editForm.role}
              onChange={e => {
                const newRole = e.target.value;
                const roleDesignations: Record<string, string> = {
                  staff: 'Education Consultant',
                  consultant: 'Education Consultant',
                  processor: 'Application Processor',
                  agent: 'Education Agent',
                  accountant: 'Accountant',
                  manager: 'Operations Manager',
                  receptionist: 'Front Desk / Receptionist',
                  admin: 'Enterprise Administrator',
                };
                const defaultSet = new Set(Object.values(roleDesignations));
                const nextDesignation = !editForm.designation || defaultSet.has(editForm.designation)
                  ? (roleDesignations[newRole] || editForm.designation)
                  : editForm.designation;
                setEditForm({ ...editForm, role: newRole, designation: nextDesignation });
              }}
              className="w-full px-3 py-2 border rounded-lg font-medium bg-slate-50"
            >
              <option value="staff">Education Consultant (Consultant Desk - i3SC)</option>
              <option value="agent">Education Agent (Referral Partner - i3AGT)</option>
              <option value="processor">Application Processor (Processing Team - i3PRO)</option>
              <option value="accountant">Accountant / Finance (Fee & Accounts - i3ACC)</option>
              <option value="manager">Operations Manager (View-Only Admin + Chat - i3MGR)</option>
              <option value="receptionist">Front Desk / Receptionist (Walk-Ins &amp; Ops - i3REC)</option>
              <option value="admin">Enterprise Co-Admin (Sub-Admin - i3ADM)</option>
            </select>
          </div>

          {/* Edit Tab Access Permissions */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-indigo-600" /> Tab Access Permissions
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditForm({ ...editForm, accessibleTabs: AVAILABLE_TABS.map(t => t.key) })}
                  className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                >
                  Select All
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => setEditForm({ ...editForm, accessibleTabs: ['dashboard', 'notifications'] })}
                  className="text-[11px] font-semibold text-slate-500 hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {AVAILABLE_TABS.map(tab => {
                const isChecked = editForm.accessibleTabs?.includes(tab.key);
                return (
                  <label
                    key={tab.key}
                    className={`flex items-start gap-2 p-2 rounded-lg border transition-colors cursor-pointer select-none ${
                      isChecked
                        ? 'bg-indigo-50/70 border-indigo-200 text-indigo-950 font-medium'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {
                        const current = editForm.accessibleTabs || [];
                        const next = isChecked
                          ? current.filter(k => k !== tab.key)
                          : [...current, tab.key];
                        setEditForm({ ...editForm, accessibleTabs: next });
                      }}
                      className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5"
                    />
                    <div className="leading-tight">
                      <div className="text-xs">{tab.label}</div>
                      <div className="text-[10px] text-slate-400 font-normal">{tab.desc}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => setIsEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isEditSubmitting}>
              Save Profile Changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminStaffTeam;
