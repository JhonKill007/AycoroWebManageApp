export type SpecialThemeModel = {
  id: string;
  key: string;
  name: string;
  description: string;
  isEnabled: boolean;
  priority: number;
  createDate: string;
  updateDate?: string | null;
  activatedAt?: string | null;
  activatedBy?: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
};

export type UpsertSpecialThemeParams = {
  key: string;
  name: string;
  description?: string;
  priority?: number;
};

export const SUPPORTED_SPECIAL_THEME_KEYS = [
  "dominican-independence",
] as const;

export type SupportedSpecialThemeKey =
  (typeof SUPPORTED_SPECIAL_THEME_KEYS)[number];
