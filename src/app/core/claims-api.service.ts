import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ClaimDetail, ClaimListItem, CreateClaimRequest, DashboardSummary, UserDto } from './models';

const API = 'http://localhost:5000/api';

@Injectable({ providedIn: 'root' })
export class ClaimsApiService {
  constructor(private readonly http: HttpClient) {}

  myClaims(): Observable<ClaimListItem[]> {
    return this.http.get<ClaimListItem[]>(`${API}/claims/mine`);
  }

  staffClaims(status?: string): Observable<ClaimListItem[]> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    return this.http.get<ClaimListItem[]>(`${API}/claims`, { params });
  }

  dashboard(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${API}/dashboard/summary`);
  }

  detail(id: string): Observable<ClaimDetail> {
    return this.http.get<ClaimDetail>(`${API}/claims/${id}`);
  }

  create(request: CreateClaimRequest): Observable<ClaimDetail> {
    return this.http.post<ClaimDetail>(`${API}/claims`, request);
  }

  assignToMe(id: string): Observable<void> {
    return this.http.post<void>(`${API}/claims/${id}/assign`, {});
  }

  assignToOfficer(id: string, assignedToUserId: string): Observable<void> {
    return this.http.post<void>(`${API}/claims/${id}/assign`, { assignedToUserId });
  }

  claimsOfficers(): Observable<UserDto[]> {
    return this.http.get<UserDto[]>(`${API}/users/claims-officers`);
  }

  requestInformation(id: string, requestText: string): Observable<void> {
    return this.http.post<void>(`${API}/claims/${id}/request-information`, { requestText });
  }

  respondInformation(id: string, responseText: string): Observable<void> {
    return this.http.post<void>(`${API}/claims/${id}/respond-information`, { responseText });
  }

  decide(id: string, decision: 'Approved' | 'Rejected', settlementAmount: number, notes: string): Observable<void> {
    return this.http.post<void>(`${API}/claims/${id}/decision`, { decision, settlementAmount, notes });
  }
}
