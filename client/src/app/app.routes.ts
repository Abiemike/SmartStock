import { Routes } from '@angular/router';
import { authGuard, roleGuard, signedOutGuard } from './auth.guards';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign in · SmartStock',
    canActivate: [signedOutGuard],
    loadComponent: () => import('./login.component').then(component => component.LoginComponent)
  },
  {
    path: 'change-password',
    title: 'Change password · SmartStock',
    canActivate: [authGuard],
    loadComponent: () => import('./change-password.component').then(component => component.ChangePasswordComponent)
  },
  {
    path: '',
    title: 'Overview · SmartStock',
    canActivate: [authGuard],
    loadComponent: () => import('./dashboard.component').then(component => component.DashboardComponent)
  },
  {
    path: 'products',
    title: 'Products · SmartStock',
    canActivate: [authGuard],
    loadComponent: () => import('./products.component').then(component => component.ProductsComponent)
  },
  {
    path: 'inventory',
    title: 'Inventory · SmartStock',
    canActivate: [authGuard],
    loadComponent: () => import('./inventory.component').then(component => component.InventoryComponent)
  },
  {
    path: 'categories',
    title: 'Categories · SmartStock',
    canActivate: [authGuard],
    data: { resource: 'categories' },
    loadComponent: () => import('./catalog.component').then(component => component.CatalogComponent)
  },
  {
    path: 'suppliers',
    title: 'Suppliers · SmartStock',
    canActivate: [authGuard],
    data: { resource: 'suppliers' },
    loadComponent: () => import('./catalog.component').then(component => component.CatalogComponent)
  },
  {
    path: 'warehouses',
    title: 'Warehouses · SmartStock',
    canActivate: [authGuard],
    data: { resource: 'warehouses' },
    loadComponent: () => import('./catalog.component').then(component => component.CatalogComponent)
  },
  {
    path: 'reports',
    title: 'Reports · SmartStock',
    canActivate: [authGuard],
    loadComponent: () => import('./reports.component').then(component => component.ReportsComponent)
  },
  {
    path: 'audit',
    title: 'Audit log · SmartStock',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['Super Admin', 'Inventory Manager', 'Read-only Auditor'] },
    loadComponent: () => import('./audit.component').then(component => component.AuditComponent)
  },
  {
    path: 'users',
    title: 'User access · SmartStock',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['Super Admin'] },
    loadComponent: () => import('./users.component').then(component => component.UsersComponent)
  },
  { path: '**', redirectTo: '' }
];
