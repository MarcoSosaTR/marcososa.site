import type { Article } from './article';

export type IntroParagraph = {
  id: string;
  dropCap?: boolean;
  content: { text: string; bold?: boolean }[];
};
export type SectionBase = { id: string; title: string; subtitle: string; enabled: boolean; es?: Record<string, string> };
export type IntroSection = SectionBase & {
  type: 'introduction';
  headline: string;
  paragraphs: IntroParagraph[];
  noteTitle: string;
  noteParagraphs: string[];
  noteFooter: string;
  footnote: string;
  showDadJoke: boolean;
};
export type ExperienceSection = SectionBase & {
  type: 'experience';
  resumeName?: string;
  resumeTitle?: string;
  resumePhone?: string;
  website?: string;
  skills?: string[];
  training?: string;
  summary: string;
  location: string;
  education: string;
  roles: { period: string; organization: string; role: string; summary: string; tags: string[] }[];
};
export type CollectionSection = SectionBase & {
  type: 'projects' | 'reports' | 'notes' | 'gazette';
  indexLabel: string;
  disclosure: string;
  items: Article[];
};
export type TextSection = SectionBase & { type: 'text'; paragraphs: string[] };
export type ContactContentSection = SectionBase & { type: 'contact'; buttonLabel: string; article: Article };
export type ContentSection = IntroSection | ExperienceSection | CollectionSection | TextSection | ContactContentSection;
export type Profile = {
  es?: Record<string, string>;
  id: string;
  name: string;
  identity: {
    name: string;
    email: string;
    phone: string;
    edition: string;
    technologies: string;
    specialty: string;
    description: string;
    caption: string;
  };
  sections: ContentSection[];
};
export type Course = {
  title: string;
  issuer: string;
  issued: string;
  url: string;
  logo?: string;
  issuerUrl?: string;
  credentialId?: string;
};
export type ContentDocument = { version: 1; courses?: Course[]; activeProfileId: string; profiles: Profile[] };
