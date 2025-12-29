
'use client';

import type { CompanySettings } from './types';
import { addActivityLog } from './activity-log-service';
import { getAuthToken } from './token-utils';

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";
// Estandarizado: Usar la misma lógica de URL base que los otros servicios.
const API_BASE_URL_IMG = process.env.NEXT_PUBLIC_API_URL ? new URL(API_URL).origin : "http://localhost:3000";
const COMPANY_ENDPOINT = `${API_URL}/company`;

const getHeaders = (isFormData: boolean = false) => {
    const token = getAuthToken();
    const headers: HeadersInit = {};
    if (!isFormData) {
        headers['Content-Type'] = 'application/json';
    }
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
};

const defaultSettings: CompanySettings = {
  id: "1",
  companyName: "La Parri de Leo (Default)",
  logoUrl: "https://placehold.co/160x80.png?text=Logo",
  bannerUrl: "https://placehold.co/1200x300.png?text=Banner",
  orderPhoneNumber: "1122334455",
  DeliveryChargeMorning: 0,
  DeliveryChargeNight: 0,
};

export const getCompanySettings = async (): Promise<CompanySettings | null> => {
  try {
    const response = await fetch(`${COMPANY_ENDPOINT}/1`, {
        cache: 'no-store',
        headers: getHeaders(),
    });

    const responseText = await response.text();

    if (!response.ok) {
        if (response.status === 404) {
             console.warn("[settings-service] No company settings found (404), returning default.");
             return defaultSettings;
        }
        console.error(`[settings-service] Error fetching settings (${response.status}), returning default.`, responseText);
        return defaultSettings; // Return default on other errors to avoid breaking the UI
    }

    const data = JSON.parse(responseText);
    const companyData = data.company || {};
    
    // Helper function to safely construct image URLs
    const getImageUrl = (path: string | undefined | null): string | undefined => {
        // Only construct a URL if the path is a valid, non-empty string that looks like a relative path.
        if (path && typeof path === 'string' && path.trim().startsWith('/')) {
            return `${API_BASE_URL_IMG}${path.trim()}`;
        }
        // Return undefined if the path is invalid, so the component can use its own fallback.
        return undefined;
    };

    const normalizedData: CompanySettings = {
        ...defaultSettings,
        ...companyData,
        id: String(companyData.id || "1"),
        logoUrl: getImageUrl(companyData.logoUrl) || defaultSettings.logoUrl,
        bannerUrl: getImageUrl(companyData.bannerUrl) || defaultSettings.bannerUrl,
        DeliveryChargeMorning: companyData.DeliveryChargeMorning ? parseFloat(companyData.DeliveryChargeMorning) : undefined,
        DeliveryChargeNight: companyData.DeliveryChargeNight ? parseFloat(companyData.DeliveryChargeNight) : undefined,
    };

    return normalizedData;
  } catch (error) {
    console.error("[settings-service] CRITICAL error fetching settings, returning default.", error);
    return defaultSettings; // Return default on critical errors
  }
};

export const updateCompanySettings = async (
    settings: Partial<Omit<CompanySettings, 'id'>>,
    logoFile: File | null,
    bannerFile: File | null
): Promise<CompanySettings | undefined> => {
    try {
        const formData = new FormData();
        if (settings.companyName) formData.append('companyName', settings.companyName);
        if (settings.orderPhoneNumber) formData.append('orderPhoneNumber', settings.orderPhoneNumber);
        if (logoFile) formData.append('logo', logoFile);
        if (bannerFile) formData.append('banner', bannerFile);
        if (settings.DeliveryChargeMorning !== undefined) formData.append('DeliveryChargeMorning', String(settings.DeliveryChargeMorning));
        if (settings.DeliveryChargeNight !== undefined) formData.append('DeliveryChargeNight', String(settings.DeliveryChargeNight));


        const response = await fetch(`${COMPANY_ENDPOINT}/1`, {
            method: 'PUT',
            body: formData,
            headers: getHeaders(true) // Important: let browser set Content-Type for FormData
        });

        const responseData = await response.json();


        if (!response.ok) {
            throw new Error(responseData.message || "Failed to update settings");
        }

        addActivityLog({
            actorRole: 'Administrador',
            actionType: 'UPDATE_SETTINGS',
            entityType: 'Configuración',
            description: `Se actualizó la configuración de la empresa.`
        });
        
        return responseData.company;

    } catch (error) {
        console.error("[settings-service] Error updating company settings:", error);
        return undefined;
    }
};
