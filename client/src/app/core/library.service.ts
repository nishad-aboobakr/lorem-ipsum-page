import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from './config';
import { LibraryCategory, LibraryGuide } from './models';

export interface LibraryQuery {
  category?: string;
  q?: string;
  page?: number;
}

@Injectable({ providedIn: 'root' })
export class LibraryService {
  private http = inject(HttpClient);

  async categories(): Promise<LibraryCategory[]> {
    return (await firstValueFrom(this.http.get<{ categories: LibraryCategory[] }>(`${API_BASE}/api/categories`))).categories;
  }

  guides(query: LibraryQuery = {}): Promise<{ guides: LibraryGuide[]; total: number }> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') params = params.set(key, String(value));
    }
    return firstValueFrom(this.http.get<{ guides: LibraryGuide[]; total: number }>(`${API_BASE}/api/guides`, { params }));
  }

  async guide(slug: string): Promise<LibraryGuide> {
    return (await firstValueFrom(this.http.get<{ guide: LibraryGuide }>(`${API_BASE}/api/guides/${encodeURIComponent(slug)}`))).guide;
  }

  async saved(): Promise<LibraryGuide[]> {
    return (await firstValueFrom(this.http.get<{ guides: LibraryGuide[] }>(`${API_BASE}/api/me/saved`))).guides;
  }

  async setSaved(id: string, saved: boolean): Promise<void> {
    const url = `${API_BASE}/api/me/saved/${id}`;
    await firstValueFrom(saved ? this.http.put(url, {}) : this.http.delete(url));
  }
}
