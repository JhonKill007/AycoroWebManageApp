import { CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Colors } from "../constants/Colors";
import { Permissions } from "../constants/Permissions";
import { useThemeContext } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { usePermissions } from "../hooks/usePermissions";
import {
  canBlockStickers,
  canCreateStickers,
  canEditStickers,
  canPublishStickers,
  canViewStickers,
  canWithdrawStickers,
} from "../Services/Stickers/stickerPermissions";
import {
  ManageCategory,
  ManagePack,
  ManageSticker,
  STICKERS_PAGE_SIZE,
  STICKERS_REAL_UPLOAD_ENABLED,
  STICKERS_SIMULATED_MODE,
  StickerLocale,
} from "../Models/Stickers/StickerManageModel";
import stickerManageService from "../Services/Stickers/StickerManageService";
import { stickersSimulatedCatalog } from "../Services/Stickers/stickersSimulatedCatalog";
import { validateLocalStickerFile } from "../Services/Stickers/stickerFileValidation";
import {
  canPublishValidatedDraft,
  needsPrivatePreview,
  publicPreviewUrl,
} from "../Services/Stickers/stickerPreview";

type Tab = "catalog" | "packs" | "categories";

const emptyLocales = (es = "", dom = ""): StickerLocale[] => [
  { lang: "es", name: es, keywords: [], synonyms: [] },
  { lang: "dom", name: dom, keywords: [], synonyms: [] },
];

const csv = (value: string) =>
  value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

const join = (values: string[] | undefined) => (values || []).join(", ");

const localeOf = (row: ManageSticker | null, lang: "es" | "dom"): StickerLocale => {
  const found = row?.locales?.find((item) => item.lang === lang);
  return found || { lang, name: row?.names?.[lang] || "", keywords: [], synonyms: [] };
};

const stateLabel: Record<string, string> = {
  DRAFT: "Borrador",
  PUBLISHED: "Publicado",
  WITHDRAWN: "Retirado",
  BLOCKED: "Bloqueado",
};

const errorMessage = (error: any) => {
  if (error?.status === 409 || error?.message === "revision_conflict") {
    return "Conflicto de revisión. Se conservó tu edición local.";
  }
  if (error?.status === 403) return "No tienes permiso o la URL de subida ya no es válida.";
  if (error?.message === "expired_url") return "La URL de subida expiró.";
  if (error?.message === "cancelled") return "Subida cancelada.";
  if (error?.message === "manage_api_url_missing") {
    return "Falta la URL de ManageApi. Configura REACT_APP_MANAGE_API_URL.";
  }
  if (error?.message === "manage_api_production_host_blocked") {
    return "La URL de ManageApi no puede ser un host de producción.";
  }
  if (error?.status === 0) return error?.message || "Error de red.";
  return error?.response?.data?.message || error?.message || "No se pudo completar la operación.";
};

const Stickers = () => {
  const { theme } = useThemeContext();
  const colors = theme === "dark" ? Colors.dark : Colors.light;
  const c = colors.colors;
  const { showToast } = useToast();
  const { can } = usePermissions();

  const granted = [
    Permissions.MANAGE_STICKERS_VIEW,
    Permissions.MANAGE_STICKERS_CREATE,
    Permissions.MANAGE_STICKERS_EDIT,
    Permissions.MANAGE_STICKERS_PUBLISH,
    Permissions.MANAGE_STICKERS_WITHDRAW,
    Permissions.MANAGE_STICKERS_BLOCK,
  ].filter((permission) => can(permission));
  const canView = canViewStickers(granted);
  const canCreate = canCreateStickers(granted);
  const canEdit = canEditStickers(granted);
  const canPublish = canPublishStickers(granted);
  const canWithdraw = canWithdrawStickers(granted);
  const canBlock = canBlockStickers(granted);

  const [tab, setTab] = useState<Tab>("catalog");
  const [stickers, setStickers] = useState<ManageSticker[]>([]);
  const [packs, setPacks] = useState<ManagePack[]>([]);
  const [categories, setCategories] = useState<ManageCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [skip, setSkip] = useState(0);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [q, setQ] = useState("");
  const [stateFilter, setStateFilter] = useState("all");
  const [packFilter, setPackFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<ManageSticker | null>(null);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [nameEs, setNameEs] = useState("");
  const [nameDom, setNameDom] = useState("");
  const [tags, setTags] = useState("");
  const [kwEs, setKwEs] = useState("");
  const [kwDom, setKwDom] = useState("");
  const [synEs, setSynEs] = useState("");
  const [synDom, setSynDom] = useState("");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [packIds, setPackIds] = useState<string[]>([]);
  const [localRevision, setLocalRevision] = useState(1);
  const [conflictCurrent, setConflictCurrent] = useState<ManageSticker | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [pendingUploadId, setPendingUploadId] = useState<string | null>(null);
  const [putCompleted, setPutCompleted] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const previewObjectUrlRef = useRef<string | null>(null);
  const [privatePreviewSrc, setPrivatePreviewSrc] = useState<string | null>(null);
  const [privatePreviewError, setPrivatePreviewError] = useState<string | null>(null);

  const [packSlug, setPackSlug] = useState("");
  const [packNameEs, setPackNameEs] = useState("");
  const [packNameDom, setPackNameDom] = useState("");
  const [packOrder, setPackOrder] = useState(1);
  const [packCover, setPackCover] = useState("");
  const [packCats, setPackCats] = useState<string[]>([]);
  const [editingPackId, setEditingPackId] = useState<string | null>(null);

  const [catSlug, setCatSlug] = useState("");
  const [catNameEs, setCatNameEs] = useState("");
  const [catNameDom, setCatNameDom] = useState("");
  const [catOrder, setCatOrder] = useState(1);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    effect: string;
    onYes: () => void;
  } | null>(null);

  const selected = selectedDetail && selectedDetail.id === selectedId ? selectedDetail : null;
  const selectedPreviewSrc = publicPreviewUrl(selected) || privatePreviewSrc;

  const load = useCallback(async () => {
    if (!canView) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [page, nextPacks, nextCategories] = await Promise.all([
        stickerManageService.listStickers({
          q,
          state: stateFilter,
          packId: packFilter,
          categoryId: categoryFilter,
          skip,
          limit: STICKERS_PAGE_SIZE,
        }),
        stickerManageService.listPacks(),
        stickerManageService.listCategories(),
      ]);
      setStickers(page.items);
      setTotal(page.total);
      setHasMore(page.hasMore);
      setPacks(nextPacks);
      setCategories(nextCategories);
      setLoadError(null);
    } catch (error: any) {
      setLoadError(errorMessage(error) || "No se pudo cargar el catálogo.");
      showToast({
        type: "error",
        title: "Stickers",
        description: errorMessage(error),
        duration: 4000,
      });
    } finally {
      setLoading(false);
    }
  }, [canView, showToast, q, stateFilter, packFilter, categoryFilter, skip]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (previewObjectUrlRef.current) {
      URL.revokeObjectURL(previewObjectUrlRef.current);
      previewObjectUrlRef.current = null;
    }
    setPrivatePreviewSrc(null);
    setPrivatePreviewError(null);
    if (!selected || publicPreviewUrl(selected) || !needsPrivatePreview(selected)) {
      return;
    }
    let cancelled = false;
    stickerManageService
      .getPrivatePreview(selected.id, "preview")
      .then((blob) => {
        if (cancelled) return;
        const objectUrl = URL.createObjectURL(blob);
        previewObjectUrlRef.current = objectUrl;
        setPrivatePreviewSrc(objectUrl);
      })
      .catch((error: any) => {
        if (cancelled) return;
        setPrivatePreviewError(errorMessage(error));
      });
    return () => {
      cancelled = true;
      if (previewObjectUrlRef.current) {
        URL.revokeObjectURL(previewObjectUrlRef.current);
        previewObjectUrlRef.current = null;
      }
    };
  }, [selected?.id, selected?.previewUrl, selected?.validated, selected?.mediaPrivate, selected?.idMedia]);

  const fillForm = (row: ManageSticker | null) => {
    const es = localeOf(row, "es");
    const dom = localeOf(row, "dom");
    setNameEs(row?.names.es || "");
    setNameDom(row?.names.dom || "");
    setTags(join(row?.tags));
    setKwEs(join(es.keywords));
    setKwDom(join(dom.keywords));
    setSynEs(join(es.synonyms));
    setSynDom(join(dom.synonyms));
    setCategoryIds(row?.categoryIds || []);
    setPackIds(row?.packIds || []);
    setLocalRevision(row?.catalogRevision || 1);
    setConflictCurrent(null);
    setPendingUploadId(null);
    setPutCompleted(false);
    setUploadProgress(null);
  };

  const openSticker = (row: ManageSticker) => {
    setCreating(false);
    setSelectedId(row.id);
    setSelectedDetail(row);
    fillForm(row);
    stickerManageService
      .getSticker(row.id)
      .then((fresh) => {
        setSelectedId(fresh.id);
        setSelectedDetail(fresh);
        fillForm(fresh);
        setStickers((prev) => prev.map((item) => (item.id === fresh.id ? fresh : item)));
      })
      .catch((error: any) => {
        showToast({
          type: "error",
          title: "Stickers",
          description: errorMessage(error),
          duration: 4000,
        });
      });
  };

  const startCreate = () => {
    setCreating(true);
    setSelectedId(null);
    setSelectedDetail(null);
    fillForm(null);
  };

  const filtered = stickers;

  const localesPayload = (): StickerLocale[] => [
    { lang: "es", name: nameEs, keywords: csv(kwEs), synonyms: csv(synEs) },
    { lang: "dom", name: nameDom, keywords: csv(kwDom), synonyms: csv(synDom) },
  ];

  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch (error: any) {
      if (error?.status === 409 || error?.message === "revision_conflict") {
        setConflictCurrent(error.current || null);
      }
      showToast({
        type: "error",
        title: "Stickers",
        description: errorMessage(error),
        duration: 4500,
      });
    } finally {
      setBusy(false);
    }
  };

  const saveDraft = () =>
    run(async () => {
      if (creating) {
        if (!canCreate) return;
        const created = await stickerManageService.createDraft({
          names: { es: nameEs, dom: nameDom },
          tags: csv(tags),
          locales: localesPayload(),
          categoryIds,
          packIds,
        });
        if (packIds.length) {
          await stickerManageService.setPacks(
            created.id,
            packIds.map((idPack, index) => ({ idPack, sortOrder: index + 1 })),
            created.catalogRevision,
          );
        }
        await load();
        const fresh = await stickerManageService.getSticker(created.id);
        setSelectedDetail(fresh);
        openSticker(fresh);
        showToast({ type: "success", title: "Borrador creado", description: "Aún no está publicado.", duration: 3000 });
        return;
      }
      if (!selected || !canEdit) return;
      const updated = await stickerManageService.updateDraft(selected.id, {
        names: { es: nameEs, dom: nameDom },
        tags: csv(tags),
        locales: localesPayload(),
        categoryIds,
        catalogRevision: localRevision,
      });
      await stickerManageService.setPacks(
        selected.id,
        packIds.map((idPack, index) => ({ idPack, sortOrder: index + 1 })),
        updated.catalogRevision,
      );
      await load();
      const fresh = await stickerManageService.getSticker(selected.id);
      setSelectedDetail(fresh);
      openSticker(fresh);
      showToast({ type: "success", title: "Cambios guardados", description: `Revisión ${fresh.catalogRevision}`, duration: 3000 });
    });

  const onPickFile = async (file: File | null) => {
    if (!file || !selected) return;
    if (selected.mediaLocked || selected.publicationState === "PUBLISHED") {
      showToast({
        type: "error",
        title: "Imagen bloqueada",
        description: "No se puede reemplazar la imagen de un sticker publicado.",
        duration: 4000,
      });
      return;
    }
    if (!STICKERS_REAL_UPLOAD_ENABLED && !STICKERS_SIMULATED_MODE) {
      showToast({
        type: "error",
        title: "Subida real bloqueada",
        description: "La integridad del archivo publicado aún no está habilitada.",
        duration: 4000,
      });
      return;
    }
    const buffer = new Uint8Array(await file.arrayBuffer());
    let width: number | undefined;
    let height: number | undefined;
    try {
      const bitmap = await createImageBitmap(file);
      width = bitmap.width;
      height = bitmap.height;
      bitmap.close();
    } catch {
      width = undefined;
    }
    const local = validateLocalStickerFile(file, buffer, width, height);
    if (!local.ok) {
      showToast({ type: "error", title: "Archivo rechazado", description: local.error, duration: 4000 });
      return;
    }
    await run(async () => {
      const replace = selected.mediaRevision > 0 || !!selected.idMedia;
      if (replace && !canEdit) throw { status: 403, message: "forbidden" };
      if (!replace && !canCreate) throw { status: 403, message: "forbidden" };
      const ticket = pendingUploadId && putCompleted
        ? { uploadId: pendingUploadId, uploadUrl: "", objectKey: "", expiresAt: "" }
        : await stickerManageService.requestUpload(selected.id, {
            contentType: file.type || "image/png",
            size: file.size,
            replace,
            idempotencyKey: `${selected.id}-${file.size}-${file.name}`,
          });
      setPendingUploadId(ticket.uploadId);
      abortRef.current = new AbortController();
      setUploadProgress(0);
      if (!putCompleted) {
        await stickerManageService.putSignedFile(
          ticket,
          file,
          file.type || "image/png",
          setUploadProgress,
          abortRef.current.signal,
        );
        setPutCompleted(true);
      }
      const confirmed = await stickerManageService.confirmUpload(
        ticket.uploadId,
        `confirm-${ticket.uploadId}`,
      );
      setPendingUploadId(null);
      setPutCompleted(false);
      setUploadProgress(null);
      await load();
      openSticker(confirmed);
      showToast({
        type: "success",
        title: "Archivo validado",
        description: "Revisa la preview. Publicar requiere una acción explícita.",
        duration: 4000,
      });
    });
  };

  const retryConfirm = () =>
    run(async () => {
      if (!pendingUploadId) return;
      const confirmed = await stickerManageService.confirmUpload(
        pendingUploadId,
        `confirm-${pendingUploadId}`,
      );
      setPendingUploadId(null);
      setPutCompleted(false);
      await load();
      openSticker(confirmed);
    });

  const cancelUpload = () => {
    abortRef.current?.abort();
    setUploadProgress(null);
    showToast({ type: "info", title: "Subida", description: "Subida cancelada.", duration: 2500 });
  };

  const confirmAction = (title: string, effect: string, onYes: () => void) =>
    setPendingConfirm({ title, effect, onYes });

  const publishSelected = () => {
    if (!selected || !canPublish) return;
    confirmAction(
      "Publicar sticker",
      "Quedará visible en el catálogo. La imagen publicada no se podrá reemplazar.",
      () =>
        run(async () => {
          const published = await stickerManageService.publish(selected.id, selected.catalogRevision);
          await load();
          openSticker(published);
        }),
    );
  };

  const withdrawSelected = () => {
    if (!selected || !canWithdraw) return;
    confirmAction(
      "Retirar del catálogo",
      "Sale de búsqueda y packs. No es un bloqueo. Los mensajes ya enviados y las membresías se conservan; quien ya lo tenía puede reenviarlo.",
      () =>
        run(async () => {
          const withdrawn = await stickerManageService.withdraw(selected.id, selected.catalogRevision);
          await load();
          openSticker(withdrawn);
        }),
    );
  };

  const blockSelected = () => {
    if (!selected || !canBlock) return;
    confirmAction(
      "Bloquear por moderación",
      "Sale del catálogo y no se puede reenviar, ni siquiera desde “míos”. El historial se conserva. Es más estricto que retirar.",
      () =>
        run(async () => {
          const blocked = await stickerManageService.block(selected.id, selected.catalogRevision);
          await load();
          openSticker(blocked);
        }),
    );
  };

  const unblockSelected = () => {
    if (!selected || !canBlock) return;
    confirmAction(
      "Desbloquear",
      "El contrato actual deja el sticker en retirado, no lo vuelve a publicar.",
      () =>
        run(async () => {
          const next = await stickerManageService.unblock(selected.id, selected.catalogRevision);
          await load();
          openSticker(next);
        }),
    );
  };

  const card: CSSProperties = {
    background: c.card,
    border: `1px solid ${c.border}`,
    borderRadius: 16,
    padding: 16,
  };
  const input: CSSProperties = {
    width: "100%",
    padding: "8px 10px",
    borderRadius: 8,
    border: `1px solid ${c.inputBorder}`,
    background: c.inputBackground,
    color: c.inputColor,
  };
  const btn = (bg: string): CSSProperties => ({
    border: "none",
    borderRadius: 8,
    padding: "8px 12px",
    background: bg,
    color: "#fff",
    cursor: busy ? "not-allowed" : "pointer",
    opacity: busy ? 0.6 : 1,
  });

  if (!canView) {
    return <div style={{ padding: 24, color: c.text }}>No tienes permiso para ver stickers.</div>;
  }

  return (
    <div style={{ padding: 24, color: c.text, display: "grid", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0 }}>Stickers</h1>
          <p style={{ margin: "6px 0 0", color: c.textMuted }}>
            Catálogo SYSTEM. Datos simulados. La subida real a R2 permanece bloqueada.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {(["catalog", "packs", "categories"] as Tab[]).map((item) => (
            <button
              key={item}
              style={btn(tab === item ? c.accent : c.textMuted)}
              onClick={() => setTab(item)}
            >
              {item === "catalog" ? "Catálogo" : item === "packs" ? "Packs" : "Categorías"}
            </button>
          ))}
        </div>
      </div>

      {tab === "catalog" && (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(280px, 1.1fr) minmax(320px, 1fr)", gap: 16 }}>
          <div style={card}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
              <input style={{ ...input, flex: 1 }} placeholder="Buscar nombre, tag o sinónimo" value={q} onChange={(e) => { setSkip(0); setQ(e.target.value); }} />
              <select style={input} value={stateFilter} onChange={(e) => { setSkip(0); setStateFilter(e.target.value); }}>
                <option value="all">Todos los estados</option>
                <option value="DRAFT">Borrador</option>
                <option value="PUBLISHED">Publicado</option>
                <option value="WITHDRAWN">Retirado</option>
                <option value="BLOCKED">Bloqueado</option>
              </select>
              <select style={input} value={packFilter} onChange={(e) => { setSkip(0); setPackFilter(e.target.value); }}>
                <option value="">Todos los packs</option>
                {packs.map((pack) => (
                  <option key={pack.id} value={pack.id}>{pack.name}</option>
                ))}
              </select>
              <select style={input} value={categoryFilter} onChange={(e) => { setSkip(0); setCategoryFilter(e.target.value); }}>
                <option value="">Todas las categorías</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
              {canCreate && (
                <button style={btn(c.accent)} onClick={startCreate} disabled={busy}>Nuevo borrador</button>
              )}
            </div>
            {loading ? (
              <p>Cargando…</p>
            ) : loadError ? (
              <p role="alert">No se pudo cargar el catálogo. {loadError}</p>
            ) : filtered.length === 0 ? (
              <p>No hay stickers en este catálogo.</p>
            ) : (
              <div style={{ display: "grid", gap: 8 }}>
                {filtered.map((row) => (
                  <button
                    key={row.id}
                    onClick={() => openSticker(row)}
                    style={{
                      display: "flex",
                      gap: 12,
                      alignItems: "center",
                      textAlign: "left",
                      padding: 10,
                      borderRadius: 12,
                      border: `1px solid ${selectedId === row.id ? c.accent : c.border}`,
                      background: c.inputBackground,
                      color: c.text,
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ width: 48, height: 48, borderRadius: 12, overflow: "hidden", background: c.accentSoft }}>
                      {row.previewUrl ? (
                        <img src={row.previewUrl} alt="" width={48} height={48} />
                      ) : selectedId === row.id && selectedPreviewSrc ? (
                        <img src={selectedPreviewSrc} alt="" width={48} height={48} />
                      ) : null}
                    </div>
                    <div style={{ flex: 1 }}>
                      <strong>{row.names.es}</strong>
                      <div style={{ color: c.textMuted, fontSize: 12 }}>
                        {stateLabel[row.publicationState]} · rev {row.catalogRevision} · {row.names.dom || "sin nombre dom"}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {!loading && !loadError && (
              <div style={{ display: "flex", gap: 8, marginTop: 12, alignItems: "center" }}>
                <button style={btn(c.textMuted)} disabled={skip <= 0 || busy} onClick={() => setSkip(Math.max(0, skip - STICKERS_PAGE_SIZE))}>
                  Anterior
                </button>
                <span>
                  {total === 0 ? "0" : `${skip + 1}–${Math.min(skip + filtered.length, total)}`} de {total}
                </span>
                <button style={btn(c.textMuted)} disabled={!hasMore || busy} onClick={() => setSkip(skip + STICKERS_PAGE_SIZE)}>
                  Siguiente
                </button>
              </div>
            )}
          </div>

          <div style={card}>
            {!creating && !selected ? (
              <p style={{ color: c.textMuted }}>Selecciona un sticker o crea un borrador.</p>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                <h2 style={{ margin: 0 }}>{creating ? "Nuevo borrador" : selected?.names.es}</h2>
                {selected && (
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <div style={{ width: 96, height: 96, borderRadius: 16, overflow: "hidden", background: c.accentSoft }}>
                      {selectedPreviewSrc ? <img src={selectedPreviewSrc} alt="preview" width={96} height={96} /> : null}
                    </div>
                    <div>
                      <div>{stateLabel[selected.publicationState]} · revisión {selected.catalogRevision}</div>
                      <div style={{ color: c.textMuted, fontSize: 13 }}>
                        {selected.validated
                          ? selected.mediaPrivate && !selected.previewUrl
                            ? "Preview privada validada"
                            : "Preview validada"
                          : "Sin archivo validado"}
                        {selected.mediaLocked ? " · imagen bloqueada" : ""}
                      </div>
                      {privatePreviewError ? (
                        <div role="alert" style={{ color: c.danger, fontSize: 13 }}>
                          No se pudo cargar la preview privada. {privatePreviewError}
                        </div>
                      ) : null}
                    </div>
                  </div>
                )}
                <label>Nombre (es)<input style={input} value={nameEs} onChange={(e) => setNameEs(e.target.value)} /></label>
                <label>Nombre (dom)<input style={input} value={nameDom} onChange={(e) => setNameDom(e.target.value)} /></label>
                <label>Tags<input style={input} value={tags} onChange={(e) => setTags(e.target.value)} /></label>
                <label>Keywords es<input style={input} value={kwEs} onChange={(e) => setKwEs(e.target.value)} /></label>
                <label>Sinónimos es<input style={input} value={synEs} onChange={(e) => setSynEs(e.target.value)} /></label>
                <label>Keywords dom<input style={input} value={kwDom} onChange={(e) => setKwDom(e.target.value)} /></label>
                <label>Sinónimos dom<input style={input} value={synDom} onChange={(e) => setSynDom(e.target.value)} /></label>
                <div>
                  Categorías
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {categories.map((category) => (
                      <label key={category.id}>
                        <input
                          type="checkbox"
                          checked={categoryIds.includes(category.id)}
                          onChange={(e) =>
                            setCategoryIds((prev) =>
                              e.target.checked ? [...prev, category.id] : prev.filter((id) => id !== category.id),
                            )
                          }
                        />{" "}
                        {category.name}
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  Packs (un sticker puede estar en varios)
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {packs.map((pack) => (
                      <label key={pack.id}>
                        <input
                          type="checkbox"
                          checked={packIds.includes(pack.id)}
                          onChange={(e) =>
                            setPackIds((prev) =>
                              e.target.checked ? [...prev, pack.id] : prev.filter((id) => id !== pack.id),
                            )
                          }
                        />{" "}
                        {pack.name}
                      </label>
                    ))}
                  </div>
                </div>
                {(creating ? canCreate : canEdit) && (
                  <button style={btn(c.accent)} onClick={saveDraft} disabled={busy}>
                    {creating ? "Crear borrador" : "Guardar metadata"}
                  </button>
                )}
                {selected && !creating && (canCreate || canEdit) && !selected.mediaLocked && selected.publicationState === "DRAFT" && (
                  <div>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/webp"
                      onChange={(e) => onPickFile(e.target.files?.[0] || null)}
                    />
                    {uploadProgress != null && (
                      <div>
                        Progreso: {uploadProgress}%{" "}
                        <button style={btn(c.warning)} onClick={cancelUpload}>Cancelar</button>
                      </div>
                    )}
                    {pendingUploadId && putCompleted && (
                      <button style={btn(c.info)} onClick={retryConfirm} disabled={busy}>
                        Reintentar confirmación ({pendingUploadId})
                      </button>
                    )}
                    <button
                      style={{ ...btn(c.textMuted), marginLeft: 8 }}
                      onClick={() => {
                        stickersSimulatedCatalog.markPut = stickersSimulatedCatalog.markPut.bind(stickersSimulatedCatalog);
                        const ticket = stickersSimulatedCatalog.requestUpload(selected.id);
                        stickersSimulatedCatalog.markPut(ticket.uploadId, true);
                        setPendingUploadId(ticket.uploadId);
                        setPutCompleted(true);
                        showToast({
                          type: "info",
                          title: "Simulación",
                          description: "PUT terminó y confirm fallará una vez. Reintenta el mismo uploadId.",
                          duration: 4000,
                        });
                      }}
                    >
                      Simular PUT ok / confirm fallido
                    </button>
                  </div>
                )}
                {selected?.publicationState === "PUBLISHED" && (
                  <p style={{ color: c.textMuted }}>La imagen de un sticker publicado no se reemplaza.</p>
                )}
                {canPublishValidatedDraft(selected, selectedPreviewSrc, canPublish) && (
                  <div style={{ ...card, background: c.accentSoft }}>
                    <strong>Preview validada</strong>
                    <p>Publicar solo ocurre con esta acción explícita. Subir el archivo no publica.</p>
                    <img src={selectedPreviewSrc || ""} alt="preview validada" width={128} height={128} />
                    <div>
                      <button style={btn(c.success)} onClick={publishSelected} disabled={busy}>Publicar</button>
                    </div>
                  </div>
                )}
                {selected?.publicationState === "PUBLISHED" && canWithdraw && (
                  <button style={btn(c.warning)} onClick={withdrawSelected} disabled={busy}>Retirar del catálogo</button>
                )}
                {selected && selected.publicationState !== "BLOCKED" && canBlock && selected.publicationState !== "DRAFT" && (
                  <button style={btn(c.danger)} onClick={blockSelected} disabled={busy}>Bloquear</button>
                )}
                {selected?.publicationState === "BLOCKED" && canBlock && (
                  <button style={btn(c.info)} onClick={unblockSelected} disabled={busy}>Desbloquear</button>
                )}
                {conflictCurrent && (
                  <div style={{ ...card, borderColor: c.warning }}>
                    <strong>Comparar con la revisión actual</strong>
                    <p>Local: {nameEs} / rev {localRevision}</p>
                    <p>Servidor: {conflictCurrent.names.es} / rev {conflictCurrent.catalogRevision}</p>
                    <button
                      style={btn(c.accent)}
                      onClick={() => {
                        setLocalRevision(conflictCurrent.catalogRevision);
                        setConflictCurrent(null);
                      }}
                    >
                      Usar revisión actual sin pisar el texto local
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "packs" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={card}>
            {packs.map((pack) => (
              <div key={pack.id} style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 10 }}>
                <div style={{ width: 48, height: 48, borderRadius: 12, overflow: "hidden", background: c.accentSoft }}>
                  {pack.coverPreviewUrl ? <img src={pack.coverPreviewUrl} alt="" width={48} height={48} /> : null}
                </div>
                <div style={{ flex: 1 }}>
                  <strong>{pack.name}</strong>
                  <div style={{ color: c.textMuted, fontSize: 12 }}>
                    {stateLabel[pack.publicationState]} · orden {pack.sortOrder} · {pack.stickerCount} stickers
                  </div>
                </div>
                {canEdit && (
                  <button
                    style={btn(c.accent)}
                    onClick={() => {
                      setEditingPackId(pack.id);
                      setPackSlug(pack.slug);
                      setPackNameEs(pack.names.es);
                      setPackNameDom(pack.names.dom);
                      setPackOrder(pack.sortOrder);
                      setPackCover(pack.idCoverSticker || "");
                      setPackCats(pack.categoryIds);
                    }}
                  >
                    Editar
                  </button>
                )}
                {canPublish && pack.publicationState !== "PUBLISHED" && (
                  <button style={btn(c.success)} onClick={() => run(async () => { await stickerManageService.publishPack(pack.id, pack.catalogRevision); await load(); })}>Publicar</button>
                )}
                {canWithdraw && pack.publicationState === "PUBLISHED" && (
                  <button style={btn(c.warning)} onClick={() => run(async () => { await stickerManageService.withdrawPack(pack.id, pack.catalogRevision); await load(); })}>Retirar</button>
                )}
              </div>
            ))}
          </div>
          <div style={card}>
            <h3>{editingPackId ? "Editar pack" : "Nuevo pack"}</h3>
            <label>Slug<input style={input} value={packSlug} onChange={(e) => setPackSlug(e.target.value)} /></label>
            <label>Nombre es<input style={input} value={packNameEs} onChange={(e) => setPackNameEs(e.target.value)} /></label>
            <label>Nombre dom<input style={input} value={packNameDom} onChange={(e) => setPackNameDom(e.target.value)} /></label>
            <label>Orden<input style={input} type="number" value={packOrder} onChange={(e) => setPackOrder(Number(e.target.value))} /></label>
            <label>
              Portada (sticker del pack)
              <select style={input} value={packCover} onChange={(e) => setPackCover(e.target.value)}>
                <option value="">Sin portada</option>
                {(packs.find((p) => p.id === editingPackId)?.stickerIds || stickers.map((s) => s.id)).map((id) => {
                  const sticker = stickers.find((s) => s.id === id);
                  return sticker ? <option key={id} value={id}>{sticker.names.es}</option> : null;
                })}
              </select>
            </label>
            <div>
              Categorías
              {categories.map((category) => (
                <label key={category.id} style={{ display: "block" }}>
                  <input
                    type="checkbox"
                    checked={packCats.includes(category.id)}
                    onChange={(e) =>
                      setPackCats((prev) =>
                        e.target.checked ? [...prev, category.id] : prev.filter((id) => id !== category.id),
                      )
                    }
                  />{" "}
                  {category.name}
                </label>
              ))}
            </div>
            {canEdit && (
              <button
                style={btn(c.accent)}
                onClick={() =>
                  run(async () => {
                    const current = packs.find((p) => p.id === editingPackId);
                    await stickerManageService.savePack({
                      id: editingPackId || undefined,
                      slug: packSlug,
                      names: { es: packNameEs, dom: packNameDom },
                      sortOrder: packOrder,
                      idCoverSticker: packCover || null,
                      categoryIds: packCats,
                      catalogRevision: current?.catalogRevision,
                    });
                    setEditingPackId(null);
                    await load();
                  })
                }
              >
                Guardar pack
              </button>
            )}
            {editingPackId && (
              <div style={{ marginTop: 12 }}>
                <strong>Stickers del pack</strong>
                <p style={{ color: c.textMuted, fontSize: 13 }}>Quitar un sticker del pack no borra el sticker.</p>
                {(packs.find((p) => p.id === editingPackId)?.stickerIds || []).map((id) => {
                  const sticker = stickers.find((s) => s.id === id);
                  return (
                    <div key={id} style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
                      <span>{sticker?.names.es || id}</span>
                      {canEdit && sticker && (
                        <button
                          style={btn(c.warning)}
                          onClick={() =>
                            run(async () => {
                              await stickerManageService.setPacks(
                                sticker.id,
                                sticker.packIds
                                  .filter((packId) => packId !== editingPackId)
                                  .map((idPack, index) => ({ idPack, sortOrder: index + 1 })),
                                sticker.catalogRevision,
                              );
                              await load();
                            })
                          }
                        >
                          Quitar del pack
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "categories" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={card}>
            {categories.map((category) => (
              <div key={category.id} style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10 }}>
                <div style={{ flex: 1 }}>
                  <strong>{category.name}</strong>
                  <div style={{ color: c.textMuted, fontSize: 12 }}>
                    {stateLabel[category.publicationState]} · orden {category.sortOrder} · {category.names.dom}
                  </div>
                </div>
                {canEdit && (
                  <button
                    style={btn(c.accent)}
                    onClick={() => {
                      setEditingCatId(category.id);
                      setCatSlug(category.slug);
                      setCatNameEs(category.names.es);
                      setCatNameDom(category.names.dom);
                      setCatOrder(category.sortOrder);
                    }}
                  >
                    Editar
                  </button>
                )}
                {canPublish && category.publicationState !== "PUBLISHED" && (
                  <button style={btn(c.success)} onClick={() => run(async () => { await stickerManageService.publishCategory(category.id, category.catalogRevision); await load(); })}>Publicar</button>
                )}
                {canWithdraw && category.publicationState === "PUBLISHED" && (
                  <button style={btn(c.warning)} onClick={() => run(async () => { await stickerManageService.withdrawCategory(category.id, category.catalogRevision); await load(); })}>Retirar</button>
                )}
              </div>
            ))}
          </div>
          <div style={card}>
            <h3>{editingCatId ? "Editar categoría" : "Nueva categoría"}</h3>
            <label>Slug<input style={input} value={catSlug} onChange={(e) => setCatSlug(e.target.value)} /></label>
            <label>Nombre es<input style={input} value={catNameEs} onChange={(e) => setCatNameEs(e.target.value)} /></label>
            <label>Nombre dom<input style={input} value={catNameDom} onChange={(e) => setCatNameDom(e.target.value)} /></label>
            <label>Orden<input style={input} type="number" value={catOrder} onChange={(e) => setCatOrder(Number(e.target.value))} /></label>
            {canEdit && (
              <button
                style={btn(c.accent)}
                onClick={() =>
                  run(async () => {
                    const current = categories.find((c) => c.id === editingCatId);
                    await stickerManageService.saveCategory({
                      id: editingCatId || undefined,
                      slug: catSlug,
                      names: { es: catNameEs, dom: catNameDom },
                      sortOrder: catOrder,
                      catalogRevision: current?.catalogRevision,
                    });
                    setEditingCatId(null);
                    await load();
                  })
                }
              >
                Guardar categoría
              </button>
            )}
          </div>
        </div>
      )}
      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 20,
          }}
        >
          <div style={{ ...card, maxWidth: 480 }}>
            <h2 style={{ marginTop: 0 }}>{pendingConfirm.title}</h2>
            <p>{pendingConfirm.effect}</p>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                style={btn(c.accent)}
                onClick={() => {
                  const action = pendingConfirm.onYes;
                  setPendingConfirm(null);
                  action();
                }}
              >
                Confirmar
              </button>
              <button style={btn(c.textMuted)} onClick={() => setPendingConfirm(null)}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Stickers;
