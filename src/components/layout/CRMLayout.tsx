import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  Users,
  FileText,
  Folder,
  MessageSquare,
  BarChart,
  User,
  Settings,
  LogOut,
  Bell,
  Building2,
  UserPlus,
  Menu,
  X,
  ChevronDown,
  Check,
  ShieldAlert,
  CreditCard,
  FileSpreadsheet,
  BadgeCheck,
  Search,
  Sun,
  Plus,
  GraduationCap,
  ArrowRight,
  AlertTriangle,
  FileCheck2
} from 'lucide-react';
import { useAppStore } from '../../store/useStore';
import type { Staff } from '../../types';

import { playNotificationSound, requestDesktopNotificationPermission, showDesktopNotification } from '../../utils/sound';
import { LeadNotificationToast } from '../ui/LeadNotificationToast';
import type { ToastLeadData } from '../ui/LeadNotificationToast';
import { apiClient } from '../../services/apiClient';
import { VipPassSurpriseModal } from '../ui/VipPassSurpriseModal';

export const CRMLayout: React.FC = () => {
  const { currentUser, role, logout, notifications, markNotificationAsRead, fetchInitialData, leads, students, applications, staffList } = useAppStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [newLeadToast, setNewLeadToast] = useState<ToastLeadData | null>(null);
  const [knownLeadIds, setKnownLeadIds] = useState<Set<string>>(new Set());
  const [vipModalMode, setVipModalMode] = useState<'briefing' | 'lanyard' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const isAgent = role === 'agent' || currentUser?.role?.toLowerCase() === 'agent' || (currentUser as any)?.designation?.toLowerCase().includes('agent');
  const isProcessor = role === 'processor' || currentUser?.role?.toLowerCase() === 'processor';
  const isSuperAdmin = role === 'super_admin' || currentUser?.role?.toLowerCase() === 'super_admin';
  const isAccountant = role === 'accountant' || currentUser?.role?.toLowerCase() === 'accountant' || (currentUser as any)?.designation?.toLowerCase().includes('accountant');
  const isManager = role === 'manager' || currentUser?.role?.toLowerCase() === 'manager';
  const isReceptionist = role === 'receptionist' || currentUser?.role?.toLowerCase() === 'receptionist';
  const isNonAdmin = (role === 'staff' || role === 'agent' || role === 'processor' || isAgent || isProcessor) && !isAccountant && !isManager && !isReceptionist && !isSuperAdmin && role !== 'admin';
  const staffUser = isNonAdmin ? (currentUser as Staff) : null;

  const matchedStaff = staffList.find(s =>
    (currentUser?.email && s.email?.toLowerCase() === currentUser.email?.toLowerCase()) ||
    (currentUser?.id && (s.id === currentUser.id || (s as any).userId === currentUser.id)) ||
    (currentUser?.name && s.name?.toLowerCase() === currentUser.name?.toLowerCase())
  );

  const userReferral = currentUser?.referralNumber || matchedStaff?.referralNumber || (currentUser as any)?.referralCode || '';
  const userId = matchedStaff?.id || currentUser?.id || '';
  const userName = currentUser?.name || matchedStaff?.name || '';

  const myClientsCount = students.filter(s =>
    (userReferral && s.referralNumber === userReferral) ||
    (userId && (s.assignedStaffId === userId || (s as any).assignedStaffId?._id === userId)) ||
    (isAgent && (s.referralNumber?.startsWith('I3AGT') || !s.assignedStaffId))
  ).length;

  const myAppsCount = applications.filter(a =>
    (userReferral && a.referralNumber === userReferral) ||
    (userId && (a.staffId === userId || (a as any).assignedStaffId === userId)) ||
    (userName && a.staffName?.toLowerCase() === userName.toLowerCase()) ||
    (isAgent && (a.referralNumber?.startsWith('I3AGT') || a.referralNumber === 'I3AGT00001' || a.referralNumber === 'I3AGT00002'))
  ).length;

  const myLeadsCount = leads.filter(l =>
    (userId && l.assignedStaffId === userId) ||
    (userReferral && (l as any).referralNumber === userReferral)
  ).length;
  const unreadNotifs = Array.isArray(notifications) ? notifications.filter(n => !n.isRead) : [];

  // Initialize data, ask for browser notification permission, and check if VIP post-login surprise should pop up
  useEffect(() => {
    fetchInitialData();
    requestDesktopNotificationPermission();
    const shouldShowSurprise = sessionStorage.getItem('i3_show_vip_surprise');
    if (shouldShowSurprise === '1') {
      sessionStorage.removeItem('i3_show_vip_surprise');
      setVipModalMode('briefing');
    }
  }, []);

  // Populate initial known leads
  useEffect(() => {
    if (leads && leads.length > 0 && knownLeadIds.size === 0) {
      setKnownLeadIds(new Set(leads.map(l => l.id)));
    }
  }, [leads]);

  // Real-time polling every 6 seconds for new notifications and Google Form / Meta submissions
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        // Poll notifications and messages for all roles (Admin, Staff, Agent, Processor)
        useAppStore.getState().fetchNotifications();
        useAppStore.getState().fetchMessages();

        if (role === 'admin' || role === 'staff') {
          const res = await apiClient.get<any>('/leads?limit=5');
          const latestLeads = res?.leads || [];

          if (latestLeads.length > 0 && knownLeadIds.size > 0) {
            const newest = latestLeads[0];
            const newestId = newest._id || newest.id;

            if (!knownLeadIds.has(newestId)) {
              setKnownLeadIds(prev => new Set(prev).add(newestId));

              const studentName = newest.fullName || newest.name || 'New Student';
              const qualification = newest.qualification ? ` (${newest.qualification.replace(/_/g, ' ')})` : '';
              const intake = newest.intakePlanning ? ` • Intake: ${newest.intakePlanning.replace(/_/g, ' ')}` : '';

              playNotificationSound();

              showDesktopNotification(
                `🚀 New Lead Alert: ${studentName}`,
                `Student ${studentName}${qualification} just submitted the ${newest.country || newest.sheetName || 'Study Abroad'} Lead Form${intake}. Click to view in CRM.`,
                () => {
                  navigate(role === 'admin' ? '/admin/google-forms' : '/staff/leads');
                }
              );

              setNewLeadToast({
                id: newestId,
                name: studentName,
                email: newest.email || '',
                phone: newest.phone || '',
                qualification: newest.qualification || '',
                intakePlanning: newest.intakePlanning || '',
                country: newest.country || 'France'
              });

              fetchInitialData();
            }
          }
        }
      } catch (err) {
        // silent polling error
      }
    }, 6000);

    return () => clearInterval(interval);
  }, [role, knownLeadIds, navigate, fetchInitialData]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setShowNotifications(false);
    setShowProfileMenu(false);
  }, [location]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getSidebarLinks = () => {
    let links = [];
    if (isSuperAdmin || role === 'admin' || role === 'accountant' || isManager || isReceptionist) {
      links = [
        { path: '/admin', icon: <LayoutGrid className="w-4 h-4" />, label: 'Dashboard', key: 'dashboard' },
        { path: '/admin/google-forms', icon: <FileSpreadsheet className="w-4 h-4 text-emerald-400" />, label: 'Google Form Leads', key: 'google-forms' },
        { path: '/admin/leads', icon: <UserPlus className="w-4 h-4" />, label: 'General Leads', key: 'leads' },
        { path: '/admin/students', icon: <Users className="w-4 h-4" />, label: 'Students / Clients', key: 'students' },
        ...(!isAccountant ? [{ path: '/admin/consents', icon: <FileCheck2 className="w-4 h-4 text-emerald-400" />, label: 'Consent Agreements', key: 'consents' }] : []),
        { path: '/admin/applications', icon: <FileText className="w-4 h-4" />, label: 'Applications', key: 'applications' },
        { path: '/admin/universities', icon: <Building2 className="w-4 h-4" />, label: 'Universities', key: 'universities' },
        { path: '/admin/accounts', icon: <CreditCard className="w-4 h-4" />, label: 'HR, Payroll & Finance', key: 'accounts' },
        { path: '/admin/reception', icon: <UserPlus className="w-4 h-4 text-sky-400" />, label: 'Reception & Walk-Ins', key: 'reception' },
        { path: '/admin/equipment', icon: <BadgeCheck className="w-4 h-4 text-indigo-400" />, label: 'Equipment & Assets', key: 'equipment' },
        { path: '/admin/tasks', icon: <FileText className="w-4 h-4 text-emerald-400" />, label: 'Staff Tasks', key: 'tasks' },
        { path: '/admin/team', icon: <User className="w-4 h-4" />, label: 'Staff / Team', key: 'team' },
        { path: '/admin/documents', icon: <Folder className="w-4 h-4" />, label: 'Documents', key: 'documents' },
        { path: '/admin/messages', icon: <MessageSquare className="w-4 h-4" />, label: 'Messages', key: 'messages' },
        { path: '/admin/notifications', icon: <Bell className="w-4 h-4 text-amber-400" />, label: 'Notifications', count: unreadNotifs.length, key: 'notifications' },
        { path: '/admin/reports', icon: <BarChart className="w-4 h-4" />, label: 'Reports & Analytics', key: 'reports' },
      ];
    } else if (isProcessor) {
      links = [
        { path: '/processor', icon: <LayoutGrid className="w-4 h-4" />, label: 'Dashboard', key: 'dashboard' },
        { path: '/processor/students', icon: <Users className="w-4 h-4" />, label: 'Processing Queue', count: students.length, key: 'students' },
        { path: '/processor/applications', icon: <FileText className="w-4 h-4" />, label: 'Applications', count: applications.length, key: 'applications' },
        { path: '/processor/universities', icon: <Building2 className="w-4 h-4" />, label: 'Universities', key: 'universities' },
        { path: '/processor/reception', icon: <UserPlus className="w-4 h-4 text-sky-400" />, label: 'Reception & Walk-Ins', key: 'reception' },
        { path: '/processor/equipment', icon: <BadgeCheck className="w-4 h-4 text-indigo-400" />, label: 'Equipment & Assets', key: 'equipment' },
        { path: '/processor/tasks', icon: <FileText className="w-4 h-4 text-emerald-400" />, label: 'Staff Tasks', key: 'tasks' },
        { path: '/processor/messages', icon: <MessageSquare className="w-4 h-4" />, label: 'Messages', key: 'messages' },
        { path: '/processor/notifications', icon: <Bell className="w-4 h-4 text-amber-400" />, label: 'Notifications', count: unreadNotifs.length, key: 'notifications' },
      ];
    } else if (isAgent) {
      links = [
        { path: '/staff', icon: <LayoutGrid className="w-4 h-4" />, label: 'Dashboard', key: 'dashboard' },
        { path: '/staff/clients', icon: <Users className="w-4 h-4" />, label: 'My Students', count: myClientsCount, key: 'students' },
        { path: '/staff/fees', icon: <CreditCard className="w-4 h-4 text-emerald-400" />, label: 'Student Fees', key: 'fees' },
        { path: '/staff/applications', icon: <FileText className="w-4 h-4" />, label: 'Applications', count: myAppsCount, key: 'applications' },
        { path: '/staff/agents', icon: <Building2 className="w-4 h-4" />, label: 'Universities', key: 'universities' },
        { path: '/staff/reception', icon: <UserPlus className="w-4 h-4 text-sky-400" />, label: 'Reception & Walk-Ins', key: 'reception' },
        { path: '/staff/equipment', icon: <BadgeCheck className="w-4 h-4 text-indigo-400" />, label: 'Equipment & Assets', key: 'equipment' },
        { path: '/staff/tasks', icon: <FileText className="w-4 h-4 text-emerald-400" />, label: 'Staff Tasks', key: 'tasks' },
        { path: '/staff/documents', icon: <Folder className="w-4 h-4" />, label: 'Documents', key: 'documents' },
        { path: '/staff/messages', icon: <MessageSquare className="w-4 h-4" />, label: 'Messages', key: 'messages' },
        { path: '/staff/notifications', icon: <Bell className="w-4 h-4 text-amber-400" />, label: 'Notifications', count: unreadNotifs.length, key: 'notifications' },
      ];
    } else {
      links = [
        { path: '/staff', icon: <LayoutGrid className="w-4 h-4" />, label: 'Dashboard', key: 'dashboard' },
        { path: '/staff/leads', icon: <UserPlus className="w-4 h-4" />, label: 'My Leads', count: myLeadsCount, key: 'leads' },
        { path: '/staff/clients', icon: <Users className="w-4 h-4" />, label: 'My Students', count: myClientsCount, key: 'students' },
        { path: '/staff/fees', icon: <CreditCard className="w-4 h-4 text-emerald-400" />, label: 'Student Fees', key: 'fees' },
        { path: '/staff/applications', icon: <FileText className="w-4 h-4" />, label: 'Applications', count: myAppsCount, key: 'applications' },
        { path: '/staff/agents', icon: <Building2 className="w-4 h-4" />, label: 'Universities', key: 'universities' },
        { path: '/staff/reception', icon: <UserPlus className="w-4 h-4 text-sky-400" />, label: 'Reception & Walk-Ins', key: 'reception' },
        { path: '/staff/equipment', icon: <BadgeCheck className="w-4 h-4 text-indigo-400" />, label: 'Equipment & Assets', key: 'equipment' },
        { path: '/staff/tasks', icon: <FileText className="w-4 h-4 text-emerald-400" />, label: 'Staff Tasks', key: 'tasks' },
        { path: '/staff/documents', icon: <Folder className="w-4 h-4" />, label: 'Documents', key: 'documents' },
        { path: '/staff/messages', icon: <MessageSquare className="w-4 h-4" />, label: 'Messages', key: 'messages' },
        { path: '/staff/notifications', icon: <Bell className="w-4 h-4 text-amber-400" />, label: 'Notifications', count: unreadNotifs.length, key: 'notifications' },
        { path: '/staff/reports', icon: <BarChart className="w-4 h-4" />, label: 'Reports', key: 'reports' },
      ];
    }

    // Tab access control filtering:
    const userTabs = (currentUser as any)?.accessibleTabs;
    if (Array.isArray(userTabs) && userTabs.length > 0) {
      // If user has specific accessibleTabs configured, filter down to them
      return links.filter(l => userTabs.includes(l.key) || l.key === 'notifications' || l.key === 'fees');
    }

    // By default (when no custom accessibleTabs), hide extra ops tabs from consultant/agent/processor
    if (isProcessor || isAgent || (!isSuperAdmin && role !== 'admin' && role !== 'accountant' && !isManager && !isReceptionist)) {
      return links.filter(l => !['reception', 'equipment', 'tasks'].includes(l.key));
    }

    return links;
  };

  const baseRoute = (isSuperAdmin || role === 'admin' || isAccountant || role === 'accountant' || isManager || isReceptionist) ? '/admin' : role === 'processor' ? '/processor' : '/staff';

  return (
    <div className="h-screen bg-[#F4F7FB] flex text-slate-800 antialiased overflow-hidden">
      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar - Sleek obsidian styling from mockup */}
      <aside
        className={`fixed inset-y-0 left-0 md:static md:sticky top-0 h-screen z-50 w-64 shrink-0 ${isNonAdmin ? 'bg-[#01103D]' : 'bg-[#0B0F19]'
          } text-slate-300 flex flex-col border-r border-slate-800/80 shadow-[4px_0_30px_rgba(0,0,0,0.45)] transition-transform duration-300 ease-in-out overflow-hidden ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
          }`}
      >
        {/* Background Graphic for Non-Admin (Consultant / Agent / Processor): Mountains & Airplane Arc seamlessly attached to the full sidebar */}
        {isNonAdmin && (
          <div className="absolute inset-0 pointer-events-none select-none z-0 overflow-hidden bg-[#01103D]">
            <img
              src="/Navy Mountain Sidebar with Airplane Arc.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-cover object-bottom opacity-100"
            />
          </div>
        )}

        <div className="relative z-10 flex flex-col h-full min-h-0">
          {/* Brand Header with matching background color */}
          <div className={`h-16 shrink-0 flex items-center justify-between px-5 border-b border-white/[0.08] backdrop-blur-md ${isNonAdmin ? 'bg-[#01103D]/70' : 'bg-[#090D15]/80'
            }`}>
            <Link to={baseRoute} className="flex items-center gap-3 group">
              <div className="relative bg-white rounded-xl p-1.5 flex items-center justify-center shadow-md shadow-indigo-500/10 border border-white/20 group-hover:scale-105 transition-transform duration-200">
                <img
                  src="/i3_logo-removebg-preview.png"
                  alt="i3 Global Education"
                  className="h-8 w-auto object-contain max-w-[100px]"
                />
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-white text-sm leading-tight tracking-tight">
                  i3 Global Education
                </span>
                <span className="text-[9px] text-slate-400 font-semibold tracking-[0.16em] uppercase">
                  ENTERPRISE CRM
                </span>
              </div>
            </Link>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Profile Widget under Logo (for Consultant, Agent, Processor) */}
          {isNonAdmin && (
            <div className="mx-3.5 mt-3 mb-1 p-2.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-3 shrink-0">
              <div className="relative">
                <img
                  src={currentUser?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150'}
                  alt={currentUser?.name}
                  className="w-9 h-9 rounded-full object-cover ring-2 ring-white/10"
                />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0B0F19]" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                  {currentUser?.name || (isProcessor ? 'Imran Processing' : isAgent ? 'Maqsood Jan' : 'Ali Raza')}
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block shrink-0" />
                </span>
                <span className="text-[10px] text-slate-400 font-medium truncate">
                  {isProcessor
                    ? 'Admissions Processor'
                    : isAgent
                      ? 'Education Agent'
                      : ((currentUser as any)?.designation || 'Education Consultant')}
                </span>
              </div>
            </div>
          )}

          {/* Navigation Links with comfortable spacing and smooth scrolling */}
          <nav className="flex-1 px-3.5 py-2.5 space-y-1 overflow-y-auto [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-800/60 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-700">
            {getSidebarLinks().map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`group relative flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium transition-all duration-200 ${isActive
                    ? 'bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] text-white font-semibold shadow-lg shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                    }`}
                >
                  <span className={`transition-transform duration-200 shrink-0 ${isActive ? 'text-white scale-110' : 'text-slate-400 group-hover:text-indigo-400 group-hover:scale-105'}`}>
                    {link.icon}
                  </span>
                  <span className="truncate">{link.label}</span>
                  {link.count !== undefined && (
                    <span className="ml-auto px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#1C1F38] text-indigo-300 border border-indigo-500/20">
                      {link.count}
                    </span>
                  )}
                </Link>
              );
            })}

            {/* Quick Actions in Sidebar */}
            {isNonAdmin && (
              <div className="pt-3 pb-1 space-y-1.5">
                <div className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  QUICK ACTIONS
                </div>
                {isProcessor ? (
                  <>
                    <button
                      type="button"
                      onClick={() => navigate('/processor/students')}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] text-white shadow-md shadow-indigo-600/25 hover:opacity-95 transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Review Queue</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/processor/applications')}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-slate-400" />
                      <span>All Applications</span>
                    </button>
                  </>
                ) : isAgent ? (
                  <>
                    <button
                      type="button"
                      onClick={() => navigate('/staff/clients')}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] text-white shadow-md shadow-indigo-600/25 hover:opacity-95 transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Student</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/staff/applications')}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-slate-400" />
                      <span>New Application</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => navigate('/staff/leads')}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] text-white shadow-md shadow-indigo-600/25 hover:opacity-95 transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add New Lead</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/staff/clients')}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-slate-400" />
                      <span>Add Student</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/staff/applications')}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-slate-400" />
                      <span>New Application</span>
                    </button>
                  </>
                )}
              </div>
            )}

            {/* OPERATIONS Section: Available for all roles */}
            <div className="pt-4 pb-1">
              <div className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                OPERATIONS
              </div>
            </div>

            <Link
              to={`${baseRoute}/settings`}
              className={`group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-200 ${location.pathname.includes('/settings')
                ? 'bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] text-white font-semibold shadow-lg shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                }`}
            >
              <Settings className={`w-4 h-4 shrink-0 transition-transform duration-200 ${location.pathname.includes('/settings') ? 'text-white scale-110' : 'text-slate-400 group-hover:text-indigo-400 group-hover:scale-105'}`} />
              <span>Settings</span>
            </Link>

            <Link
              to={`${baseRoute}/profile`}
              className={`group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-200 ${location.pathname.includes('/profile')
                ? 'bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] text-white font-semibold shadow-lg shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                }`}
            >
              <User className={`w-4 h-4 shrink-0 transition-transform duration-200 ${location.pathname.includes('/profile') ? 'text-white scale-110' : 'text-slate-400 group-hover:text-indigo-400 group-hover:scale-105'}`} />
              <span>Profile</span>
            </Link>

            {/* Campaign Card for Admin */}
            {!isNonAdmin && (
              <div className="pt-4 pb-2 mt-auto">
                <div className="relative rounded-2xl overflow-hidden min-h-[140px] flex flex-col justify-between p-4 bg-gradient-to-br from-[#0E1528] to-[#070A12] border border-white/10 shadow-xl group">
                  <img
                    src="/Students Facing Gothic University Building.png"
                    alt="Study Abroad Campaign"
                    className="absolute inset-0 w-full h-full object-cover opacity-35 group-hover:scale-105 transition-transform duration-500 pointer-events-none"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19] via-[#0B0F19]/60 to-transparent pointer-events-none" />
                  <div className="relative z-10">
                    <div className="w-8 h-8 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center text-white shadow-sm">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="relative z-10 flex items-end justify-between gap-2 mt-4">
                    <div>
                      <h4 className="text-xs sm:text-[13px] font-bold text-white leading-tight drop-shadow-sm">
                        Study Abroad<br />Campaign 2026
                      </h4>
                      <p className="text-[10px] text-slate-300 font-medium mt-1">
                        Admissions Open Now
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/admin/google-forms')}
                      className="w-8 h-8 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg hover:bg-indigo-50 hover:scale-110 active:scale-95 transition-all cursor-pointer shrink-0"
                      title="Explore Campaign"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </nav>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto overflow-x-hidden">
        {/* Top Header Bar matching reference image */}
        <header className="h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              <Menu className="w-6 h-6" />
            </button>

            <Link to={baseRoute} className="flex md:hidden items-center gap-2">
              <div className="bg-white rounded-lg p-1 border border-slate-200 shadow-xs flex items-center">
                <img src="/i3_logo-removebg-preview.png" alt="i3 Global" className="h-7 w-auto object-contain" />
              </div>
            </Link>

            <div className="hidden sm:flex items-center gap-2.5 text-xs">
              <span className="px-2.5 py-1 bg-slate-100 rounded-lg text-slate-800 font-semibold tracking-wide">
                {role === 'admin'
                  ? 'Admin Portal'
                  : isAccountant
                    ? 'Finance & Accounts Portal'
                    : isProcessor
                      ? 'Processor Portal'
                      : isAgent
                        ? 'Agent Portal'
                        : 'Consultant Portal'}
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-600 font-medium">
                {role === 'admin'
                  ? 'Organization Headquarters'
                  : isProcessor
                    ? 'Admissions & Compliance'
                    : isAgent
                      ? 'Partner Network'
                      : staffUser?.office || 'My Dashboard'}
              </span>
            </div>
          </div>

          {/* Search bar matching reference */}
          <div className="hidden md:flex items-center relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search students, leads, applications..."
              className="pl-9 pr-14 py-2 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 w-64 lg:w-80 transition-all"
            />
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] bg-white border border-slate-200 rounded text-slate-400 font-mono font-medium shadow-2xs">
              Ctrl + K
            </span>
          </div>

          {/* Right Action Icons & User Info */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* VIP 3D Employee Pass Trigger Button */}
            <button
              type="button"
              onClick={() => setVipModalMode('lanyard')}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-indigo-950 text-white text-xs font-semibold shadow-2xs border border-indigo-500/20 transition-all hover:scale-105 cursor-pointer"
              title="Open Your Interactive 3D VIP Lanyard Pass"
            >
              <BadgeCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>3D Pass</span>
            </button>

            {/* Daily Briefing Pill matching reference */}
            <button
              type="button"
              onClick={() => setVipModalMode('briefing')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition-all shadow-2xs cursor-pointer"
              title="View Daily Mission Briefing"
            >
              <Sun className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span className="hidden sm:inline">Daily Briefing</span>
            </button>

            {/* Notification Bell with Badge Number */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadNotifs.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center shadow-xs ring-2 ring-white animate-pulse">
                    {unreadNotifs.length > 99 ? '99+' : unreadNotifs.length}
                  </span>
                )}
              </button>

              {/* Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-50">
                  <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                    <span className="font-semibold text-sm text-slate-900">Notifications</span>
                    <span className="text-xs text-indigo-600 font-medium">{unreadNotifs.length} unread</span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500">No notifications yet</div>
                    ) : (
                      notifications.map(notif => (
                        <div
                          key={notif.id}
                          onClick={() => markNotificationAsRead(notif.id)}
                          className={`p-3 hover:bg-slate-50 cursor-pointer transition-colors ${!notif.isRead ? 'bg-indigo-50/40' : ''
                            }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <div className="mt-0.5">
                              {notif.type === 'warning' ? (
                                <AlertTriangle className="w-4 h-4 text-amber-500" />
                              ) : notif.type === 'success' ? (
                                <Check className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <ShieldAlert className="w-4 h-4 text-indigo-600" />
                              )}
                            </div>
                            <div className="flex-1">
                              <div className="text-xs font-semibold text-slate-800">{notif.title}</div>
                              <div className="text-xs text-slate-600 mt-0.5 leading-relaxed">{notif.message}</div>
                              {notif.metadata && (notif.metadata.studentName || notif.metadata.applicationId || notif.metadata.referralNumber) && (
                                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                                  {notif.metadata.studentName && (
                                    <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold border border-indigo-100">
                                      Student: {notif.metadata.studentName}
                                    </span>
                                  )}
                                  {notif.metadata.applicationId && (
                                    <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-bold border border-amber-200">
                                      App: {notif.metadata.applicationId}
                                    </span>
                                  )}
                                  {notif.metadata.referralNumber && (
                                    <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-mono font-medium border border-blue-200">
                                      REF: {notif.metadata.referralNumber}
                                    </span>
                                  )}
                                </div>
                              )}
                              <div className="text-[10px] text-slate-400 mt-1">{notif.timestamp}</div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  {/* View All Notifications Link */}
                  <div className="p-2 border-t border-slate-100 bg-slate-50/70 text-center">
                    <Link
                      to={`${baseRoute}/notifications`}
                      onClick={() => setShowNotifications(false)}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors inline-flex items-center gap-1"
                    >
                      <span>View All System Notifications</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Pill matching reference image */}
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2 p-1 pl-1.5 pr-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <img
                  src={
                    currentUser?.avatar ||
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'
                  }
                  alt={currentUser?.name}
                  className="w-8 h-8 rounded-full object-cover ring-2 ring-slate-200"
                />
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-semibold text-slate-900 leading-tight">
                    {currentUser?.name || (role === 'admin' ? 'Global Admin i3' : 'User')}
                  </span>
                  <span className="text-[10px] text-slate-500 capitalize">
                    {isSuperAdmin
                      ? 'Super Admin (HQ)'
                      : role === 'admin'
                      ? 'Admin'
                      : isManager
                        ? 'Manager (View-Only)'
                        : isReceptionist
                          ? 'Front Desk / Receptionist'
                          : isAccountant
                          ? 'Accountant'
                          : isAgent
                            ? 'Education Agent'
                            : isProcessor
                              ? 'Processor'
                              : ((currentUser as any)?.designation || 'Consultant')}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-50">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs font-semibold text-slate-900">{currentUser?.name || 'Global Admin'}</p>
                    <p className="text-[11px] text-slate-500 truncate">{currentUser?.email || 'admin@i3consultant.com'}</p>
                  </div>
                  <Link
                    to={`${baseRoute}/profile`}
                    className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <User className="w-4 h-4" /> View Profile
                  </Link>
                  <Link
                    to={`${baseRoute}/settings`}
                    className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Settings className="w-4 h-4" /> Account Settings
                  </Link>
                  <div className="border-t border-slate-100 my-1"></div>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto">
          {isManager && !['/admin/messages', '/admin/profile', '/admin/settings', '/admin/notifications'].includes(location.pathname) && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-900 text-xs flex flex-wrap items-center justify-between gap-2 shadow-2xs">
              <div className="flex items-center gap-2 font-semibold">
                <ShieldAlert className="w-4 h-4 text-cyan-700 shrink-0" />
                <span>
                  <strong>Manager View-Only Mode:</strong> Aap tamam dashboards, records aur reports dekh sakte hain, lekin Admin data edit/delete nahi kar sakte. Messaging, Profile aur Settings active hain.
                </span>
              </div>
              <Link
                to="/admin/messages"
                className="px-3 py-1 rounded-lg bg-cyan-700 hover:bg-cyan-800 text-white font-bold text-[11px] transition-colors"
              >
                Open Team Messages
              </Link>
            </div>
          )}
          <Outlet />
        </main>
      </div>

      {/* Floating Real-time Lead Alert Toast */}
      <LeadNotificationToast lead={newLeadToast} onClose={() => setNewLeadToast(null)} />

      {/* VIP Surprise Daily Boarding Pass & 3D Employee Lanyard Pass Modal */}
      <VipPassSurpriseModal mode={vipModalMode} onClose={() => setVipModalMode(null)} />
    </div>
  );
};
