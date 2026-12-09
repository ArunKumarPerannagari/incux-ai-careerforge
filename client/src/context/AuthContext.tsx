import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: 'student' | 'admin';
  onboardingCompleted: boolean;
  aiConsentGranted: boolean;
}

export interface StudentProfileData {
  college?: string;
  degree?: string;
  specialization?: string;
  graduationYear?: number;
  technicalSkills?: string[];
  preferredLanguages?: string[];
  targetRole?: string;
  targetCompanies?: string[];
  preparationLevel?: 'beginner' | 'intermediate' | 'advanced';
  dailyGoalMinutes?: number;
  weeklyHoursAvailable?: number;
  streakDays?: number;
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: StudentProfileData | null;
  loading: boolean;
  refreshAuth: () => Promise<void>;
  setUserDirect: (user: AuthUser | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await apiRequest<{ authenticated: boolean; user: AuthUser | null; profile: StudentProfileData | null }>(
        '/auth/session'
      );
      setUser(data.user);
      setProfile(data.profile);
    } catch {
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setProfile(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        refreshAuth,
        setUserDirect: setUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
