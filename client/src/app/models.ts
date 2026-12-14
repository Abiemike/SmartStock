export interface Product {
  id: string;
  sku: string;
  name: string;
  unitOfMeasure: string;
  isActive: boolean;
  categoryId: string | null;
  supplierId: string | null;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
}

export interface Supplier {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  isActive: boolean;
}

export interface Warehouse {
  id: string;
  code: string;
  name: string;
}

export interface InventoryBalance {
  productId: string;
  warehouseId: string;
  quantityOnHand: number;
  quantityReserved: number;
  availableQuantity: number;
  lastUpdatedAt: string;
}

export interface InventoryTransaction {
  id: string;
  productId: string;
  warehouseId: string;
  type: number;
  quantity: number;
  transactionDate: string;
  sourceWarehouseId: string | null;
  destinationWarehouseId: string | null;
  reference: string | null;
}

export interface StockReservation {
  id: string;
  productId: string;
  warehouseId: string;
  quantity: number;
  reference: string;
  reservedAt: string;
  expiresAt: string | null;
  isReleased: boolean;
}

export interface AuditEntry {
  id: string;
  action: string;
  entityName: string;
  entityId: string | null;
  actor: string | null;
  details: string | null;
  timestamp: string;
}

export interface UserRecord {
  id: string;
  email: string;
  displayName: string;
  isActive: boolean;
  mustChangePassword: boolean;
  roles: string[];
}
