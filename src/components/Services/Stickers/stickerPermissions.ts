import { Permissions } from "../../constants/Permissions";

export const canViewStickers = (granted: string[]) =>
  granted.includes(Permissions.MANAGE_STICKERS_VIEW);

export const canCreateStickers = (granted: string[]) =>
  canViewStickers(granted) && granted.includes(Permissions.MANAGE_STICKERS_CREATE);

export const canEditStickers = (granted: string[]) =>
  canViewStickers(granted) && granted.includes(Permissions.MANAGE_STICKERS_EDIT);

export const canPublishStickers = (granted: string[]) =>
  canViewStickers(granted) && granted.includes(Permissions.MANAGE_STICKERS_PUBLISH);

export const canWithdrawStickers = (granted: string[]) =>
  canViewStickers(granted) && granted.includes(Permissions.MANAGE_STICKERS_WITHDRAW);

export const canBlockStickers = (granted: string[]) =>
  canViewStickers(granted) && granted.includes(Permissions.MANAGE_STICKERS_BLOCK);

export const canUploadFirstFile = (granted: string[]) => canCreateStickers(granted);

export const canReplaceDraftFile = (granted: string[]) => canEditStickers(granted);
