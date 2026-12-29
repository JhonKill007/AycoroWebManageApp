export type StickerPublicationState =
  | "DRAFT"
  | "PUBLISHED"
  | "WITHDRAWN"
  | "BLOCKED"
  | "DELETED";

export type PackPublicationState = "DRAFT" | "PUBLISHED" | "WITHDRAWN";

export type StickerLocale = {
  lang: "es" | "dom";
  name: string;
  keywords: string[];
  synonyms: string[];
};

export type ManageSticker = {
  id: string;
  status: string;
  publicationState: StickerPublicationState;
  catalogRevision: number;
  mediaRevision: number;
  mediaLocked: boolean;
  name: string;
  names: { es: string; dom: string };
  tags: string[];
  locales: StickerLocale[];
  idMedia: string | null;
  idThumbnailMedia: string | null;
  previewUrl: string | null;
  mediaUrl: string | null;
  mediaPrivate?: boolean;
  categoryIds: string[];
  packIds: string[];
  validated: boolean;
  createDate: string;
  updateDate: string;
};

export type ManagePack = {
  id: string;
  slug: string;
  names: { es: string; dom: string };
  name: string;
  idCoverSticker: string | null;
  coverPreviewUrl: string | null;
  sortOrder: number;
  stickerCount: number;
  publicationState: PackPublicationState;
  catalogRevision: number;
  categoryIds: string[];
  stickerIds: string[];
};

export type ManageCategory = {
  id: string;
  slug: string;
  names: { es: string; dom: string };
  name: string;
  sortOrder: number;
  publicationState: PackPublicationState;
  catalogRevision: number;
};

export type UploadTicket = {
  uploadId: string;
  uploadUrl: string;
  objectKey: string;
  expiresAt: string;
};

export type CatalogConflict = {
  message: "revision_conflict";
  catalogRevision: number;
  current: ManageSticker | ManagePack | ManageCategory;
};

export type AdminStickerQuery = {
  q?: string;
  state?: string;
  packId?: string;
  categoryId?: string;
  skip?: number;
  limit?: number;
};

export type AdminStickerPage = {
  items: ManageSticker[];
  total: number;
  skip: number;
  limit: number;
  hasMore: boolean;
};

export const STICKERS_REAL_UPLOAD_ENABLED = false;
export const STICKERS_SIMULATED_MODE = true;
export const STICKERS_PAGE_SIZE = 24;

export const MAX_UPLOAD_BYTES = 1024 * 1024;
export const MIN_SIDE = 256;
export const MAX_SIDE = 2048;
