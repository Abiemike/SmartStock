import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AuditEntry,
  Category,
  InventoryBalance,
  InventoryTransaction,
  Product,
  StockReservation,
  Supplier,
  UserRecord,
  Warehouse
} from './models';
import { API_BASE_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = API_BASE_URL;

  products(): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.baseUrl}/products`);
  }

  saveProduct(product: Omit<Product, 'id'>, id?: string): Observable<Product | null> {
    return id
      ? this.http.put<null>(`${this.baseUrl}/products/${id}`, product)
      : this.http.post<Product>(`${this.baseUrl}/products`, product);
  }

  deleteProduct(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/products/${id}`);
  }

  categories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.baseUrl}/categories`);
  }

  saveCategory(category: Omit<Category, 'id'>, id?: string): Observable<Category | null> {
    return id
      ? this.http.put<null>(`${this.baseUrl}/categories/${id}`, category)
      : this.http.post<Category>(`${this.baseUrl}/categories`, category);
  }

  deleteCategory(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/categories/${id}`);
  }

  suppliers(): Observable<Supplier[]> {
    return this.http.get<Supplier[]>(`${this.baseUrl}/suppliers`);
  }

  saveSupplier(supplier: Omit<Supplier, 'id'>, id?: string): Observable<Supplier | null> {
    return id
      ? this.http.put<null>(`${this.baseUrl}/suppliers/${id}`, supplier)
      : this.http.post<Supplier>(`${this.baseUrl}/suppliers`, supplier);
  }

  deleteSupplier(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/suppliers/${id}`);
  }

  warehouses(): Observable<Warehouse[]> {
    return this.http.get<Warehouse[]>(`${this.baseUrl}/warehouses`);
  }

  saveWarehouse(warehouse: Omit<Warehouse, 'id'>, id?: string): Observable<Warehouse | null> {
    return id
      ? this.http.put<null>(`${this.baseUrl}/warehouses/${id}`, warehouse)
      : this.http.post<Warehouse>(`${this.baseUrl}/warehouses`, warehouse);
  }

  deleteWarehouse(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/warehouses/${id}`);
  }

  stock(warehouseId?: string): Observable<InventoryBalance[]> {
    let params = new HttpParams();
    if (warehouseId) params = params.set('warehouseId', warehouseId);
    return this.http.get<InventoryBalance[]>(`${this.baseUrl}/reports/stock`, { params });
  }

  lowStock(threshold = 5): Observable<InventoryBalance[]> {
    return this.http.get<InventoryBalance[]>(`${this.baseUrl}/reports/low-stock`, {
      params: new HttpParams().set('threshold', threshold)
    });
  }

  transactions(from?: string, to?: string): Observable<InventoryTransaction[]> {
    let params = new HttpParams();
    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);
    return this.http.get<InventoryTransaction[]>(`${this.baseUrl}/reports/transactions`, { params });
  }

  reservations(): Observable<StockReservation[]> {
    return this.http.get<StockReservation[]>(`${this.baseUrl}/inventory/reservations`);
  }

  receiveStock(payload: { productId: string; warehouseId: string; quantity: number }): Observable<InventoryBalance> {
    return this.http.post<InventoryBalance>(`${this.baseUrl}/inventory/receive`, payload);
  }

  issueStock(payload: { productId: string; warehouseId: string; quantity: number }): Observable<InventoryBalance> {
    return this.http.post<InventoryBalance>(`${this.baseUrl}/inventory/issue`, payload);
  }

  adjustStock(payload: { productId: string; warehouseId: string; adjustment: number; reason: string }): Observable<InventoryBalance> {
    return this.http.post<InventoryBalance>(`${this.baseUrl}/inventory/adjust`, payload);
  }

  transferStock(payload: {
    productId: string;
    sourceWarehouseId: string;
    destinationWarehouseId: string;
    quantity: number;
    reference: string;
  }): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.baseUrl}/inventory/transfer`, payload);
  }

  reserveStock(payload: {
    productId: string;
    warehouseId: string;
    quantity: number;
    reference: string;
    expiresAt: string | null;
  }): Observable<StockReservation> {
    return this.http.post<StockReservation>(`${this.baseUrl}/inventory/reserve`, payload);
  }

  releaseReservation(id: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/inventory/reservations/${id}/release`, {});
  }

  auditLogs(): Observable<AuditEntry[]> {
    return this.http.get<AuditEntry[]>(`${this.baseUrl}/auditlogs`);
  }

  users(): Observable<UserRecord[]> {
    return this.http.get<UserRecord[]>(`${this.baseUrl}/users`);
  }

  createUser(payload: {
    email: string;
    displayName: string;
    roles: string[];
    confirmSuperAdminPromotion: boolean;
  }): Observable<{ user: UserRecord; temporaryPassword: string }> {
    return this.http.post<{ user: UserRecord; temporaryPassword: string }>(
      `${this.baseUrl}/users`,
      payload
    );
  }

  setUserRoles(
    id: string,
    payload: { roles: string[]; confirmSuperAdminPromotion: boolean }
  ): Observable<UserRecord> {
    return this.http.put<UserRecord>(`${this.baseUrl}/users/${id}/roles`, payload);
  }

  setUserStatus(id: string, isActive: boolean): Observable<UserRecord> {
    return this.http.put<UserRecord>(`${this.baseUrl}/users/${id}/status`, { isActive });
  }

  resetUserPassword(id: string): Observable<{ temporaryPassword: string }> {
    return this.http.post<{ temporaryPassword: string }>(
      `${this.baseUrl}/users/${id}/reset-password`,
      {}
    );
  }
}

export function apiErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error as { detail?: unknown; title?: unknown; message?: unknown } | null;
    if (body && typeof body.detail === 'string') return body.detail;
    if (body && typeof body.title === 'string') return body.title;
    if (body && typeof body.message === 'string') return body.message;
    if (error.status === 0) return 'Cannot reach the SmartStock API. Check that the API is running.';
    return `Request failed (${error.status}).`;
  }

  return 'Something went wrong. Please try again.';
}
