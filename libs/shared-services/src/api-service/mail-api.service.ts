import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, Observable } from 'rxjs';
import { injectEnvironment, handleHttpError } from '@shared-services';

export interface SendGmailPayload {
  to: string;
  subject: string;
  body: string;
}

@Injectable({ providedIn: 'root' })
export class MailApiService {
  private readonly environment = injectEnvironment();
  private readonly apiUrl = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient
  ) {}

  sendGmail(payload: SendGmailPayload): Observable<unknown> {
    return this.http
      .post(`${this.apiUrl}mail/send-gmail`, payload)
      .pipe(catchError(handleHttpError));
  }
}
