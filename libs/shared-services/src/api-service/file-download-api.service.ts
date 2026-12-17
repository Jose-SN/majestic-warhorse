import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError } from 'rxjs';
import { injectEnvironment, handleHttpError } from '@shared-services';

@Injectable({
  providedIn: 'root',
})
export class FileDownloadApiService {
  private readonly environment = injectEnvironment();
  private _apiUrl: string = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient
  ) {}
  getBlobFile(blobPayload: { [key: string]: string }) {
    return this.http
      .post<any>(`${this._apiUrl}file/get-blob`, blobPayload, {
        observe: 'response',
        responseType: 'blob',
      } as any)
      .pipe(catchError(handleHttpError));
  }
}
