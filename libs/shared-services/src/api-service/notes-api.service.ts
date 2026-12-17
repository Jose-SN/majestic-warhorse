import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { injectEnvironment, handleHttpError } from '@shared-services';

export type LessonNoteKind = 'note' | 'bookmark';

export interface ILessonNote {
  id: string;
  userId: string;
  courseId: string;
  fileId: string | null;
  kind: LessonNoteKind;
  content: string | null;
  positionSeconds: number | null;
  createdAt?: string;
  updatedAt?: string;
}

interface INotesResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * HTTP client for lesson notes / bookmarks. Called only by NotesEffects
 * (component → facade → store → effect → api).
 */
@Injectable({ providedIn: 'root' })
export class NotesApiService {
  private readonly environment = injectEnvironment();
  private readonly apiUrl: string = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient
  ) {}

  getNotes(userId: string, courseId: string): Observable<ILessonNote[]> {
    return this.http
      .get<INotesResponse<ILessonNote[]>>(
        `${this.apiUrl}notes?user_id=${userId}&course_id=${courseId}`
      )
      .pipe(
        map((res) => res.data ?? []),
        catchError(handleHttpError)
      );
  }

  createNote(payload: {
    userId: string;
    courseId: string;
    fileId?: string | null;
    kind: LessonNoteKind;
    content?: string | null;
    positionSeconds?: number | null;
  }): Observable<ILessonNote> {
    return this.http
      .post<INotesResponse<ILessonNote>>(`${this.apiUrl}notes`, {
        user_id: payload.userId,
        course_id: payload.courseId,
        file_id: payload.fileId ?? null,
        kind: payload.kind,
        content: payload.content ?? null,
        position_seconds: payload.positionSeconds ?? null,
      })
      .pipe(
        map((res) => res.data),
        catchError(handleHttpError)
      );
  }

  updateNote(id: string, content: string): Observable<ILessonNote> {
    return this.http
      .put<INotesResponse<ILessonNote>>(`${this.apiUrl}notes/${id}`, { content })
      .pipe(
        map((res) => res.data),
        catchError(handleHttpError)
      );
  }

  deleteNote(id: string): Observable<{ success: boolean }> {
    return this.http
      .delete<{ success: boolean }>(`${this.apiUrl}notes/${id}`)
      .pipe(catchError(handleHttpError));
  }
}
