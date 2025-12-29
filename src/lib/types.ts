

export interface Product {
  id: string;
  name: string;
  isStockable?: boolean; 
  quantity?: number;
}
export interface ProductUpdateData {
  name: string;
  isStockable?: boolean;
  quantity?: number;
}

export interface Category {
  id: string;
  name: string;
  imageUrl?: string; 
}

export interface CategoryCreateData {
  name: string;
}
export interface CategoryUpdateData {
  name: string;
}

export interface MenuOptionProduct {
    productId: number;
    quantity: number | null; // Can be null from DB
    product?: Product;
}

export interface MenuOption { 
  id: string;
  name: string;
  price: number;
  imageUrl?:  string | File | null;
  dataAiHint?: string; 
  categoryId: string;
  menuoption_products: MenuOptionProduct[];
  isCustomizable: boolean;
  hasSauces: boolean;
}

export interface MenuOptionCreateData {
  name: string;
  price: number;
  isCustomizable: boolean;
  hasSauces: boolean;
  categoryId: string;
  products: { productId: number, quantity: number }[]; // Updated
  imageUrl?: File | null;
}

export interface MenuOptionUpdateData {
    name: string;
    price: number;
    isCustomizable: boolean;
    hasSauces: boolean;
    categoryId: string;
    products: { productId: number, quantity: number }[]; // Updated
}

export interface Article {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl?: string;
  dataAiHint?: string;
  categoryId: string;
  productIds: string[];
  isCustomizable: boolean;
}


export interface Sauce {
  id: number;
  name: string;
  description: string;
}

export type OrderStatus = 'en espera' | 'en_espera' | 'confirmado' | 'rechazado' | 'finalizado';

// Type that represents the structure the frontend uses internally
export interface OrderItem {
  id: string;
  itemId: number; // Corresponds to menuOptionId
  itemName: string;
  itemType: 'menuOption'; 
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  customizationNotes?: string;
  configuredProductIds?: string[];
  sauces: number[];
}

// Type that represents the structure the frontend uses internally
export interface Order {
  id: string;
  orderNumber: string;
  orderType?: 'delivery' | 'pickup'; // Kept for frontend logic
  orderItems: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  customerNotes?: string;
  paymentMethod?: string;
  deliveryMethod?: string;
}

// --- API Specific Types ---

// Represents the structure of a single item within an order from the API
interface OrderItemFromApi {
  id: number;
  orderId: number;
  itemId: number;
  itemName: string;
  itemType: string;
  quantity: number;
  unitPrice: string; // API sends as string
  totalPrice: string; // API sends as string
  customizationNotes: string | null;
  createdAt: string;
  updatedAt: string | null;
  orderitem_sauces: { sauceId: number }[];
  configuredProductIds?: string[];
}

// Represents the structure of a full order object directly from the API
export interface OrderFromApi {
  id: number;
  orderNumber: string;
  totalAmount: string; // API sends as string
  status: OrderStatus;
  customerNotes: string | null;
  paymentMethod: string | null;
  deliveryMethod: string | null;
  createdAt: string;
  updatedAt: string | null;
  orderitems: OrderItemFromApi[]; // API sends as 'orderitems'
}


export type UserRole = "Administrador" | "Cajero" | "Cocinero";

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  dni: string;
  email: string;
  role: UserRole;
  username: string;
  password?: string;
}

export interface CompanySettings {
  id: string;
  companyName: string;
  logoUrl: string;
  bannerUrl?: string;
  orderPhoneNumber: string;
  DeliveryChargeMorning?: number;
  DeliveryChargeNight?: number;
}

// --- New types for Caja ---
export type CajaItemOperationType = 'add' | 'subtract';

export interface ManualCajaEntry {
  id: string;
  dailyCashRecordId: string;
  entityId: string;
  entityType: 'cajaItem'; 
  entityName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number; 
  operationType: CajaItemOperationType; 
  addedAt: string;
}

export interface DailyCashRecord {
  id: string;
  date: string;
  confirmedOrdersTotal: number;
  manualcajaentries: ManualCajaEntry[];
  grandTotal: number;
  status: 'open' | 'closed';
  openedAt: string;
  closedAt?: string;
  notes?: string;
}

// Represents the combined data structure for a cash day from the new endpoint
export interface DailyCashData {
  record: DailyCashRecord;
  totalsByPaymentMethod: {
    cash: number;
    transfer: number;
    grandTotal: number;
  };
  totalManualEntriesEffect: number;
  manualEntriesCount: number;
  relevantOrders: Order[]; 
}


// --- Activity Log Types ---
export type ActorRole = UserRole | 'Sistema' | 'Cliente';

export interface ActivityLogEntry {
  id: string;
  timestamp: string;        
  actorRole: ActorRole;     
  actorName?: string;       
  actionType: string;       
  entityType?: string;      
  entityId?: string;        
  description: string;      
  details?: Record<string, any>; 
}

// --- Data types for API communication ---

export interface CreateOrderItemData {
    menuOptionId: number;
    itemName: string;
    quantity: number;
    price: number;
    unitPrice: number;
    totalPrice: number;
    customizationNotes?: string;
    sauces: number[];
}

export interface CreateOrderData {
    orderNumber?: string;
    totalAmount: number;
    status: OrderStatus; 
    customerNotes?: string;
    orderItems: CreateOrderItemData[];
    paymentMethod?: string;
    deliveryMethod?: string;
}
