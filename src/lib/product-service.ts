
'use client';

import type { Product, ProductUpdateData } from './types';
import { addActivityLog } from './activity-log-service';
import { getAuthToken } from './token-utils';

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL_IMG ? new URL(API_URL).origin : "http://localhost:3000";
const PRODUCTS_ENDPOINT = `${API_URL}/products`;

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


export const getProducts = async (): Promise<{ success: boolean; data?: Product[]; message?: string }> => {
  try {
    const response = await fetch(PRODUCTS_ENDPOINT, { 
        cache: 'no-store', 
        headers: getHeaders()
    });
    const responseText = await response.text();
    
    if (!response.ok) {
      const errorData = JSON.parse(responseText || '{ "message": "Failed to fetch products" }');
      throw new Error(errorData.message);
    }
    const productsFromApi = JSON.parse(responseText);

    const data = (Array.isArray(productsFromApi) ? productsFromApi : []).map((product: any) => ({
        ...product,
        id: String(product.id), 
    }));
    
    return { success: true, data };
  } catch (error: any) {
    console.error("[product-service] Error fetching products:", error);
    return { success: false, message: error.message };
  }
};

export const getProductById = async (id: string): Promise<Product | undefined> => {
  try {
    const response = await fetch(`${PRODUCTS_ENDPOINT}/${id}`, { 
        cache: 'no-store', 
        headers: getHeaders()
    });
    const responseText = await response.text();
    
    if (!response.ok) {
        if (response.status === 404) return undefined;
        throw new Error(`Failed to fetch product: ${responseText}`);
    }
    const result = JSON.parse(responseText);
    const productFromApi = result.product;
    return productFromApi ? {
        ...productFromApi,
        id: String(productFromApi.id),
    } : undefined;
  } catch (error) {
    console.error(`[product-service] Error fetching product by ID (${id}):`, error);
    return undefined;
  }
};

export const addProduct = async (productData: Omit<Product, 'id'> & { imageUrl?: FileList | null }): Promise<Product | null> => {
    try {
        const formData = new FormData();
        formData.append('name', productData.name.trim());
        formData.append('isStockable', String(productData.isStockable ?? false));
        
        if (productData.isStockable && (productData.quantity !== undefined && productData.quantity !== null && productData.quantity !== '')) {
            formData.append('quantity', String(productData.quantity));
        }

        const response = await fetch(PRODUCTS_ENDPOINT, {
            method: 'POST',
            body: formData,
            headers: getHeaders(true) // Pass true for FormData
        });

        const responseText = await response.text();

        if (!response.ok) {
            const errorData = JSON.parse(responseText);
            throw new Error(errorData.message || 'Failed to create product');
        }
        const newProduct = JSON.parse(responseText);

        addActivityLog({
            actorRole: 'Administrador',
            actionType: 'CREATE_PRODUCT',
            entityType: 'Producto',
            entityId: newProduct.id,
            description: `Se creó el producto: "${newProduct.name}".`,
            details: { name: newProduct.name, isStockable: newProduct.isStockable, quantity: newProduct.quantity }
        });
        return newProduct;
    } catch (error) {
        console.error("[product-service] Error creating product:", error);
        return null;
    }
};

export const updateProduct = async (productId: string, productData: ProductUpdateData, file: File | null): Promise<Product | undefined> => {
    try {
        const formData = new FormData();
        formData.append('name', productData.name.trim());
        if (productData.isStockable !== undefined) {
            formData.append('isStockable', String(productData.isStockable));
        }
        
        if (productData.quantity !== undefined && productData.quantity !== null && productData.quantity !== '') {
            formData.append('quantity', String(productData.quantity));
        }
        
        const response = await fetch(`${PRODUCTS_ENDPOINT}/${productId}`, {
            method: 'PUT',
            body: formData,
            headers: getHeaders(true) // Pass true for FormData
        });
        
        const responseText = await response.text();
        
        const responseData = JSON.parse(responseText);

        if (!response.ok) {
             throw new Error(responseData.message || 'Failed to update product');
        }

        const updatedProduct = responseData;
        addActivityLog({
            actorRole: 'Administrador',
            actionType: 'UPDATE_PRODUCT',
            entityType: 'Producto',
            entityId: updatedProduct.id,
            description: `Producto "${updatedProduct.name}" actualizado.`,
            details: updatedProduct
        });

        return updatedProduct;
    } catch (error) {
        console.error("[product-service] Error updating product:", error);
        return undefined;
    }
};

export const deleteProduct = async (id: string): Promise<boolean> => {
    try {
        const productToDelete = await getProductById(id);
        const response = await fetch(`${PRODUCTS_ENDPOINT}/${id}`, {
            method: 'DELETE',
            headers: getHeaders()
        });
        if (!response.ok) {
            const responseText = await response.text();
            throw new Error(`Failed to delete product: ${responseText}`);
        }
        
        if (productToDelete) {
             addActivityLog({
                actorRole: 'Administrador',
                actionType: 'DELETE_PRODUCT',
                entityType: 'Producto',
                entityId: id,
                description: `Se eliminó el producto: "${productToDelete.name}".`
            });
        }
        return true;
    } catch (error) {
        console.error("[product-service] Error deleting product:", error);
        return false;
    }
};
