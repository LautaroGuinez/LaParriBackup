

'use client';

import type { MenuOption, MenuOptionCreateData, MenuOptionUpdateData } from './types';
import { addActivityLog } from './activity-log-service';
import { getAuthToken } from './token-utils';

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL_IMG 
const MENU_OPTIONS_ENDPOINT = `${API_URL}/menus`;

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

export const getMenuOptions = async (): Promise<{ success: boolean; data?: MenuOption[]; message?: string }> => {
  try {
    const response = await fetch(MENU_OPTIONS_ENDPOINT, { 
        cache: 'no-store', 
        headers: getHeaders()
    });
    const responseText = await response.text();

    if (!response.ok) {
      const errorData = JSON.parse(responseText || '{ "message": "Failed to fetch menu options" }');
      throw new Error(errorData.message);
    }
    
    const result = JSON.parse(responseText);
    const menuOptionsFromApi: any[] = Array.isArray(result) ? result : [];
    
    if (!Array.isArray(menuOptionsFromApi)) {
        console.error("Received data is not an array:", menuOptionsFromApi);
        throw new Error("Formato de respuesta inválido desde el backend.");
    }

    const data = menuOptionsFromApi.map(option => ({
      ...option,
      id: String(option.id),
      categoryId: String(option.categoryId),
      price: Number(option.price),
      isCustomizable: Boolean(option.isCustomizable),
      hasSauces: Boolean(option.hasSauces),
      menuoption_products: (option.menuoption_products || []).map((mp: any) => ({
        productId: mp.productId,
        quantity: mp.quantity,
        product: mp.products ? { ...mp.products, id: String(mp.products.id) } : undefined
      })),
      imageUrl: option.imageUrl ? `${API_BASE_URL}${option.imageUrl}` : undefined
    }));
    
    return { success: true, data };
  } catch (error: any) {
    console.error("[menu-option-service] Error fetching menu options:", error);
    return { success: false, message: error.message, data: [] };
  }
};


export const getMenuOptionById = (menuOptions: MenuOption[], id: string): MenuOption | undefined => {
  return menuOptions.find(option => option.id === id);
};

export const addMenuOption = async (menuOptionData: MenuOptionCreateData, file: File | null): Promise<MenuOption | null> => {
  try {
    const formData = new FormData();
    formData.append('name', menuOptionData.name);
    formData.append('price', String(menuOptionData.price)); 
    formData.append('isCustomizable', menuOptionData.isCustomizable ? '1' : '0');
    formData.append('hasSauces', (menuOptionData.hasSauces ?? false) ? '1' : '0');
    formData.append('categoryId', menuOptionData.categoryId.toString());
    
    if (menuOptionData.products && menuOptionData.products.length > 0) {
        menuOptionData.products.forEach((p, index) => {
            formData.append(`products[${index}][productId]`, String(p.productId));
            formData.append(`products[${index}][quantity]`, String(p.quantity));
        });
    }

    if (file) {
      formData.append('image', file);
    }

    const response = await fetch(MENU_OPTIONS_ENDPOINT, {
      method: 'POST',
      body: formData,
      headers: getHeaders(true)
    });
    
    const responseText = await response.text();
    
    if (!response.ok) {
        console.error("[menu-option-service] Error desde el backend:", responseText);
        const errorData = JSON.parse(responseText);
        throw new Error(errorData.message || "Failed to create menu option");
    }
    const result = JSON.parse(responseText);
    const newMenuOption = result.data;


    addActivityLog({
      actorRole: 'Administrador',
      actionType: 'CREATE_MENU_OPTION',
      entityType: 'Elemento de Menú',
      entityId: String(newMenuOption.id),
      description: `Se creó el elemento de menú: "${newMenuOption.name}".`
    });
    return {
      ...newMenuOption,
      id: String(newMenuOption.id)
    };
  } catch (error) {
    console.error("[menu-option-service] Error creating menu option:", error);
    return null;
  }
};

export const updateMenuOption = async (menuOptionId: string, menuOptionData: MenuOptionUpdateData, file: File | null): Promise<MenuOption | undefined> => {
    try {
        const formData = new FormData();
        formData.append('name', menuOptionData.name);
        formData.append('price', String(menuOptionData.price));
        formData.append('isCustomizable', menuOptionData.isCustomizable ? '1' : '0');
        formData.append('hasSauces', menuOptionData.hasSauces ? '1' : '0');
        formData.append('categoryId', menuOptionData.categoryId);
        
        if (menuOptionData.products && menuOptionData.products.length > 0) {
            menuOptionData.products.forEach((p, index) => {
                formData.append(`products[${index}][productId]`, String(p.productId));
                formData.append(`products[${index}][quantity]`, String(p.quantity));
            });
        }
        
        if (file) {
            formData.append('image', file);
        }
        
        const response = await fetch(`${MENU_OPTIONS_ENDPOINT}/${menuOptionId}`, {
            method: 'PUT',
            body: formData,
            headers: getHeaders(true)
        });
        
        const responseBody = await response.text();

        if (!response.ok) {
            const errorData = JSON.parse(responseBody);
            throw new Error(errorData.message || "Failed to update menu option");
        }

        const result = JSON.parse(responseBody);
        const updatedOption = result.data;
        addActivityLog({
            actorRole: 'Administrador',
            actionType: 'UPDATE_MENU_OPTION',
            entityType: 'Elemento de Menú',
            entityId: String(updatedOption.id),
            description: `Se actualizó el elemento de menú: "${updatedOption.name}".`
        });
        return {
          ...updatedOption,
          id: String(updatedOption.id)
        };

    } catch (error) {
        console.error("[menu-option-service] Error updating menu option:", error);
        return undefined;
    }
};


export const deleteMenuOption = async (id: string): Promise<boolean> => {
  try {
    const response = await fetch(`${MENU_OPTIONS_ENDPOINT}/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });

    if (!response.ok) {
        const responseText = await response.text();
        throw new Error(`Failed to delete menu option: ${responseText}`);
    }
    
    addActivityLog({
        actorRole: 'Administrador',
        actionType: 'DELETE_MENU_OPTION',
        entityType: 'Elemento de Menú',
        entityId: id,
        description: `Se eliminó el elemento de menú con ID: ${id}.`
    });

    return true;
  } catch (error) {
    console.error("[menu-option-service] Error deleting menu option:", error);
    return false;
  }
};
