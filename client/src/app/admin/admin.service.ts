import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from '../core/config';

export interface AdminStats {
  users: number;
  admins: number;
  activeMembers: number;
  newThisWeek: number;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private http = inject(HttpClient);

  stats(): Promise<AdminStats> {
    return firstValueFrom(this.http.get<AdminStats>(`${API_BASE}/api/admin/stats`));
  }
}
