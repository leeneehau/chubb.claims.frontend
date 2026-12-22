import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { LoginResponse, UserDto } from './models';

const API = 'http://localhost:5000/api';
const TOKEN_KEY = 'chubb_claims_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<UserDto | null>(null);

  constructor(private readonly http: HttpClient) {}

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API}/auth/login`, { email, password }).pipe(
      tap(response => {
        localStorage.setItem(TOKEN_KEY, response.accessToken);
        this.user.set(response.user);
      })
    );
  }

  restore(): Observable<UserDto> {
    return this.http.get<UserDto>(`${API}/auth/me`).pipe(tap(user => this.user.set(user)));
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.user.set(null);
  }
}
