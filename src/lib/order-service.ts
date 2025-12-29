
'use client';

import type { Order, OrderStatus, CreateOrderData, OrderFromApi, MenuOption } from './types';
import { addActivityLog } from './activity-log-service';
import { getAuthToken } from './token-utils';

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ? new URL(API_URL).origin : "http://localhost:3000";
const ORDERS_ENDPOINT = `${API_URL}/orders`;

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

const normalizeOrder = (orderFromApi: OrderFromApi, allMenuOptions: MenuOption[]): Order => {
  return {
    ...orderFromApi,
    id: String(orderFromApi.id),
    totalAmount: Number(orderFromApi.totalAmount),
    orderItems: (orderFromApi.orderitems || []).map(item => {
      const menuOptionDef = allMenuOptions.find(mo => mo.id === String(item.itemId));
      
      const defaultProductIds = menuOptionDef?.menuoption_products.map(mp => String(mp.productId)) || [];

      const configuredProductIds = (item.configuredProductIds && item.configuredProductIds.length > 0)
        ? item.configuredProductIds
        : defaultProductIds;

      return {
        id: String(item.id),
        itemId: item.itemId,
        itemName: item.itemName,
        itemType: 'menuOption',
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        totalPrice: Number(item.totalPrice),
        customizationNotes: item.customizationNotes || '',
        configuredProductIds,
        sauces: (item.orderitem_sauces || []).map(s => s.sauceId),
      };
    })
  };
};

export const getOrders = async (allMenuOptions: MenuOption[]): Promise<Order[]> => {
  try {
    const response = await fetch(ORDERS_ENDPOINT, { 
        cache: 'no-store', 
        headers: getHeaders()
    });
    
    if (!response.ok) {
        const responseText = await response.text();
        // Lanza el error para ser capturado por el bloque catch.
        throw new Error(`Failed to fetch orders: ${responseText}`);
    }
    
    const responseData = await response.json();
    let ordersFromApi: OrderFromApi[] = [];

    if (responseData && Array.isArray(responseData.data)) {
        ordersFromApi = responseData.data;
    } else if (Array.isArray(responseData)) { 
        ordersFromApi = responseData;
    } else {
        console.warn("[order-service] GET ALL: La respuesta no era un array, devolviendo vacío.");
        return [];
    }
    
    const normalizedOrders = ordersFromApi.map(order => normalizeOrder(order, allMenuOptions));
    return normalizedOrders;

  } catch (error) {
    // Si ocurre cualquier error, incluyendo el de la respuesta no-OK, lo registramos y devolvemos un array vacío.
    console.error("[order-service] Error fetching orders, returning empty array:", error);
    return [];
  }
};

export const getOrderById = async (id: string, allMenuOptions: MenuOption[]): Promise<Order | null> => {
  try {
    const response = await fetch(`${ORDERS_ENDPOINT}/${id}`, { 
        cache: 'no-store', 
        headers: getHeaders() 
    });
    const responseText = await response.text();

    if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`Failed to fetch order: ${responseText}`);
    }
    const responseData = JSON.parse(responseText);
    const orderFromApi: OrderFromApi | undefined = responseData.data;

    if (!orderFromApi) {
        console.error(`[order-service] Order with ID ${id} not found in response data.`);
        return null;
    }
    
    const normalizedOrder = normalizeOrder(orderFromApi, allMenuOptions);
    return normalizedOrder;
  } catch (error) {
    console.error(`[order-service] Error fetching order by ID (${id}):`, error);
    return null;
  }
};

export const addOrder = async (orderData: CreateOrderData, allMenuOptions: MenuOption[]): Promise<{success: true, data: Order} | {success: false, message: string}> => {
    try {
        const response = await fetch(ORDERS_ENDPOINT, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(orderData),
        });
        const responseText = await response.text();

        if (!response.ok) {
            const errorData = JSON.parse(responseText);
            // Devolvemos el mensaje de error específico del backend
            return { success: false, message: errorData.message || 'Error al crear el pedido desde el servidor.' };
        }
        const result = JSON.parse(responseText);
        const newOrderFromApi = result.data;
        const newOrder = normalizeOrder(newOrderFromApi, allMenuOptions);

        addActivityLog({
          actorRole: 'Cliente',
          actionType: 'CREATE_ORDER',
          entityType: 'Pedido',
          entityId: newOrder.id,
          description: `Cliente creó el pedido #${newOrder.orderNumber}.`,
          details: { ...newOrder }
        });
        return { success: true, data: newOrder };
    } catch (error) {
        console.error("[order-service] Error creating order:", error);
        return { success: false, message: 'No se pudo conectar con el servidor para crear el pedido.' };
    }
};

export const updateOrderStatus = async (orderId: string, newStatus: OrderStatus, allMenuOptions: MenuOption[]): Promise<boolean> => {
    try {
        const orderToUpdate = await getOrderById(orderId, allMenuOptions);
        if (!orderToUpdate) {
            throw new Error(`Order with ID ${orderId} not found before update.`);
        }

        const statusToSend = newStatus === 'en espera' ? 'en_espera' : newStatus;
        const payload = { status: statusToSend, orderItems: orderToUpdate.orderItems };

        console.log(`[Cancel Debug] Enviando al backend para orden ${orderId}:`, JSON.stringify(payload, null, 2));

        const response = await fetch(`${ORDERS_ENDPOINT}/${orderId}/status`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        
        const responseText = await response.text();

        console.log(`[Cancel Debug] Respuesta del backend (status: ${response.status}):`, responseText);

        if (!response.ok) {
            const errorBody = JSON.parse(responseText || '{ "message": "Failed to update order status" }');
            throw new Error(errorBody.message);
        }
        
        addActivityLog({
            actorRole: 'Sistema', // Or get user role from AuthContext
            actionType: 'UPDATE_ORDER_STATUS',
            entityType: 'Pedido',
            entityId: orderId,
            description: `Estado del pedido #${orderToUpdate.orderNumber} cambiado a '${newStatus}'.`,
            details: { oldStatus: orderToUpdate.status, newStatus, orderNumber: orderToUpdate.orderNumber }
        });

        return true;
    } catch (error) {
        console.error("[order-service] Error updating order status:", error);
        return false;
    }
};

export const updateOrderPaymentMethod = async (orderId: string, newMethod: 'Efectivo' | 'Transferencia'): Promise<boolean> => {
    try {
        const payload = { paymentMethod: newMethod };
        // Correct endpoint for general update
        const response = await fetch(`${ORDERS_ENDPOINT}/${orderId}`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });

        const errorBodyText = await response.text();

        if (!response.ok) {
            let errorMessage = `Error al actualizar el método de pago (status: ${response.status}).`;
            try {
                const errorData = JSON.parse(errorBodyText);
                errorMessage = errorData.message || errorMessage;
            } catch (jsonError) {
                console.error("Could not parse error response as JSON. Body:", errorBodyText);
            }
            throw new Error(errorMessage);
        }
        
        addActivityLog({
            actorRole: 'Sistema', 
            actionType: 'UPDATE_PAYMENT_METHOD',
            entityType: 'Pedido',
            entityId: orderId,
            description: `Método de pago del pedido ID #${orderId} cambiado a '${newMethod}'.`,
        });

        return true;
    } catch (error: any) {
        console.error('[order-service] Error updating payment method:', error.message);
        return false;
    }
};
