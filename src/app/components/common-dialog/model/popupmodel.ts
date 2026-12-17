export interface IModelInfo {
  data: any;
  url?: string;
  title: string;
  fileType?: string;
  componentName?: string;
  isDynamicContent?: boolean;
  customStyle?: Record<string, string>;
}

/** Options for a confirm dialog opened via `CommonService.openConfirm`. */
export interface IConfirmOptions {
  message: string;
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Style the confirm button as a destructive action (e.g. delete). */
  danger?: boolean;
}