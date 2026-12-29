import {
  AdminStickerPage,
  AdminStickerQuery,
  ManageCategory,
  ManagePack,
  ManageSticker,
  PackPublicationState,
  STICKERS_PAGE_SIZE,
  StickerLocale,
  StickerPublicationState,
  UploadTicket,
} from "../../Models/Stickers/StickerManageModel";

export type SimError = {
  status: number;
  message: string;
  catalogRevision?: number;
  current?: ManageSticker | ManagePack | ManageCategory;
};

const nowIso = () => new Date().toISOString();
const uid = (prefix: string) =>
  `${prefix}-${Math.random().toString(16).slice(2, 10)}${Date.now().toString(16).slice(-4)}`;

const emptyLocales = (): StickerLocale[] => [
  { lang: "es", name: "", keywords: [], synonyms: [] },
  { lang: "dom", name: "", keywords: [], synonyms: [] },
];

const thumb = (label: string, hue: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" rx="24" fill="hsl(${hue} 70% 62%)"/><text x="64" y="72" text-anchor="middle" font-size="18" fill="#fff" font-family="sans-serif">${label}</text></svg>`,
  )}`;

type UploadRow = {
  uploadId: string;
  stickerId: string;
  status: "PENDING" | "PUT" | "CONFIRMED" | "REJECTED" | "EXPIRED";
  expiresAt: number;
  putDone: boolean;
  confirmShouldFailOnce: boolean;
};

export class StickersSimulatedCatalog {
  stickers: ManageSticker[] = [];
  packs: ManagePack[] = [];
  categories: ManageCategory[] = [];
  uploads: UploadRow[] = [];
  nextNetworkError: string | null = null;
  publishCalls = 0;

  constructor(private persist = false) {
    if (!(this.persist && this.restore())) {
      this.seed();
    }
  }

  private restore(): boolean {
    try {
      const raw = sessionStorage.getItem("stickers-4b1-sim");
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.stickers) || parsed.stickers.length === 0) return false;
      this.stickers = parsed.stickers;
      this.packs = parsed.packs || [];
      this.categories = parsed.categories || [];
      this.uploads = parsed.uploads || [];
      return true;
    } catch {
      return false;
    }
  }

  persistNow() {
    if (!this.persist) return;
    try {
      sessionStorage.setItem(
        "stickers-4b1-sim",
        JSON.stringify({
          stickers: this.stickers,
          packs: this.packs,
          categories: this.categories,
          uploads: this.uploads,
        }),
      );
    } catch {
      // Isolated harness only; ignore quota errors.
    }
  }

  seed() {
    const catSaludos: ManageCategory = {
      id: "cat-saludos",
      slug: "saludos",
      names: { es: "Saludos", dom: "Saludos" },
      name: "Saludos",
      sortOrder: 1,
      publicationState: "PUBLISHED",
      catalogRevision: 2,
    };
    const catFiesta: ManageCategory = {
      id: "cat-fiesta",
      slug: "fiesta",
      names: { es: "Fiesta", dom: "Coro" },
      name: "Fiesta",
      sortOrder: 2,
      publicationState: "DRAFT",
      catalogRevision: 1,
    };
    this.categories = [catSaludos, catFiesta];

    this.stickers = [
      this.makeSticker({
        id: "stk-klk",
        publicationState: "PUBLISHED",
        status: "ACTIVE",
        names: { es: "Qué lo qué", dom: "Klk" },
        tags: ["saludo"],
        locales: [
          { lang: "es", name: "Qué lo qué", keywords: ["saludo"], synonyms: ["que lo que"] },
          { lang: "dom", name: "Klk", keywords: ["klk"], synonyms: ["klk", "qlq"] },
        ],
        packIds: ["pack-do"],
        categoryIds: ["cat-saludos"],
        previewUrl: thumb("KLK", 210),
        mediaLocked: true,
        validated: true,
        catalogRevision: 4,
        mediaRevision: 1,
      }),
      this.makeSticker({
        id: "stk-draft",
        publicationState: "DRAFT",
        status: "DRAFT",
        names: { es: "Borrador nuevo", dom: "Borrador" },
        tags: ["nuevo"],
        packIds: [],
        categoryIds: ["cat-fiesta"],
        previewUrl: null,
        validated: false,
        catalogRevision: 1,
      }),
      this.makeSticker({
        id: "stk-valid",
        publicationState: "DRAFT",
        status: "DRAFT",
        names: { es: "Feliz cumpleaños", dom: "Feliz cumple" },
        tags: ["fiesta"],
        locales: [
          { lang: "es", name: "Feliz cumpleaños", keywords: ["cumple"], synonyms: ["feliz cumple"] },
          { lang: "dom", name: "Feliz cumple", keywords: ["cumple"], synonyms: ["feliz cumpleanos"] },
        ],
        packIds: ["pack-do", "pack-fiesta"],
        categoryIds: ["cat-fiesta"],
        previewUrl: thumb("FC", 330),
        validated: true,
        catalogRevision: 3,
        mediaRevision: 1,
      }),
      this.makeSticker({
        id: "stk-withdrawn",
        publicationState: "WITHDRAWN",
        status: "DISABLED",
        names: { es: "Retirado", dom: "Retirado" },
        packIds: ["pack-do"],
        previewUrl: thumb("RET", 30),
        mediaLocked: true,
        validated: true,
        catalogRevision: 5,
        mediaRevision: 1,
      }),
      this.makeSticker({
        id: "stk-blocked",
        publicationState: "BLOCKED",
        status: "BLOCKED",
        names: { es: "Bloqueado", dom: "Bloqueado" },
        packIds: [],
        previewUrl: thumb("BLK", 0),
        mediaLocked: true,
        validated: true,
        catalogRevision: 6,
        mediaRevision: 1,
      }),
    ];

    for (let i = 1; i <= 210; i += 1) {
      this.stickers.push(
        this.makeSticker({
          id: `stk-page-${i}`,
          names: {
            es: i === 201 ? "ZetaMasAlla201" : `Catalogo ${i}`,
            dom: i === 201 ? "Zeta201" : `Cat ${i}`,
          },
          tags: i === 201 ? ["masalla"] : ["pagina"],
          locales: [
            {
              lang: "es",
              name: i === 201 ? "ZetaMasAlla201" : `Catalogo ${i}`,
              keywords: i === 201 ? ["zeta"] : [],
              synonyms: i === 201 ? ["masalla201"] : [],
            },
            { lang: "dom", name: i === 201 ? "Zeta201" : `Cat ${i}`, keywords: [], synonyms: [] },
          ],
        }),
      );
    }

    this.packs = [
      {
        id: "pack-do",
        slug: "dominicanos",
        names: { es: "Dominicanos", dom: "Dominicanos" },
        name: "Dominicanos",
        idCoverSticker: "stk-klk",
        coverPreviewUrl: thumb("KLK", 210),
        sortOrder: 1,
        stickerCount: 3,
        publicationState: "PUBLISHED",
        catalogRevision: 3,
        categoryIds: ["cat-saludos"],
        stickerIds: ["stk-klk", "stk-valid", "stk-withdrawn"],
      },
      {
        id: "pack-fiesta",
        slug: "fiesta",
        names: { es: "Fiesta", dom: "Coro" },
        name: "Fiesta",
        idCoverSticker: "stk-valid",
        coverPreviewUrl: thumb("FC", 330),
        sortOrder: 2,
        stickerCount: 1,
        publicationState: "DRAFT",
        catalogRevision: 1,
        categoryIds: ["cat-fiesta"],
        stickerIds: ["stk-valid"],
      },
    ];
  }

  private makeSticker(partial: Partial<ManageSticker> & { id: string; names: { es: string; dom: string } }): ManageSticker {
    return {
      status: "DRAFT",
      publicationState: "DRAFT",
      catalogRevision: 1,
      mediaRevision: 0,
      mediaLocked: false,
      tags: [],
      locales: emptyLocales(),
      idMedia: partial.validated ? `${partial.id}-media` : null,
      idThumbnailMedia: partial.validated ? `${partial.id}-preview` : null,
      previewUrl: null,
      mediaUrl: partial.validated ? partial.previewUrl || null : null,
      categoryIds: [],
      packIds: [],
      validated: false,
      createDate: nowIso(),
      updateDate: nowIso(),
      ...partial,
      name: partial.names.es,
    };
  }

  private failNetwork() {
    if (this.nextNetworkError) {
      const message = this.nextNetworkError;
      this.nextNetworkError = null;
      const err: SimError = { status: 0, message };
      throw err;
    }
  }

  private conflict(current: ManageSticker | ManagePack | ManageCategory): never {
    const err: SimError = {
      status: 409,
      message: "revision_conflict",
      catalogRevision: current.catalogRevision,
      current,
    };
    throw err;
  }

  listStickers(filters?: {
    q?: string;
    state?: string;
    packId?: string;
    categoryId?: string;
  }): ManageSticker[] {
    this.failNetwork();
    const q = String(filters?.q || "")
      .trim()
      .toLowerCase();
    return this.stickers.filter((row) => {
      if (filters?.state && filters.state !== "all" && row.publicationState !== filters.state) {
        return false;
      }
      if (filters?.packId && !row.packIds.includes(filters.packId)) return false;
      if (filters?.categoryId && !row.categoryIds.includes(filters.categoryId)) return false;
      if (!q) return true;
      const hay = [
        row.names.es,
        row.names.dom,
        ...row.tags,
        ...row.locales.flatMap((l) => [l.name, ...l.keywords, ...l.synonyms]),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }

  listStickersPage(query: AdminStickerQuery = {}): AdminStickerPage {
    const filtered = this.listStickers({
      q: query.q,
      state: query.state,
      packId: query.packId,
      categoryId: query.categoryId,
    });
    const skip = Math.max(0, query.skip || 0);
    const limit = query.limit && query.limit > 0 ? query.limit : STICKERS_PAGE_SIZE;
    const items = filtered.slice(skip, skip + limit);
    return {
      items,
      total: filtered.length,
      skip,
      limit,
      hasMore: skip + items.length < filtered.length,
    };
  }

  getSticker(id: string): ManageSticker {
    this.failNetwork();
    const row = this.stickers.find((s) => s.id === id);
    if (!row) throw { status: 404, message: "not_found" } as SimError;
    return { ...row, packIds: [...row.packIds], locales: row.locales.map((l) => ({ ...l })) };
  }

  createDraft(input: {
    names: { es: string; dom: string };
    tags: string[];
    locales: StickerLocale[];
    categoryIds: string[];
    packIds: string[];
  }): ManageSticker {
    this.failNetwork();
    if (!input.names.es.trim()) throw { status: 400, message: "validation" } as SimError;
    const row = this.makeSticker({
      id: uid("stk"),
      names: input.names,
      tags: input.tags,
      locales: input.locales,
      categoryIds: input.categoryIds,
      packIds: input.packIds,
    });
    this.stickers.unshift(row);
    this.syncPackMembership(row);
    this.persistNow();
    return this.getSticker(row.id);
  }

  updateDraft(
    id: string,
    input: {
      names?: { es: string; dom: string };
      tags?: string[];
      locales?: StickerLocale[];
      categoryIds?: string[];
      catalogRevision: number;
    },
  ): ManageSticker {
    this.failNetwork();
    const row = this.stickers.find((s) => s.id === id);
    if (!row) throw { status: 404, message: "not_found" } as SimError;
    if (input.catalogRevision !== row.catalogRevision) this.conflict(row);
    if (input.names) {
      row.names = input.names;
      row.name = input.names.es;
    }
    if (input.tags) row.tags = input.tags;
    if (input.locales) row.locales = input.locales;
    if (input.categoryIds) row.categoryIds = input.categoryIds;
    row.catalogRevision += 1;
    row.updateDate = nowIso();
    this.persistNow();
    return this.getSticker(id);
  }

  requestUpload(stickerId: string, opts?: { replace?: boolean; expired?: boolean }): UploadTicket {
    this.failNetwork();
    const row = this.stickers.find((s) => s.id === stickerId);
    if (!row) throw { status: 404, message: "not_found" } as SimError;
    if (row.mediaLocked || row.publicationState === "PUBLISHED") {
      throw { status: 403, message: "forbidden" } as SimError;
    }
    const uploadId = uid("up");
    const expiresAt = Date.now() + (opts?.expired ? -1000 : 10 * 60 * 1000);
    this.uploads.push({
      uploadId,
      stickerId,
      status: opts?.expired ? "EXPIRED" : "PENDING",
      expiresAt,
      putDone: false,
      confirmShouldFailOnce: false,
    });
    return {
      uploadId,
      uploadUrl: `https://r2.simulated.local/${uploadId}`,
      objectKey: `media/system/stickers/${uploadId}/original`,
      expiresAt: new Date(expiresAt).toISOString(),
    };
  }

  markPut(uploadId: string, failConfirmOnce = false) {
    const upload = this.uploads.find((u) => u.uploadId === uploadId);
    if (!upload) throw { status: 404, message: "not_found" } as SimError;
    if (upload.expiresAt < Date.now() || upload.status === "EXPIRED") {
      throw { status: 403, message: "expired_url" } as SimError;
    }
    upload.putDone = true;
    upload.status = "PUT";
    upload.confirmShouldFailOnce = failConfirmOnce;
  }

  confirmUpload(uploadId: string): ManageSticker {
    this.failNetwork();
    const upload = this.uploads.find((u) => u.uploadId === uploadId);
    if (!upload) throw { status: 404, message: "not_found" } as SimError;
    if (upload.status === "CONFIRMED") {
      return this.getSticker(upload.stickerId);
    }
    if (!upload.putDone) throw { status: 400, message: "validation" } as SimError;
    if (upload.confirmShouldFailOnce) {
      upload.confirmShouldFailOnce = false;
      throw { status: 502, message: "confirm_failed" } as SimError;
    }
    const row = this.stickers.find((s) => s.id === upload.stickerId)!;
    if (row.mediaLocked) throw { status: 403, message: "forbidden" } as SimError;
    row.validated = true;
    row.previewUrl = thumb("OK", 150);
    row.mediaUrl = row.previewUrl;
    row.idMedia = `${row.id}-media`;
    row.idThumbnailMedia = `${row.id}-preview`;
    row.mediaRevision += 1;
    row.catalogRevision += 1;
    row.updateDate = nowIso();
    upload.status = "CONFIRMED";
    this.persistNow();
    return this.getSticker(row.id);
  }

  publishSticker(id: string, catalogRevision: number): ManageSticker {
    this.failNetwork();
    this.publishCalls += 1;
    const row = this.stickers.find((s) => s.id === id);
    if (!row) throw { status: 404, message: "not_found" } as SimError;
    if (catalogRevision !== row.catalogRevision) this.conflict(row);
    if (!row.validated || !row.previewUrl || !row.names.es) {
      throw { status: 400, message: "not_validated" } as SimError;
    }
    row.status = "ACTIVE";
    row.publicationState = "PUBLISHED";
    row.mediaLocked = true;
    row.catalogRevision += 1;
    row.updateDate = nowIso();
    this.persistNow();
    return this.getSticker(id);
  }

  withdrawSticker(id: string, catalogRevision: number): ManageSticker {
    return this.transition(id, catalogRevision, "WITHDRAWN", "DISABLED");
  }

  blockSticker(id: string, catalogRevision: number): ManageSticker {
    return this.transition(id, catalogRevision, "BLOCKED", "BLOCKED");
  }

  unblockSticker(id: string, catalogRevision: number): ManageSticker {
    return this.transition(id, catalogRevision, "WITHDRAWN", "DISABLED");
  }

  private transition(
    id: string,
    catalogRevision: number,
    publicationState: StickerPublicationState,
    status: string,
  ): ManageSticker {
    this.failNetwork();
    const row = this.stickers.find((s) => s.id === id);
    if (!row) throw { status: 404, message: "not_found" } as SimError;
    if (catalogRevision !== row.catalogRevision) this.conflict(row);
    row.publicationState = publicationState;
    row.status = status;
    row.catalogRevision += 1;
    row.updateDate = nowIso();
    this.persistNow();
    return this.getSticker(id);
  }

  setStickerPacks(id: string, packIds: string[], catalogRevision: number): ManageSticker {
    this.failNetwork();
    const row = this.stickers.find((s) => s.id === id);
    if (!row) throw { status: 404, message: "not_found" } as SimError;
    if (catalogRevision !== row.catalogRevision) this.conflict(row);
    row.packIds = [...packIds];
    row.catalogRevision += 1;
    this.syncPackMembership(row);
    this.persistNow();
    return this.getSticker(id);
  }

  private syncPackMembership(sticker: ManageSticker) {
    for (const pack of this.packs) {
      const has = sticker.packIds.includes(pack.id);
      const listed = pack.stickerIds.includes(sticker.id);
      if (has && !listed) pack.stickerIds.push(sticker.id);
      if (!has && listed) pack.stickerIds = pack.stickerIds.filter((id) => id !== sticker.id);
      pack.stickerCount = pack.stickerIds.length;
    }
  }

  listPacks(): ManagePack[] {
    this.failNetwork();
    return this.packs
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((p) => ({ ...p, stickerIds: [...p.stickerIds] }));
  }

  upsertPack(input: Partial<ManagePack> & { slug: string; names: { es: string; dom: string } }): ManagePack {
    this.failNetwork();
    if (input.id) {
      const pack = this.packs.find((p) => p.id === input.id);
      if (!pack) throw { status: 404, message: "not_found" } as SimError;
      if (input.catalogRevision !== pack.catalogRevision) this.conflict(pack);
      pack.names = input.names;
      pack.name = input.names.es;
      pack.slug = input.slug;
      pack.sortOrder = input.sortOrder ?? pack.sortOrder;
      pack.categoryIds = input.categoryIds ?? pack.categoryIds;
      pack.idCoverSticker = input.idCoverSticker ?? pack.idCoverSticker;
      const cover = this.stickers.find((s) => s.id === pack.idCoverSticker);
      pack.coverPreviewUrl = cover?.previewUrl || pack.coverPreviewUrl;
      pack.catalogRevision += 1;
      return { ...pack };
    }
    const pack: ManagePack = {
      id: uid("pack"),
      slug: input.slug,
      names: input.names,
      name: input.names.es,
      idCoverSticker: input.idCoverSticker || null,
      coverPreviewUrl: null,
      sortOrder: input.sortOrder ?? this.packs.length + 1,
      stickerCount: 0,
      publicationState: "DRAFT",
      catalogRevision: 1,
      categoryIds: input.categoryIds || [],
      stickerIds: [],
    };
    this.packs.push(pack);
    return { ...pack };
  }

  publishPack(id: string, catalogRevision: number): ManagePack {
    return this.transitionPack(id, catalogRevision, "PUBLISHED");
  }

  withdrawPack(id: string, catalogRevision: number): ManagePack {
    return this.transitionPack(id, catalogRevision, "WITHDRAWN");
  }

  private transitionPack(id: string, catalogRevision: number, state: PackPublicationState): ManagePack {
    this.failNetwork();
    const pack = this.packs.find((p) => p.id === id);
    if (!pack) throw { status: 404, message: "not_found" } as SimError;
    if (catalogRevision !== pack.catalogRevision) this.conflict(pack);
    pack.publicationState = state;
    pack.catalogRevision += 1;
    return { ...pack };
  }

  listCategories(): ManageCategory[] {
    this.failNetwork();
    return this.categories
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((c) => ({ ...c }));
  }

  upsertCategory(
    input: Partial<ManageCategory> & { slug: string; names: { es: string; dom: string } },
  ): ManageCategory {
    this.failNetwork();
    if (input.id) {
      const category = this.categories.find((c) => c.id === input.id);
      if (!category) throw { status: 404, message: "not_found" } as SimError;
      if (input.catalogRevision !== category.catalogRevision) this.conflict(category);
      category.names = input.names;
      category.name = input.names.es;
      category.slug = input.slug;
      category.sortOrder = input.sortOrder ?? category.sortOrder;
      category.catalogRevision += 1;
      return { ...category };
    }
    const category: ManageCategory = {
      id: uid("cat"),
      slug: input.slug,
      names: input.names,
      name: input.names.es,
      sortOrder: input.sortOrder ?? this.categories.length + 1,
      publicationState: "DRAFT",
      catalogRevision: 1,
    };
    this.categories.push(category);
    return { ...category };
  }

  publishCategory(id: string, catalogRevision: number): ManageCategory {
    return this.transitionCategory(id, catalogRevision, "PUBLISHED");
  }

  withdrawCategory(id: string, catalogRevision: number): ManageCategory {
    return this.transitionCategory(id, catalogRevision, "WITHDRAWN");
  }

  private transitionCategory(
    id: string,
    catalogRevision: number,
    state: PackPublicationState,
  ): ManageCategory {
    this.failNetwork();
    const category = this.categories.find((c) => c.id === id);
    if (!category) throw { status: 404, message: "not_found" } as SimError;
    if (catalogRevision !== category.catalogRevision) this.conflict(category);
    category.publicationState = state;
    category.catalogRevision += 1;
    return { ...category };
  }
}

export const stickersSimulatedCatalog = new StickersSimulatedCatalog(true);
