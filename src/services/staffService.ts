import { mockStudents, mockApplications } from './mockData';
import type { Student, Application } from '../types';

export const staffService = {
  getMyClients: async (staffId: string): Promise<Student[]> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(mockStudents.filter(s => s.assignedStaffId === staffId));
      }, 300);
    });
  },

  getMyApplications: async (staffId: string): Promise<Application[]> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(mockApplications.filter(a => a.staffId === staffId));
      }, 300);
    });
  },

  getDashboardStats: async (staffId: string) => {
    const clients = mockStudents.filter(s => s.assignedStaffId === staffId);
    const applications = mockApplications.filter(a => a.staffId === staffId);

    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          totalClients: clients.length,
          totalApplications: applications.length,
          inProgress: applications.filter(a => ['Draft', 'Documents Pending', 'Ready for Submission'].includes(a.status)).length,
          underReview: applications.filter(a => ['Submitted', 'Under Review'].includes(a.status)).length,
          approved: applications.filter(a => ['Conditional Offer', 'Unconditional Offer', 'Visa Approved', 'Completed'].includes(a.status)).length,
          rejected: applications.filter(a => ['Visa Rejected', 'Withdrawn'].includes(a.status)).length,
        });
      }, 300);
    });
  }
};
