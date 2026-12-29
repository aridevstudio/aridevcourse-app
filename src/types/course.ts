export type LearningPathType = "hard-skills" | "soft-skills";

export type CourseLevel = "Beginner" | "Intermediate" | "Advanced";

export type LearningFormat = "Online" | "Offline" | "Hybrid";

export interface CurriculumModule {
  title: string;
  description: string;
}

export interface CourseFaq {
  question: string;
  answer: string;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  category: string;
  categorySlug: string;
  pathType: LearningPathType;
  description: string;
  longDescription: string;
  thumbnail: string;
  visualAccent?: string;
  level: CourseLevel;
  levelLabelId: string;
  duration: string;
  totalMeetings?: number | null;
  format: LearningFormat[];
  price?: number;
  learningOutcomes: string[];
  skillsGained: string[];
  curriculum: CurriculumModule[];
  targetParticipants: string[];
  prerequisites: string[];
  faqs: CourseFaq[];
  instructorId?: string;
  isFeatured: boolean;
  isPublished: boolean;
  isSampleCurriculum: boolean;
  seo: {
    title: string;
    description: string;
  };
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  pathType: LearningPathType;
  shortDescription: string;
  longDescription: string;
  iconName: string;
  seo: {
    title: string;
    description: string;
  };
}
