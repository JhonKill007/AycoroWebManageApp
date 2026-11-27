import {
  SpecialThemeModel,
  UpsertSpecialThemeParams,
} from "../../Models/SpecialTheme/SpecialThemeModel";
import Http from "../Http/HttpClient";

const BASE = "/api/special-themes";

const asModel = (row: any): SpecialThemeModel => ({
  id: String(row?.id || ""),
  key: String(row?.key || ""),
  name: String(row?.name || ""),
  description: String(row?.description || ""),
  isEnabled: !!row?.isEnabled,
  priority: Number(row?.priority ?? 1),
  createDate: String(row?.createDate || ""),
  updateDate: row?.updateDate || null,
  activatedAt: row?.activatedAt || null,
  activatedBy: row?.activatedBy || null,
  createdBy: row?.createdBy || null,
  updatedBy: row?.updatedBy || null,
});

export class SpecialThemeService {
  async list(): Promise<SpecialThemeModel[]> {
    const response = await Http.get(BASE);
    const rows = Array.isArray(response.data?.data) ? response.data.data : [];
    return rows.map(asModel);
  }

  async catalog(): Promise<{ keys: string[]; defaultNames: Record<string, string> }> {
    const response = await Http.get(`${BASE}/catalog`);
    const data = response.data?.data || {};
    return {
      keys: Array.isArray(data.keys) ? data.keys : [],
      defaultNames: data.defaultNames || {},
    };
  }

  async create(model: UpsertSpecialThemeParams): Promise<SpecialThemeModel> {
    const response = await Http.post(BASE, model);
    return asModel(response.data?.data);
  }

  async update(
    id: string,
    model: Omit<UpsertSpecialThemeParams, "key">,
  ): Promise<SpecialThemeModel> {
    const response = await Http.put(`${BASE}/${encodeURIComponent(id)}`, model);
    return asModel(response.data?.data);
  }

  async activate(id: string): Promise<SpecialThemeModel> {
    const response = await Http.post(
      `${BASE}/${encodeURIComponent(id)}/activate`,
    );
    return asModel(response.data?.data);
  }

  async deactivate(id: string): Promise<SpecialThemeModel> {
    const response = await Http.post(
      `${BASE}/${encodeURIComponent(id)}/deactivate`,
    );
    return asModel(response.data?.data);
  }
}

const specialThemeService = new SpecialThemeService();
export default specialThemeService;
