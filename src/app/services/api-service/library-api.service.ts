import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

/** HTTP calls for the file library (`file/upload`, `file/library`). The caller owns the response shapes. */
@Injectable({ providedIn: 'root' })
export class LibraryApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.majesticWarhorseApi;

  upload<T>(formData: FormData): Observable<T> {
    return this.http.post<T>(`${this.apiUrl}file/upload`, formData);
  }

  list<T>(role: string): Observable<T> {
    return this.http.get<T>(`${this.apiUrl}file/library`, { params: { role } });
  }

  remove(id: string): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}file/library/${encodeURIComponent(id)}`);
  }
}
