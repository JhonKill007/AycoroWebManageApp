import { ManageSticker } from "../../Models/Stickers/StickerManageModel";

export const publicPreviewUrl = (sticker: ManageSticker | null | undefined): string | null =>
  sticker?.previewUrl ? sticker.previewUrl : null;

export const needsPrivatePreview = (sticker: ManageSticker | null | undefined): boolean => {
  if (!sticker || publicPreviewUrl(sticker)) return false;
  return !!(sticker.validated || sticker.mediaPrivate || sticker.idMedia);
};

export const canPublishValidatedDraft = (
  sticker: ManageSticker | null | undefined,
  previewSrc: string | null | undefined,
  canPublish: boolean,
): boolean =>
  !!canPublish &&
  sticker?.publicationState === "DRAFT" &&
  !!sticker.validated &&
  !!previewSrc;
