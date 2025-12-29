
'use client';

import type { DailyCashRecord, DailyCashData } from './types';
import { addActivityLog } from './activity-log-service';
import { getAuthToken, decodeToken } from './token-utils';
import type { User } from './types';


const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";
const CASH_ENDPOINT = `${API_URL}/cash`;

const getHeaders = () => {
    const token = getAuthToken();
    const headers: HeadersInit = {
        'Content-Type': 'application/json',
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
};

const getActorFromToken = (): { actorRole: 'Administrador' | 'Cajero', actorName: string } => {
    const token = getAuthToken();
    if (token) {
        const decoded = decodeToken(token);
        if (decoded) {
            const user = {
                role: decoded.roleId === 1 ? 'Administrador' : 'Cajero',
                name: decoded.name || 'Usuario del sistema'
            };
            return { actorRole: user.role, actorName: user.name };
        }
    }
    return { actorRole: 'Cajero', actorName: 'Usuario desconocido' };
};


// Helper to normalize the record from API
const normalizeCashRecord = (record: any): DailyCashRecord => {
  if (!record) return record;
  return {
    ...record,
    id: String(record.id),
    confirmedOrdersTotal: Number(record.confirmedOrdersTotal) || 0,
    grandTotal: Number(record.grandTotal) || 0,
    manualcajaentries: (record.manualcajaentries || []).map((entry: any) => ({ // Use manualcajaentries from prisma
        ...entry,
        id: String(entry.id),
        totalPrice: Number(entry.totalPrice),
        unitPrice: Number(entry.unitPrice),
    })),
  };
};

export const openCashRecord = async (): Promise<{ success: boolean; data?: DailyCashRecord; message?: string; isConflict?: boolean }> => {
    try {
        const response = await fetch(`${CASH_ENDPOINT}/open`, {
            method: 'POST',
            headers: getHeaders(),
        });

        const responseData = await response.json();
        if (!response.ok) {
            // Check for conflict specifically
            if (response.status === 409) {
                return { success: false, message: responseData.message || 'Ya hay una caja abierta.', isConflict: true };
            }
            throw new Error(responseData.message || 'No se pudo abrir la caja.');
        }

        const { actorRole, actorName } = getActorFromToken();
        addActivityLog({
            actorRole,
            actorName,
            actionType: 'OPEN_CASH_RECORD',
            entityType: 'Caja',
            description: `Se abrió una nueva sesión de caja.`
        });

        return { success: true, data: normalizeCashRecord(responseData), isConflict: false };
    } catch (error: any) {
        console.error("[Caja Service] Error en openCashRecord:", error);
        return { success: false, message: error.message, isConflict: false };
    }
};

export const closeCurrentCashRecord = async (notes: string, total: number): Promise<{ success: boolean; data?: DailyCashRecord; message?: string }> => {
    try {
        const payload = { notes, total };
        console.log('Cerrando caja - Payload enviado:', payload); // Log para depuración

        const response = await fetch(`${CASH_ENDPOINT}/close`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });

        const responseData = await response.json();
        if (!response.ok) {
            throw new Error(responseData.message || 'No se pudo cerrar la caja.');
        }

        const closedRecord = normalizeCashRecord(responseData);
        const { actorRole, actorName } = getActorFromToken();
        addActivityLog({
            actorRole,
            actorName,
            actionType: 'CLOSE_CASH_RECORD',
            entityType: 'Caja',
            entityId: String(closedRecord.id),
            description: `Se cerró la caja con un total de $${closedRecord.grandTotal.toFixed(2)}.`,
        });

        return { success: true, data: closedRecord };
    } catch (error: any) {
        console.error("[Caja Service] Error en closeCurrentCashRecord:", error);
        return { success: false, message: error.message };
    }
};

export const addManualEntryToOpenCash = async (entryData: {
    entityId: number;
    quantity: number;
    unitPrice: number;
}): Promise<{ success: boolean; message?: string }> => {
    try {
        const response = await fetch(`${CASH_ENDPOINT}/manual-entry`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(entryData),
        });

        const responseData = await response.json();
        if (!response.ok) {
            throw new Error(responseData.message || 'No se pudo añadir la entrada manual.');
        }

        const { actorRole, actorName } = getActorFromToken();
        addActivityLog({
            actorRole,
            actorName,
            actionType: 'ADD_MANUAL_ENTRY',
            entityType: 'Caja',
            description: `Se añadió una entrada manual a la caja abierta.`,
            details: entryData,
        });

        return { success: true, message: responseData.message };
    } catch (error: any) {
        console.error("[Caja Service] Error en addManualEntryToOpenCash:", error);
        return { success: false, message: error.message };
    }
};

export const removeManualEntry = async (entryId: number): Promise<{ success: boolean; message?: string }> => {
    try {
        const response = await fetch(`${CASH_ENDPOINT}/manual-entry/remove`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ entryId }),
        });

        const responseData = await response.json();
        if (!response.ok) {
            throw new Error(responseData.message || 'No se pudo eliminar la entrada manual.');
        }

        const { actorRole, actorName } = getActorFromToken();
        addActivityLog({
            actorRole,
            actorName,
            actionType: 'REMOVE_MANUAL_ENTRY',
            entityType: 'Caja',
            description: `Se eliminó la entrada manual ID: ${entryId} de la caja abierta.`,
        });

        return { success: true, message: responseData.message };
    } catch (error: any) {
        console.error("[Caja Service] Error en removeManualEntry:", error);
        return { success: false, message: error.message };
    }
};


export const getCurrentlyOpenCash = async (): Promise<DailyCashData | null> => {
    try {
        const response = await fetch(`${CASH_ENDPOINT}/current`, {
            cache: 'no-store',
            headers: getHeaders(),
        });
        
        if (response.status === 204 || !response.ok) {
            return null;
        }

        const responseData = await response.json();

        if (!responseData || !responseData.record) {
             console.warn("[Caja Service] getCurrentlyOpenCash response did not contain a 'record' object. Returning null.");
             return null;
        }

        return {
            ...responseData,
            record: normalizeCashRecord(responseData.record),
        };
    } catch (error) {
        console.error("[daily-cash-record-service] Error en getCurrentlyOpenCash:", error);
        return null;
    }
};


export const reopenDailyRecord = async (recordDateId: string): Promise<DailyCashRecord | null> => {
    try {
        const response = await fetch(`${CASH_ENDPOINT}/reopen`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ dateId: recordDateId }),
        });
        
        const responseData = await response.json();
        if (!response.ok) {
            throw new Error(responseData.message || 'No se pudo reabrir la caja.');
        }
        
        const reopenedRecord = normalizeCashRecord(responseData.data);
        const { actorRole, actorName } = getActorFromToken();
        addActivityLog({
            actorRole,
            actorName,
            actionType: 'REOPEN_CASH_RECORD',
            entityType: 'Caja',
            entityId: String(reopenedRecord.id),
            description: `Se reabrió la caja para la fecha ${reopenedRecord.date}.`,
        });

        return reopenedRecord;
    } catch (error) {
        console.error("[daily-cash-record-service] Error en reopenDailyRecord:", error);
        return null;
    }
};

export const getRecordsForDateRange = async (startDateId: string, endDateId: string): Promise<{records: DailyCashData[], grandTotalForRange: number} | null> => {
    const url = `${CASH_ENDPOINT}/range?startDate=${startDateId}&endDate=${endDateId}`;
    try {
        const response = await fetch(url, { cache: 'no-store', headers: getHeaders() });
        const responseDataText = await response.text();

        if (!response.ok) {
           if (response.status === 404) return { records: [], grandTotalForRange: 0 };
           const errorResponseData = JSON.parse(responseDataText || '{}');
           throw new Error(`Failed to fetch balance for date range: ${errorResponseData.message || response.statusText}`);
        }

        const responseData = JSON.parse(responseDataText);
        
        const dataContainer = responseData.result || responseData;

        if (!dataContainer || !dataContainer.records) {
            console.warn("[Caja Service] La respuesta del balance no fue exitosa o no contenía la clave 'records'.");
            return { records: [], grandTotalForRange: 0 };
        }
        
        const { records, grandTotalForRange } = dataContainer;
        
        const normalizedRecords: DailyCashData[] = records.map((data: any) => ({
          ...data,
          record: normalizeCashRecord(data.record)
        }));
        
        const result = { records: normalizedRecords, grandTotalForRange };
        return result;

    } catch (error) {
        console.error("[daily-cash-record-service] Error fetching balance:", error);
        return null;
    }
};
