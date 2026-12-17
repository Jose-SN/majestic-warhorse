export const FILE_DOWNLOAD_FEATURE_KEY = 'fileDownload';

export interface FileDownloadState {
  downloading: boolean;
  error: string | null;
}

export const initialFileDownloadState: FileDownloadState = {
  downloading: false,
  error: null,
};
