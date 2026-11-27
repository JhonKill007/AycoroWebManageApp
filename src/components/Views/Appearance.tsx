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

/** Contenedor de configuraciones visuales bajo Configuraciones → Aspecto. */
const Appearance = () => {
  const navigate = useNavigate();
  const { theme } = useThemeContext();
  const colors = theme === "dark" ? Colors.dark : Colors.light;
  const c = colors.colors;
  const { can } = usePermissions();

  const visible = MODULES.filter((m) => can(m.permission));

  return (
    <div style={{ padding: 24, color: c.text }}>
      <h1 style={{ margin: 0, fontSize: 24 }}>🎨 Aspecto</h1>
      <p
        style={{
          margin: "8px 0 20px",
          color: c.textMuted || "#94a3b8",
          fontSize: 14,
        }}
      >
        Configuraciones visuales administradas desde Manage. Aquí se agrupan
        los módulos de aspecto sin mezclarlos con el resto del sistema.
      </p>

      {visible.length === 0 ? (
        <div
          style={{
            padding: 24,
            borderRadius: 16,
            background: c.card || (theme === "dark" ? "#1e293b" : "#fff"),
            border: `1px solid ${theme === "dark" ? "#334155" : "#e2e8f0"}`,
            color: c.textMuted,
          }}
        >
          No tienes permisos para consultar módulos de aspecto. Solicita acceso
          a Temas especiales u otros módulos visuales.
        </div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {visible.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => navigate(mod.path)}
              style={{
                textAlign: "left",
                padding: 18,
                borderRadius: 16,
                background: c.card || (theme === "dark" ? "#1e293b" : "#fff"),
                border: `1px solid ${theme === "dark" ? "#334155" : "#e2e8f0"}`,
                cursor: "pointer",
                color: "inherit",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 22 }}>{mod.emoji}</span>
                <strong style={{ fontSize: 16 }}>{mod.title}</strong>
              </div>
              <p
                style={{
                  margin: "8px 0 0",
                  fontSize: 13,
                  color: c.textMuted,
                  lineHeight: 1.45,
                }}
              >
                {mod.description}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default Appearance;
