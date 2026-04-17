export type VehicleStatus = 'available' | 'sold' | 'reserved';
export type PaymentMethod = 'pix' | 'dinheiro' | 'cartão';
export type PartCategory = 'Motor' | 'Lataria' | 'Elétrica' | 'Interior' | 'Outros';

export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  year: number;
  color: string;
  plate?: string;
  internalCode: string; // Mandatory
  createdAt: number;
  createdBy: string;
}

export interface Part {
  id: string;
  vehicleId: string;
  name?: string;
  internalCode: string; // Mandatory
  photos: string[]; // Mandatory (multiple)
  notes?: string;
  status: VehicleStatus;
  category: PartCategory;
  createdAt: number;
  createdBy: string;
}

export interface Sale {
  id: string;
  partId: string;
  partCode: string;
  userId: string;
  value: number;
  paymentMethod: PaymentMethod;
  date: number;
  employeeName: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  isAdmin: boolean;
  hasEnteredUploadCode: boolean;
}

export const UPLOAD_ACCESS_CODE = "RS0720";
export const ADMIN_ACCESS_CODE = "Pamela22";
export const CATEGORIES: PartCategory[] = ['Motor', 'Lataria', 'Elétrica', 'Interior', 'Outros'];
export const PAYMENT_METHODS: PaymentMethod[] = ['pix', 'dinheiro', 'cartão'];
