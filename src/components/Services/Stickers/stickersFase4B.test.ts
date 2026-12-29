import { Permissions } from "../../constants/Permissions";
import {
  canBlockStickers,
  canCreateStickers,
  canEditStickers,
  canPublishStickers,
  canReplaceDraftFile,
  canUploadFirstFile,
  canViewStickers,
  canWithdrawStickers,
} from "./stickerPermissions";
import { StickersSimulatedCatalog } from "./stickersSimulatedCatalog";
import {
  buildR2PutHeaders,
  sniffStaticImage,
  validateLocalStickerFile,
} from "./stickerFileValidation";
import { STICKERS_REAL_UPLOAD_ENABLED } from "../../Models/Stickers/StickerManageModel";

const png256 = (): Uint8Array => {
  const bytes = new Uint8Array(24);
  bytes[0] = 0x89;
  bytes[1] = 0x50;
  bytes[2] = 0x4e;
  bytes[3] = 0x47;
  return bytes;
};

describe("Stickers Fase 4B", () => {
  it("keeps real uploads blocked", () => {
    expect(STICKERS_REAL_UPLOAD_ENABLED).toBe(false);
  });

  it("enforces permissions per action and p12 does not imply stickers", () => {
    expect(canViewStickers(["p12"])).toBe(false);
    expect(canViewStickers(["p30"])).toBe(true);
    expect(canCreateStickers(["p30"])).toBe(false);
    expect(canCreateStickers(["p30", "p31"])).toBe(true);
    expect(canEditStickers(["p30", "p31"])).toBe(false);
    expect(canEditStickers(["p30", "p32"])).toBe(true);
    expect(canPublishStickers(["p30", "p32"])).toBe(false);
    expect(canPublishStickers(["p30", "p33"])).toBe(true);
    expect(canWithdrawStickers(["p30", "p33"])).toBe(false);
    expect(canWithdrawStickers(["p30", "p34"])).toBe(true);
    expect(canBlockStickers(["p30", "p34"])).toBe(false);
    expect(canBlockStickers(["p30", "p35"])).toBe(true);
    expect(canUploadFirstFile(["p30", "p31"])).toBe(true);
    expect(canReplaceDraftFile(["p30", "p31"])).toBe(false);
    expect(Permissions.MANAGE_STICKERS_VIEW).toBe("p30");
  });

  it("filters catalog by state, pack and category and searches synonyms", () => {
    const catalog = new StickersSimulatedCatalog();
    expect(catalog.listStickers({ state: "DRAFT" }).every((s) => s.publicationState === "DRAFT")).toBe(true);
    expect(catalog.listStickers({ packId: "pack-do" }).some((s) => s.id === "stk-klk")).toBe(true);
    expect(catalog.listStickers({ categoryId: "cat-saludos" }).map((s) => s.id)).toContain("stk-klk");
    expect(catalog.listStickers({ q: "qlq" }).map((s) => s.id)).toContain("stk-klk");
  });

  it("retries confirm with the same uploadId after PUT succeeded", () => {
    const catalog = new StickersSimulatedCatalog();
    const ticket = catalog.requestUpload("stk-draft");
    catalog.markPut(ticket.uploadId, true);
    expect(() => catalog.confirmUpload(ticket.uploadId)).toThrow();
    const confirmed = catalog.confirmUpload(ticket.uploadId);
    expect(confirmed.validated).toBe(true);
    expect(confirmed.publicationState).toBe("DRAFT");
    const again = catalog.confirmUpload(ticket.uploadId);
    expect(again.idMedia).toBe(confirmed.idMedia);
  });

  it("does not publish on upload and refuses to replace a published image", () => {
    const catalog = new StickersSimulatedCatalog();
    const ticket = catalog.requestUpload("stk-draft");
    catalog.markPut(ticket.uploadId);
    const confirmed = catalog.confirmUpload(ticket.uploadId);
    expect(confirmed.publicationState).toBe("DRAFT");
    const published = catalog.publishSticker("stk-valid", 3);
    expect(published.publicationState).toBe("PUBLISHED");
    expect(published.mediaLocked).toBe(true);
    expect(() => catalog.requestUpload("stk-klk")).toThrow();
  });

  it("keeps local edit on concurrent revision conflict", () => {
    const catalog = new StickersSimulatedCatalog();
    catalog.updateDraft("stk-draft", {
      names: { es: "Uno", dom: "Uno" },
      tags: [],
      locales: [],
      categoryIds: [],
      catalogRevision: 1,
    });
    try {
      catalog.updateDraft("stk-draft", {
        names: { es: "Dos", dom: "Dos" },
        tags: [],
        locales: [],
        categoryIds: [],
        catalogRevision: 1,
      });
      throw new Error("expected conflict");
    } catch (error: any) {
      expect(error.status).toBe(409);
      expect(error.message).toBe("revision_conflict");
      expect(error.current.names.es).toBe("Uno");
    }
  });

  it("withdraws without blocking and unblocks into withdrawn", () => {
    const catalog = new StickersSimulatedCatalog();
    const withdrawn = catalog.withdrawSticker("stk-klk", 4);
    expect(withdrawn.publicationState).toBe("WITHDRAWN");
    const blocked = catalog.blockSticker("stk-valid", 3);
    expect(blocked.publicationState).toBe("BLOCKED");
    const unblocked = catalog.unblockSticker("stk-blocked", 6);
    expect(unblocked.publicationState).toBe("WITHDRAWN");
  });

  it("lets a sticker belong to several packs and removes it without deleting", () => {
    const catalog = new StickersSimulatedCatalog();
    const before = catalog.getSticker("stk-valid");
    expect(before.packIds).toEqual(expect.arrayContaining(["pack-do", "pack-fiesta"]));
    const updated = catalog.setStickerPacks("stk-valid", ["pack-fiesta"], before.catalogRevision);
    expect(updated.packIds).toEqual(["pack-fiesta"]);
    expect(catalog.getSticker("stk-valid").id).toBe("stk-valid");
    expect(catalog.listPacks().find((p) => p.id === "pack-do")?.stickerIds).not.toContain("stk-valid");
  });

  it("creates, orders, publishes and withdraws packs and categories", () => {
    const catalog = new StickersSimulatedCatalog();
    const pack = catalog.upsertPack({
      slug: "nuevo",
      names: { es: "Nuevo", dom: "Nuevo" },
      sortOrder: 9,
      idCoverSticker: "stk-klk",
    });
    expect(pack.publicationState).toBe("DRAFT");
    const published = catalog.publishPack(pack.id, pack.catalogRevision);
    expect(published.publicationState).toBe("PUBLISHED");
    const withdrawn = catalog.withdrawPack(pack.id, published.catalogRevision);
    expect(withdrawn.publicationState).toBe("WITHDRAWN");
    const category = catalog.upsertCategory({
      slug: "coro",
      names: { es: "Coro", dom: "Coro" },
      sortOrder: 3,
    });
    expect(catalog.publishCategory(category.id, category.catalogRevision).publicationState).toBe("PUBLISHED");
  });

  it("surfaces network errors without mutating catalog", () => {
    const catalog = new StickersSimulatedCatalog();
    catalog.nextNetworkError = "network_down";
    expect(() => catalog.listStickers()).toThrow();
    expect(catalog.listStickers().length).toBeGreaterThan(0);
  });

  it("rejects oversized or non PNG/WebP files and never puts JWTs on the R2 host", () => {
    expect(sniffStaticImage(png256())).toBe("png");
    expect(
      validateLocalStickerFile({ name: "a.gif", type: "image/gif", size: 10 }, new Uint8Array([1, 2, 3])).ok,
    ).toBe(false);
    expect(
      validateLocalStickerFile(
        { name: "a.png", type: "image/png", size: 2 * 1024 * 1024 },
        png256(),
      ).ok,
    ).toBe(false);
    expect(
      validateLocalStickerFile({ name: "a.png", type: "image/png", size: 24 }, png256(), 64, 64).ok,
    ).toBe(false);
    const headers = buildR2PutHeaders("image/png");
    expect(headers.Authorization).toBeUndefined();
    expect(headers["X-Aycoro-Token"]).toBeUndefined();
    expect(Object.keys(headers)).toEqual(["Content-Type"]);
  });

  it("rejects expired upload URLs", () => {
    const catalog = new StickersSimulatedCatalog();
    const ticket = catalog.requestUpload("stk-draft", { expired: true });
    expect(() => catalog.markPut(ticket.uploadId)).toThrow();
  });
});
