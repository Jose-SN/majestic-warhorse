import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, Observable } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

export interface SignedMediaUrl {
  url: string;
  expiresIn: number | null;
  expiresAt: string | null;
}

/**
 * Mints a short-lived, access-checked URL for a stored media value.
 * Public assets and external links come back unchanged; private course content
 * returns a presigned R2 URL. Called just-in-time before playback/download.
 */
@Injectable({
  providedIn: 'root',
})
export class MediaUrlApiService {
  private readonly environment = injectEnvironment();
  private readonly _apiUrl: string = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  getSignedUrl(req: {
    key?: string;
    fileUrl?: string;
    courseId?: string;
  }): Observable<SignedMediaUrl> {
    const body: { [key: string]: string } = {};
    if (req.key) {
      body['key'] = req.key;
    }
    if (req.fileUrl) {
      body['fileUrl'] = req.fileUrl;
    }
    if (req.courseId) {
      body['course_id'] = req.courseId;
    }
    return this.http
      .post<SignedMediaUrl>(`${this._apiUrl}file/signed-url`, body)
      .pipe(catchError(this.commonService.handleError));
  }
}
