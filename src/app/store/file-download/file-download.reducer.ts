import { createReducer, on } from '@ngrx/store';
import { FileDownloadActions } from './file-download.actions';
import { initialFileDownloadState } from './file-download.state';

export const fileDownloadReducer = createReducer(
  initialFileDownloadState,

  on(FileDownloadActions.downloadFile, (state) => ({
    ...state,
    downloading: true,
    error: null,
  })),
  on(FileDownloadActions.downloadFileSuccess, (state) => ({
    ...state,
    downloading: false,
    error: null,
  })),
  on(FileDownloadActions.downloadFileFailure, (state, { error }) => ({
    ...state,
    downloading: false,
    error,
  }))
);
