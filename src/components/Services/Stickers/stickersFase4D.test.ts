import fs from "fs";
import path from "path";
import stickerManageService from "./StickerManageService";
import {
  MANAGE_API_URL_MISSING,
  StickerHttpRequest,
  createDefaultStickersTransport,
  resolveStickersManageApiUrl,
} from "./stickerManageHttp";
import { canPublishStickers } from "./stickerPermissions";
import {
  canPublishValidatedDraft,
  needsPrivatePreview,
} from "./stickerPreview";
import {
  STICKERS_REAL_UPLOAD_ENABLED,
  STICKERS_SIMULATED_MODE,
} from "../../Models/Stickers/StickerManageModel";
import { asSticker } from "./StickerManageService";

const FAKE_MANAGE_API = "http://manage-api.stickers.test";

const pngPreviewBytes = (): Uint8Array => {
  const bytes = new Uint8Array(24);
  bytes[0] = 0x89;
  bytes[1] = 0x50;
  bytes[2] = 0x4e;
  bytes[3] = 0x47;
  return bytes;
};

const privateDraft = () =>
  asSticker({
    id: "stk-private-draft",
    publicationState: "DRAFT",
    catalogRevision: 2,
    mediaRevision: 1,
    names: { es: "Klk", dom: "Klk" },
    previewUrl: null,
    mediaUrl: null,
    mediaPrivate: true,
    idMedia: "media-private-1",
    validated: true,
  });

describe("Stickers Fase 4D preview privada", () => {
  afterEach(() => {
    stickerManageService.resetHttpOverrides();
  });

  it("keeps real upload blocked and simulated catalog available", () => {
    expect(STICKERS_REAL_UPLOAD_ENABLED).toBe(false);
    expect(STICKERS_SIMULATED_MODE).toBe(true);
  });

  it("fails explicitly when ManageApi URL is missing and does not default to production", async () => {
    expect(() => resolveStickersManageApiUrl("")).toThrow(
      expect.objectContaining({ message: MANAGE_API_URL_MISSING }),
    );
    expect(() => resolveStickersManageApiUrl(undefined)).toThrow(
      expect.objectContaining({ message: MANAGE_API_URL_MISSING }),
    );
    expect(() => resolveStickersManageApiUrl("https://manage.api.aycoro.com")).toThrow(
      expect.objectContaining({ message: "manage_api_production_host_blocked" }),
    );

    const calls: StickerHttpRequest[] = [];
    stickerManageService.simulated = false;
    stickerManageService.manageApiUrl = "";
    stickerManageService.transport = async (request) => {
      calls.push(request);
      return { status: 200, data: {} };
    };

    await expect(stickerManageService.getSticker("stk-private-draft")).rejects.toEqual(
      expect.objectContaining({ message: MANAGE_API_URL_MISSING }),
    );
    await expect(stickerManageService.getPrivatePreview("stk-private-draft")).rejects.toEqual(
      expect.objectContaining({ message: MANAGE_API_URL_MISSING }),
    );
    expect(calls).toHaveLength(0);
  });

  it("does not hardcode a production ManageApi host in the stickers HTTP path", () => {
    const files = [
      "StickerManageService.ts",
      "stickerManageHttp.ts",
      "stickerPreview.ts",
    ];
    files.forEach((file) => {
      const source = fs.readFileSync(path.join(__dirname, file), "utf8");
      expect(source).not.toContain("https://manage.api.aycoro.com");
      expect(source).not.toContain("https://api.aycoro.com");
    });
  });

  it("loads a validated draft without public previewUrl through authenticated admin media and allows publish with p33", async () => {
    const draft = privateDraft();
    expect(draft.previewUrl).toBeNull();
    expect(draft.validated).toBe(true);
    expect(needsPrivatePreview(draft)).toBe(true);

    const calls: StickerHttpRequest[] = [];
    stickerManageService.simulated = false;
    stickerManageService.manageApiUrl = FAKE_MANAGE_API;
    stickerManageService.transport = async (request) => {
      calls.push(request);
      if (request.method === "GET" && request.path === "/api/stickers/stk-private-draft") {
        return { status: 200, data: { data: draft } };
      }
      if (
        request.method === "GET" &&
        request.path === "/api/stickers/stk-private-draft/media"
      ) {
        expect(request.params).toEqual({ kind: "preview" });
        expect(request.responseType).toBe("blob");
        return {
          status: 200,
          data: new Blob([pngPreviewBytes()], { type: "image/png" }),
        };
      }
      if (
        request.method === "POST" &&
        request.path === "/api/stickers/stk-private-draft/publish"
      ) {
        return {
          status: 200,
          data: {
            data: {
              ...draft,
              previewUrl: null,
              publicationState: "PUBLISHED",
              mediaLocked: true,
              catalogRevision: 3,
            },
          },
        };
      }
      throw { status: 500, message: `unexpected ${request.method} ${request.path}` };
    };

    const loaded = await stickerManageService.getSticker(draft.id);
    expect(loaded.previewUrl).toBeNull();
    expect(loaded.mediaPrivate).toBe(true);

    const preview = await stickerManageService.getPrivatePreview(loaded.id, "preview");
    expect(preview).toBeInstanceOf(Blob);
    expect(preview.size).toBeGreaterThan(0);
    expect(calls.map((call) => `${call.method} ${call.path}`)).toEqual([
      "GET /api/stickers/stk-private-draft",
      "GET /api/stickers/stk-private-draft/media",
    ]);

    const privatePreviewSrc = "blob:private-preview";
    expect(canPublishStickers(["p30", "p33"])).toBe(true);
    expect(canPublishValidatedDraft(loaded, privatePreviewSrc, true)).toBe(true);
    expect(canPublishValidatedDraft(loaded, privatePreviewSrc, canPublishStickers(["p30"]))).toBe(
      false,
    );
    expect(canPublishValidatedDraft(loaded, null, true)).toBe(false);

    const published = await stickerManageService.publish(loaded.id, loaded.catalogRevision);
    expect(published.publicationState).toBe("PUBLISHED");
    expect(published.previewUrl).toBeNull();
  });

  it("sends Manage auth headers on the default media transport without using the network", async () => {
    const originalFetch = global.fetch;
    const fetchCalls: Array<{ url: string; headers: Record<string, string> }> = [];
    global.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = (init?.headers || {}) as Record<string, string>;
      fetchCalls.push({ url: String(input), headers });
      return {
        ok: true,
        status: 200,
        blob: async () => new Blob([pngPreviewBytes()], { type: "image/png" }),
        json: async () => ({}),
        headers: { get: (name: string) => (name === "content-type" ? "image/png" : null) },
      } as any;
    }) as typeof fetch;

    localStorage.setItem("internalToken", "test-internal-token");
    localStorage.setItem("aycoroAuthToken", "test-aycoro-token");

    try {
      const transport = createDefaultStickersTransport(() => FAKE_MANAGE_API);
      const response = await transport({
        method: "GET",
        path: "/api/stickers/stk-private-draft/media",
        params: { kind: "preview" },
        responseType: "blob",
      });
      expect(response.data).toBeInstanceOf(Blob);
      expect(fetchCalls).toHaveLength(1);
      expect(fetchCalls[0].url).toBe(
        `${FAKE_MANAGE_API}/api/stickers/stk-private-draft/media?kind=preview`,
      );
      expect(fetchCalls[0].headers.Authorization).toBe("Bearer test-internal-token");
      expect(fetchCalls[0].headers["X-Aycoro-Token"]).toBe("test-aycoro-token");
      expect(fetchCalls[0].url).not.toContain("aycoro.com");
    } finally {
      global.fetch = originalFetch;
      localStorage.removeItem("internalToken");
      localStorage.removeItem("aycoroAuthToken");
    }
  });
});
