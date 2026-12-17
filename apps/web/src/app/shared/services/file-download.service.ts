import { Injectable } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { FileDownloadFacade } from '@shared-services/store/file-download/file-download.facade';

@Injectable({
  providedIn: 'root',
})
export class FileDownloadService {
  constructor(private fileDownloadFacade: FileDownloadFacade) {}

  downloadFile(url: string, fileName: string, destroy$: Subject<void>, courseId?: string) {
    this.fileDownloadFacade
      .downloadFile(url, fileName, courseId)
      .pipe(takeUntil(destroy$))
      .subscribe();
  }
}
