import { createFeatureSelector, createSelector } from '@ngrx/store';
import { FILE_DOWNLOAD_FEATURE_KEY, FileDownloadState } from './file-download.state';

export const selectFileDownloadState =
  createFeatureSelector<FileDownloadState>(FILE_DOWNLOAD_FEATURE_KEY);

export const selectFileDownloading = createSelector(
  selectFileDownloadState,
  (state) => state.downloading
);
export const selectFileDownloadError = createSelector(
  selectFileDownloadState,
  (state) => state.error
);
