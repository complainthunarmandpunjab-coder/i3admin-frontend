import { create } from 'zustand';
import type {
  User,
  Staff,
  Student,
  Lead,
  University,
  Application,
  DocumentItem,
  MessageItem,
  Activity,
  AppNotification,
  ApplicationStatus,
  LeadStatus,
  DocumentStatus
} from '../types';
import { apiClient } from '../services/apiClient';

interface AppState {
  currentUser: User | null;
  role: 'admin' | 'staff' | 'processor' | 'agent' | 'accountant' | string | null;
  isLoadingData: boolean;

  staffList: Staff[];
  processors: any[];
  students: Student[];
  applications: Application[];
  leads: Lead[];
  universities: University[];
  documents: DocumentItem[];
  messages: MessageItem[];
  activities: Activity[];
  notifications: AppNotification[];
  sheetAssignments: any[];

  fetchInitialData: () => Promise<void>;

  // Auth actions
  login: (email: string, role: 'admin' | 'staff' | 'processor' | 'agent' | 'accountant' | string, userPayload?: User) => boolean;
  logout: () => void;
  setCurrentUser: (user: User | null) => void;

  // Staff Management (Admin)
  addStaff: (staffData: Omit<Staff, 'id' | 'referralNumber' | 'joiningDate'>) => Promise<Staff>;
  updateStaff: (id: string, staffData: Partial<Staff>) => Promise<void>;
  rateStaffAgent: (id: string, rating: number, feedback?: string) => Promise<void>;
  toggleStaffStatus: (id: string) => Promise<void>;

  // Consultant Agent Team Management
  createConsultantAgent: (agentData: any) => Promise<Staff>;
  fetchConsultantAgents: () => Promise<any[]>;

  // Student / Client Management
  addStudent: (studentData: Omit<Student, 'id' | 'registeredDate' | 'lastActivity'>) => Promise<Student>;
  updateStudent: (id: string, studentData: Partial<Student>) => Promise<void>;
  forwardStudentToProcessor: (id: string, processorId: string) => Promise<void>;
  getStaffClients: (referralNumber: string) => Student[];

  // Lead Management (Admin & Staff)
  addLead: (leadData: Omit<Lead, 'id' | 'createdDate' | 'lastFollowUp'>) => Promise<Lead>;
  updateLeadStatus: (id: string, status: LeadStatus, note?: string) => Promise<void>;
  updateLeadCustom: (id: string, data: any) => Promise<void>;
  addLeadNote: (id: string, note: string) => Promise<void>;
  assignLeadToStaff: (leadId: string, staffId: string) => Promise<void>;
  assignEntireSheet: (sheetName: string, staffId: string) => Promise<any>;
  fetchSheetAssignments: () => Promise<any[]>;
  convertLeadToStudent: (leadId: string) => Promise<Student | null>;

  // Application Management
  createApplication: (appData: any) => Promise<Application>;
  updateApplicationStatus: (appId: string, status: ApplicationStatus, actorName: string, remarks?: string) => Promise<void>;
  updateApplicationDetails: (appId: string, data: Partial<Application>) => Promise<void>;
  deleteApplication: (appId: string) => Promise<void>;
  addApplicationNote: (appId: string, content: string) => Promise<void>;
  getStaffApplications: (referralNumber: string) => Application[];

  // University Management (Admin)
  addUniversity: (uniData: Omit<University, 'id'>) => Promise<University>;
  updateUniversity: (id: string, uniData: Partial<University>) => Promise<void>;
  toggleUniversityStatus: (id: string) => Promise<void>;

  // Document Management
  uploadDocument: (doc: Omit<DocumentItem, 'id' | 'uploadedAt'>) => Promise<DocumentItem>;
  updateDocumentStatus: (docId: string, status: DocumentStatus) => Promise<void>;

  // Messages & Notifications
  sendMessage: (msg: Omit<MessageItem, 'id' | 'sentAt' | 'isRead'>) => Promise<void>;
  fetchMessages: () => Promise<void>;
  sendStudentNotification: (notifData: any) => Promise<void>;
  markNotificationAsRead: (notifId: string) => void;
  fetchNotifications: () => Promise<void>;

  // Profile & Password Management
  updateProfile: (data: { name?: string; phone?: string; avatar?: string; liveLocation?: string }) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;

  // Clear dummy data
  clearDummyData: () => void;
  deleteRecord: (model: string, id: string) => Promise<void>;
}

const mapStaff = (raw: any): Staff => {
  const role = raw.role ? (raw.role.toLowerCase() as any) : '';
  const refUpper = raw.referralNumber?.toUpperCase() || '';
  const isProcessor = role ? role === 'processor' : refUpper.startsWith('I3PRO');
  const isAgent = role ? role === 'agent' : refUpper.startsWith('I3AGT');
  const isAccountant = role ? role === 'accountant' : refUpper.startsWith('I3ACC');
  const isManager = role ? role === 'manager' : refUpper.startsWith('I3MGR');
  const isReceptionist = role ? role === 'receptionist' : refUpper.startsWith('I3REC');
  const isAdmin = role ? role === 'admin' : refUpper.startsWith('I3ADM');
  const resolvedRole = (role || (isProcessor ? 'processor' : isAgent ? 'agent' : isAccountant ? 'accountant' : isManager ? 'manager' : isReceptionist ? 'receptionist' : isAdmin ? 'admin' : 'staff')) as any;

  const defaultDesignation = isProcessor
    ? 'Application Processor'
    : isAgent
      ? 'Education Agent'
      : isAccountant
        ? 'Accountant'
        : isManager
          ? 'Operations Manager'
          : isReceptionist
            ? 'Front Desk / Receptionist'
            : isAdmin
              ? 'Enterprise Administrator'
              : 'Education Consultant';

  const designation = (raw.designation && (raw.designation !== 'Education Consultant' || (!isProcessor && !isAgent && !isAccountant && !isManager && !isReceptionist && !isAdmin)))
    ? raw.designation
    : defaultDesignation;

  return {
    id: raw._id || raw.id,
    name: raw.fullName || raw.name || '',
    email: raw.email || '',
    phone: raw.phone || '+92 300 0000000',
    office: raw.office || 'Lahore HQ',
    city: raw.city || 'Lahore',
    liveLocation: raw.liveLocation || '',
    designation,
    referralNumber: raw.referralNumber || '',
    status: raw.status || 'active',
    joiningDate: raw.joiningDate || (raw.createdAt ? new Date(raw.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]),
    role: resolvedRole,
    accessibleTabs: raw.accessibleTabs || raw.userId?.accessibleTabs || [],
    avatar: raw.avatar || raw.profileImage || raw.userId?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
    consultantId: raw.consultantId?._id || raw.consultantId || '',
    consultantName: raw.consultantName || '',
    rating: raw.rating !== undefined ? raw.rating : 5,
    ratingFeedback: raw.ratingFeedback || '',
    userId: raw.userId?._id || raw.userId || ''
  };
};

const mapStudent = (raw: any): Student => ({
  id: raw._id || raw.id,
  name: raw.fullName || raw.name || '',
  email: raw.email || '',
  phone: raw.phone || '',
  country: raw.country || 'UK',
  preferredUniversity: raw.preferredUniversity || '',
  visaType: raw.visaType || 'Student Visa',
  applicationId: typeof raw.applicationId === 'object' ? raw.applicationId?._id : (raw.applicationId || undefined),
  applicationStatus: raw.applicationStatus || 'Draft',
  referralNumber: raw.referralNumber || '',
  assignedStaffId: raw.assignedStaffId?._id || raw.assignedStaffId || '',
  staffName: raw.assignedStaffId?.fullName || '',
  registeredDate: raw.createdAt ? new Date(raw.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
  lastActivity: raw.updatedAt ? new Date(raw.updatedAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
  passport: raw.passport,
  academic: raw.academic || (raw.academicBackground ? {
    highestQualification: raw.academicBackground.highestQualification || '',
    institution: raw.academicBackground.institution || '',
    gpaOrPercentage: raw.academicBackground.gpaOrPercentage || '',
    passingYear: raw.academicBackground.passingYear || '',
    englishTestName: raw.academicBackground.englishTestName,
    englishScore: raw.academicBackground.englishScore
  } : undefined),
  visaInfo: raw.visaInfo,
  intakePlanning: raw.intakePlanning || '',
  platform: raw.platform || '',
  campaignName: raw.campaignName || '',
  metaLeadId: raw.metaLeadId || '',
  inboxUrl: raw.inboxUrl || '',
  notes: raw.notes || [],
  forwardedToProcessor: raw.forwardedToProcessor || false,
  cnic: raw.cnic || '',
  passportNumber: raw.passportNumber || raw.passport?.passportNumber || '',
  approvalStatus: raw.approvalStatus || 'APPROVED',
  consentStatus: raw.consentStatus || 'NOT_PREPARED',
  consentAgreement: raw.consentAgreement || undefined,
  consentProof: raw.consentProof || undefined,
  totalFee: raw.totalFee,
  paidFee: raw.paidFee,
  paymentStatus: raw.paymentStatus,
  paymentMethod: raw.paymentMethod,
  feeDueDate: raw.feeDueDate || '',
  nextInstallmentAmount: raw.nextInstallmentAmount || 0,
  paymentHistory: raw.paymentHistory || []
});

const normalizeLeadStatus = (rawStatus: any): LeadStatus => {
  if (!rawStatus) return 'New';
  const s = String(rawStatus).toUpperCase().replace(/[\s-]+/g, '_');
  switch (s) {
    case 'NEW': return 'New';
    case 'CONTACTED': return 'Contacted';
    case 'FOLLOW_UP': return 'Follow-up';
    case 'INTERESTED': return 'Interested';
    case 'QUALIFIED': return 'Qualified';
    case 'APPLICATION_STARTED': return 'Application Started';
    case 'CONVERTED': return 'Converted';
    case 'LOST': return 'Lost';
    default: return 'New';
  }
};

const mapLead = (raw: any): Lead => {
  // Helper to filter out accidental MongoDB ObjectIds saved as note content
  const cleanNotes = Array.isArray(raw.notes)
    ? raw.notes.filter((n: any) => {
      const text = String(n?.content || '').trim();
      return text.length > 0 && !/^[a-f\d]{24}$/i.test(text);
    })
    : [];

  return {
    id: raw._id || raw.id,
    name: raw.fullName || raw.name || '',
    email: raw.email || '',
    phone: raw.phone || '',
    country: raw.country || 'France',
    interestedUniversity: raw.interestedUniversity || 'France University',
    interestedProgram: raw.interestedProgram || 'General Degree',
    source: (raw.source || 'Website') as any,
    assignedStaffId: raw.assignedStaffId?._id || raw.assignedStaffId || '',
    status: normalizeLeadStatus(raw.status),
    createdDate: raw.createdAt ? new Date(raw.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    lastFollowUp: raw.lastFollowUp || new Date().toISOString().split('T')[0],
    qualification: raw.qualification || '',
    cgpaOrPercentage: raw.cgpaOrPercentage || '',
    intakePlanning: raw.intakePlanning || '',
    platform: raw.platform || '',
    campaignName: raw.campaignName || '',
    formName: raw.formName || '',
    sheetName: raw.sheetName || '',
    metaLeadId: raw.metaLeadId || '',
    inboxUrl: raw.inboxUrl || '',
    notes: cleanNotes,
    priority: raw.priority || 'WARM',
    nextFollowUpDate: raw.nextFollowUpDate || '',
    checklist: raw.checklist || {}
  };
};

const mapUniversity = (raw: any): University => ({
  id: raw._id || raw.id,
  name: raw.name || '',
  country: raw.country || 'UK',
  city: raw.city || 'London',
  campus: raw.campus || 'Main Campus',
  website: raw.website || 'https://',
  logo: raw.logo || 'https://images.unsplash.com/photo-1592280771190-3e2e4d571952?auto=format&fit=crop&q=80&w=300',
  ranking: raw.ranking || 100,
  description: raw.description || '',
  programs: raw.programs || [],
  intake: raw.intake || 'September / January',
  applicationFee: raw.applicationFee || '£50',
  tuitionFee: raw.tuitionFee || '£15,000 / Year',
  requirements: raw.requirements || [],
  processingTime: raw.processingTime || '3-4 Weeks',
  status: raw.status || 'active'
});

const mapApplication = (raw: any): Application => ({
  id: raw.applicationId || raw.applicationNumber || raw.id || raw._id,
  studentId: raw.studentId?._id || raw.studentId || '',
  studentName: raw.studentId?.fullName || raw.studentName || 'Student Client',
  staffId: raw.staffId?._id || raw.staffId || '',
  staffName: raw.staffId?.fullName || raw.staffName || 'Staff Consultant',
  referralNumber: raw.referralNumber || '',
  universityId: raw.universityId?._id || raw.universityId || '',
  universityName: raw.universityId?.name || raw.universityName || 'University',
  programName: raw.programName || 'Degree Program',
  country: raw.country || 'UK',
  intake: raw.intake || 'September 2026',
  visaType: raw.visaType || 'Student Visa',
  submittedDate: raw.submittedDate,
  status: (raw.status || 'Draft') as any,
  createdAt: raw.createdAt ? new Date(raw.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
  updatedAt: raw.updatedAt ? new Date(raw.updatedAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
  notes: raw.notes || []
});

const mapDocument = (raw: any): DocumentItem => ({
  id: raw._id || raw.id,
  applicationId: raw.applicationId?._id || raw.applicationId || '',
  studentId: raw.studentId?._id || raw.studentId || '',
  studentName: raw.studentId?.fullName || raw.studentName || 'Student Client',
  category: raw.category || 'Other',
  name: raw.name || raw.fileName || 'Document',
  size: raw.size || raw.fileSize || '1.2 MB',
  status: raw.status || 'Uploaded',
  uploadedAt: raw.createdAt ? new Date(raw.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
  fileUrl: raw.fileUrl || ''
});

const mapActivity = (raw: any): Activity => ({
  id: raw._id || raw.id,
  entityType: raw.entityType || 'Application',
  entityId: raw.entityId || '',
  actorId: raw.actorId?._id || raw.actorId || '',
  actorName: raw.actorName || 'System',
  action: raw.action || '',
  details: raw.description || raw.details || '',
  timestamp: raw.createdAt ? new Date(raw.createdAt).toLocaleString('en-US') : new Date().toLocaleString('en-US')
});

const mapMessage = (raw: any): MessageItem => ({
  id: raw._id || raw.id,
  conversationId: raw.conversationId || '',
  senderId: raw.senderId?._id || raw.senderId || '',
  senderName: raw.senderName || raw.senderId?.name || 'Sender',
  senderRole: (raw.senderRole || raw.senderId?.role || 'staff').toLowerCase() as any,
  receiverId: raw.receiverId?._id || raw.receiverId || '',
  receiverName: raw.receiverName || raw.receiverId?.name || 'Recipient',
  receiverRole: (raw.receiverRole || raw.receiverId?.role || '').toLowerCase() as any,
  subject: raw.subject || 'Message',
  content: raw.content || '',
  sentAt: raw.sentAt || (raw.createdAt ? new Date(raw.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })),
  isRead: Boolean(raw.isRead)
});

const mapNotification = (raw: any): AppNotification => ({
  id: raw._id || raw.id,
  title: raw.title || 'Notification',
  message: raw.message || '',
  timestamp: raw.createdAt ? new Date(raw.createdAt).toLocaleString('en-US') : new Date().toLocaleString('en-US'),
  isRead: Boolean(raw.isRead),
  type: raw.type || 'info',
  metadata: raw.metadata || null,
  link: raw.link || ''
});

const getInitialUser = (): User | null => {
  try {
    const raw = localStorage.getItem('i3_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const getInitialRole = (): 'admin' | 'staff' | 'processor' | 'agent' | null => {
  try {
    const r = localStorage.getItem('i3_role');
    if (r === 'admin' || r === 'staff' || r === 'processor' || r === 'agent') return r;
    return null;
  } catch {
    return null;
  }
};

export const useAppStore = create<AppState>((set, get) => ({
  currentUser: getInitialUser(),
  role: getInitialRole(),
  isLoadingData: false,

  staffList: [],
  processors: [],
  students: [],
  applications: [],
  leads: [],
  universities: [],
  documents: [],
  messages: [],
  activities: [],
  notifications: [],
  sheetAssignments: [],

  fetchInitialData: async () => {
    if (get().isLoadingData) return;
    try {
      set({ isLoadingData: true });
      const [teamRes, procRes, studentsRes, leadsRes, appsRes, unisRes, docsRes, auditRes, sheetAssignRes, notifsRes, msgsRes] = await Promise.all([
        apiClient.get<any[]>('/team').catch(() => null),
        apiClient.get<any[]>('/team/list/processors').catch(() => null),
        apiClient.get<any>('/students?limit=1000').catch(() => null),
        apiClient.get<any>('/leads?limit=1000').catch(() => null),
        apiClient.get<any>('/applications?limit=1000').catch(() => null),
        apiClient.get<any[]>('/universities?limit=500').catch(() => null),
        apiClient.get<any>('/documents').catch(() => null),
        apiClient.get<any>('/audit/logs').catch(() => null),
        apiClient.get<any>('/leads/sheet-assignments').catch(() => null),
        apiClient.get<any>('/notifications').catch(() => null),
        apiClient.get<any>('/messages').catch(() => null)
      ]);

      const staffList = Array.isArray(teamRes) ? teamRes.map(mapStaff) : [];
      const processors = Array.isArray(procRes) ? procRes : [];

      const rawStudents = Array.isArray(studentsRes) ? studentsRes : (studentsRes?.students || studentsRes?.data || []);
      const students = Array.isArray(rawStudents) ? rawStudents.map(mapStudent) : [];

      const rawLeads = Array.isArray(leadsRes) ? leadsRes : (leadsRes?.leads || leadsRes?.data || []);
      const leads = Array.isArray(rawLeads) ? rawLeads.map(mapLead) : [];

      const rawApps = Array.isArray(appsRes) ? appsRes : (appsRes?.applications || appsRes?.data || []);
      const applications = Array.isArray(rawApps) ? rawApps.map(mapApplication) : [];

      const universities = Array.isArray(unisRes) ? unisRes.map(mapUniversity) : [];

      const rawDocs = docsRes?.documents || (Array.isArray(docsRes) ? docsRes : []);
      const documents = rawDocs.map(mapDocument);

      const rawActivities = auditRes?.logs || (Array.isArray(auditRes) ? auditRes : []);
      const activities = rawActivities.map(mapActivity);

      const rawAssignments = Array.isArray(sheetAssignRes)
        ? sheetAssignRes
        : (sheetAssignRes?.data || sheetAssignRes?.assignments || []);

      const rawNotifs = notifsRes?.notifications || (Array.isArray(notifsRes) ? notifsRes : []);
      const notifications = rawNotifs.map(mapNotification);

      const rawMsgs = Array.isArray(msgsRes) ? msgsRes : (msgsRes?.data || []);
      const messages = rawMsgs.map(mapMessage);

      let resolvedCurrentUser = get().currentUser;
      if (resolvedCurrentUser) {
        const matched = staffList.find(s =>
          (s.email && s.email.toLowerCase() === resolvedCurrentUser?.email?.toLowerCase()) ||
          s.id === resolvedCurrentUser?.id ||
          (s as any).userId === resolvedCurrentUser?.id
        );
        if (matched) {
          resolvedCurrentUser = {
            ...resolvedCurrentUser,
            referralNumber: matched.referralNumber || (resolvedCurrentUser as any).referralNumber || '',
            office: matched.office || (resolvedCurrentUser as any).office || '',
            phone: matched.phone || resolvedCurrentUser.phone || '',
            avatar: matched.avatar || resolvedCurrentUser.avatar || '',
            role: resolvedCurrentUser.role === 'super_admin' ? 'super_admin' : ((matched.role as any) || resolvedCurrentUser.role),
            accessibleTabs: matched.accessibleTabs || []
          };
          localStorage.setItem('i3_user', JSON.stringify(resolvedCurrentUser));
        }
      }

      set(state => ({
        currentUser: resolvedCurrentUser || state.currentUser,
        staffList,
        processors,
        students,
        leads,
        applications,
        universities,
        documents,
        activities,
        notifications: notifications.length > 0 ? notifications : (state.notifications || []),
        messages: messages.length > 0 ? messages : (state.messages || []),
        sheetAssignments: rawAssignments,
        isLoadingData: false
      }));
    } catch (err) {
      console.error('Failed to fetch MongoDB data:', err);
      set({ isLoadingData: false });
    }
  },

  login: (email: string, role: 'admin' | 'staff' | 'processor' | 'agent' | 'accountant' | string, userPayload?: User) => {
    if (userPayload) {
      localStorage.setItem('i3_user', JSON.stringify(userPayload));
      localStorage.setItem('i3_role', role);
      set({ currentUser: userPayload, role });
      get().fetchInitialData();
      return true;
    }
    const staffMember = get().staffList.find(s => s.email.toLowerCase() === email.toLowerCase());
    if (staffMember) {
      const detectedRole = (staffMember.role as any) || role;
      localStorage.setItem('i3_user', JSON.stringify(staffMember));
      localStorage.setItem('i3_role', detectedRole);
      set({ currentUser: staffMember, role: detectedRole });
      get().fetchInitialData();
      return true;
    }
    return false;
  },

  logout: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('i3_user');
    localStorage.removeItem('i3_role');
    set({ currentUser: null, role: null });
  },

  setCurrentUser: (user) => {
    if (user) {
      localStorage.setItem('i3_user', JSON.stringify(user));
      if (user.role) localStorage.setItem('i3_role', user.role);
    } else {
      localStorage.removeItem('i3_user');
      localStorage.removeItem('i3_role');
    }
    set({ currentUser: user, role: user?.role || null });
  },

  // Staff Management
  addStaff: async (staffData) => {
    const isProcessor = staffData.role?.toLowerCase() === 'processor';
    const isAgent = staffData.role?.toLowerCase() === 'agent';
    const isAccountant = staffData.role?.toLowerCase() === 'accountant';
    const isAdmin = staffData.role?.toLowerCase() === 'admin';

    const defaultDesignation = isProcessor
      ? 'Application Processor'
      : isAgent
        ? 'Education Agent'
        : isAccountant
          ? 'Accountant / Finance'
          : isAdmin
            ? 'Enterprise Administrator'
            : 'Education Consultant';

    const finalDesignation = (staffData.designation && staffData.designation.trim() !== '')
      ? staffData.designation
      : defaultDesignation;

    const backendRole = (staffData.role || 'STAFF').toUpperCase();

    const response = await apiClient.post<any>('/team', {
      fullName: staffData.name,
      email: staffData.email,
      phone: staffData.phone,
      office: staffData.office || 'Lahore HQ',
      city: staffData.city || 'Lahore',
      liveLocation: staffData.liveLocation || '',
      designation: finalDesignation,
      role: backendRole,
      accessibleTabs: staffData.accessibleTabs || [],
      avatar: staffData.avatar,
      consultantId: (staffData as any).consultantId,
      consultantName: (staffData as any).consultantName
    });
    const newStaff = mapStaff(response);
    set(state => ({ staffList: [newStaff, ...state.staffList] }));
    return newStaff;
  },

  rateStaffAgent: async (id, rating, feedback = '') => {
    const response = await apiClient.patch<any>(`/team/${id}/rate`, {
      rating,
      ratingFeedback: feedback
    });
    if (response) {
      const updated = mapStaff(response);
      set(state => {
        const isSelf = state.currentUser && (
          state.currentUser.id === id ||
          (updated.email && state.currentUser.email?.toLowerCase() === updated.email.toLowerCase())
        );
        let nextCurrentUser = state.currentUser;
        if (isSelf && state.currentUser) {
          nextCurrentUser = {
            ...state.currentUser,
            name: updated.name || state.currentUser.name,
            phone: updated.phone || state.currentUser.phone,
            avatar: updated.avatar || state.currentUser.avatar,
            role: state.currentUser.role === 'super_admin' ? 'super_admin' : (updated.role as any),
            accessibleTabs: updated.accessibleTabs || []
          } as any;
          localStorage.setItem('i3_user', JSON.stringify(nextCurrentUser));
        }
        return {
          staffList: state.staffList.map(s => (s.id === id ? updated : s)),
          currentUser: nextCurrentUser
        };
      });
    }
  },

  createConsultantAgent: async (agentData) => {
    const response = await apiClient.post<any>('/staff/agents', {
      fullName: agentData.name,
      email: agentData.email,
      phone: agentData.phone,
      office: agentData.office || 'Lahore HQ',
      city: agentData.city || 'Lahore',
      liveLocation: agentData.liveLocation || '',
      password: agentData.password || 'password123',
      designation: agentData.designation || 'Education Agent'
    });
    const newAgent = mapStaff(response);
    set(state => ({ staffList: [newAgent, ...state.staffList] }));
    return newAgent;
  },

  fetchConsultantAgents: async () => {
    const response = await apiClient.get<any[]>('/staff/agents');
    return Array.isArray(response) ? response : [];
  },

  updateStaff: async (id, staffData) => {
    const response = await apiClient.patch<any>(`/team/${id}`, {
      fullName: staffData.name,
      phone: staffData.phone,
      office: staffData.office,
      city: staffData.city,
      liveLocation: staffData.liveLocation,
      designation: staffData.designation,
      profileImage: staffData.avatar,
      avatar: staffData.avatar,
      accessibleTabs: staffData.accessibleTabs,
      role: staffData.role ? (staffData.role.toUpperCase() as any) : undefined,
      status: staffData.status
    });
    if (response) {
      const updated = mapStaff(response);
      set(state => {
        const isSelf = state.currentUser && (
          state.currentUser.id === id ||
          (updated.email && state.currentUser.email?.toLowerCase() === updated.email.toLowerCase())
        );
        let nextCurrentUser = state.currentUser;
        if (isSelf && state.currentUser) {
          nextCurrentUser = {
            ...state.currentUser,
            name: updated.name || state.currentUser.name,
            phone: updated.phone || state.currentUser.phone,
            avatar: updated.avatar || state.currentUser.avatar,
            role: state.currentUser.role === 'super_admin' ? 'super_admin' : (updated.role as any),
            accessibleTabs: updated.accessibleTabs || []
          } as any;
          localStorage.setItem('i3_user', JSON.stringify(nextCurrentUser));
        }
        return {
          staffList: state.staffList.map(s => (s.id === id ? updated : s)),
          currentUser: nextCurrentUser
        };
      });
    }
  },

  toggleStaffStatus: async (id) => {
    const response = await apiClient.patch<any>(`/team/${id}/toggle-status`, {});
    if (response) {
      const updated = mapStaff(response);
      set(state => {
        const isSelf = state.currentUser && (
          state.currentUser.id === id ||
          (updated.email && state.currentUser.email?.toLowerCase() === updated.email.toLowerCase())
        );
        let nextCurrentUser = state.currentUser;
        if (isSelf && state.currentUser) {
          nextCurrentUser = {
            ...state.currentUser,
            name: updated.name || state.currentUser.name,
            phone: updated.phone || state.currentUser.phone,
            avatar: updated.avatar || state.currentUser.avatar,
            role: state.currentUser.role === 'super_admin' ? 'super_admin' : (updated.role as any),
            accessibleTabs: updated.accessibleTabs || []
          } as any;
          localStorage.setItem('i3_user', JSON.stringify(nextCurrentUser));
        }
        return {
          staffList: state.staffList.map(s => (s.id === id ? updated : s)),
          currentUser: nextCurrentUser
        };
      });
    }
  },

  // Student Management
  addStudent: async (studentData) => {
    const response = await apiClient.post<any>('/students', {
      fullName: studentData.name,
      email: studentData.email,
      phone: studentData.phone,
      country: studentData.country,
      preferredUniversity: studentData.preferredUniversity,
      visaType: studentData.visaType || 'Student Visa',
      referralNumber: studentData.referralNumber,
      forwardedToProcessor: studentData.forwardedToProcessor
    });
    const newStudent = mapStudent(response);
    set(state => ({ students: [newStudent, ...state.students] }));
    return newStudent;
  },

  updateStudent: async (id, studentData) => {
    const response = await apiClient.patch<any>(`/students/${id}`, {
      fullName: studentData.name,
      email: studentData.email,
      phone: studentData.phone,
      country: studentData.country,
      preferredUniversity: studentData.preferredUniversity,
      visaType: studentData.visaType,
      assignedStaffId: studentData.assignedStaffId,
      referralNumber: studentData.referralNumber,
      totalFee: (studentData as any).totalFee,
      paidFee: (studentData as any).paidFee,
      paymentStatus: (studentData as any).paymentStatus,
      paymentMethod: (studentData as any).paymentMethod,
      feeDueDate: (studentData as any).feeDueDate,
      nextInstallmentAmount: (studentData as any).nextInstallmentAmount,
      paymentHistory: (studentData as any).paymentHistory
    });
    if (response) {
      const updated = mapStudent(response);
      set(state => ({
        students: state.students.map(s => (s.id === id ? updated : s))
      }));
    }
  },

  forwardStudentToProcessor: async (id, processorId) => {
    const response = await apiClient.patch<any>(`/students/${id}/forward`, { processorId });
    if (response) {
      const updated = mapStudent(response);
      set(state => ({
        students: state.students.map(s => (s.id === id ? updated : s))
      }));
    }
  },

  getStaffClients: (referralNumber) => {
    return get().students.filter(s => s.referralNumber === referralNumber);
  },

  // Lead Management
  addLead: async (leadData) => {
    const response = await apiClient.post<any>('/leads', {
      fullName: leadData.name,
      email: leadData.email,
      phone: leadData.phone,
      country: leadData.country,
      interestedUniversity: leadData.interestedUniversity,
      interestedProgram: leadData.interestedProgram || 'General Degree',
      source: leadData.source?.toUpperCase().replace(/\s+/g, '_') || 'WEBSITE'
    });
    const newLead = mapLead(response);
    set(state => ({ leads: [newLead, ...state.leads] }));
    return newLead;
  },

  updateLeadCustom: async (id: string, data: any) => {
    set(state => ({
      leads: state.leads.map(l => (l.id === id ? { ...l, ...data } : l))
    }));
    try {
      await apiClient.patch(`/leads/${id}`, data);
    } catch (e) {
      console.error(e);
    }
  },
  updateLeadStatus: async (id, status, note) => {
    // 1. Optimistic update in UI
    const normalized = normalizeLeadStatus(status);
    const currentUser = get().currentUser;
    const authorName = currentUser?.name || 'Consultant';

    set(state => ({
      leads: state.leads.map(l => {
        if (l.id !== id) return l;
        const currentNotes = l.notes || [];
        const newNotes = note
          ? [
            ...currentNotes,
            {
              id: `note-${Date.now()}`,
              authorName,
              content: `[Status: ${l.status} ➔ ${normalized}] ${note}`,
              createdAt: new Date().toISOString()
            }
          ]
          : currentNotes;
        return { ...l, status: normalized, notes: newNotes };
      })
    }));

    // 2. Format for backend uppercase enum
    const backendStatus = status.toUpperCase().replace(/[\s-]+/g, '_');
    try {
      const response = await apiClient.patch<any>(`/leads/${id}`, {
        status: backendStatus,
        note: note || undefined
      });
      if (response) {
        const updated = mapLead(response);
        set(state => ({
          leads: state.leads.map(l => {
            if (l.id !== id) return l;
            // Always preserve whichever list has more notes so notes are never overwritten or lost
            const serverNotes = Array.isArray(updated.notes) ? updated.notes : [];
            const localNotes = Array.isArray(l.notes) ? l.notes : [];
            const mergedNotes = serverNotes.length >= localNotes.length ? serverNotes : localNotes;
            return {
              ...updated,
              priority: l.priority || updated.priority,
              nextFollowUpDate: l.nextFollowUpDate || updated.nextFollowUpDate,
              checklist: l.checklist || updated.checklist,
              notes: mergedNotes
            };
          })
        }));
      }
    } catch (err) {
      console.error('Failed to update lead status:', err);
      throw err;
    }
  },

  addLeadNote: async (id, note) => {
    if (!note || !note.trim()) return;
    const currentUser = get().currentUser;
    const authorName = currentUser?.name || 'Consultant';

    const newNoteObj = {
      id: `note-${Date.now()}`,
      authorName,
      content: note.trim(),
      createdAt: new Date().toISOString()
    };

    // Optimistic update
    set(state => ({
      leads: state.leads.map(l => {
        if (l.id !== id) return l;
        const currentNotes = l.notes || [];
        return { ...l, notes: [...currentNotes, newNoteObj] };
      })
    }));

    try {
      const response = await apiClient.patch<any>(`/leads/${id}`, {
        note: note.trim()
      });
      if (response) {
        const updated = mapLead(response);
        set(state => ({
          leads: state.leads.map(l => {
            if (l.id !== id) return l;
            const serverNotes = Array.isArray(updated.notes) ? updated.notes : [];
            const localNotes = Array.isArray(l.notes) ? l.notes : [];
            const mergedNotes = serverNotes.length >= localNotes.length ? serverNotes : localNotes;
            return {
              ...updated,
              priority: l.priority || updated.priority,
              nextFollowUpDate: l.nextFollowUpDate || updated.nextFollowUpDate,
              checklist: l.checklist || updated.checklist,
              notes: mergedNotes
            };
          })
        }));
      }
    } catch (err) {
      console.error('Failed to add note to lead:', err);
      throw err;
    }
  },

  assignLeadToStaff: async (leadId, staffId) => {
    const response = await apiClient.patch<any>(`/leads/${leadId}/assign`, { staffId });
    if (response) {
      const updated = mapLead(response);
      set(state => ({
        leads: state.leads.map(l => (l.id === leadId ? updated : l))
      }));
    }
  },

  assignEntireSheet: async (sheetName: string, staffId: string) => {
    const response = await apiClient.post<any>('/leads/assign-sheet', { sheetName, staffId });
    // Refresh leads and sheet assignments to sync all newly assigned records
    const [leadsRes, assignRes] = await Promise.all([
      apiClient.get<any>('/leads?limit=1000').catch(() => null),
      apiClient.get<any>('/leads/sheet-assignments').catch(() => null)
    ]);
    const rawLeads = Array.isArray(leadsRes) ? leadsRes : (leadsRes?.leads || leadsRes?.data || []);
    const leads = Array.isArray(rawLeads) ? rawLeads.map(mapLead) : [];
    const rawAssignments = Array.isArray(assignRes) ? assignRes : (assignRes?.data || assignRes?.assignments || []);
    set({
      leads: leads.length > 0 ? leads : get().leads,
      sheetAssignments: rawAssignments
    });
    return response;
  },

  fetchSheetAssignments: async () => {
    const assignRes = await apiClient.get<any>('/leads/sheet-assignments');
    const rawAssignments = Array.isArray(assignRes) ? assignRes : (assignRes?.data || assignRes?.assignments || []);
    set({ sheetAssignments: rawAssignments });
    return rawAssignments;
  },

  convertLeadToStudent: async (leadId) => {
    const response = await apiClient.post<any>(`/leads/${leadId}/convert`, {});
    if (response) {
      const newStudent = mapStudent(response);
      set(state => ({
        students: [newStudent, ...state.students.filter(s => s.id !== newStudent.id && s.email !== newStudent.email)],
        leads: state.leads.map(l => (l.id === leadId ? { ...l, status: 'Converted' } : l))
      }));
      return newStudent;
    }
    return null;
  },

  // Application Management
  createApplication: async (appData) => {
    const response = await apiClient.post<any>('/applications', {
      studentId: appData.studentId,
      universityId: appData.universityId,
      universityName: appData.universityName,
      programName: appData.programName,
      country: appData.country,
      intake: appData.intake || 'September 2026',
      visaType: appData.visaType || 'Student Visa'
    });
    const newApp = mapApplication(response);
    set(state => ({
      applications: [newApp, ...state.applications],
      students: state.students.map(s =>
        s.id === appData.studentId ? { ...s, applicationId: newApp.id, applicationStatus: newApp.status } : s
      )
    }));
    return newApp;
  },

  updateApplicationStatus: async (appId, status, actorName, remarks) => {
    const formattedStatus = status.toUpperCase().replace(/\s+/g, '_');
    const response = await apiClient.patch<any>(`/applications/${appId}/status`, {
      status: formattedStatus,
      remarks: remarks || `Status updated by ${actorName}`
    });
    if (response) {
      const updated = mapApplication(response);
      set(state => {
        const nextApplications = state.applications.map(a => {
          const match = a.id === appId || (a as any)._id === appId || (a as any).applicationId === appId || a.id === updated.id;
          if (match) {
            return {
              ...a,
              ...updated,
              studentName: updated.studentName && updated.studentName !== 'Student Client' ? updated.studentName : a.studentName,
              universityName: updated.universityName && updated.universityName !== 'University' ? updated.universityName : a.universityName,
              status: status
            };
          }
          return a;
        });

        const nextStudents = state.students.map(s => {
          const match = s.applicationId === appId || s.id === updated.studentId || (s as any)._id === updated.studentId;
          return match ? { ...s, applicationStatus: status } : s;
        });

        return {
          applications: nextApplications,
          students: nextStudents
        };
      });
    }
  },

  updateApplicationDetails: async (appId, data) => {
    const response = await apiClient.patch<any>(`/applications/${appId}`, data);
    if (response) {
      const updated = mapApplication(response);
      set(state => ({
        applications: state.applications.map(a => {
          const match = a.id === appId || (a as any)._id === appId || (a as any).applicationId === appId || a.id === updated.id;
          return match ? { ...a, ...updated } : a;
        })
      }));
    }
  },

  deleteApplication: async (appId) => {
    await apiClient.delete(`/applications/${appId}`);
    set(state => ({
      applications: state.applications.filter(a =>
        a.id !== appId && (a as any)._id !== appId && (a as any).applicationId !== appId
      )
    }));
  },

  addApplicationNote: async (appId, content) => {
    if (!content || !content.trim()) return;
    const response = await apiClient.post<any>(`/applications/${appId}/notes`, { content: content.trim() });
    if (response) {
      const updated = mapApplication(response);
      set(state => ({
        applications: state.applications.map(a => {
          const match = a.id === appId || (a as any)._id === appId || (a as any).applicationId === appId || a.id === updated.id;
          return match ? { ...a, ...updated } : a;
        })
      }));
    }
    // Refresh notifications immediately so the alert appears in the notification bell
    try {
      const notifsRes = await apiClient.get<any>('/notifications');
      const raw = notifsRes?.notifications || (Array.isArray(notifsRes) ? notifsRes : []);
      const notifs = raw.map(mapNotification);
      set({ notifications: notifs });
    } catch {
      // ignore
    }
  },

  getStaffApplications: (referralNumber) => {
    return get().applications.filter(a => a.referralNumber === referralNumber);
  },

  // University Management
  addUniversity: async (uniData) => {
    const response = await apiClient.post<any>('/universities', {
      name: uniData.name,
      country: uniData.country,
      city: uniData.city,
      campus: uniData.campus || 'Main Campus',
      website: uniData.website || 'https://',
      logo: uniData.logo,
      ranking: uniData.ranking || 100,
      description: uniData.description,
      intake: uniData.intake || 'September / January',
      applicationFee: uniData.applicationFee || '£50',
      tuitionFee: uniData.tuitionFee || '£15,000 / Year'
    });
    const newUni = mapUniversity(response);
    set(state => ({ universities: [newUni, ...state.universities] }));
    return newUni;
  },

  updateUniversity: async (id, uniData) => {
    const response = await apiClient.patch<any>(`/universities/${id}`, uniData);
    if (response) {
      const updated = mapUniversity(response);
      set(state => ({
        universities: state.universities.map(u => (u.id === id ? updated : u))
      }));
    }
  },

  toggleUniversityStatus: async (id) => {
    const response = await apiClient.patch<any>(`/universities/${id}/toggle-status`, {});
    if (response) {
      const updated = mapUniversity(response);
      set(state => ({
        universities: state.universities.map(u => (u.id === id ? updated : u))
      }));
    }
  },

  // Document Management
  uploadDocument: async (doc) => {
    const today = new Date().toISOString().split('T')[0];
    const newDoc: DocumentItem = {
      ...doc,
      id: `doc-${Date.now()}`,
      uploadedAt: today
    };
    set(state => ({ documents: [newDoc, ...state.documents] }));
    return newDoc;
  },

  updateDocumentStatus: async (docId, status) => {
    const response = await apiClient.patch<any>(`/documents/${docId}/status`, { status });
    if (response) {
      const updated = mapDocument(response);
      set(state => ({
        documents: state.documents.map(d => (d.id === docId ? updated : d))
      }));
    }
  },

  // Messages & Notifications
  sendMessage: async (msg) => {
    try {
      const response = await apiClient.post<any>('/messages', {
        receiverId: msg.receiverId,
        recipientId: msg.receiverId,
        content: msg.content,
        subject: msg.subject || 'Message'
      });
      const sentAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const newMsg: MessageItem = {
        ...msg,
        id: response?._id || `msg-${Date.now()}`,
        sentAt,
        isRead: false
      };
      set(state => ({ messages: [...state.messages, newMsg] }));
      // Immediately refresh messages list from server
      get().fetchMessages();
    } catch (err: any) {
      console.error('Failed to send message:', err);
      throw err;
    }
  },

  fetchMessages: async () => {
    try {
      const msgsRes = await apiClient.get<any>('/messages');
      const rawMsgs = Array.isArray(msgsRes) ? msgsRes : (msgsRes?.data || []);
      const messages = rawMsgs.map(mapMessage);
      set({ messages });
    } catch {
      // ignore
    }
  },

  sendStudentNotification: async (notifData: any) => {
    await apiClient.post<any>('/admin/student-notifications', notifData);
  },

  markNotificationAsRead: async (notifId) => {
    set(state => ({
      notifications: state.notifications.map(n => (n.id === notifId ? { ...n, isRead: true } : n))
    }));
    try {
      await apiClient.patch(`/notifications/${notifId}/read`, {});
    } catch {
      // ignore
    }
  },

  fetchNotifications: async () => {
    try {
      const notifsRes = await apiClient.get<any>('/notifications');
      const raw = notifsRes?.notifications || (Array.isArray(notifsRes) ? notifsRes : []);
      const notifs = raw.map(mapNotification);
      set({ notifications: notifs });
    } catch {
      // ignore
    }
  },

  clearDummyData: () => {
    set({
      students: [],
      applications: [],
      leads: [],
      documents: [],
      messages: [],
      activities: [],
      notifications: []
    });
  },

  updateProfile: async (data) => {
    let res: any;
    try {
      res = await apiClient.post('/auth/profile', data);
    } catch {
      res = await apiClient.patch('/auth/profile', data);
    }
    const updatedUser = res?.user || res?.data?.user || res;
    if (updatedUser) {
      set((state: any) => {
        const nextUser = {
          ...state.currentUser,
          ...data,
          ...(updatedUser.name ? { name: updatedUser.name } : {}),
          ...(updatedUser.fullName ? { name: updatedUser.fullName } : {}),
          ...(updatedUser.phone ? { phone: updatedUser.phone } : {}),
          ...(updatedUser.avatar ? { avatar: updatedUser.avatar } : {}),
          ...(updatedUser.liveLocation !== undefined ? { liveLocation: updatedUser.liveLocation } : {})
        };
        const nextStaff = state.staffList.map((s: any) => {
          const matchId = s.id === nextUser.id;
          const matchEmail = s.email && nextUser.email && s.email.toLowerCase() === nextUser.email.toLowerCase();
          const matchRef = s.referralNumber && nextUser.referralNumber && s.referralNumber === nextUser.referralNumber;
          if (matchId || matchEmail || matchRef) {
            return {
              ...s,
              name: nextUser.name || s.name,
              avatar: nextUser.avatar || s.avatar,
              profileImage: nextUser.avatar || s.profileImage,
              phone: nextUser.phone || s.phone,
              liveLocation: nextUser.liveLocation !== undefined ? nextUser.liveLocation : s.liveLocation
            };
          }
          return s;
        });
        try {
          localStorage.setItem('i3_user', JSON.stringify(nextUser));
        } catch {
          /* ignore */
        }
        return {
          currentUser: nextUser,
          staffList: nextStaff
        };
      });
    }
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    await apiClient.post('/auth/change-password', { currentPassword, newPassword });
  },

  deleteRecord: async (model: string, id: string) => {
    try {
      if (model === 'university') {
        await apiClient.delete(`/universities/${id}`);
      } else if (model === 'application') {
        await apiClient.delete(`/applications/${id}`);
      } else {
        await apiClient.delete(`/admin/delete/${model}/${id}`);
      }
      set((state: any) => {
        const nextState = { ...state };
        if (model === 'staff') nextState.staffList = state.staffList.filter((s: any) => s.id !== id);
        if (model === 'student') nextState.students = state.students.filter((s: any) => s.id !== id);
        if (model === 'lead') nextState.leads = state.leads.filter((s: any) => s.id !== id);
        if (model === 'application') nextState.applications = state.applications.filter((a: any) => a.id !== id && a._id !== id && a.applicationId !== id);
        if (model === 'university') nextState.universities = state.universities.filter((s: any) => s.id !== id);
        if (model === 'activity') nextState.activities = state.activities.filter((act: any) => act.id !== id);
        return nextState;
      });
    } catch (err: any) {
      console.error(`Failed to delete ${model}:`, err);
      throw err;
    }
  }
}));
