import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from './auth.service';
import { apiErrorMessage } from './api.service';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="auth-page">
      <section class="auth-card">
        <a class="auth-brand" routerLink="/login"><span class="brand-mark">S</span><strong>smart<span>stock</span></strong></a>
        <p class="eyebrow">INVENTORY OPERATIONS</p>
        <h1>Welcome back<span class="heading-dot">.</span></h1>
        <p class="auth-subtitle">Sign in to manage your SmartStock workspace.</p>
        @if (auth.connectionError()) { <div class="alert alert-error">{{ auth.connectionError() }}</div> }
        @if (error) { <div class="alert alert-error">{{ error }}</div> }
        <form (ngSubmit)="submit()">
          <label>Email address<input name="email" type="email" autocomplete="username" required [(ngModel)]="email" placeholder="you@company.com" /></label>
          <label>Password<input name="password" type="password" autocomplete="current-password" required [(ngModel)]="password" /></label>
          <button class="button button-primary full-button" [disabled]="loading">{{ loading ? 'Signing in…' : 'Sign in' }}</button>
        </form>
        <p class="auth-help">Need access? Contact your SmartStock Super Admin.</p>
      </section>
      <footer>SmartStock <span>·</span> Secure inventory management</footer>
    </main>
  `
})
export class LoginComponent {
  protected readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly changeDetector = inject(ChangeDetectorRef);
  email = '';
  password = '';
  error = '';
  loading = false;

  submit(): void {
    this.error = '';
    this.loading = true;
    this.auth.login(this.email.trim(), this.password).subscribe({
      next: user => {
        this.loading = false;
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const destination = user.mustChangePassword
          ? '/change-password'
          : returnUrl?.startsWith('/') && !returnUrl.startsWith('//')
            ? returnUrl
            : '/';
        this.router.navigateByUrl(destination);
      },
      error: error => {
        this.error = apiErrorMessage(error);
        this.loading = false;
        this.changeDetector.markForCheck();
      }
    });
  }
}
