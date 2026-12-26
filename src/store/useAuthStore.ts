import { create } from 'zustand';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (user: User) => void;
  logout: () => void;
}

// Mock initial state for development. In production, this would be null.
export const useAuthStore = create<AuthState>((set) => ({
  user: {
    id: 'staff-1',
    name: 'Muhammad Ijaz',
    email: 'ijaz@i3globaleducation.com',
    role: 'staff',
    avatar: 'MI',
    // In a real app, these extra fields would be loaded in a useStaffStore or similar after login
  },
  isAuthenticated: true,
  login: (user) => set({ user, isAuthenticated: true }),
  logout: () => set({ user: null, isAuthenticated: false }),
}));
