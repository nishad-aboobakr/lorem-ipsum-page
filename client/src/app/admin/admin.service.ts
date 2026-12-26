import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from '../core/config';
import {
  AdminPayment, AdminPlan, Category, GatewayStatus, Guide, GuideInput, GuideListItem, GuideStatus, Member, MemberChanges,
  PaymentStatus, PaymentTotals, PlanInput,
} from './admin.models';

export interface AdminStats {
  users: number;
  admins: number;
  activeMembers: number;
  newThisWeek: number;
  guides: number;
  published: number;
}

export interface GuideQuery {
  status?: GuideStatus | '';
  category?: string;
  q?: string;
  page?: number;
}

export interface MemberQuery {
  q?: string;
  role?: 'admin' | 'member' | '';
  status?: 'active' | 'blocked' | '';
  access?: 'active' | 'none' | '';
  /** on: getting new-guide emails; off: not. */
  emails?: 'on' | 'off' | '';
  page?: number;
}

export interface PaymentQuery {
  status?: PaymentStatus | '';
  q?: string;
  page?: number;
}

const BASE = `${API_BASE}/api/admin`;

function toParams(query: object): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params = params.set(key, String(value));
  }
  return params;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private http = inject(HttpClient);

  stats(): Promise<AdminStats> {
    return firstValueFrom(this.http.get<AdminStats>(`${BASE}/stats`));
  }

  // Guides
  guides(query: GuideQuery = {}): Promise<{ guides: GuideListItem[]; total: number }> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') params = params.set(key, String(value));
    }
    return firstValueFrom(this.http.get<{ guides: GuideListItem[]; total: number }>(`${BASE}/guides`, { params }));
  }

  async guide(id: string): Promise<Guide> {
    return (await firstValueFrom(this.http.get<{ guide: Guide }>(`${BASE}/guides/${id}`))).guide;
  }

  async createGuide(input: GuideInput): Promise<Guide> {
    return (await firstValueFrom(this.http.post<{ guide: Guide }>(`${BASE}/guides`, input))).guide;
  }

  async updateGuide(id: string, input: Partial<GuideInput>): Promise<Guide> {
    return (await firstValueFrom(this.http.patch<{ guide: Guide }>(`${BASE}/guides/${id}`, input))).guide;
  }

  async setPublished(id: string, published: boolean): Promise<Guide> {
    const action = published ? 'publish' : 'unpublish';
    return (await firstValueFrom(this.http.post<{ guide: Guide }>(`${BASE}/guides/${id}/${action}`, {}))).guide;
  }

  async deleteGuide(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${BASE}/guides/${id}`));
  }

  // Categories
  async categories(): Promise<Category[]> {
    return (await firstValueFrom(this.http.get<{ categories: Category[] }>(`${BASE}/categories`))).categories;
  }

  async createCategory(name: string): Promise<Category> {
    return (await firstValueFrom(this.http.post<{ category: Category }>(`${BASE}/categories`, { name }))).category;
  }

  async updateCategory(id: string, changes: Partial<Pick<Category, 'name' | 'order'>>): Promise<Category> {
    return (await firstValueFrom(this.http.patch<{ category: Category }>(`${BASE}/categories/${id}`, changes))).category;
  }

  async deleteCategory(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${BASE}/categories/${id}`));
  }

  // Pictures
  uploadImage(data: string, width: number, height: number): Promise<{ url: string; size: number }> {
    return firstValueFrom(this.http.post<{ url: string; size: number }>(`${BASE}/images`, { data, width, height }));
  }

  // Members
  members(query: MemberQuery = {}): Promise<{ members: Member[]; total: number }> {
    return firstValueFrom(this.http.get<{ members: Member[]; total: number }>(`${BASE}/members`, { params: toParams(query) }));
  }

  async updateMember(id: string, changes: MemberChanges): Promise<Member> {
    return (await firstValueFrom(this.http.patch<{ member: Member }>(`${BASE}/members/${id}`, changes))).member;
  }

  plans(): Promise<{ plans: AdminPlan[]; gateway: GatewayStatus }> {
    return firstValueFrom(this.http.get<{ plans: AdminPlan[]; gateway: GatewayStatus }>(`${BASE}/plans`));
  }

  async createPlan(input: PlanInput): Promise<AdminPlan> {
    return (await firstValueFrom(this.http.post<{ plan: AdminPlan }>(`${BASE}/plans`, input))).plan;
  }

  async updatePlan(id: string, changes: Partial<PlanInput>): Promise<AdminPlan> {
    return (await firstValueFrom(this.http.patch<{ plan: AdminPlan }>(`${BASE}/plans/${id}`, changes))).plan;
  }

  async deletePlan(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${BASE}/plans/${id}`));
  }

  payments(query: PaymentQuery = {}): Promise<{ payments: AdminPayment[]; total: number; paid: PaymentTotals[] }> {
    return firstValueFrom(
      this.http.get<{ payments: AdminPayment[]; total: number; paid: PaymentTotals[] }>(`${BASE}/payments`, { params: toParams(query) }),
    );
  }
}
