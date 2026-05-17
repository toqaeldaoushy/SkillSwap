import type { Category } from '../types/task.types';

export const CATEGORIES: Category[] = [
  { id: '8c50e91c-d19d-47c0-80d3-cd9301e4c98a', name: 'Development', icon: 'code-slash', color: '#0D5E45' },
  { id: '0656b6d6-101c-4955-96d9-51407d71c97c', name: 'Design', icon: 'color-palette', color: '#7C3AED' },
  { id: 'ed9a1b33-1fae-4633-a88c-ea4aa0d147b5', name: 'Languages', icon: 'language', color: '#2563EB' },
  { id: '5172bc25-8ef0-47a1-8eca-e6133133ccb2', name: 'Business', icon: 'briefcase', color: '#D97706' },
  { id: 'cb6bac27-3ad5-4263-bbd9-07a6f1bf0c44', name: 'Math & Science', icon: 'calculator', color: '#DC2626' },
  { id: '78292a91-4d9d-4bd5-a16e-458a5b03ba55', name: 'Writing', icon: 'create', color: '#059669' },
  { id: '243a1f1a-2403-4a0c-b032-e07887dcea59', name: 'Music', icon: 'musical-notes', color: '#DB2777' },
  { id: '5f0745be-5771-4c6b-b3f7-85a2a36144c2', name: 'Other', icon: 'ellipsis-horizontal', color: '#6B7280' },
];

export const findCategory = (id: string | null | undefined): Category | undefined =>
  CATEGORIES.find((c) => c.id === id);
