import { useNavigate } from "react-router-dom";
import { Colors } from "../constants/Colors";
import { Permissions } from "../constants/Permissions";
import { useThemeContext } from "../context/ThemeContext";
import { usePermissions } from "../hooks/usePermissions";

const MODULES = [
  {
    id: "special-themes",
    emoji: "🎇",
    title: "Temas especiales",
    description:
      "Crear, editar y activar campañas visuales globales (máximo un tema activo).",
    path: "/settings/appearance/special-themes",
    permission: Permissions.MANAGE_SPECIAL_THEMES_VIEW,
  },
] as const;

type AppearanceProps = {
  /** When true, styles match Settings panel (no outer page padding). */
  embedded?: boolean;
};

/** Lista de configuraciones visuales dentro de Configuración → Aspecto. */
const Appearance = ({ embedded = false }: AppearanceProps) => {
  const navigate = useNavigate();
  const { theme } = useThemeContext();
  const colors = theme === "dark" ? Colors.dark : Colors.light;
  const c = colors.colors;
  const { can } = usePermissions();

  const visible = MODULES.filter((m) => can(m.permission));

  return (
    <div style={{ padding: embedded ? 0 : 24, color: c.text }}>
      <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 6 }}>
        🎨 Aspecto
      </div>
      <p
        style={{
          margin: "0 0 18px",
          color: c.textMuted || "#94a3b8",
          fontSize: 13,
          lineHeight: 1.5,
        }}
      >
        Configuraciones visuales administradas desde Manage. Selecciona un
        módulo para administrarlo.
      </p>

      {visible.length === 0 ? (
        <div
          style={{
            padding: 18,
            borderRadius: 14,
            background: theme === "dark" ? c.accentSoft : "#f8fafc",
            border: `1px solid ${c.border}`,
            color: c.textMuted,
            fontSize: 13,
          }}
        >
          No tienes permisos para consultar módulos de aspecto. Solicita acceso
          a Temas especiales u otros módulos visuales.
        </div>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {visible.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => navigate(mod.path)}
              style={{
                textAlign: "left",
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "14px 16px",
                borderRadius: 14,
                background: theme === "dark" ? c.accentSoft : "#f8fafc",
                border: `1.5px solid ${c.border}`,
                cursor: "pointer",
                color: "inherit",
                fontFamily: "inherit",
              }}
            >
              <span style={{ fontSize: 22, flexShrink: 0 }}>{mod.emoji}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span
                  style={{
                    display: "block",
                    fontSize: 14,
                    fontWeight: 700,
                    color: c.text,
                  }}
                >
                  {mod.title}
                </span>
                <span
                  style={{
                    display: "block",
                    marginTop: 4,
                    fontSize: 12,
                    color: c.textMuted,
                    lineHeight: 1.45,
                  }}
                >
                  {mod.description}
                </span>
              </span>
              <span
                style={{
                  fontSize: 18,
                  color: c.textMuted,
                  flexShrink: 0,
                }}
                aria-hidden
              >
                ›
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default Appearance;
