import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

export interface IQuestionBankOption {
  id: string;
  text: string;
}

export interface IQuestionBankItem {
  id: string;
  bankId: string;
  prompt: string;
  type: string;
  options: IQuestionBankOption[];
  correct: string[];
  explanation?: string | null;
  points: number;
  position: number;
}

export interface IQuestionBank {
  id: string;
  organizationId?: string | null;
  courseId?: string | null;
  title: string;
  description?: string | null;
  createdBy?: string | null;
  items?: IQuestionBankItem[];
}

interface IQBResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * HTTP client for reusable question banks. Called only by QuestionBanksEffects
 * (component → facade → store → effect → api).
 */
@Injectable({ providedIn: 'root' })
export class QuestionBanksApiService {
  private readonly environment = injectEnvironment();
  private readonly apiUrl: string = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  list(organizationId?: string, courseId?: string): Observable<IQuestionBank[]> {
    const params = new URLSearchParams();
    if (organizationId) params.set('organization_id', organizationId);
    if (courseId) params.set('course_id', courseId);
    const qs = params.toString();
    return this.http
      .get<IQBResponse<IQuestionBank[]>>(`${this.apiUrl}question-banks${qs ? `?${qs}` : ''}`)
      .pipe(
        map((res) => res.data ?? []),
        catchError(this.commonService.handleError)
      );
  }

  getDetail(id: string): Observable<IQuestionBank> {
    return this.http
      .get<IQBResponse<IQuestionBank>>(`${this.apiUrl}question-banks/${id}`)
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  create(input: Partial<IQuestionBank>): Observable<IQuestionBank> {
    return this.http
      .post<IQBResponse<IQuestionBank>>(`${this.apiUrl}question-banks`, this.toBankBody(input))
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  remove(id: string): Observable<{ id: string }> {
    return this.http
      .delete<IQBResponse<{ id: string }>>(`${this.apiUrl}question-banks/${id}`)
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  addItem(bankId: string, item: Partial<IQuestionBankItem>): Observable<IQuestionBankItem> {
    return this.http
      .post<IQBResponse<IQuestionBankItem>>(
        `${this.apiUrl}question-banks/${bankId}/items`,
        this.toItemBody(item)
      )
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  deleteItem(itemId: string): Observable<{ id: string }> {
    return this.http
      .delete<IQBResponse<{ id: string }>>(`${this.apiUrl}question-banks/items/${itemId}`)
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  private toBankBody(input: Partial<IQuestionBank>): Record<string, unknown> {
    return {
      organization_id: input.organizationId ?? null,
      course_id: input.courseId ?? null,
      title: input.title,
      description: input.description ?? null,
    };
  }

  private toItemBody(item: Partial<IQuestionBankItem>): Record<string, unknown> {
    return {
      prompt: item.prompt,
      type: item.type,
      options: item.options ?? [],
      correct: item.correct ?? [],
      explanation: item.explanation ?? null,
      points: item.points ?? 1,
      position: item.position ?? 0,
    };
  }
}
