import { StickersSimulatedCatalog } from "./stickersSimulatedCatalog";
import { canUploadFirstFile, canReplaceDraftFile } from "./stickerPermissions";
import { STICKERS_REAL_UPLOAD_ENABLED } from "../../Models/Stickers/StickerManageModel";

describe("Stickers Fase 4B.1", () => {
  it("keeps real upload blocked", () => {
    expect(STICKERS_REAL_UPLOAD_ENABLED).toBe(false);
  });

  it("does not treat p31 and p32 as interchangeable for first upload", () => {
    expect(canUploadFirstFile(["p30", "p32"])).toBe(false);
    expect(canUploadFirstFile(["p30", "p31"])).toBe(true);
    expect(canReplaceDraftFile(["p30", "p31"])).toBe(false);
    expect(canReplaceDraftFile(["p30", "p32"])).toBe(true);
  });

  it("finds a sticker beyond the first 200 and pages the catalog", () => {
    const catalog = new StickersSimulatedCatalog();
    const first = catalog.listStickersPage({ skip: 0, limit: 24 });
    expect(first.items.length).toBe(24);
    expect(first.total).toBeGreaterThan(200);
    expect(first.items.some((row) => row.names.es === "ZetaMasAlla201")).toBe(false);
    const found = catalog.listStickersPage({ q: "ZetaMasAlla201", limit: 24 });
    expect(found.items.map((row) => row.id)).toContain("stk-page-201");
  });

  it("preserves tags, synonyms and associations when only the name changes", () => {
    const catalog = new StickersSimulatedCatalog();
    const created = catalog.createDraft({
      names: { es: "Original", dom: "Orig" },
      tags: ["saludo", "klk"],
      locales: [
        { lang: "es", name: "Original", keywords: ["hola"], synonyms: ["que lo que"] },
        { lang: "dom", name: "Orig", keywords: ["klk"], synonyms: ["qlq"] },
      ],
      categoryIds: ["cat-saludos"],
      packIds: ["pack-do"],
    });
    const reloaded = catalog.getSticker(created.id);
    const renamed = catalog.updateDraft(created.id, {
      names: { es: "SoloNombre", dom: "Orig" },
      catalogRevision: reloaded.catalogRevision,
    });
    expect(renamed.names.es).toBe("SoloNombre");
    expect(renamed.tags).toEqual(["saludo", "klk"]);
    expect(renamed.locales.find((l) => l.lang === "dom")?.synonyms).toEqual(["qlq"]);
    expect(renamed.categoryIds).toEqual(["cat-saludos"]);
    expect(renamed.packIds).toEqual(["pack-do"]);
  });

  it("clears tags only when the admin sends an empty list", () => {
    const catalog = new StickersSimulatedCatalog();
    const created = catalog.createDraft({
      names: { es: "Clear", dom: "Clear" },
      tags: ["keep"],
      locales: [
        { lang: "es", name: "Clear", keywords: ["k"], synonyms: ["s"] },
        { lang: "dom", name: "Clear", keywords: [], synonyms: [] },
      ],
      categoryIds: ["cat-fiesta"],
      packIds: [],
    });
    const omitted = catalog.updateDraft(created.id, {
      names: { es: "Clear2", dom: "Clear" },
      catalogRevision: created.catalogRevision,
    });
    expect(omitted.tags).toEqual(["keep"]);
    const cleared = catalog.updateDraft(created.id, {
      tags: [],
      catalogRevision: omitted.catalogRevision,
    });
    expect(cleared.tags).toEqual([]);
    expect(cleared.locales[0].synonyms).toEqual(["s"]);
  });

  it("surfaces a failed list as an error instead of an empty catalog", () => {
    const catalog = new StickersSimulatedCatalog();
    catalog.nextNetworkError = "network_down";
    expect(() => catalog.listStickersPage()).toThrow();
    const page = catalog.listStickersPage();
    expect(page.items.length).toBeGreaterThan(0);
    expect(page.total).toBeGreaterThan(0);
  });
});
