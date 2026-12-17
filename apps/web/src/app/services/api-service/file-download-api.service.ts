import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

@Injectable({
  providedIn: 'root',
})
export class FileDownloadApiService {
  private readonly environment = injectEnvironment();
  private _apiUrl: string = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}
  getBlobFile(blobPayload: { [key: string]: string }) {
    return this.http
      .post<any>(`${this._apiUrl}file/get-blob`, blobPayload, {
        observe: 'response',
        responseType: 'blob',
      } as any)
      .pipe(catchError(this.commonService.handleError));
  }
}
