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
  /** Pricing: free or paid */
  priceModel?: 'free' | 'paid';
  /** Price amount (0 when free) */
  priceAmount?: number;
  /** ISO currency code, e.g. USD */
  priceCurrency?: string;
  /** Course ids that must be completed before enrolment */
  prerequisiteIds?: string[];
  /** Minimum % of lessons completed for course completion (default 100) */
  completionMinPercent?: number;
  /** Whether a graded assessment is also required for completion */
  completionRequiresAssessment?: boolean;
}
