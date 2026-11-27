import { useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Colors } from "../constants/Colors";
import { Permission, Permissions } from "../constants/Permissions";
import { useThemeContext } from "../context/ThemeContext";
import { usePermissions } from "../hooks/usePermissions";
import RolesTab from "../Modules/Settings/Role/Components/RolesTab";
import SecretsTab from "../Modules/Settings/Secrets/Components/SecretsTab";
import SystemConfigurationTab from "../Modules/Settings/SystemConfiguration/Components/SystemConfigurationTab";
import { ManagersTab } from "../Modules/Settings/Team/Components/ManagersTab";
import VersionsTab from "../Modules/Settings/Version/Components/VersionsTab";
import Appearance from "./Appearance";
import SpecialThemes from "./SpecialThemes";

type SettingsSection = {
  id: string;
  label: string;
  emoji: string;
  path: string;
  permissions?: Permission[];
  requireSuperAdmin?: boolean;
};

const SECTIONS: SettingsSection[] = [
  {
    id: "sistema",
    label: "Configuración del sistema",
    emoji: "🛠️",
    path: "/settings/sistema",
    requireSuperAdmin: true,
  },
  {
    id: "secretos",
    label: "Secretos",
    emoji: "🔐",
    path: "/settings/secretos",
    permissions: [Permissions.VAULT_ACCESS],
  },
  {
    id: "aspecto",
    label: "Aspecto",
    emoji: "🎨",
    path: "/settings/appearance",
    permissions: [Permissions.MANAGE_APPEARANCE_VIEW],
  },
  {
    id: "manager",
    label: "Manager",
    emoji: "👮",
    path: "/settings/manager",
    permissions: [Permissions.MANAGE_ADMINS],
  },
  {
    id: "roles",
    label: "Roles",
    emoji: "🎭",
    path: "/settings/roles",
    permissions: [Permissions.MANAGE_ADMINS],
  },
  {
    id: "versiones",
    label: "Versiones",
    emoji: "🚀",
    path: "/settings/versiones",
    permissions: [Permissions.MANAGE_SETTINGS],
  },
];

const resolveSectionId = (pathname: string): string | null => {
  if (
    pathname === "/settings/appearance" ||
    pathname.startsWith("/settings/appearance/")
  ) {
    return "aspecto";
  }
  const match = SECTIONS.find(
    (section) =>
      pathname === section.path || pathname.startsWith(`${section.path}/`),
  );
  return match?.id ?? null;
};

const Settings = () => {
  const { theme } = useThemeContext();
  const { can, canAny, isSuperAdmin, permissions } = usePermissions();
  const location = useLocation();
  const navigate = useNavigate();
  const colors = theme === "dark" ? Colors.dark : Colors.light;
  const c = colors.colors;

  const visibleSections = useMemo(
    () =>
      SECTIONS.filter((section) => {
        if (section.requireSuperAdmin) return isSuperAdmin;
        return canAny(...(section.permissions || []));
      }),
    // permissions/isSuperAdmin drive visibility; canAny is stable in behavior
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [permissions, isSuperAdmin],
  );

  const activeSection = resolveSectionId(location.pathname);
  const onSpecialThemes =
    location.pathname === "/settings/appearance/special-themes" ||
    location.pathname.startsWith("/settings/appearance/special-themes/");

  useEffect(() => {
    if (visibleSections.length === 0) return;
    const known = resolveSectionId(location.pathname);
    const allowed =
      known && visibleSections.some((section) => section.id === known);
    if (location.pathname === "/settings" || !allowed) {
      navigate(visibleSections[0].path, { replace: true });
    }
  }, [location.pathname, navigate, visibleSections]);

  const renderPanel = () => {
    if (activeSection === "aspecto") {
      if (onSpecialThemes) {
        if (!can(Permissions.MANAGE_SPECIAL_THEMES_VIEW)) {
          return (
            <div style={{ color: c.textMuted, fontSize: 13 }}>
              No tienes permiso para consultar Temas especiales.{" "}
              <button
                type="button"
                onClick={() => navigate("/settings/appearance")}
                style={{
                  background: "none",
                  border: "none",
                  color: c.accent,
                  cursor: "pointer",
                  fontWeight: 600,
                  fontFamily: "inherit",
                  padding: 0,
                }}
              >
                Volver a Aspecto
              </button>
            </div>
          );
        }
        return <SpecialThemes embedded />;
      }
      if (!can(Permissions.MANAGE_APPEARANCE_VIEW)) {
        return (
          <div style={{ color: c.textMuted, fontSize: 13 }}>
            No tienes permiso para acceder a Aspecto.
          </div>
        );
      }
      return <Appearance embedded />;
    }

    switch (activeSection) {
      case "manager":
        return <ManagersTab c={c} theme={theme} />;
      case "roles":
        return <RolesTab c={c} theme={theme} />;
      case "versiones":
        return <VersionsTab c={c} theme={theme} />;
      case "secretos":
        return <SecretsTab c={c} theme={theme} />;
      case "sistema":
        return <SystemConfigurationTab c={c} theme={theme} />;
      default:
        return (
          <div style={{ color: c.textMuted, fontSize: 13 }}>
            No tienes secciones de configuración disponibles.
          </div>
        );
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        .section-nav-item {
          display: flex; align-items: center; gap: 10px;
          padding: 10px 14px; border-radius: 12px;
          cursor: pointer; transition: all 0.15s;
          font-family: 'Plus Jakarta Sans', sans-serif;
          border: 1.5px solid transparent;
          user-select: none;
        }
        .section-nav-item:hover { background: ${c.accentSoft}; }
        .section-nav-item.active {
          background: ${c.accentMedium};
          border-color: ${c.accent}33;
        }
        @media (max-width: 768px) {
          .settings-responsive-layout {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
      <main
        style={{
          flex: 1,
          overflow: "auto",
          padding: "26px",
          fontFamily: "'Plus Jakarta Sans', sans-serif",
        }}
      >
        <div
          className="responsive-page-banner"
          style={{
            background:
              theme === "dark"
                ? "linear-gradient(135deg, #1a1a30, #0f0f22)"
                : "linear-gradient(135deg, #ededff, #f5f0ff)",
            border: `1.5px solid ${c.accentMedium}`,
            borderRadius: "20px",
            padding: "22px 28px",
            marginBottom: "22px",
            boxShadow: "0 4px 24px rgba(107,115,240,0.09)",
          }}
        >
          <div
            style={{
              fontSize: "18px",
              fontWeight: "800",
              color: c.text,
              marginBottom: "5px",
            }}
          >
            ⚙️ Configuración
          </div>
          <div style={{ fontSize: "13px", color: c.textMuted, lineHeight: 1.5 }}>
            Solo se muestran ajustes disponibles para tu rol: secretos, aspecto,
            managers, roles, versiones y configuración del sistema.
          </div>
        </div>
        <div
          className="settings-responsive-layout"
          style={{
            display: "grid",
            gridTemplateColumns: "220px 1fr",
            gap: "20px",
            alignItems: "start",
          }}
        >
          <div
            style={{
              background: c.card,
              border: `1.5px solid ${c.border}`,
              borderRadius: "18px",
              padding: "10px",
              boxShadow: "0 2px 16px rgba(107,115,240,0.06)",
              position: "sticky",
              top: "0",
            }}
          >
            {visibleSections.map((section) => {
              const isActive = activeSection === section.id;
              return (
                <div
                  key={section.id}
                  className={`section-nav-item${isActive ? " active" : ""}`}
                  onClick={() => navigate(section.path)}
                >
                  <span style={{ fontSize: "16px" }}>{section.emoji}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: isActive ? "700" : "500",
                      color: isActive ? c.accent : c.text,
                    }}
                  >
                    {section.label}
                  </span>
                </div>
              );
            })}
          </div>
          <div
            style={{
              background: c.card,
              border: `1.5px solid ${c.border}`,
              borderRadius: "18px",
              padding: "28px",
              boxShadow: "0 2px 16px rgba(107,115,240,0.06)",
              minHeight: "500px",
            }}
          >
            {renderPanel()}
          </div>
        </div>
      </main>
    </>
  );
};

export default Settings;
