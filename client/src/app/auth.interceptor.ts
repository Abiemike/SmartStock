import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_BASE_URL } from './api-url';
import { AuthService } from './auth.service';

const unsafeMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  let headers = request.headers;
  if (request.url.startsWith(API_BASE_URL) &&
      unsafeMethods.has(request.method) &&
      auth.csrfToken()) {
    headers = headers.set('X-CSRF-TOKEN', auth.csrfToken());
  }

  return next(request.clone({ headers, withCredentials: true }));
};
