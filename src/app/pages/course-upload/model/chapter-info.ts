import { IMainCourseInfo } from './course-info';
import { IAttachmentObjectInfo, IFileObjectInfo } from './file-object-info';

export interface IChapterInfo {
  createdBy?: string;
  chapterTitle: string;
  chapterDescription?: string;
  attachments: IAttachmentObjectInfo[];
  fileDetails: IFileObjectInfo[];
  /** Optional module (section) grouping; chapters sharing a title group together. */
  moduleTitle?: string;
}
export interface ISaveCourse {
  mainCourseInfo: IMainCourseInfo;
  chapterInfo: IChapterInfo[];
}
