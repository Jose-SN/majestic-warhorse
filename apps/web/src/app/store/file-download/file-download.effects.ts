import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, mergeMap, of } from 'rxjs';
import { FileDownloadApiService } from '@web-app/services/api-service/file-download-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { FileDownloadActions } from './file-download.actions';

@Injectable()
export class FileDownloadEffects {
  private readonly actions$ = inject(Actions);
  private readonly fileDownloadApi = inject(FileDownloadApiService);

  downloadFile$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FileDownloadActions.downloadFile),
      mergeMap(({ url, fileName, courseId }) =>
        this.fileDownloadApi
          .getBlobFile({ fileUrl: url, ...(courseId ? { course_id: courseId } : {}) })
          .pipe(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          map((response: any) => {
            this.saveBlob(response.body as Blob, fileName);
            return FileDownloadActions.downloadFileSuccess();
          }),
          catchError((error) =>
            of(FileDownloadActions.downloadFileFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  private saveBlob(blob: Blob, fileName: string): void {
    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(downloadUrl);
  }
}
