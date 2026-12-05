export interface IMainCourseInfo {
  id?: string;
  courseCoverImage: string;
  courseTitle: string;
  courseDescription: string;
  /** Course visibility: public (org catalog) or private */
  access: 'public' | 'private';
  /** Publishing lifecycle: draft (hidden from students), published, archived */
  status?: 'draft' | 'published' | 'archived';
  /** Freeform learning objectives, newline-separated */
  learningObjectives?: string;
  /** Optional category label */
  category?: string;
}
