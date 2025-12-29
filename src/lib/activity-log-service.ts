
'use client';

import { v4 as uuidv4 } from 'uuid';
import type { ActivityLogEntry, ActorRole } from './types';

const LOGS_STORAGE_KEY = 'laParrillaDeLeo_activityLogs';

const getLogsFromStorage = (): ActivityLogEntry[] => {
  if (typeof window === 'undefined') return [];
  const logsJson = localStorage.getItem(LOGS_STORAGE_KEY);
  return logsJson ? JSON.parse(logsJson) : [];
};

export const getActivityLogs = (): ActivityLogEntry[] => {
  const logs = getLogsFromStorage();
  return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
};

interface AddLogEntryData {
  actorRole: ActorRole;
  actorName?: string;
  actionType: string;
  entityType?: string;
  entityId?: string;
  description: string;
  details?: Record<string, any>;
}

export const addActivityLog = (logData: AddLogEntryData): ActivityLogEntry => {
  const logs = getLogsFromStorage();
  const newLog: ActivityLogEntry = {
    id: require('uuid').v4(),
    timestamp: new Date().toISOString(),
    ...logData,
  };
  logs.push(newLog);
  localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
  
  return newLog;
};

// Helper to get a generic actor name based on role if specific page context isn't available
export const getActorNameFromRole = (role: ActorRole): string | undefined => {
    if (role === 'Administrador') return 'Admin';
    if (role === 'Cajero') return 'Cajero';
    if (role === 'Cocinero') return 'Cocinero';
    return undefined;
}
