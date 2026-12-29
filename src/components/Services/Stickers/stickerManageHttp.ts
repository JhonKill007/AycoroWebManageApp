export const MANAGE_API_URL_MISSING = "manage_api_url_missing";

export type StickerHttpMethod = "GET" | "POST" | "PUT";

export type StickerMediaKind = "original" | "image" | "preview";

export type StickerHttpRequest = {
  method: StickerHttpMethod;
  path: string;
  params?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  responseType?: "json" | "blob";
};

export type StickerHttpResponse = {
  status: number;
  data: any;
  headers?: Record<string, string>;
};

export type StickerHttpTransport = (request: StickerHttpRequest) => Promise<StickerHttpResponse>;

const PRODUCTION_HOST_MARKERS = ["manage.api.aycoro.com", "api.aycoro.com"];

export const resolveStickersManageApiUrl = (raw?: string | null): string => {
  const url = String(raw ?? "").trim().replace(/\/+$/, "");
  if (!url) {
    throw { status: 0, message: MANAGE_API_URL_MISSING };
  }
  const lower = url.toLowerCase();
  if (PRODUCTION_HOST_MARKERS.some((host) => lower.includes(host))) {
    throw { status: 0, message: "manage_api_production_host_blocked" };
  }
  return url;
};

export const stickersManageApiUrlFromEnv = (): string =>
  resolveStickersManageApiUrl(process.env.REACT_APP_MANAGE_API_URL);

const queryString = (params?: StickerHttpRequest["params"]): string => {
  if (!params) return "";
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === "") return;
    search.set(key, String(value));
  });
  const encoded = search.toString();
  return encoded ? `?${encoded}` : "";
};

export const createDefaultStickersTransport = (
  getBaseUrl: () => string,
): StickerHttpTransport => {
  return async (request) => {
    const baseUrl = getBaseUrl();
    const headers: Record<string, string> = {};
    if (request.responseType !== "blob") {
      headers["Content-Type"] = "application/json";
    }
    try {
      const token = localStorage.getItem("internalToken");
      if (token) headers.Authorization = `Bearer ${token}`;
      const aycoroToken = localStorage.getItem("aycoroAuthToken");
      if (aycoroToken) headers["X-Aycoro-Token"] = aycoroToken;
    } catch {
      // Tests and non-browser runtimes may omit localStorage.
    }

    const response = await fetch(`${baseUrl}${request.path}${queryString(request.params)}`, {
      method: request.method,
      headers,
      body: request.body == null ? undefined : JSON.stringify(request.body),
    });

    if (!response.ok) {
      let payload: any = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }
      throw {
        status: response.status,
        message: payload?.message || payload?.data?.message || "request_failed",
        response: { data: payload },
      };
    }

    if (request.responseType === "blob") {
      const blob = await response.blob();
      return {
        status: response.status,
        data: blob,
        headers: { "content-type": response.headers.get("content-type") || "" },
      };
    }

    const data = await response.json();
    return { status: response.status, data };
  };
};
