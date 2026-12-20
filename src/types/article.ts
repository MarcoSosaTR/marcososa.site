export type CodeExample = { label: string; language: string; code: string };
export type Chapter = {
  title: string;
  body: string[];
  bullets?: string[];
  codeExamples?: CodeExample[];
};

export type Article = {
  slug?: string;
  status?: "Completed" | "In progress" | "Concept";
  chapters?: Chapter[];
  demoId?: "todo-query" | "form-comparison";
  kind?: "project" | "news";
  /** Render the full story with a floated portrait instead of a clickable card. */
  layout?: "card" | "newspaper";
  image?: { src: string; alt: string };
  title: string;
  /** Optional CSS font size for the featured card headline. */
  titleSize?: string;
  category: string;
  summary: string;
  byline?: string;
  tags: string[];
  body: string[];
  demoUrl?: string;
  githubUrl?: string;
};

export type ArticleOpener = (article: Article) => void;
