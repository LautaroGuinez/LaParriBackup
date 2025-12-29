
"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { User, UserRole } from '@/lib/types';
import { getAuthToken, removeAuthToken, decodeToken, setAuthToken } from '@/lib/token-utils';
import { addActivityLog } from '@/lib/activity-log-service';
import { getRoleFromId } from '@/lib/user-service';


interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

const buildUserFromTokenPayload = (payload: any): User | null => {
    if (!payload || !payload.userid || !payload.name) return null;
    
    return {
        id: String(payload.userid),
        firstName: payload.name,
        lastName: payload.lastName || '',
        username: payload.username || 'Usuario', // Ensure username exists
        role: getRoleFromId(payload.roleId),
        dni: payload.dni || '',
        email: payload.email || '',
    };
};


export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const verifyAuth = useCallback(async () => {
    setIsLoading(true);
    const token = getAuthToken();
    if (token) {
        const decodedPayload = decodeToken(token);
        if (decodedPayload) {
            const userFromToken = buildUserFromTokenPayload(decodedPayload);
            if (userFromToken) {
                setUser(userFromToken);
            } else {
                console.warn("[AuthProvider] Could not build user from token, logging out.");
                removeAuthToken();
                setUser(null);
            }
        } else {
            console.warn("[AuthProvider] Invalid or expired token found, logging out.");
            removeAuthToken();
            setUser(null);
        }
    } else {
        setUser(null);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    verifyAuth();
  }, [verifyAuth]);

  const login = (loggedInUser: User, token: string) => {
    setAuthToken(token);
    setUser(loggedInUser);
  };

  const logout = () => {
    const currentUser = user;
    if (currentUser) {
       addActivityLog({
            actorRole: currentUser.role,
            actorName: `${currentUser.firstName} ${currentUser.lastName}`,
            actionType: 'LOGOUT',
            entityType: 'Sistema',
            description: `El usuario ${currentUser.username} cerró sesión.`
        });
    }
    removeAuthToken();
    setUser(null);
    router.push('/login');
  };

  const value = { user, isLoading, login, logout };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
