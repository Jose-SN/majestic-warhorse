import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

/** A row in the admin-managed course-category catalog. */
export interface ICategory {
  id: string;
  organizationId: string | null;
  name: string;
  description: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ICategoryResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * HTTP client for the category backend. Called only by CategoryEffects
 * (component → facade → store → effect → api). Bearer token and x-app-id are
 * injected globally by HeaderInterceptors.
 */
@Injectable({ providedIn: 'root' })
export class CategoryApiService {
  private readonly environment = injectEnvironment();
  private readonly apiUrl: string = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  /** All categories for the caller's organization. */
  list(): Observable<ICategory[]> {
    return this.http
      .get<ICategoryResponse<ICategory[]>>(`${this.apiUrl}categories`)
      .pipe(
        map((res) => res.data ?? []),
        catchError(this.commonService.handleError)
      );
  }

  /** Create a category. */
  create(name: string, description?: string | null): Observable<ICategory> {
    return this.http
      .post<ICategoryResponse<ICategory>>(`${this.apiUrl}categories`, { name, description })
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  /** Rename / re-describe a category. */
  update(id: string, name: string, description?: string | null): Observable<ICategory> {
    return this.http
      .put<ICategoryResponse<ICategory>>(`${this.apiUrl}categories/${id}`, { name, description })
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  /** Delete a category. */
  remove(id: string): Observable<{ success: boolean; message?: string }> {
    return this.http
      .delete<{ success: boolean; message?: string }>(`${this.apiUrl}categories/${id}`)
      .pipe(catchError(this.commonService.handleError));
  }
}
