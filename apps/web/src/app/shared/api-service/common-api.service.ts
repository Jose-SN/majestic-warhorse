import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CommonService } from '../services/common.service';
import { catchError, lastValueFrom } from 'rxjs';
import { injectEnvironment } from '@shared-services';

@Injectable({
  providedIn: 'root',
})
export class CommonApiService {
  private readonly environment = injectEnvironment();
  private _apiUrl: string = this.environment.majesticWarhorseApi;
  private _iamApi: string = this.environment.iamApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}
  uploadImage(selectedFile: FormData) {
    return this.http
      .post<{ [key: string]: string }>(`${this._apiUrl}file/upload`, selectedFile,{
        reportProgress: true,
        observe: 'events',
      })
      .pipe(catchError(this.commonService.handleError));
  }
  deleteUser(deletePayload: any) {
    return this.http
      .delete<{ [key: string]: string }>(`${this._iamApi}user/delete`, deletePayload)
      .pipe(catchError(this.commonService.handleError));
  }
}
