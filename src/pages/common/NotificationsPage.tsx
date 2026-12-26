import React, { useState } from 'react';
import { useAppStore } from '../../store/useStore';
import {
  Bell,
  Check,
  AlertTriangle,
  ShieldAlert,
  CheckCheck,
  Filter
} from 'lucide-react';
import { Button } from '../../components/ui/Button';

export const NotificationsPage: React.FC = () => {
  const { notifications, markNotificationAsRead } = useAppStore();
  const [filterType, setFilterType] = useState<string>('all');
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all');

  const filteredNotifs = notifications.filter((notif) => {
    if (readFilter === 'unread' && notif.isRead) return false;
    if (readFilter === 'read' && !notif.isRead) return false;
    if (filterType !== 'all' && notif.type !== filterType) return false;
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkAllRead = () => {
    notifications.forEach((n) => {
      if (!n.isRead) markNotificationAsRead(n.id);
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Bell className="w-5 h-5 text-indigo-600" /> System Notifications
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 text-xs font-bold bg-rose-500 text-white rounded-full">
                {unreadCount} New
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Stay informed with real-time application updates, missing document notes, and critical alerts.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            size="sm"
            variant="outline"
            onClick={handleMarkAllRead}
            className="flex items-center gap-1.5 self-start text-xs border-indigo-200 text-indigo-700 hover:bg-indigo-50"
          >
            <CheckCheck className="w-3.5 h-3.5 text-indigo-600" />
            <span>Mark All as Read</span>
          </Button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-semibold text-slate-700">Filter:</span>
          <div className="flex gap-1">
            {(['all', 'unread', 'read'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setReadFilter(mode)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer capitalize ${
                  readFilter === mode
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-slate-500 font-medium">Category:</span>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 font-medium"
          >
            <option value="all">All Types</option>
            <option value="warning">Missing Docs / Warnings</option>
            <option value="info">General Info & Updates</option>
            <option value="success">Success Notices</option>
          </select>
        </div>
      </div>

      {/* Notifications List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs divide-y divide-slate-100 overflow-hidden">
        {filteredNotifs.length > 0 ? (
          filteredNotifs.map((notif) => {
            const isWarning = notif.type === 'warning';
            const isSuccess = notif.type === 'success';

            return (
              <div
                key={notif.id}
                onClick={() => !notif.isRead && markNotificationAsRead(notif.id)}
                className={`p-4 transition-colors cursor-pointer flex items-start gap-3.5 ${
                  !notif.isRead ? 'bg-indigo-50/40 hover:bg-indigo-50/60' : 'hover:bg-slate-50'
                }`}
              >
                {/* Icon */}
                <div className="mt-0.5 shrink-0">
                  {isWarning ? (
                    <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                  ) : isSuccess ? (
                    <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                      <Check className="w-4 h-4" />
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                      <ShieldAlert className="w-4 h-4" />
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className={`text-xs ${!notif.isRead ? 'font-bold text-slate-900' : 'font-semibold text-slate-800'}`}>
                      {notif.title}
                    </h3>
                    <span className="text-[10px] text-slate-400 shrink-0">{notif.timestamp}</span>
                  </div>

                  <p className="text-xs text-slate-600 mt-1 leading-relaxed whitespace-pre-wrap">
                    {notif.message}
                  </p>

                  {/* Clean Tags: Student Name, App ID, Referral Code */}
                  {notif.metadata && (notif.metadata.studentName || notif.metadata.applicationId || notif.metadata.referralNumber) && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
                      {notif.metadata.studentName && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold border border-indigo-100">
                          Student: {notif.metadata.studentName}
                        </span>
                      )}
                      {notif.metadata.applicationId && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold border border-amber-200">
                          App: {notif.metadata.applicationId}
                        </span>
                      )}
                      {notif.metadata.referralNumber && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-mono font-bold border border-blue-200">
                          REF: {notif.metadata.referralNumber}
                        </span>
                      )}
                      {notif.metadata.authorName && (
                        <span className="text-slate-400 font-medium">
                          • Note by {notif.metadata.authorName}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Read Indicator */}
                {!notif.isRead && (
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 shrink-0 self-center" title="Unread" />
                )}
              </div>
            );
          })
        ) : (
          <div className="p-12 text-center text-slate-400">
            <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-600">No notifications found.</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {readFilter === 'unread' ? 'You are all caught up! No unread notifications.' : 'New notifications will appear here in real time.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
