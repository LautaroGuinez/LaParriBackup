
'use client';

import type { Category , CategoryCreateData , CategoryUpdateData } from './types';
import { addActivityLog } from './activity-log-service';
import { getAuthToken } from './token-utils';

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL_IMG 
const CATEGORIES_ENDPOINT = `${API_URL}/categories`;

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


export const getCategories = async (): Promise<Category[]> => {
  try {
    const response = await fetch(CATEGORIES_ENDPOINT, { 
        cache: 'no-store', 
        headers: getHeaders()
    });
    const responseText = await response.text();

    if (!response.ok) throw new Error(`Failed to fetch categories: ${responseText}`);
    
    const result = JSON.parse(responseText);
    const categoriesFromApi = Array.isArray(result) ? result : [];

    // Construct the full URL for the image and ensure ID is a string
    const categories = categoriesFromApi.map(category => ({
      ...category,
      id: String(category.id), // Ensure ID is a string for consistent comparison
      imageUrl: category.imageUrl ? `${API_BASE_URL}${category.imageUrl}` : undefined
    }));

    return categories;
  } catch (error) {
    console.error("[category-service] Error fetching categories:", error);
    return [];
  }
};

export const getCategoryById = (categories: Category[], id: string): Category | undefined => {
  // Now this comparison will work correctly (string === string)
  return categories.find(category => category.id === id);
};

export const addCategory = async (categoryData: CategoryCreateData, file: File | null): Promise<Category | null> => {
  try {
    const formData = new FormData();
    formData.append("name", categoryData.name);

    if (file) {
      formData.append("image", file);
    }

    const response = await fetch(CATEGORIES_ENDPOINT, {
      method: 'POST',
      body: formData,
      headers: getHeaders(true)
    });

    const responseText = await response.text();

    if (!response.ok) throw new Error(`Failed to create category: ${responseText}`);

    const newCategory = JSON.parse(responseText);
    addActivityLog({
        actorRole: 'Administrador',
        actionType: 'CREATE_CATEGORY',
        entityType: 'Categoría',
        entityId: String(newCategory.id),
        description: `Se creó la categoría: "${newCategory.name}".`
    });
    return {
      ...newCategory,
      id: String(newCategory.id) // Ensure returned ID is a string
    };
  } catch (error) {
    console.error("[category-service] Error creating category:", error);
    return null;
  }
};

export const updateCategory = async (
  categoryId: string,
  categoryData: CategoryUpdateData,
  file: File | null
): Promise<Category | undefined> => {
  try {
    const formData = new FormData();
    formData.append("name", categoryData.name);

    if (file) {
      formData.append("image", file);
    }

    const response = await fetch(`${CATEGORIES_ENDPOINT}/${categoryId}`, {
      method: 'PUT',
      body: formData,
      headers: getHeaders(true)
    });

    const responseText = await response.text();

    if (!response.ok) throw new Error(`Failed to update category: ${responseText}`);

    const updatedCategory = JSON.parse(responseText);
    addActivityLog({
        actorRole: 'Administrador',
        actionType: 'UPDATE_CATEGORY',
        entityType: 'Categoría',
        entityId: String(updatedCategory.id),
        description: `Se actualizó la categoría: "${updatedCategory.name}".`
    });
    return {
      ...updatedCategory,
      id: String(updatedCategory.id) // Ensure returned ID is a string
    };
  } catch (error) {
    console.error("[category-service] Error updating category:", error);
    return undefined;
  }
};

export const deleteCategory = async (id: string): Promise<boolean> => {
  try {
    const response = await fetch(`${CATEGORIES_ENDPOINT}/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });

    if (!response.ok) {
        const responseText = await response.text();
        throw new Error(`Failed to delete category: ${responseText}`);
    }

    addActivityLog({
        actorRole: 'Administrador',
        actionType: 'DELETE_CATEGORY',
        entityType: 'Categoría',
        entityId: id,
        description: `Se eliminó la categoría con ID: ${id}.`
    });

    return true;
  } catch (error) {
    console.error("[category-service] Error deleting category:", error);
    return false;
  }
};
