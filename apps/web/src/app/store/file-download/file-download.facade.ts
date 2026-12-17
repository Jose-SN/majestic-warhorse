import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { runAction } from '@web-app/store/shared/facade-runner';
import { FileDownloadActions } from './file-download.actions';

/**
 * Entry point for the file-download slice. The blob fetch and browser save run
 * in the effect, so this exposes a higher-level `downloadFile` instead of the
 * api's blob-returning `getBlobFile` (a Blob can't travel through an action).
 */
@Injectable({ providedIn: 'root' })
export class FileDownloadFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  downloadFile(url: string, fileName: string, courseId?: string): Observable<void> {
    return runAction(
      this.store,
      this.actions$,
      FileDownloadActions.downloadFile({ url, fileName, courseId }),
      FileDownloadActions.downloadFileSuccess.type,
      FileDownloadActions.downloadFileFailure.type,
      () => void 0
    );
  }
}
