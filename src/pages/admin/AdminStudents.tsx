import React, { useState } from 'react';
import { useAppStore } from '../../store/useStore';
import { DataTable } from '../../components/ui/DataTable';
import type { Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ReferralBadge } from '../../components/ui/ReferralBadge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Eye, UserCheck, FileText, Send, Trash2, GraduationCap, Calendar, ExternalLink, Sparkles, Plus, Edit3, Sliders, FileCheck2 } from 'lucide-react';
import { PrepareConsentModal } from '../../components/ui/PrepareConsentModal';
import { WhatsAppButton } from '../../components/ui/WhatsAppButton';
import { SearchableCountrySelect } from '../../components/ui/SearchableCountrySelect';
import { CustomUniversityInput } from '../../components/ui/CustomUniversityInput';
import { CustomProgramInput } from '../../components/ui/CustomProgramInput';
import { ApplicationProgressionModal } from '../../components/ui/ApplicationProgressionModal';
import type { Student, ApplicationStatus } from '../../types';

export const AdminStudents: React.FC = () => {
  const { students, processors, staffList, updateStudent, createApplication, updateApplicationStatus, updateApplicationDetails, universities, currentUser, forwardStudentToProcessor, deleteRecord, applications } = useAppStore();
  const role = currentUser?.role;

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [activeTab, setActiveTab] = useState<'ALL' | 'UNASSIGNED'>('ALL');
  const [isForwardOpen, setIsForwardOpen] = useState(false);
  const [selectedProcessorId, setSelectedProcessorId] = useState('');
  const [isReassignOpen, setIsReassignOpen] = useState(false);
  const [newStaffId, setNewStaffId] = useState(staffList[0]?.id || '');
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [consentStudent, setConsentStudent] = useState<Student | null>(null);
  
  const [isAppModalOpen, setIsAppModalOpen] = useState(false);
  const [isProgressionModalOpen, setIsProgressionModalOpen] = useState(false);
  const [selectedAppStudent, setSelectedAppStudent] = useState<Student | null>(null);

  // Individual Application action state in Student Master Profile
  const [selectedAppForStatus, setSelectedAppForStatus] = useState<any | null>(null);
  const [selectedAppForEdit, setSelectedAppForEdit] = useState<any | null>(null);
  const [appEditForm, setAppEditForm] = useState({
    universityName: '',
    programName: '',
    country: '',
    intake: '',
    visaType: ''
  });
  const [isSavingAppEdit, setIsSavingAppEdit] = useState(false);

  const handleSaveAppEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppForEdit) return;
    try {
      setIsSavingAppEdit(true);
      const targetId = selectedAppForEdit.id || selectedAppForEdit._id || selectedAppForEdit.applicationId;
      await updateApplicationDetails(targetId, appEditForm);
      setSelectedAppForEdit(null);
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to update application');
    } finally {
      setIsSavingAppEdit(false);
    }
  };

  const [appForm, setAppForm] = useState({
    universityId: '',
    universityName: '',
    programName: 'MSc Business & Management',
    country: 'United Kingdom',
    intake: 'September 2026'
  });

  const handleOpenProgressionModal = (student: Student) => {
    setSelectedAppStudent(student);
    setIsProgressionModalOpen(true);
  };

  const handleUpdateStatusSubmit = async (newStatus: ApplicationStatus, remarks?: string) => {
    if (!selectedAppStudent || !selectedAppStudent.applicationId) return;
    try {
      const app = applications.find(
        a => a.id === selectedAppStudent.applicationId || (a as any).applicationId === selectedAppStudent.applicationId
      );
      const targetId = app ? app.id : selectedAppStudent.applicationId;
      await updateApplicationStatus(targetId, newStatus, currentUser?.name || 'Staff', remarks);
      updateStudent(selectedAppStudent.id, { applicationStatus: newStatus });
    } catch (err: any) {
      alert(err.message || 'Failed to update application level');
    }
  };

  const handleCreateAppSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStudent) {
      try {
        const uniName = appForm.universityName || universities.find(u => u.id === appForm.universityId)?.name || 'Custom Partner University';
        const newApp = await createApplication({
          studentId: selectedStudent.id,
          studentName: selectedStudent.name,
          staffId: selectedStudent.assignedStaffId,
          staffName: staffList.find(s => s.id === selectedStudent.assignedStaffId)?.name || 'Unknown',
          referralNumber: selectedStudent.referralNumber,
          universityId: appForm.universityId,
          universityName: uniName,
          programName: appForm.programName,
          country: appForm.country,
          intake: appForm.intake,
          status: 'Under Review',
          notes: []
        });

        updateStudent(selectedStudent.id, {
          applicationId: newApp.id,
          applicationStatus: newApp.status,
          country: appForm.country,
          preferredUniversity: uniName
        });

        alert(`Application ${newApp.id} processed successfully for ${selectedStudent.name}!`);
        setIsAppModalOpen(false);
      } catch (err: any) {
        alert(`Failed to create application: ${err.message}`);
      }
    }
  };

  const handleReassignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStudent) {
      const targetStaff = staffList.find(s => s.id === newStaffId);
      if (targetStaff) {
        try {
          await updateStudent(selectedStudent.id, {
            assignedStaffId: targetStaff.id,
            referralNumber: targetStaff.referralNumber
          });
          setIsReassignOpen(false);
        } catch (err: any) {
          alert(`Failed to assign consultant: ${err?.message || 'Error occurred'}`);
        }
      }
    }
  };

  const columns: Column<Student>[] = [
    {
      header: 'Student Name',
      accessor: (item) => (
        <div>
          <div className="font-semibold text-slate-900">{item.name}</div>
          <div className="text-[11px] text-slate-400">Reg: {item.registeredDate}</div>
        </div>
      )
    },
    {
      header: 'Contact Info',
      accessor: (item) => (
        <div className="text-xs space-y-1">
          <div className="text-slate-800 font-medium">{item.email}</div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-slate-500 font-mono">{item.phone}</span>
            {item.phone && <WhatsAppButton phone={item.phone} name={item.name} size="sm" />}
          </div>
        </div>
      )
    },
    {
      header: 'Referral Number',
      accessor: (item) => <ReferralBadge code={item.referralNumber} showCopy={false} />
    },
    {
      header: 'Assigned Staff',
      accessor: (item) => {
        const staff = staffList.find(s => s.id === item.assignedStaffId || s.referralNumber === item.referralNumber);
        if (staff) {
          return (
            <div>
              <div className="font-semibold text-slate-800">{staff.name}</div>
              <div className="text-[10px] text-slate-400">Ref: {staff.referralNumber} ({staff.office})</div>
            </div>
          );
        } else if (item.staffName || item.referralNumber) {
          return (
            <div>
              <div className="font-semibold text-slate-800">{item.staffName || 'Unknown Staff'}</div>
              {item.referralNumber && <div className="text-[10px] text-slate-400">Ref: {item.referralNumber}</div>}
            </div>
          );
        } else {
          return (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
              Unassigned - Assign Staff
            </span>
          );
        }
      }
    },

    {
      header: 'Application ID & Stage',
      accessor: (item) => (
        <div className="flex items-center gap-2">
          {item.applicationId ? (
            <>
              <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                {item.applicationId}
              </span>
              <button
                type="button"
                onClick={() => handleOpenProgressionModal(item)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 shadow-2xs transition-all hover:scale-105 cursor-pointer"
                title="Update Application Level / Status Progression"
              >
                <Sparkles className="w-3 h-3 text-indigo-600" />
                Update Level
              </button>
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 text-xs italic">N/A</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedStudent(item);
                  setAppForm({
                    country: item.country || 'United Kingdom',
                    universityId: '',
                    universityName: item.preferredUniversity || '',
                    programName: 'MSc Business & Management',
                    intake: 'September 2026'
                  });
                  setIsAppModalOpen(true);
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors cursor-pointer"
                title="Process Application"
              >
                <Plus className="w-3 h-3" />
                Process App
              </button>
            </div>
          )}
        </div>
      )
    },
    {
      header: 'Level / Status',
      accessor: (item) => (
        <div className="flex items-center gap-1.5">
          <StatusBadge status={item.applicationStatus || 'Draft'} />
          {item.applicationId && (
            <button
              type="button"
              onClick={() => handleOpenProgressionModal(item)}
              className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
              title="Change Stage / Level"
            >
              <Edit3 className="w-3 h-3" />
            </button>
          )}
        </div>
      )
    },
    {
      header: 'Actions',
      accessor: (item) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              setSelectedStudent(item);
              setIsDetailsOpen(true);
            }}
            className="p-1.5 flex items-center gap-1 rounded text-slate-600 hover:bg-slate-100 hover:text-blue-600 border bg-white"
            title="View Details"
          >
            <Eye className="w-4 h-4" />
            <span className="text-xs font-medium">Details</span>
          </button>
          <button
            onClick={() => {
              setSelectedStudent(item);
              const matched = staffList.find(
                s =>
                  s.id === item.assignedStaffId ||
                  (s as any).userId === item.assignedStaffId ||
                  (item.referralNumber && s.referralNumber?.toUpperCase() === item.referralNumber.toUpperCase())
              );
              setNewStaffId(matched?.id || staffList[0]?.id || '');
              setIsReassignOpen(true);
            }}
            className="p-1.5 rounded text-slate-600 hover:bg-slate-100 hover:text-amber-600"
            title="Reassign Staff"
          >
            <UserCheck className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setSelectedStudent(item);
              setAppForm({
                country: item.country || 'United Kingdom',
                universityId: '',
                universityName: item.preferredUniversity || '',
                programName: 'MSc Business & Management',
                intake: 'September 2026'
              });
              setIsAppModalOpen(true);
            }}
            className="p-1.5 rounded text-slate-600 hover:bg-slate-100 hover:text-emerald-600 border border-slate-200 bg-white"
            title="Process Application"
          >
            <FileText className="w-4 h-4" />
          </button>
          <button
            onClick={() => setConsentStudent(item)}
            className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 border ${
              item.approvalStatus === 'PENDING_APPROVAL' || item.consentStatus === 'NOT_PREPARED'
                ? 'bg-amber-100 text-amber-800 hover:bg-amber-200 border-amber-300'
                : item.consentStatus === 'AGREED'
                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200'
                : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-indigo-200'
            }`}
            title="Prepare Consent Form & Approve Student"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>
              {item.approvalStatus === 'PENDING_APPROVAL'
                ? 'Approve & Consent'
                : item.consentStatus === 'AGREED'
                ? 'Agreed ✓'
                : 'Consent'}
            </span>
          </button>
          {role === 'admin' && !item.forwardedToProcessor && (
            <button
              onClick={async () => {
                setSelectedStudent(item);
                setIsForwardOpen(true);
              }}
              className="p-1.5 rounded text-slate-600 hover:bg-slate-100 hover:text-emerald-600"
              title="Forward to Application Processor"
            >
              <Send className="w-4 h-4" />
            </button>
          )}
          {role === 'admin' && item.forwardedToProcessor && (
            <span className="text-[10px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded ml-1 border border-emerald-200">
              Forwarded
            </span>
          )}
          {role === 'admin' && (
            <button
              onClick={() => {
                if (window.confirm('Are you sure you want to delete this student record?')) {
                  deleteRecord('student', item.id);
                }
              }}
              className="p-1.5 rounded text-slate-600 hover:bg-slate-100 hover:text-rose-600"
              title="Delete Student"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900">All Organization Students / Clients</h1>
        <p className="text-xs text-slate-500 mt-1">Master view of all clients registered across all consultant referral numbers.</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b">
        <button 
          onClick={() => setActiveTab('ALL')}
          className={`px-4 py-2 font-medium text-sm border-b-2 ${activeTab === 'ALL' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          All Students
        </button>
        {role !== 'processor' && (
          <button 
            onClick={() => setActiveTab('UNASSIGNED')}
            className={`px-4 py-2 font-medium text-sm border-b-2 ${activeTab === 'UNASSIGNED' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            Unassigned Students
          </button>
        )}
      </div>

      {/* Main Table */}
      <DataTable
        columns={columns}
        data={activeTab === 'ALL' ? students : students.filter(s => !s.assignedStaffId)}
        keyExtractor={(item) => item.id}
        searchField={(item) => `${item.name} ${item.email} ${item.phone} ${item.referralNumber} ${item.preferredUniversity}`}
        searchPlaceholder="Search by name, email, referral code or university..."
        filters={[
          {
            key: 'referralNumber',
            label: 'Referral Code',
            options: staffList.map(s => ({ label: `${s.name} (${s.referralNumber})`, value: s.referralNumber }))
          }
        ]}
      />

      {/* MODAL: Forward to Processor */}
      {selectedStudent && (
        <Modal isOpen={isForwardOpen} onClose={() => setIsForwardOpen(false)} title={`Forward ${selectedStudent.name} to Processor`}>
          <div className="space-y-4 text-xs">
            <p className="text-slate-600">Select an application processor to handle this student's application process.</p>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Select Processor *</label>
              <select
                value={selectedProcessorId}
                onChange={e => setSelectedProcessorId(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg"
              >
                <option value="">-- Choose Processor --</option>
                {processors.map(p => (
                  <option key={p._id} value={p._id}>{p.name} ({p.email})</option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setIsForwardOpen(false)}>Cancel</Button>
              <Button onClick={async () => {
                if(!selectedProcessorId) return alert('Please select a processor');
                try {
                  await forwardStudentToProcessor(selectedStudent.id, selectedProcessorId);
                  alert('Student forwarded successfully');
                  setIsForwardOpen(false);
                } catch(e:any) {
                  alert(e.message);
                }
              }}>Forward Student</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL: Reassign Staff */}
      {selectedStudent && (
        <Modal isOpen={isReassignOpen} onClose={() => setIsReassignOpen(false)} title={`Reassign Consultant for ${selectedStudent.name}`}>
          <form onSubmit={handleReassignSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Select New Staff Member *</label>
              <select
                value={newStaffId}
                onChange={e => setNewStaffId(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg"
              >
                {staffList.map(s => (
                  <option key={s.id} value={s.id}>{s.name} - Referral: {s.referralNumber} ({s.office})</option>
                ))}
              </select>
            </div>
            <div className="p-3 bg-amber-50 border border-amber-200 rounded text-amber-800">
              Reassigning will automatically update the student's Referral Code to match the new consultant's code.
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setIsReassignOpen(false)}>Cancel</Button>
              <Button type="submit">Confirm Reassignment</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL: Details */}
      {selectedStudent && (
        <Modal
          isOpen={isDetailsOpen}
          onClose={() => setIsDetailsOpen(false)}
          title={`Student Master Profile: ${selectedStudent.name}`}
          subtitle={`REF: ${selectedStudent.referralNumber} • Email: ${selectedStudent.email} • Phone: ${selectedStudent.phone}`}
          maxWidth="5xl"
        >
          <div className="space-y-4 text-xs pb-6">
            <div className="p-4 bg-slate-50 border rounded-xl flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">{selectedStudent.name}</h3>
                <p className="text-slate-500">{selectedStudent.email} | {selectedStudent.phone}</p>
              </div>
              <ReferralBadge code={selectedStudent.referralNumber} />
            </div>

            <div className="grid grid-cols-2 gap-3 p-4 border rounded-xl">
              <div><span className="font-semibold text-slate-500">Visa Category:</span> {selectedStudent.visaType}</div>
              <div><span className="font-semibold text-slate-500">Registration Date:</span> {selectedStudent.registeredDate}</div>
              <div><span className="font-semibold text-slate-500">Target Country:</span> {selectedStudent.country}</div>
              <div><span className="font-semibold text-slate-500">Target University:</span> {selectedStudent.preferredUniversity}</div>
            </div>

            {/* Academic & Form Submission Details */}
            <div className="border border-indigo-100 bg-indigo-50/40 rounded-xl p-4 space-y-3">
              <h4 className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                <GraduationCap className="w-4 h-4 text-indigo-600" /> Academic & Lead Form Intake Details
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-500 block text-[11px]">Highest Qualification:</span>
                  <span className="font-semibold text-slate-800 capitalize">
                    {selectedStudent.academic?.highestQualification?.replace(/_/g, ' ') || 'Not specified'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">CGPA / Percentage:</span>
                  <span className="font-semibold text-slate-800">
                    {selectedStudent.academic?.gpaOrPercentage || 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Intake Planning:</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold mt-0.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {selectedStudent.intakePlanning?.replace(/_/g, ' ') || 'France Intake 2027'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Submission Platform:</span>
                  <span className="font-semibold uppercase text-slate-800">
                    {selectedStudent.platform || 'Meta Lead Form'}
                  </span>
                </div>
                {selectedStudent.campaignName && (
                  <div className="col-span-2">
                    <span className="text-slate-500 block text-[11px]">Campaign & Ad Source:</span>
                    <span className="font-medium text-slate-700">
                      {selectedStudent.campaignName}
                    </span>
                  </div>
                )}
                {selectedStudent.inboxUrl && (
                  <div className="col-span-2 pt-1">
                    <a
                      href={selectedStudent.inboxUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-blue-600 hover:underline font-semibold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Open Meta (FB/IG) Lead Conversation
                    </a>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-bold text-slate-800 text-sm">Applications List</h4>
                <span className="text-[11px] text-slate-400">
                  Individual Status, Edit & Delete actions for each file
                </span>
              </div>
              {(() => {
                const studentApps = applications.filter(app =>
                  app.studentId === selectedStudent.id ||
                  (app as any).studentId?._id === selectedStudent.id ||
                  (app.studentName && app.studentName.toLowerCase() === selectedStudent.name.toLowerCase())
                );

                return studentApps.length > 0 ? (
                  <div className="border border-slate-200 rounded-xl overflow-x-auto shadow-2xs bg-white">
                    <table className="w-full text-left text-xs min-w-[700px]">
                      <thead className="bg-slate-50/90 border-b border-slate-200">
                        <tr>
                          <th className="px-3.5 py-3 font-bold text-slate-600">ID</th>
                          <th className="px-3.5 py-3 font-bold text-slate-600">University & Country</th>
                          <th className="px-3.5 py-3 font-bold text-slate-600">Course / Program</th>
                          <th className="px-3.5 py-3 font-bold text-slate-600">Status</th>
                          <th className="px-3.5 py-3 font-bold text-slate-600 text-right pr-4">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {studentApps.map(app => {
                          const displayAppId = (app as any).applicationId || (app as any).applicationNumber || app.id;
                          return (
                            <tr key={app.id || (app as any)._id} className="hover:bg-indigo-50/20 transition-colors">
                              <td className="px-3.5 py-3 font-mono font-bold text-indigo-600 whitespace-nowrap">{displayAppId}</td>
                              <td className="px-3.5 py-3 font-semibold text-slate-800">
                                <div className="leading-snug">{app.universityName}</div>
                                <span className="text-slate-400 block text-[10px] font-medium">{app.country}</span>
                              </td>
                              <td className="px-3.5 py-3 text-slate-600 font-medium leading-relaxed">{app.programName}</td>
                              <td className="px-3.5 py-3 whitespace-nowrap"><StatusBadge status={app.status} /></td>
                              <td className="px-3.5 py-3 text-right pr-4 whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5 justify-end">
                                  {/* 1. Status Progression Button */}
                                  <button
                                    type="button"
                                    onClick={() => setSelectedAppForStatus(app)}
                                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-all flex items-center gap-1 cursor-pointer hover:scale-105 active:scale-95 shadow-2xs"
                                    title="Change Application Status"
                                  >
                                    <Sliders className="w-3.5 h-3.5" />
                                    <span>Status</span>
                                  </button>

                                  {/* 2. Edit Details Button */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAppEditForm({
                                        universityName: app.universityName || '',
                                        programName: app.programName || '',
                                        country: app.country || '',
                                        intake: app.intake || 'September 2026',
                                        visaType: app.visaType || 'Student Visa'
                                      });
                                      setSelectedAppForEdit(app);
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-all flex items-center gap-1 cursor-pointer hover:scale-105 active:scale-95 shadow-2xs"
                                    title="Edit University, Program, Intake"
                                  >
                                    <Edit3 className="w-3.5 h-3.5 text-slate-600" />
                                    <span>Edit</span>
                                  </button>

                                  {/* 3. Delete Application Button */}
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const appId = app.id || (app as any)._id || (app as any).applicationId;
                                      if (window.confirm(`Are you sure you want to delete application ${displayAppId}? This cannot be undone.`)) {
                                        try {
                                          await deleteRecord('application', appId);
                                        } catch (err: any) {
                                          alert(err?.response?.data?.message || err?.message || 'Failed to delete application');
                                        }
                                      }
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-all flex items-center gap-1 cursor-pointer hover:scale-105 active:scale-95 shadow-2xs"
                                    title="Delete Application"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Del</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-4 text-center border rounded-lg bg-slate-50 text-slate-500 italic">
                    No applications found for this student.
                  </div>
                );
              })()}
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL: Create / Process Application */}
      {selectedStudent && (
        <Modal isOpen={isAppModalOpen} onClose={() => setIsAppModalOpen(false)} title={`Process Application for ${selectedStudent.name}`}>
          <form onSubmit={handleCreateAppSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Target Country * <span className="text-[10px] text-slate-400 font-normal">(Search 50 destination countries)</span>
              </label>
              <SearchableCountrySelect
                value={appForm.country}
                onChange={(countryName) => {
                  setAppForm(prev => ({ ...prev, country: countryName }));
                }}
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Select / Type University * <span className="text-[10px] text-slate-400 font-normal">(Pick suggestion or type custom name)</span>
              </label>
              <CustomUniversityInput
                value={appForm.universityName}
                onChange={(uniName, uniId) => {
                  setAppForm(prev => ({
                    ...prev,
                    universityName: uniName,
                    universityId: uniId || ''
                  }));
                }}
                country={appForm.country}
                universities={universities}
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Course / Program Name *</label>
              <CustomProgramInput
                value={appForm.programName}
                onChange={prog => setAppForm({ ...appForm, programName: prog })}
                placeholder="e.g. MSc International Business Management"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Intake *</label>
                <input
                  type="text"
                  value={appForm.intake}
                  onChange={e => setAppForm({ ...appForm, intake: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-xs"
                  placeholder="e.g. September 2026"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setIsAppModalOpen(false)}>Cancel</Button>
              <Button type="submit">Process & Generate Application ID</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Progression Level Modal */}
      {selectedAppStudent && (
        <ApplicationProgressionModal
          isOpen={isProgressionModalOpen}
          onClose={() => {
            setIsProgressionModalOpen(false);
            setSelectedAppStudent(null);
          }}
          applicationId={selectedAppStudent.applicationId || 'APP-2026'}
          studentName={selectedAppStudent.name}
          currentStatus={selectedAppStudent.applicationStatus || 'Under Review'}
          universityName={selectedAppStudent.preferredUniversity}
          country={selectedAppStudent.country}
          onUpdateStatus={handleUpdateStatusSubmit}
        />
      )}

      {/* Individual Application Status Progression Modal */}
      {selectedAppForStatus && (
        <ApplicationProgressionModal
          isOpen={!!selectedAppForStatus}
          onClose={() => setSelectedAppForStatus(null)}
          applicationId={selectedAppForStatus.applicationId || selectedAppForStatus.id}
          studentName={selectedStudent?.name || selectedAppForStatus.studentName || 'Student'}
          currentStatus={selectedAppForStatus.status}
          universityName={selectedAppForStatus.universityName}
          country={selectedAppForStatus.country}
          onUpdateStatus={async (newStatus: ApplicationStatus, remarks?: string) => {
            const targetId = selectedAppForStatus.id || selectedAppForStatus._id || selectedAppForStatus.applicationId;
            await updateApplicationStatus(targetId, newStatus, currentUser?.name || 'Staff', remarks);
            setSelectedAppForStatus(null);
          }}
        />
      )}

      {/* Individual Application Edit Modal */}
      {selectedAppForEdit && (
        <Modal
          isOpen={!!selectedAppForEdit}
          onClose={() => setSelectedAppForEdit(null)}
          title={`Edit Application — ${selectedAppForEdit.applicationId || selectedAppForEdit.id}`}
          subtitle={`Student: ${selectedStudent?.name || selectedAppForEdit.studentName}`}
          maxWidth="md"
        >
          <form onSubmit={handleSaveAppEdit} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">University Name *</label>
              <input
                type="text"
                required
                value={appEditForm.universityName}
                onChange={e => setAppEditForm({ ...appEditForm, universityName: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Course / Program Name *</label>
              <input
                type="text"
                required
                value={appEditForm.programName}
                onChange={e => setAppEditForm({ ...appEditForm, programName: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Country</label>
                <input
                  type="text"
                  value={appEditForm.country}
                  onChange={e => setAppEditForm({ ...appEditForm, country: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Intake</label>
                <input
                  type="text"
                  value={appEditForm.intake}
                  onChange={e => setAppEditForm({ ...appEditForm, intake: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Visa Type</label>
              <input
                type="text"
                value={appEditForm.visaType}
                onChange={e => setAppEditForm({ ...appEditForm, visaType: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setSelectedAppForEdit(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSavingAppEdit}>
                {isSavingAppEdit ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      <PrepareConsentModal
        student={consentStudent}
        isOpen={!!consentStudent}
        onClose={() => setConsentStudent(null)}
      />
    </div>
  );
};
