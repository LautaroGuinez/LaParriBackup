
'use client';

import type { Sauce } from './types';
import { addActivityLog } from './activity-log-service';
import { getAuthToken } from './token-utils';

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";
const SAUCES_ENDPOINT = `${API_URL}/sauces`;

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


export const getSauces = async (): Promise<{ success: boolean; data?: Sauce[]; message?: string }> => {
  try {
    const response = await fetch(SAUCES_ENDPOINT, { cache: 'no-store', headers: getHeaders() });
    const responseText = await response.text();

    if (!response.ok) {
        const errorData = JSON.parse(responseText || '{ "message": "Failed to fetch sauces" }');
        throw new Error(errorData.message);
    }
    // The backend returns a direct array `[...]`
    const saucesArray = JSON.parse(responseText);
    if (!Array.isArray(saucesArray)) {
        throw new Error("Backend response for getSauces is not an array.");
    }
    
    // We wrap it in the format the frontend expects
    return { success: true, data: saucesArray };
  } catch (error: any) {
    console.error("[sauce-service] Error fetching sauces:", error);
    return { success: false, message: error.message, data: [] };
  }
};

export const getSauceById = async (id: string): Promise<Sauce | undefined> => {
    try {
        const response = await fetch(`${SAUCES_ENDPOINT}/${id}`, { cache: 'no-store', headers: getHeaders() });
        const responseText = await response.text();

        if (!response.ok) {
            if (response.status === 404) return undefined;
            const errorData = JSON.parse(responseText || '{ "message": "Failed to fetch sauce details" }');
            throw new Error(errorData.message);
        }
        const result = JSON.parse(responseText);
        // The getById endpoint returns { "sauce": {...} }, so we unpack it.
        const sauce = result.sauce; 
        return sauce;
    } catch (error: any) {
        console.error(`[sauce-service] Error fetching sauce by ID (${id}):`, error.message);
        return undefined;
    }
};

export const addSauce = async (sauceData: Omit<Sauce, 'id'>): Promise<Sauce | null> => {
  try {
    const response = await fetch(SAUCES_ENDPOINT, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(sauceData),
    });

    const responseText = await response.text();

    if (!response.ok) {
        const errorData = JSON.parse(responseText);
        throw new Error(errorData.message || "Failed to create sauce");
    }

    const newSauce = JSON.parse(responseText);
    addActivityLog({
        actorRole: 'Administrador',
        actionType: 'CREATE_SAUCE',
        entityType: 'Salsa',
        entityId: String(newSauce.id),
        description: `Se creó la salsa: "${newSauce.name}".`
    });
    return newSauce;
  } catch (error) {
    console.error("[sauce-service] Error creating sauce:", error);
    return null;
  }
};

export const updateSauce = async (id: string, sauceData: Omit<Sauce, 'id'>): Promise<Sauce | undefined> => {
  try {
    const response = await fetch(`${SAUCES_ENDPOINT}/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(sauceData),
    });

    const responseText = await response.text();

    if (!response.ok) {
        const errorData = JSON.parse(responseText || '{ "message": "Could not parse error JSON" }');
        throw new Error(errorData.message || "Failed to update sauce");
    }

    const updated = JSON.parse(responseText);
    
    addActivityLog({
        actorRole: 'Administrador',
        actionType: 'UPDATE_SAUCE',
        entityType: 'Salsa',
        entityId: String(updated.id),
        description: `Se actualizó la salsa: "${updated.name}".`
    });
    return updated;
  } catch (error) {
    console.error("[sauce-service] Error updating sauce:", error);
    return undefined;
  }
};

export const deleteSauce = async (id: number): Promise<boolean> => {
  try {
    const sauceToDelete = await getSauceById(String(id));
    const response = await fetch(`${SAUCES_ENDPOINT}/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });

    if (!response.ok) {
        const responseText = await response.text();
        throw new Error(`Failed to delete sauce: ${responseText}`);
    }

    if (sauceToDelete) {
        addActivityLog({
            actorRole: 'Administrador',
            actionType: 'DELETE_SAUCE',
            entityType: 'Salsa',
            entityId: String(id),
            description: `Se eliminó la salsa: "${sauceToDelete.name}".`
        });
    }

    return true;
  } catch (error) {
    console.error("[sauce-service] Error deleting sauce:", error);
    return false;
  }
};
