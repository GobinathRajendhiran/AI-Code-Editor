import { isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root',
})
export class Http {

  baseUrl: string = 'http://localhost:3000/';
  readonly accessExpiryTime = 10 * 60 * 1000;
  private readonly refreshLeadTime = 10 * 1000;
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  private refreshTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private http: HttpClient) {
    if (isPlatformBrowser(this.platformId)) {
      this.refreshAPI();
    }
  }

  refreshAPI(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    if (this.refreshTimer !== undefined) {
      clearTimeout(this.refreshTimer);
    }

    if (!localStorage.getItem('refreshToken')) return;

    const storedExpiryTime = localStorage.getItem('nextRefreshTime');
    const expiryTime = storedExpiryTime ? Number(storedExpiryTime) : Date.now();
    const delay = Number.isFinite(expiryTime)
      ? Math.max(0, expiryTime - Date.now() - this.refreshLeadTime)
      : 0;

    this.refreshTimer = setTimeout(() => this.refreshAccessToken(), delay);
  }

  private refreshAccessToken(): void {
    const storedRefreshToken = localStorage.getItem('refreshToken');
    if (!storedRefreshToken) return;

    let refreshToken: unknown;
    try {
      refreshToken = JSON.parse(storedRefreshToken);
    } catch (error) {
      this.handleRefreshFailure(error);
      return;
    }

    if (typeof refreshToken !== 'string' || !refreshToken) {
      this.handleRefreshFailure(new Error('Stored refresh token is invalid'));
      return;
    }

    this.http.get<{ accessToken?: string }>(this.baseUrl + 'auth/refresh', {
      params: { cred: refreshToken },
    }).subscribe({
      next: ({ accessToken }) => {
        if (!accessToken) {
          this.handleRefreshFailure(new Error('Refresh response did not include an access token'));
          return;
        }

        localStorage.setItem('accessToken', JSON.stringify(accessToken));
        localStorage.setItem('nextRefreshTime', String(Date.now() + this.accessExpiryTime));
        this.refreshAPI();
      },
      error: (error: unknown) => this.handleRefreshFailure(error),
    });
  }

  private handleRefreshFailure(error: unknown): void {
    const reason = error instanceof HttpErrorResponse
      ? `HTTP ${error.status}`
      : 'Invalid token or response';
    console.error('Unable to refresh access token', reason);
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('nextRefreshTime');
    localStorage.removeItem('user');
    void this.router.navigate(['/login']);
  }

  createNewUser(payload: any) {
    console.log('payload', payload)
    return this.http.post(this.baseUrl + 'auth/createNewUser', payload);
  }

  sendCredentials(cred: any) {
    return this.http.get(this.baseUrl + 'auth/getToken' , {params: {cred: JSON.stringify(cred)}});
  }

  createQuestion(q: any) {
    return this.http.post(this.baseUrl + 'db/createQuestion', q)
  }

  getQuestionsFromDB() {
    return this.http.get(this.baseUrl + 'db/getAllQuestion');
  }
}
