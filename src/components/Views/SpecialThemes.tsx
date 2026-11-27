import { CSSProperties, useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Colors } from "../constants/Colors";
import { Permissions } from "../constants/Permissions";
import { useThemeContext } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { usePermissions } from "../hooks/usePermissions";
import {
  SpecialThemeModel,
  SUPPORTED_SPECIAL_THEME_KEYS,
} from "../Models/SpecialTheme/SpecialThemeModel";
import { formatDate } from "../Modules/Settings/Common/Utils";
import specialThemeService from "../Services/SpecialTheme/SpecialThemeService";

type SpecialThemesProps = {
  /** When true, styles match Settings panel and show back link to Aspecto. */
  embedded?: boolean;
};

const SpecialThemes = ({ embedded = false }: SpecialThemesProps) => {
  const navigate = useNavigate();
  const { theme } = useThemeContext();
  const colors = theme === "dark" ? Colors.dark : Colors.light;
  const c = colors.colors;
  const { showToast } = useToast();
  const { can } = usePermissions();

  const canView = can(Permissions.MANAGE_SPECIAL_THEMES_VIEW);
  const canCreate =
    canView && can(Permissions.MANAGE_SPECIAL_THEMES_CREATE);
  const canEdit = canView && can(Permissions.MANAGE_SPECIAL_THEMES_EDIT);
  const canActivate =
    canView && can(Permissions.MANAGE_SPECIAL_THEMES_ACTIVATE);

  const [rows, setRows] = useState<SpecialThemeModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<SpecialThemeModel | null>(null);
  const [formKey, setFormKey] = useState<string>(SUPPORTED_SPECIAL_THEME_KEYS[0]);
  const [formName, setFormName] = useState("Dominicanidad");
  const [formDescription, setFormDescription] = useState(
    "Tema especial inspirado en la República Dominicana",
  );
  const [formPriority, setFormPriority] = useState(1);

  const load = useCallback(async () => {
    if (!canView) {
      setRows([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await specialThemeService.list();
      setRows(data);
    } catch (error: any) {
      setRows([]);
      showToast({
        type: "error",
        title: "Error",
        description:
          error?.response?.data?.message ||
          "No se pudieron cargar los temas especiales",
        duration: 4000,
      });
    } finally {
      setLoading(false);
    }
  }, [canView, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const registeredKeys = useMemo(
    () => new Set(rows.map((r) => r.key)),
    [rows],
  );

  const activeTheme = useMemo(
    () => rows.find((r) => r.isEnabled) || null,
    [rows],
  );

  const openCreate = () => {
    if (!canCreate) return;
    setEditing(null);
    const nextKey =
      SUPPORTED_SPECIAL_THEME_KEYS.find((k) => !registeredKeys.has(k)) ||
      SUPPORTED_SPECIAL_THEME_KEYS[0];
    setFormKey(nextKey);
    setFormName(nextKey === "dominican-independence" ? "Dominicanidad" : nextKey);
    setFormDescription(
      nextKey === "dominican-independence"
        ? "Tema especial inspirado en la República Dominicana"
        : "",
    );
    setFormPriority(1);
    setShowForm(true);
  };

  const openEdit = (row: SpecialThemeModel) => {
    if (!canEdit) return;
    setEditing(row);
    setFormKey(row.key);
    setFormName(row.name);
    setFormDescription(row.description || "");
    setFormPriority(row.priority || 1);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (editing ? !canEdit : !canCreate) return;
    const name = formName.trim();
    if (!name) {
      showToast({
        type: "error",
        title: "Validación",
        description: "El nombre es obligatorio",
        duration: 3000,
      });
      return;
    }

    setBusyId("form");
    try {
      if (editing) {
        await specialThemeService.update(editing.id, {
          name,
          description: formDescription.trim(),
          priority: formPriority,
        });
      } else {
        await specialThemeService.create({
          key: formKey,
          name,
          description: formDescription.trim(),
          priority: formPriority,
        });
      }
      setShowForm(false);
      await load();
      showToast({
        type: "success",
        title: "Guardado",
        description: editing ? "Tema actualizado" : "Tema creado (inactivo)",
        duration: 3000,
      });
    } catch (error: any) {
      showToast({
        type: "error",
        title: "Error",
        description:
          error?.response?.data?.message || "No se pudo guardar el tema",
        duration: 4000,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleActivate = async (row: SpecialThemeModel) => {
    if (!canActivate) return;
    const ok = window.confirm(
      `¿Activar el tema «${row.name}» para todos los dispositivos?\n\nLos usuarios seguirán pudiendo desactivarlo individualmente en Aspecto.`,
    );
    if (!ok) return;

    setBusyId(row.id);
    try {
      await specialThemeService.activate(row.id);
      await load();
      showToast({
        type: "success",
        title: "Activado",
        description: `«${row.name}» está activo globalmente`,
        duration: 3500,
      });
    } catch (error: any) {
      showToast({
        type: "error",
        title: "Error",
        description:
          error?.response?.data?.message || "No se pudo activar el tema",
        duration: 4000,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeactivate = async (row: SpecialThemeModel) => {
    if (!canActivate) return;
    const ok = window.confirm(
      `¿Desactivar el tema «${row.name}» globalmente?\n\nDesaparecerá de la app hasta una nueva activación.`,
    );
    if (!ok) return;

    setBusyId(row.id);
    try {
      await specialThemeService.deactivate(row.id);
      await load();
      showToast({
        type: "success",
        title: "Desactivado",
        description: `«${row.name}» ya no está disponible en la app`,
        duration: 3500,
      });
    } catch (error: any) {
      showToast({
        type: "error",
        title: "Error",
        description:
          error?.response?.data?.message || "No se pudo desactivar el tema",
        duration: 4000,
      });
    } finally {
      setBusyId(null);
    }
  };

  const cardStyle: CSSProperties = {
    padding: 18,
    borderRadius: 16,
    background: c.card || (theme === "dark" ? "#1e293b" : "#fff"),
    border: `1px solid ${theme === "dark" ? "#334155" : "#e2e8f0"}`,
  };

  return (
    <div style={{ padding: embedded ? 0 : 24, color: c.text }}>
      {embedded ? (
        <button
          type="button"
          onClick={() => navigate("/settings/appearance")}
          style={{
            background: "transparent",
            border: "none",
            color: c.accent || "#6b73f0",
            cursor: "pointer",
            fontSize: 12,
            fontWeight: 600,
            padding: 0,
            marginBottom: 12,
            fontFamily: "inherit",
          }}
        >
          ← Volver a Aspecto
        </button>
      ) : null}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: embedded ? 18 : 24, fontWeight: 800 }}>
            🎇 Temas especiales
          </h1>
          <p
            style={{
              margin: "8px 0 0",
              color: c.textMuted || "#94a3b8",
              fontSize: 13,
            }}
          >
            Solo los temas creados y activados aquí aparecen en Aycoro. Como
            máximo uno activo a la vez.
          </p>
        </div>
        {canCreate ? (
          <button
            type="button"
            onClick={openCreate}
            style={{
              background: c.primary || "#6b73f0",
              color: "#fff",
              border: "none",
              borderRadius: 10,
              padding: "10px 16px",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Crear tema
          </button>
        ) : null}
      </div>

      {/* Tema activo */}
      <section style={{ marginBottom: 20 }}>
        <h2 style={{ margin: "0 0 10px", fontSize: 16 }}>Tema activo</h2>
        {loading ? (
          <div style={{ ...cardStyle, color: c.textMuted }}>Cargando…</div>
        ) : activeTheme ? (
          <div
            style={{
              ...cardStyle,
              border: "1px solid rgba(34,197,94,0.45)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <strong style={{ fontSize: 17 }}>{activeTheme.name}</strong>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  padding: "3px 8px",
                  borderRadius: 999,
                  background: "rgba(34,197,94,0.15)",
                  color: "#16a34a",
                }}
              >
                Activo
              </span>
            </div>
            <div style={{ marginTop: 6, fontSize: 13, color: c.textMuted }}>
              Identificador: <code>{activeTheme.key}</code>
            </div>
            {activeTheme.description ? (
              <p style={{ margin: "8px 0 0", fontSize: 14, lineHeight: 1.45 }}>
                {activeTheme.description}
              </p>
            ) : null}
            <div
              style={{
                marginTop: 10,
                fontSize: 12,
                color: c.textMuted,
                display: "flex",
                gap: 16,
                flexWrap: "wrap",
              }}
            >
              <span>
                Activación:{" "}
                {activeTheme.activatedAt
                  ? formatDate(activeTheme.activatedAt)
                  : "—"}
              </span>
              <span>Prioridad: {activeTheme.priority}</span>
            </div>
            {canActivate ? (
              <div style={{ marginTop: 12 }}>
                <button
                  type="button"
                  disabled={busyId === activeTheme.id}
                  onClick={() => handleDeactivate(activeTheme)}
                  style={btnDanger(theme)}
                >
                  Desactivar
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div style={{ ...cardStyle, color: c.textMuted }}>
            No hay ningún tema especial activo actualmente.
          </div>
        )}
      </section>

      {/* Lista */}
      <section>
        <h2 style={{ margin: "0 0 10px", fontSize: 16 }}>Lista de temas</h2>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: c.textMuted }}>
            Cargando…
          </div>
        ) : rows.length === 0 ? (
          <div style={cardStyle}>
            No hay temas registrados. Mientras no exista uno activo, la app no
            mostrará decoraciones especiales.
          </div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {rows.map((row) => (
              <div
                key={row.id}
                style={{
                  ...cardStyle,
                  border: `1px solid ${
                    row.isEnabled
                      ? "rgba(34,197,94,0.45)"
                      : theme === "dark"
                        ? "#334155"
                        : "#e2e8f0"
                  }`,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 16,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 10 }}
                    >
                      <strong style={{ fontSize: 17 }}>{row.name}</strong>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          padding: "3px 8px",
                          borderRadius: 999,
                          background: row.isEnabled
                            ? "rgba(34,197,94,0.15)"
                            : "rgba(148,163,184,0.2)",
                          color: row.isEnabled ? "#16a34a" : "#94a3b8",
                        }}
                      >
                        {row.isEnabled ? "Activo" : "Inactivo"}
                      </span>
                    </div>
                    <div
                      style={{ marginTop: 6, fontSize: 13, color: c.textMuted }}
                    >
                      Identificador: <code>{row.key}</code>
                    </div>
                    {row.description ? (
                      <p
                        style={{
                          margin: "8px 0 0",
                          fontSize: 14,
                          lineHeight: 1.45,
                        }}
                      >
                        {row.description}
                      </p>
                    ) : null}
                    <div
                      style={{
                        marginTop: 10,
                        fontSize: 12,
                        color: c.textMuted,
                        display: "flex",
                        gap: 16,
                        flexWrap: "wrap",
                      }}
                    >
                      <span>Creado: {formatDate(row.createDate)}</span>
                      <span>
                        Activación:{" "}
                        {row.activatedAt ? formatDate(row.activatedAt) : "—"}
                      </span>
                      <span>Prioridad: {row.priority}</span>
                    </div>
                  </div>
                  {(canEdit || canActivate) && (
                    <div
                      style={{
                        display: "flex",
                        gap: 8,
                        alignItems: "flex-start",
                        flexWrap: "wrap",
                      }}
                    >
                      {canEdit ? (
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={() => openEdit(row)}
                          style={btnSecondary(theme)}
                        >
                          Editar
                        </button>
                      ) : null}
                      {canActivate ? (
                        row.isEnabled ? (
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() => handleDeactivate(row)}
                            style={btnDanger(theme)}
                          >
                            Desactivar
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() => handleActivate(row)}
                            style={btnPrimary(theme)}
                          >
                            Activar
                          </button>
                        )
                      ) : null}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {showForm ? (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background:
              theme === "dark" ? "rgba(0,0,0,0.75)" : "rgba(15,23,42,0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
            padding: 16,
          }}
        >
          <div
            style={{
              width: "min(480px, 100%)",
              borderRadius: 16,
              background: theme === "dark" ? "#0f172a" : "#fff",
              padding: 20,
              border: `1px solid ${theme === "dark" ? "#334155" : "#e2e8f0"}`,
            }}
          >
            <h2 style={{ marginTop: 0 }}>
              {editing ? "Editar tema" : "Crear tema especial"}
            </h2>
            {!editing ? (
              <label style={labelStyle}>
                Identificador
                <select
                  value={formKey}
                  onChange={(e) => setFormKey(e.target.value)}
                  style={inputStyle(theme)}
                >
                  {SUPPORTED_SPECIAL_THEME_KEYS.map((key) => (
                    <option
                      key={key}
                      value={key}
                      disabled={registeredKeys.has(key)}
                    >
                      {key}
                      {registeredKeys.has(key) ? " (ya registrado)" : ""}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <div
                style={{ marginBottom: 12, fontSize: 13, color: c.textMuted }}
              >
                Identificador: <code>{formKey}</code> (inmutable)
              </div>
            )}
            <label style={labelStyle}>
              Nombre
              <input
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                style={inputStyle(theme)}
              />
            </label>
            <label style={labelStyle}>
              Descripción
              <textarea
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                rows={3}
                style={{ ...inputStyle(theme), resize: "vertical" }}
              />
            </label>
            <label style={labelStyle}>
              Prioridad
              <input
                type="number"
                min={1}
                value={formPriority}
                onChange={(e) => setFormPriority(Number(e.target.value) || 1)}
                style={inputStyle(theme)}
              />
            </label>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 8,
                marginTop: 16,
              }}
            >
              <button
                type="button"
                onClick={() => setShowForm(false)}
                style={btnSecondary(theme)}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busyId === "form"}
                onClick={handleSave}
                style={btnPrimary(theme)}
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

const labelStyle: CSSProperties = {
  display: "block",
  fontSize: 13,
  fontWeight: 600,
  marginBottom: 12,
};

const inputStyle = (theme: string): CSSProperties => ({
  display: "block",
  width: "100%",
  marginTop: 6,
  padding: "10px 12px",
  borderRadius: 10,
  border: `1px solid ${theme === "dark" ? "#334155" : "#cbd5e1"}`,
  background: theme === "dark" ? "#1e293b" : "#fff",
  color: "inherit",
  boxSizing: "border-box",
});

const btnPrimary = (_theme: string): CSSProperties => ({
  background: "#16a34a",
  color: "#fff",
  border: "none",
  borderRadius: 10,
  padding: "8px 12px",
  cursor: "pointer",
  fontWeight: 600,
});

const btnDanger = (_theme: string): CSSProperties => ({
  background: "#dc2626",
  color: "#fff",
  border: "none",
  borderRadius: 10,
  padding: "8px 12px",
  cursor: "pointer",
  fontWeight: 600,
});

const btnSecondary = (theme: string): CSSProperties => ({
  background: theme === "dark" ? "#334155" : "#e2e8f0",
  color: "inherit",
  border: "none",
  borderRadius: 10,
  padding: "8px 12px",
  cursor: "pointer",
  fontWeight: 600,
});

export default SpecialThemes;
