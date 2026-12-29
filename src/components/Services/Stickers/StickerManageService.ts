import {
  AdminStickerPage,
  AdminStickerQuery,
  ManageCategory,
  ManagePack,
  ManageSticker,
  STICKERS_PAGE_SIZE,
  STICKERS_SIMULATED_MODE,
  StickerLocale,
  UploadTicket,
} from "../../Models/Stickers/StickerManageModel";
import { stickersSimulatedCatalog } from "./stickersSimulatedCatalog";
import { buildR2PutHeaders } from "./stickerFileValidation";
import {
  StickerHttpRequest,
  StickerHttpTransport,
  StickerMediaKind,
  createDefaultStickersTransport,
  resolveStickersManageApiUrl,
} from "./stickerManageHttp";

const asSticker = (row: any): ManageSticker => ({
  id: String(row?.id || ""),
  status: String(row?.status || ""),
  publicationState: row?.publicationState || "DRAFT",
  catalogRevision: Number(row?.catalogRevision || 0),
  mediaRevision: Number(row?.mediaRevision || 0),
  mediaLocked: !!row?.mediaLocked,
  name: String(row?.name || row?.names?.es || ""),
  names: {
    es: String(row?.names?.es || row?.name || ""),
    dom: String(row?.names?.dom || ""),
  },
  tags: Array.isArray(row?.tags) ? row.tags : [],
  locales: Array.isArray(row?.locales) ? row.locales : [],
  idMedia: row?.idMedia || null,
  idThumbnailMedia: row?.idThumbnailMedia || null,
  previewUrl: row?.previewUrl || null,
  mediaUrl: row?.mediaUrl || null,
  mediaPrivate: !!row?.mediaPrivate,
  categoryIds: Array.isArray(row?.categoryIds) ? row.categoryIds : [],
  packIds: Array.isArray(row?.packIds) ? row.packIds : [],
  validated: !!row?.validated,
  createDate: String(row?.createDate || ""),
  updateDate: String(row?.updateDate || ""),
});

const asPack = (row: any): ManagePack => ({
  id: String(row?.id || ""),
  slug: String(row?.slug || ""),
  names: {
    es: String(row?.names?.es || row?.name || ""),
    dom: String(row?.names?.dom || ""),
  },
  name: String(row?.name || row?.names?.es || ""),
  idCoverSticker: row?.idCoverSticker || null,
  coverPreviewUrl: row?.coverPreviewUrl || null,
  sortOrder: Number(row?.sortOrder || 0),
  stickerCount: Number(row?.stickerCount || 0),
  publicationState: row?.publicationState || "DRAFT",
  catalogRevision: Number(row?.catalogRevision || 0),
  categoryIds: Array.isArray(row?.categoryIds) ? row.categoryIds : [],
  stickerIds: Array.isArray(row?.stickerIds) ? row.stickerIds : [],
});

const asCategory = (row: any): ManageCategory => ({
  id: String(row?.id || ""),
  slug: String(row?.slug || ""),
  names: {
    es: String(row?.names?.es || row?.name || ""),
    dom: String(row?.names?.dom || ""),
  },
  name: String(row?.name || row?.names?.es || ""),
  sortOrder: Number(row?.sortOrder || 0),
  publicationState: row?.publicationState || "DRAFT",
  catalogRevision: Number(row?.catalogRevision || 0),
});

class StickerManageService {
  simulated = STICKERS_SIMULATED_MODE;
  manageApiUrl: string | null = null;
  transport: StickerHttpTransport | null = null;

  resetHttpOverrides() {
    this.simulated = STICKERS_SIMULATED_MODE;
    this.manageApiUrl = null;
    this.transport = null;
  }

  private resolveApiUrl(): string {
    if (this.manageApiUrl !== null) {
      return resolveStickersManageApiUrl(this.manageApiUrl);
    }
    return resolveStickersManageApiUrl(process.env.REACT_APP_MANAGE_API_URL);
  }

  private async request(req: StickerHttpRequest) {
    const baseUrl = this.resolveApiUrl();
    const transport =
      this.transport ||
      createDefaultStickersTransport(() => baseUrl);
    return transport(req);
  }

  async listStickers(query: AdminStickerQuery = {}): Promise<AdminStickerPage> {
    if (this.simulated) return stickersSimulatedCatalog.listStickersPage(query);
    const response = await this.request({
      method: "GET",
      path: "/api/stickers",
      params: {
        q: query.q,
        state: query.state && query.state !== "all" ? query.state : undefined,
        packId: query.packId || undefined,
        categoryId: query.categoryId || undefined,
        skip: query.skip ?? 0,
        limit: query.limit ?? STICKERS_PAGE_SIZE,
      },
    });
    const page = response.data?.data;
    if (!page || !Array.isArray(page.items)) {
      throw { status: 502, message: "catalog_query_failed" };
    }
    return {
      items: page.items.map(asSticker),
      total: Number(page.total || 0),
      skip: Number(page.skip || 0),
      limit: Number(page.limit || STICKERS_PAGE_SIZE),
      hasMore: !!page.hasMore,
    };
  }

  async getSticker(id: string): Promise<ManageSticker> {
    if (this.simulated) return stickersSimulatedCatalog.getSticker(id);
    const response = await this.request({
      method: "GET",
      path: `/api/stickers/${encodeURIComponent(id)}`,
    });
    return asSticker(response.data?.data);
  }

  async getPrivatePreview(id: string, kind: StickerMediaKind = "preview"): Promise<Blob> {
    if (this.simulated) {
      throw { status: 400, message: "simulated_preview_uses_public_url" };
    }
    const response = await this.request({
      method: "GET",
      path: `/api/stickers/${encodeURIComponent(id)}/media`,
      params: { kind },
      responseType: "blob",
    });
    if (!response.data) {
      throw { status: 502, message: "preview_bytes_missing" };
    }
    return response.data as Blob;
  }

  async createDraft(body: {
    names: { es: string; dom: string };
    tags: string[];
    locales: StickerLocale[];
    categoryIds: string[];
    packIds: string[];
  }): Promise<ManageSticker> {
    if (this.simulated) return stickersSimulatedCatalog.createDraft(body);
    const response = await this.request({ method: "POST", path: "/api/stickers", body });
    return asSticker(response.data?.data);
  }

  async updateDraft(
    id: string,
    body: {
      names?: { es: string; dom: string };
      tags?: string[];
      locales?: StickerLocale[];
      categoryIds?: string[];
      catalogRevision: number;
    },
  ): Promise<ManageSticker> {
    if (this.simulated) return stickersSimulatedCatalog.updateDraft(id, body);
    const response = await this.request({
      method: "PUT",
      path: `/api/stickers/${encodeURIComponent(id)}`,
      body,
    });
    return asSticker(response.data?.data);
  }

  async requestUpload(
    id: string,
    body: { contentType: string; size: number; replace: boolean; idempotencyKey: string },
  ): Promise<UploadTicket> {
    if (this.simulated) {
      return stickersSimulatedCatalog.requestUpload(id, { replace: body.replace });
    }
    const response = await this.request({
      method: "POST",
      path: `/api/stickers/${encodeURIComponent(id)}/uploads`,
      body,
    });
    return response.data?.data;
  }

  async putSignedFile(
    ticket: UploadTicket,
    file: Blob,
    contentType: string,
    onProgress?: (pct: number) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    if (this.simulated) {
      onProgress?.(40);
      if (signal?.aborted) throw { status: 0, message: "cancelled" };
      stickersSimulatedCatalog.markPut(ticket.uploadId);
      onProgress?.(100);
      return;
    }
    await fetch(ticket.uploadUrl, {
      method: "PUT",
      headers: buildR2PutHeaders(contentType),
      body: file,
      signal,
    }).then((response) => {
      if (!response.ok) {
        throw { status: response.status, message: "upload_failed" };
      }
      onProgress?.(100);
    });
  }

  async confirmUpload(uploadId: string, idempotencyKey: string): Promise<ManageSticker> {
    if (this.simulated) return stickersSimulatedCatalog.confirmUpload(uploadId);
    const response = await this.request({
      method: "POST",
      path: `/api/stickers/uploads/${encodeURIComponent(uploadId)}/confirm`,
      body: { idempotencyKey },
    });
    return asSticker(response.data?.data);
  }

  async publish(id: string, catalogRevision: number): Promise<ManageSticker> {
    if (this.simulated) return stickersSimulatedCatalog.publishSticker(id, catalogRevision);
    const response = await this.request({
      method: "POST",
      path: `/api/stickers/${encodeURIComponent(id)}/publish`,
      body: { catalogRevision },
    });
    return asSticker(response.data?.data);
  }

  async withdraw(id: string, catalogRevision: number): Promise<ManageSticker> {
    if (this.simulated) return stickersSimulatedCatalog.withdrawSticker(id, catalogRevision);
    const response = await this.request({
      method: "POST",
      path: `/api/stickers/${encodeURIComponent(id)}/withdraw`,
      body: { catalogRevision },
    });
    return asSticker(response.data?.data);
  }

  async block(id: string, catalogRevision: number): Promise<ManageSticker> {
    if (this.simulated) return stickersSimulatedCatalog.blockSticker(id, catalogRevision);
    const response = await this.request({
      method: "POST",
      path: `/api/stickers/${encodeURIComponent(id)}/block`,
      body: { catalogRevision },
    });
    return asSticker(response.data?.data);
  }

  async unblock(id: string, catalogRevision: number): Promise<ManageSticker> {
    if (this.simulated) return stickersSimulatedCatalog.unblockSticker(id, catalogRevision);
    const response = await this.request({
      method: "POST",
      path: `/api/stickers/${encodeURIComponent(id)}/unblock`,
      body: { catalogRevision },
    });
    return asSticker(response.data?.data);
  }

  async setPacks(
    id: string,
    packs: Array<{ idPack: string; sortOrder: number }>,
    catalogRevision: number,
  ): Promise<ManageSticker> {
    if (this.simulated) {
      return stickersSimulatedCatalog.setStickerPacks(
        id,
        packs.map((p) => p.idPack),
        catalogRevision,
      );
    }
    const response = await this.request({
      method: "PUT",
      path: `/api/stickers/${encodeURIComponent(id)}/packs`,
      body: {
        packs,
        catalogRevision,
      },
    });
    return asSticker(response.data?.data);
  }

  async listPacks(): Promise<ManagePack[]> {
    if (this.simulated) return stickersSimulatedCatalog.listPacks();
    const response = await this.request({ method: "GET", path: "/api/sticker-packs" });
    const page = response.data?.data;
    if (!page || !Array.isArray(page.items)) {
      throw { status: 502, message: "catalog_query_failed" };
    }
    return page.items.map(asPack);
  }

  async listCategories(): Promise<ManageCategory[]> {
    if (this.simulated) return stickersSimulatedCatalog.listCategories();
    const response = await this.request({ method: "GET", path: "/api/sticker-categories" });
    const page = response.data?.data;
    if (!page || !Array.isArray(page.items)) {
      throw { status: 502, message: "catalog_query_failed" };
    }
    return page.items.map(asCategory);
  }

  async savePack(body: any): Promise<ManagePack> {
    if (this.simulated) return stickersSimulatedCatalog.upsertPack(body);
    if (body.id) {
      const response = await this.request({
        method: "PUT",
        path: `/api/sticker-packs/${encodeURIComponent(body.id)}`,
        body,
      });
      return response.data?.data;
    }
    const response = await this.request({ method: "POST", path: "/api/sticker-packs", body });
    return response.data?.data;
  }

  async publishPack(id: string, catalogRevision: number): Promise<ManagePack> {
    if (this.simulated) return stickersSimulatedCatalog.publishPack(id, catalogRevision);
    const response = await this.request({
      method: "POST",
      path: `/api/sticker-packs/${encodeURIComponent(id)}/publish`,
      body: { catalogRevision },
    });
    return response.data?.data;
  }

  async withdrawPack(id: string, catalogRevision: number): Promise<ManagePack> {
    if (this.simulated) return stickersSimulatedCatalog.withdrawPack(id, catalogRevision);
    const response = await this.request({
      method: "POST",
      path: `/api/sticker-packs/${encodeURIComponent(id)}/withdraw`,
      body: { catalogRevision },
    });
    return response.data?.data;
  }

  async saveCategory(body: any): Promise<ManageCategory> {
    if (this.simulated) return stickersSimulatedCatalog.upsertCategory(body);
    if (body.id) {
      const response = await this.request({
        method: "PUT",
        path: `/api/sticker-categories/${encodeURIComponent(body.id)}`,
        body,
      });
      return response.data?.data;
    }
    const response = await this.request({ method: "POST", path: "/api/sticker-categories", body });
    return response.data?.data;
  }

  async publishCategory(id: string, catalogRevision: number): Promise<ManageCategory> {
    if (this.simulated) return stickersSimulatedCatalog.publishCategory(id, catalogRevision);
    const response = await this.request({
      method: "POST",
      path: `/api/sticker-categories/${encodeURIComponent(id)}/publish`,
      body: { catalogRevision },
    });
    return response.data?.data;
  }

  async withdrawCategory(id: string, catalogRevision: number): Promise<ManageCategory> {
    if (this.simulated) return stickersSimulatedCatalog.withdrawCategory(id, catalogRevision);
    const response = await this.request({
      method: "POST",
      path: `/api/sticker-categories/${encodeURIComponent(id)}/withdraw`,
      body: { catalogRevision },
    });
    return response.data?.data;
  }
}

const stickerManageService = new StickerManageService();
export default stickerManageService;
export { asSticker };
