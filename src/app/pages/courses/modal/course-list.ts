import { IAttachmentObjectInfo } from "../../course-upload/model/file-object-info";

export interface ICourseList {
  chapterCompletedCount: number;
  id: string;
  courseCoverImage: string;
  courseTitle: string;
  courseDescription: string;
  chapters: string[];
  createdBy: CreatedBy;
  creation_date: Date;
  averageRating?:number;
  modification_date: Date;
  courseStatusLevel?:string;
  completionPercent?: string;
  chapterDetails: ChapterDetail[];
  organization_id?: string;
  access?: 'public' | 'private';
  status?: 'draft' | 'published' | 'archived';
  learningObjectives?: string;
  category?: string;
  priceModel?: 'free' | 'paid';
  priceAmount?: number;
  priceCurrency?: string;
  prerequisiteIds?: string[];
  modules?: ICourseModule[];
  completionMinPercent?: number;
  completionRequiresAssessment?: boolean;
}

export interface ICourseModule {
  id: string;
  courseId?: string;
  title: string;
  position: number;
}

export interface ChapterDetail {
  id: string;
  attachments: IAttachmentObjectInfo[];
  chapterTitle: string;
  chapterDescription?: string;
  moduleId?: string | null;
  module?: string | null;
  position?: number;
  files: string[];
  createdBy?: CreatedBy;
  creation_date: Date;
  modification_date: Date;
  fileDetails: FileDetail[];
  completedCount: number;
}

export interface CreatedBy {
  id: string;
  first_name: string;
  last_name?: string;
  profile_image?: string;
  contact?: {
    email: string;
    phone?: string;
    [key: string]: any;
  };
  role?: string;
  // Legacy fields for backward compatibility
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  profileImage?: string;
}

export interface FileDetail {
  id: string;
  parentId: string;
  parentType: string;
  description: string;
  fileURL: string;
  name?:string;
  createdBy: CreatedBy;
  creation_date: Date;
  modification_date: Date;
  videoDuration?:string;
}

export interface IcourseListResponse {
  success?: boolean;
  data: ICourseList;
}
