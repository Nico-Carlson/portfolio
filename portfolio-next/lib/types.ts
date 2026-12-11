export type Project = {
  id: number;
  title: string;
  subtitle: string;
  tags: string;
  github_url: string;
  embed_url: string;
  description: string;
  featured: number;
  sort_order: number;
};

export type Experience = {
  id: number;
  role: string;
  organization: string;
  period: string;
  details: string;
  sort_order: number;
};

export type Meta = Record<string, string>;
