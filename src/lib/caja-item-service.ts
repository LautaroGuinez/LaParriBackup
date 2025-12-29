
'use client';

import type { CajaItem } from './types';
import { addActivityLog } from './activity-log-service';
import { getAuthToken } from './token-utils';

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";
const CAJA_ITEMS_ENDPOINT = `${API_URL}/caja-items`;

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


export const getCajaItems = async (): Promise<{ success: boolean; data: CajaItem[]; message?: string }> => {
  try {
    const response = await fetch(CAJA_ITEMS_ENDPOINT, { 
        cache: 'no-store', 
        headers: getHeaders()
    });
    const responseText = await response.text();

    if (!response.ok) {
        const errorData = JSON.parse(responseText || '{ "message": "Failed to fetch caja items" }');
        throw new Error(errorData.message);
    }
    const result = JSON.parse(responseText);
    
    const data = Array.isArray(result.data) ? result.data : (Array.isArray(result) ? result : []);
    
    return { success: true, data };
  } catch (error: any) {
    console.error("[caja-item-service] Error fetching caja items:", error);
    return { success: false, message: error.message, data: [] };
  }
};


export const getCajaItemById = async (id: string): Promise<CajaItem | undefined> => {
  try {
    const url = `${CAJA_ITEMS_ENDPOINT}/${id}`;
    
    const response = await fetch(url, { cache: 'no-store', headers: getHeaders() });
    const responseText = await response.text();
    
     if (!response.ok) {
        if (response.status === 404) return undefined;
        throw new Error(`Fallo al obtener el ítem de caja: ${responseText}`);
    }

    const responseData = JSON.parse(responseText);
    const item = responseData.data ? responseData.data : responseData;

    return item;
    
  } catch (error) {
    console.error(`[caja-item-service] Error al obtener ítem de caja por ID (${id}):`, error);
    return undefined;
  }
};

export const addCajaItem = async (itemData: Omit<CajaItem, 'id'>): Promise<CajaItem | null> => {
    try {
        const response = await fetch(CAJA_ITEMS_ENDPOINT, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(itemData),
        });

        const responseText = await response.text();

        if (!response.ok) {
             const errorData = JSON.parse(responseText || '{ "message": "Failed to create caja item" }');
             throw new Error(errorData.message);
        }
        
        const newItem = JSON.parse(responseText);

        addActivityLog({
            actorRole: 'Administrador',
            actionType: 'CREATE_CAJA_ITEM',
            entityType: 'Ítem de Caja',
            entityId: newItem.id,
            description: `Se creó el ítem de caja: "${newItem.name}".`
        });
        return newItem;
    } catch (error) {
        console.error("[caja-item-service] Error creando ítem de caja:", error);
        return null;
    }
};

export const updateCajaItem = async (updatedItem: CajaItem): Promise<CajaItem | undefined> => {
    try {
        const response = await fetch(`${CAJA_ITEMS_ENDPOINT}/${updatedItem.id}`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(updatedItem),
        });
        
        const responseText = await response.text();

        if (!response.ok) {
             const errorData = JSON.parse(responseText || '{ "message": "Failed to update caja item" }');
             throw new Error(errorData.message);
        }
        const result = JSON.parse(responseText);
        
        addActivityLog({
            actorRole: 'Administrador',
            actionType: 'UPDATE_CAJA_ITEM',
            entityType: 'Ítem de Caja',
            entityId: result.id,
            description: `Se actualizó el ítem de caja: "${result.name}".`
        });
        return result;
    } catch (error) {
        console.error("[caja-item-service] Error updating caja item:", error);
        return undefined;
    }
};

export const deleteCajaItem = async (id: string): Promise<boolean> => {
    try {
        const itemToDelete = await getCajaItemById(id);
        const response = await fetch(`${CAJA_ITEMS_ENDPOINT}/${id}`, {
            method: 'DELETE',
            headers: getHeaders(),
        });
        if (!response.ok) {
            const responseText = await response.text();
            throw new Error(`Failed to delete caja item: ${responseText}`);
        }
        
        if (itemToDelete) {
             addActivityLog({
                actorRole: 'Administrador',
                actionType: 'DELETE_CAJA_ITEM',
                entityType: 'Ítem de Caja',
                entityId: id,
                description: `Se eliminó el ítem de caja: "${itemToDelete.name}".`
            });
        }
        return true;
    } catch (error) {
        console.error("[caja-item-service] Error deleting caja item:", error);
        return false;
    }
};
