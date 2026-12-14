import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, firstValueFrom, map, switchMap, tap } from 'rxjs';
import { API_BASE_URL } from './api-url';
import { apiErrorMessage } from './api.service';
import { UserRecord } from './models';

export type AuthSession = UserRecord;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  readonly user = signal<AuthSession | null>(null);
  readonly csrfToken = signal('');
  readonly initialized = signal(false);
  readonly connectionError = signal('');

  async initialize(): Promise<void> {
    try {
      await firstValueFrom(this.fetchCsrfToken());
      try {
        this.user.set(await firstValueFrom(
          this.http.get<AuthSession>(`${API_BASE_URL}/auth/me`)
        ));
      } catch (error) {
        if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
          this.connectionError.set(apiErrorMessage(error));
        }
      }
    } catch (error) {
      this.connectionError.set(apiErrorMessage(error));
    } finally {
      this.initialized.set(true);
    }
  }

  login(email: string, password: string): Observable<AuthSession> {
    return this.fetchCsrfToken().pipe(
      switchMap(() => this.http.post<AuthSession>(
        `${API_BASE_URL}/auth/login`,
        { email, password }
      )),
      switchMap(session =>
        this.fetchCsrfToken().pipe(map(() => session))
      ),
      tap(session => {
        this.user.set(session);
        this.connectionError.set('');
      })
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${API_BASE_URL}/auth/logout`, {}).pipe(
      switchMap(() => this.fetchCsrfToken()),
      tap(() => this.user.set(null)),
      map(() => undefined)
    );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http.put<void>(`${API_BASE_URL}/auth/change-password`, {
      currentPassword,
      newPassword
    }).pipe(
      switchMap(() => this.fetchCsrfToken()),
      switchMap(() => this.http.get<AuthSession>(`${API_BASE_URL}/auth/me`)),
      tap(session => this.user.set(session)),
      map(() => undefined)
    );
  }

  hasAnyRole(...roles: string[]): boolean {
    return roles.some(role => this.user()?.roles.includes(role) ?? false);
  }

  private fetchCsrfToken(): Observable<string> {
    return this.http.get<{ token: string }>(`${API_BASE_URL}/auth/csrf`).pipe(
      map(response => response.token),
      tap(token => this.csrfToken.set(token))
    );
  }
}
