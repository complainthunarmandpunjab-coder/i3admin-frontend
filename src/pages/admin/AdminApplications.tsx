import React, { useState } from 'react';
import { useAppStore } from '../../store/useStore';
import { DataTable } from '../../components/ui/DataTable';
import type { Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ReferralBadge } from '../../components/ui/ReferralBadge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Plus, Trash2, Eye, Pencil, MessageSquare, Send, AlertCircle, Check, Sliders } from 'lucide-react';
import type { Application } from '../../types';
import { SearchableCountrySelect } from '../../components/ui/SearchableCountrySelect';
import { CustomUniversityInput } from '../../components/ui/CustomUniversityInput';
import { CustomProgramInput } from '../../components/ui/CustomProgramInput';

export const AdminApplications: React.FC = () => {
  const { applications, staffList, currentUser, universities, addStudent, createApplication, deleteRecord, updateApplicationDetails, addApplicationNote } = useAppStore();
  
  const [isManualAppOpen, setIsManualAppOpen] = useState(false);
  const [isStatusUpdateOpen, setIsStatusUpdateOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [selectedStudentApps, setSelectedStudentApps] = useState<Application[]>([]);
  const [isGroupDetailsOpen, setIsGroupDetailsOpen] = useState(false);

  // Edit details state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editAppTarget, setEditAppTarget] = useState<Application | null>(null);
  const [editForm, setEditForm] = useState({
    universityName: '',
    programName: '',
    country: '',
    intake: '',
    visaType: ''
  });
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Notes state
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [notesAppTarget, setNotesAppTarget] = useState<Application | null>(null);
  const [newNoteContent, setNewNoteContent] = useState('');
  const [isSendingNote, setIsSendingNote] = useState(false);
  const [noteSuccess, setNoteSuccess] = useState('');

  // Group applications by student
  const groupedApplications = React.useMemo(() => {
    const groups: Record<string, any> = {};
    applications.forEach(app => {
      const groupKey = app.studentId || app.studentName || app.id;
      if (!groups[groupKey]) {
        groups[groupKey] = {
          studentId: groupKey,
          studentName: app.studentName,
          referralNumber: app.referralNumber,
          staffId: app.staffId,
          staffName: app.staffName,
          applications: []
        };
      }
      groups[groupKey].applications.push(app);
    });
    return Object.values(groups);
  }, [applications]);
  
  const [statusUpdateForm, setStatusUpdateForm] = useState({
    status: 'Under Review' as any,
    remarks: ''
  });

  const [manualForm, setManualForm] = useState({
    studentName: '',
    studentEmail: '',
    studentPhone: '',
    country: 'United Kingdom',
    universityId: '',
    customUniversityName: '',
    programName: 'MSc Data Science',
    staffId: staffList[0]?.id || '',
    intake: 'Sep 2024',
    remarks: ''
  });

  const handleStatusUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedApp) {
      try {
        await useAppStore.getState().updateApplicationStatus(
          selectedApp.id, 
          statusUpdateForm.status, 
          currentUser?.name || 'Unknown', 
          statusUpdateForm.remarks
        );
        setSelectedStudentApps(prev => prev.map(a => a.id === selectedApp.id ? { ...a, status: statusUpdateForm.status } : a));
        setIsStatusUpdateOpen(false);
        setStatusUpdateForm({ status: 'Under Review', remarks: '' });
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editAppTarget) return;
    try {
      setIsSavingEdit(true);
      await updateApplicationDetails(editAppTarget.id, editForm);
      setSelectedStudentApps(prev => prev.map(a => a.id === editAppTarget.id ? { ...a, ...editForm } : a));
      setIsEditOpen(false);
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to update application');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleSendNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notesAppTarget || !newNoteContent.trim()) return;
    try {
      setIsSendingNote(true);
      await addApplicationNote(notesAppTarget.id, newNoteContent.trim());
      setNoteSuccess('Note sent! Admin and assigned Consultant/Agent have been notified.');
      setNewNoteContent('');
      setTimeout(() => setNoteSuccess(''), 4000);
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to send note');
    } finally {
      setIsSendingNote(false);
    }
  };

  const handleManualAppSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const finalUniName = manualForm.customUniversityName.trim() ||
        universities.find(u => u.id === manualForm.universityId)?.name ||
        '';

      // 1. Create Student
      const newStudent = await addStudent({
        name: manualForm.studentName,
        email: manualForm.studentEmail,
        phone: manualForm.studentPhone,
        country: manualForm.country,
        preferredUniversity: finalUniName,
        assignedStaffId: manualForm.staffId || currentUser?.id || '',
        referralNumber: staffList.find(s => s.id === manualForm.staffId)?.referralNumber || '',
        forwardedToProcessor: true,
        visaType: ''
      });

      // 2. Create Application
      await createApplication({
        studentId: newStudent.id,
        universityId: manualForm.universityId || undefined,
        universityName: finalUniName,
        programName: manualForm.programName,
        country: manualForm.country,
        intake: manualForm.intake,
        remarks: manualForm.remarks
      });

      setIsManualAppOpen(false);
      setManualForm({
        studentName: '', studentEmail: '', studentPhone: '',
        country: 'United Kingdom', universityId: '', customUniversityName: '',
        programName: '', staffId: staffList[0]?.id || '', intake: '', remarks: ''
      });
    } catch (err: any) {
      console.error(err);
      alert(err?.response?.data?.message || err?.message || 'Failed to create manual application');
    }
  };

  const columns: Column<any>[] = [
    {
      header: 'Student Name',
      accessor: (item) => (
        <div className="font-semibold text-slate-900">{item.studentName}</div>
      )
    },
    {
      header: 'Total Applications',
      accessor: (item) => (
        <span className="inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-blue-800 bg-blue-100 rounded-full">
          {item.applications.length}
        </span>
      )
    },
    {
      header: 'Referral Number',
      accessor: (item) => <ReferralBadge code={item.referralNumber} showCopy={false} />
    },
    {
      header: 'Assigned Staff',
      accessor: (item) => {
        const staff = staffList.find(s => s.id === item.staffId || s.referralNumber === item.referralNumber);
        return staff ? (
          <div>
            <div className="font-semibold text-slate-800">{staff.name || item.staffName}</div>
            <div className="text-[10px] text-slate-400">Ref: {staff.referralNumber || item.referralNumber}</div>
          </div>
        ) : (
          <div>
            <div className="font-semibold text-slate-800">{item.staffName}</div>
            {item.referralNumber && <div className="text-[10px] text-slate-400">Ref: {item.referralNumber}</div>}
          </div>
        );
      }
    },
    {
      header: 'Actions',
      accessor: (item) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              setSelectedStudentApps(item.applications);
              setIsGroupDetailsOpen(true);
            }}
            className="p-1.5 flex items-center gap-1 rounded-lg text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 transition-colors shadow-2xs cursor-pointer"
            title="View Applications Details"
          >
            <Eye className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-semibold">Details</span>
          </button>
          {(currentUser?.role === 'admin' || currentUser?.role === 'processor') && (
            <button
              onClick={async () => {
                const count = item.applications.length;
                if (window.confirm(`Are you sure you want to delete all ${count} application(s) for ${item.studentName}? This cannot be undone.`)) {
                  try {
                    for (const app of item.applications) {
                      await deleteRecord('application', app.id);
                    }
                  } catch (err: any) {
                    alert(err?.response?.data?.message || err?.message || 'Failed to delete applications');
                  }
                }
              }}
              className="p-1.5 flex items-center gap-1 rounded-lg text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors shadow-2xs cursor-pointer"
              title="Delete All Applications for Student"
            >
              <Trash2 className="w-4 h-4" />
              <span className="text-xs font-semibold">Del</span>
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <>
      <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Master Applications List</h1>
          <p className="text-xs text-slate-500 mt-1">
            Complete organizational overview of all applications submitted across all consultant referral numbers.
          </p>
        </div>
        {currentUser?.role === 'processor' && (
          <Button onClick={() => setIsManualAppOpen(true)} className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Process New Application
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={groupedApplications}
        keyExtractor={(item) => item.studentId}
        searchField={(item) => `${item.studentName} ${item.referralNumber} ${item.staffName}`}
        searchPlaceholder="Search by student name or referral code..."
        filters={[
          {
            key: 'referralNumber',
            label: 'Referral Code',
            options: staffList.map(s => ({ label: `${s.name} (${s.referralNumber})`, value: s.referralNumber }))
          }
        ]}
      />
    </div>

      <Modal isOpen={isGroupDetailsOpen} onClose={() => setIsGroupDetailsOpen(false)} title="Student Applications">
        <div className="space-y-4">
          {selectedStudentApps.map(app => (
            <div key={app.id} className="p-4 border rounded-xl bg-slate-50 relative">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <div className="font-semibold text-slate-900">{app.universityName}</div>
                  <div className="text-xs text-slate-500">{app.programName} ({app.country})</div>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <StatusBadge status={app.status} />
                  {/* Status Button */}
                  <button
                    onClick={() => {
                      setSelectedApp(app);
                      setStatusUpdateForm({ status: app.status, remarks: '' });
                      setIsStatusUpdateOpen(true);
                    }}
                    className="p-1.5 rounded text-slate-600 bg-white border hover:bg-slate-100 hover:text-blue-600 flex items-center gap-1 text-[11px] font-semibold"
                    title="Update Status"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Status</span>
                  </button>

                  {/* Edit Button */}
                  {(currentUser?.role === 'admin' || currentUser?.role === 'processor') && (
                    <button
                      onClick={() => {
                        setEditAppTarget(app);
                        setEditForm({
                          universityName: app.universityName || '',
                          programName: app.programName || '',
                          country: app.country || '',
                          intake: app.intake || 'September 2026',
                          visaType: app.visaType || 'Student Visa'
                        });
                        setIsEditOpen(true);
                      }}
                      className="p-1.5 rounded text-slate-600 bg-white border hover:bg-slate-100 hover:text-indigo-600 flex items-center gap-1 text-[11px] font-semibold"
                      title="Edit Application Details"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  )}

                  {/* Delete Button */}
                  {(currentUser?.role === 'admin' || currentUser?.role === 'processor') && (
                    <button
                      onClick={() => {
                        if (window.confirm(`Are you sure you want to delete application ${app.id}? This cannot be undone.`)) {
                          deleteRecord('application', app.id);
                          setSelectedStudentApps(prev => prev.filter(a => a.id !== app.id));
                        }
                      }}
                      className="p-1.5 rounded text-slate-600 bg-white border hover:bg-slate-100 hover:text-rose-600 flex items-center gap-1 text-[11px] font-semibold"
                      title="Delete Application"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Del</span>
                    </button>
                  )}

                  {/* Notes & Remarks Button */}
                  <button
                    onClick={() => {
                      setNotesAppTarget(app);
                      setNewNoteContent('');
                      setNoteSuccess('');
                      setIsNotesOpen(true);
                    }}
                    className="p-1.5 rounded text-amber-700 bg-amber-50 border border-amber-200 hover:bg-amber-100 flex items-center gap-1 text-[11px] font-semibold"
                    title="Add Remarks / Missing Docs Notice"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-amber-600" />
                    <span>Notes</span>
                    {app.notes && app.notes.length > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-amber-600 text-white font-extrabold ml-0.5">
                        {app.notes.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>
              
              <div className="text-[11px] text-slate-400 font-mono mb-2">App ID: {app.id}</div>
              
              {app.notes && app.notes.length > 0 && (
                <div className="mt-3 text-xs bg-white p-3 rounded border">
                  <div className="font-semibold text-slate-700 mb-1">Latest Remark:</div>
                  <div className="text-slate-600 italic">"{app.notes[0].content}"</div>
                  <div className="text-[10px] text-slate-400 mt-1">- {app.notes[0].authorName}</div>
                </div>
              )}
            </div>
          ))}
          {selectedStudentApps.length === 0 && (
            <div className="p-4 text-center text-slate-500">No applications found.</div>
          )}
        </div>
      </Modal>
      
      <Modal isOpen={isManualAppOpen} onClose={() => setIsManualAppOpen(false)} title="Create New Manual Application">
        <form onSubmit={handleManualAppSubmit} className="space-y-4 text-xs">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded text-blue-800 font-medium mb-2">
            This will create a new Student profile AND their Application at the same time.
          </div>
          <div className="grid grid-cols-2 gap-4">
            {/* Student Info */}
            <div className="space-y-3 p-3 border rounded-lg bg-slate-50">
              <h3 className="font-bold text-slate-700 border-b pb-1">Student Details</h3>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Student Name *</label>
                <input
                  type="text"
                  value={manualForm.studentName}
                  onChange={e => setManualForm({ ...manualForm, studentName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  value={manualForm.studentEmail}
                  onChange={e => setManualForm({ ...manualForm, studentEmail: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone *</label>
                <input
                  type="text"
                  value={manualForm.studentPhone}
                  onChange={e => setManualForm({ ...manualForm, studentPhone: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assigned Consultant *</label>
                <select
                  value={manualForm.staffId}
                  onChange={e => setManualForm({ ...manualForm, staffId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  required
                >
                  {staffList.filter(s => s.role === 'staff').map(staff => (
                    <option key={staff.id} value={staff.id}>
                      {staff.name} (Ref: {staff.referralNumber})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Application Info */}
            <div className="space-y-3 p-3 border rounded-lg bg-slate-50">
              <h3 className="font-bold text-slate-700 border-b pb-1">Application Details</h3>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Country *</label>
                <SearchableCountrySelect
                  value={manualForm.country}
                  onChange={(c) => setManualForm({ ...manualForm, country: c })}
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">University / Institute *</label>
                <CustomUniversityInput
                  country={manualForm.country}
                  universities={universities}
                  value={manualForm.customUniversityName}
                  onChange={(val, uniId) => {
                    setManualForm(prev => ({
                      ...prev,
                      customUniversityName: val,
                      universityId: uniId || prev.universityId
                    }));
                  }}
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Program Name *</label>
                <CustomProgramInput
                  value={manualForm.programName}
                  onChange={prog => setManualForm({ ...manualForm, programName: prog })}
                  placeholder="e.g. MSc Data Science & Artificial Intelligence"
                  required
                />
              </div>
              <div className="grid grid-cols-1 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Intake *</label>
                  <input
                    type="text"
                    value={manualForm.intake}
                    onChange={e => setManualForm({ ...manualForm, intake: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                    placeholder="e.g. Sep 2024"
                    required
                  />
                </div>
              </div>
            </div>
          </div>
          
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Processing Remarks (Optional)</label>
            <textarea
              value={manualForm.remarks}
              onChange={e => setManualForm({ ...manualForm, remarks: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg h-20"
              placeholder="Add any internal remarks here..."
            />
          </div>
          
          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setIsManualAppOpen(false)}>Cancel</Button>
            <Button type="submit">Create Student & Application</Button>
          </div>
        </form>
      </Modal>

      {/* Status Update Modal */}
      {selectedApp && (
        <Modal isOpen={isStatusUpdateOpen} onClose={() => setIsStatusUpdateOpen(false)} title={`Update Status: ${selectedApp.id}`}>
          <form onSubmit={handleStatusUpdateSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Application Status *</label>
              <select
                value={statusUpdateForm.status}
                onChange={e => setStatusUpdateForm({ ...statusUpdateForm, status: e.target.value as any })}
                className="w-full px-3 py-2 border rounded-lg"
                required
              >
                <option value="Under Review">Under Review</option>
                <option value="Documents Pending">Documents Pending</option>
                <option value="Ready for Submission">Ready for Submission</option>
                <option value="Submitted">Submitted</option>
                <option value="Conditional Offer">Conditional Offer</option>
                <option value="Unconditional Offer">Unconditional Offer</option>
                <option value="Visa Processing">Visa Processing</option>
                <option value="Visa Approved">Visa Approved</option>
                <option value="Visa Rejected">Visa Rejected</option>
                <option value="Completed">Completed</option>
                <option value="Withdrawn">Withdrawn</option>
              </select>
            </div>
            
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Remarks / Internal Note *</label>
              <textarea
                value={statusUpdateForm.remarks}
                onChange={e => setStatusUpdateForm({ ...statusUpdateForm, remarks: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg h-20"
                placeholder="Enter remarks (visible to Admin and Consultant)..."
                required
              />
              <p className="text-[10px] text-slate-500 mt-1">This remark will be saved in the application history.</p>
            </div>
            
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setIsStatusUpdateOpen(false)}>Cancel</Button>
              <Button type="submit">Update Status</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Application Details Modal */}
      {editAppTarget && (
        <Modal
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          title={`Edit Application — ${editAppTarget.id}`}
          subtitle={`Student: ${editAppTarget.studentName}`}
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
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSavingEdit}>
                {isSavingEdit ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Application Remarks & Missing Documents Modal */}
      {notesAppTarget && (() => {
        const liveApp = applications.find(a => a.id === notesAppTarget.id || (a as any)._id === notesAppTarget.id) || notesAppTarget;
        const notes = liveApp.notes || [];

        return (
          <Modal
            isOpen={isNotesOpen}
            onClose={() => setIsNotesOpen(false)}
            title="Application Remarks & Missing Docs Notice"
            subtitle={`Student: ${notesAppTarget.studentName} • App ID: ${notesAppTarget.id}`}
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
                <label className="block text-slate-700 font-bold">Existing Remarks & History ({notes.length})</label>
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
              <form onSubmit={handleSendNote} className="space-y-2 pt-2 border-t">
                {noteSuccess && (
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>{noteSuccess}</span>
                  </div>
                )}
                <label className="block text-slate-700 font-bold">
                  Write Missing Document / Processing Note *
                </label>
                <textarea
                  required
                  rows={3}
                  value={newNoteContent}
                  onChange={e => setNewNoteContent(e.target.value)}
                  placeholder="e.g. Intermediate DMC is missing. Please upload verified copy immediately..."
                  className="w-full px-3 py-2 border rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <div className="flex justify-end gap-2 pt-1">
                  <Button type="button" variant="outline" onClick={() => setIsNotesOpen(false)}>
                    Close
                  </Button>
                  <Button type="submit" disabled={isSendingNote || !newNoteContent.trim()} className="flex items-center gap-1.5">
                    <Send className="w-3.5 h-3.5" />
                    {isSendingNote ? 'Delivering...' : 'Send Remark & Notify'}
                  </Button>
                </div>
              </form>
            </div>
          </Modal>
        );
      })()}
    </>
  );
};
