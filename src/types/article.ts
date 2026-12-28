export interface Article {
  id: string;
  title: string;
  slug: string;
  category: string;
  publishedAt: string; // YYYY-MM-DD
  readTimeMinutes: number;
  excerpt: string;
  content: {
    heading?: string;
    paragraphs: string[];
  }[];
  coverImage: string;
  authorLabel: string;
  isPublished: boolean;
  seo: {
    title: string;
    description: string;
  };
}

export interface Instructor {
  id: string;
  name: string;
  role: string;
  industryBackground: string;
  experienceLabel: string;
  photo: string;
  photoPosition?: string;
  bio: string;
  experienceHighlights?: string[];
  credentialsTitle?: string;
  certifications: string[];
  specialties: string[];
  portfolioUrl?: string;
  isVerified: boolean;
}
