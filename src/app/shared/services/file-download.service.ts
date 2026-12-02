import { Injectable } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { FileDownloadFacade } from 'src/app/store/file-download/file-download.facade';

@Injectable({
  providedIn: 'root',
})
export class FileDownloadService {
  constructor(private fileDownloadFacade: FileDownloadFacade) {}

  downloadFile(url: string, fileName: string, destroy$: Subject<void>) {
    this.fileDownloadFacade
      .downloadFile(url, fileName)
      .pipe(takeUntil(destroy$))
      .subscribe();
  }
}
