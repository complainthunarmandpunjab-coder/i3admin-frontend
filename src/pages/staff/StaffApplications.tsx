import React, { useState } from 'react';
import { useAppStore } from '../../store/useStore';
import { DataTable } from '../../components/ui/DataTable';
import type { Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ReferralBadge } from '../../components/ui/ReferralBadge';
import { Modal } from '../../components/ui/Modal';
import { History } from 'lucide-react';
import type { Application } from '../../types';

const APPLICATION_STATUSES = [
  'Submitted',
  'Under Review',
  'Conditional Offer',
  'Unconditional Offer',
  'Visa Processing',
  'Visa Approved',
  'Visa Rejected',
  'Completed',
  'Withdrawn'
];

export const StaffApplications: React.FC = () => {
  const { currentUser, role, applications, activities, staffList } = useAppStore();
  const isAgent = role === 'agent' || currentUser?.role?.toLowerCase() === 'agent' || (currentUser as any)?.designation?.toLowerCase().includes('agent');

  const matchedStaff = staffList.find(s =>
    (currentUser?.email && s.email?.toLowerCase() === currentUser.email?.toLowerCase()) ||
    (currentUser?.id && (s.id === currentUser.id || (s as any).userId === currentUser.id)) ||
    (currentUser?.name && s.name?.toLowerCase() === currentUser.name?.toLowerCase())
  );

  const staffReferral = currentUser?.referralNumber || matchedStaff?.referralNumber || (currentUser as any)?.referralCode || '';
  const staffId = matchedStaff?.id || currentUser?.id || '';
  const staffName = currentUser?.name || matchedStaff?.name || '';

  // Applications linked to this consultant or agent
  const myApplications = applications.filter(a => {
    if (!currentUser) return false;
    const matchRef = staffReferral && a.referralNumber?.toUpperCase() === staffReferral.toUpperCase();
    const matchId = staffId && (a.staffId === staffId || (a as any).assignedStaffId === staffId);
    const matchName = staffName && a.staffName && a.staffName.toLowerCase() === staffName.toLowerCase();
    const matchAgent = isAgent && (a.referralNumber?.startsWith('I3AGT') || a.referralNumber === 'I3AGT00001' || a.referralNumber === 'I3AGT00002');
    return matchRef || matchId || matchName || matchAgent;
  });

  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [isTimelineModalOpen, setIsTimelineModalOpen] = useState(false);

  const handleOpenTimeline = (app: Application) => {
    setSelectedApp(app);
    setIsTimelineModalOpen(true);
  };

  const columns: Column<Application>[] = [
    {
      header: 'App ID',
      accessor: (item) => (
        <span className="font-mono text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
          {item.id}
        </span>
      )
    },
    {
      header: 'Student',
      accessor: (item) => (
        <div>
          <div className="font-semibold text-slate-900">{item.studentName}</div>
          <div className="text-[11px] text-slate-400">Ref: {item.referralNumber}</div>
        </div>
      )
    },
    {
      header: 'University & Program',
      accessor: (item) => (
        <div>
          <div className="font-medium text-slate-800">{item.universityName}</div>
          <div className="text-[11px] text-slate-500">{item.programName}</div>
        </div>
      )
    },
    {
      header: 'Country',
      accessor: 'country'
    },
    {
      header: 'Intake',
      accessor: 'intake'
    },
    {
      header: 'Visa Type',
      accessor: 'visaType'
    },
    {
      header: 'Submitted Date',
      accessor: (item) => <span className="text-xs text-slate-600">{item.submittedDate || item.createdAt}</span>
    },
    {
      header: 'Status',
      accessor: (item) => (
        <div className="flex items-center gap-2">
          <StatusBadge status={item.status} />
          <button
            onClick={() => handleOpenTimeline(item)}
            className="p-1 rounded text-slate-400 hover:text-purple-600 hover:bg-purple-50 transition-colors"
            title="View Processor Activity Timeline"
          >
            <History className="w-3.5 h-3.5" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">Application Management</h1>
            <ReferralBadge code={staffReferral} />
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Track application stages and live status updates managed by the Processor Desk.
          </p>
        </div>
      </div>

      {/* Applications Data Table */}
      <DataTable
        columns={columns}
        data={myApplications}
        keyExtractor={(item) => item.id}
        searchField={(item) => `${item.id} ${item.studentName} ${item.universityName} ${item.programName}`}
        searchPlaceholder="Search application by ID, student, university..."
        filters={[
          {
            key: 'status',
            label: 'Status',
            options: APPLICATION_STATUSES.map(s => ({ label: s, value: s }))
          },
          {
            key: 'country',
            label: 'Country',
            options: [
              { label: 'United Kingdom', value: 'United Kingdom' },
              { label: 'Australia', value: 'Australia' },
              { label: 'Canada', value: 'Canada' },
              { label: 'Germany', value: 'Germany' }
            ]
          }
        ]}
      />

      {/* MODAL: Activity Timeline */}
      {selectedApp && (
        <Modal
          isOpen={isTimelineModalOpen}
          onClose={() => setIsTimelineModalOpen(false)}
          title={`Activity History: ${selectedApp.id}`}
          subtitle={`Centralized timeline for student ${selectedApp.studentName}`}
        >
          <div className="space-y-4 text-xs">
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {activities.filter(act => act.entityId === selectedApp.id).length > 0 ? (
                activities
                  .filter(act => act.entityId === selectedApp.id)
                  .map(act => (
                    <div key={act.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs mt-0.5">
                        {act.actorName.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between text-slate-500 text-[10px]">
                          <span className="font-semibold text-slate-800">{act.actorName}</span>
                          <span>{act.timestamp}</span>
                        </div>
                        <p className="text-slate-700 font-medium mt-0.5">{act.details}</p>
                      </div>
                    </div>
                  ))
              ) : (
                <div className="p-4 bg-slate-50 rounded-lg text-center text-slate-500">
                  Application created on {selectedApp.createdAt}. Initial status: <StatusBadge status={selectedApp.status} />
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
