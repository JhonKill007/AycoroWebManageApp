export const Permissions = Object.freeze({
  VIEW_DASHBOARD: "p1",
  VIEW_ANALYTICS: "p2",
  VIEW_USERS: "p3",
  EDIT_USERS: "p4",
  SANCTION_USERS: "p5",
  DELETE_USERS: "p6",
  VIEW_POSTS: "p7",
  DELETE_POSTS: "p8",
  VIEW_MODERATION: "p9",
  MODERATE: "p10",
  VIEW_LOGS: "p11",
  MANAGE_SETTINGS: "p12",
  MANAGE_ADMINS: "p13",
  DANGER_ZONE: "p14",
  VIEW_ERROR_LOGS: "p15",
  VIEW_SESSION_LOGS: "p16",
  VIEW_STORIES: "p17",
  VIEW_AUDIOS: "p18",
  VIEW_COMMENTS: "p19",
  VIEW_TRENDS: "p20",
  ASSIGN_VERIFICATION: "p21",
  VAULT_ACCESS: "p22",
  VAULT_CREATE_SECRET: "p23",
  /** Consulta del historial UserActivityLog de un usuario. Independiente de VIEW_USERS. */
  VIEW_USER_ACTIVITY_HISTORY: "p24",
  /** Acceso a la sección Configuraciones → Aspecto. Independiente de MANAGE_SETTINGS. */
  MANAGE_APPEARANCE_VIEW: "p25",
  /** Ver lista, detalle y tema especial activo. */
  MANAGE_SPECIAL_THEMES_VIEW: "p26",
  /** Crear temas especiales (no implica activarlos). */
  MANAGE_SPECIAL_THEMES_CREATE: "p27",
  /** Editar metadatos de temas especiales existentes. */
  MANAGE_SPECIAL_THEMES_EDIT: "p28",
  /** Activar o desactivar el tema especial global. */
  MANAGE_SPECIAL_THEMES_ACTIVATE: "p29",
  /** Ver catálogo admin de stickers, incluidos borradores. */
  MANAGE_STICKERS_VIEW: "p30",
  /** Crear borrador y subir el primer archivo. */
  MANAGE_STICKERS_CREATE: "p31",
  /** Editar metadata, orden, packs y reemplazar archivo de borrador. */
  MANAGE_STICKERS_EDIT: "p32",
  /** Publicar sticker, pack o categoría. */
  MANAGE_STICKERS_PUBLISH: "p33",
  /** Retirar sticker, pack o categoría del catálogo. */
  MANAGE_STICKERS_WITHDRAW: "p34",
  /** Bloquear y desbloquear sticker por moderación. */
  MANAGE_STICKERS_BLOCK: "p35",
});

export type Permission = (typeof Permissions)[keyof typeof Permissions];

export const hasAnyPermission = (
  granted: string[] | undefined,
  required: Permission[],
) => required.some((permission) => granted?.includes(permission));

export const hasAllPermissions = (
  granted: string[] | undefined,
  required: Permission[],
) => required.every((permission) => granted?.includes(permission));

export const getDefaultAllowedRoute = (granted: string[] | undefined) => {
  const routes: Array<[Permission, string]> = [
    [Permissions.VIEW_DASHBOARD, "/"],
    [Permissions.VIEW_ANALYTICS, "/analytics"],
    [Permissions.VIEW_TRENDS, "/trends"],
    [Permissions.VIEW_MODERATION, "/reports"],
    [Permissions.VIEW_USERS, "/users"],
    [Permissions.VIEW_POSTS, "/publications"],
    [Permissions.VIEW_STORIES, "/stories"],
    [Permissions.VIEW_AUDIOS, "/audios"],
    [Permissions.VIEW_COMMENTS, "/comments"],
    [Permissions.MANAGE_SETTINGS, "/settings"],
    [Permissions.MANAGE_ADMINS, "/settings"],
    [Permissions.DANGER_ZONE, "/settings"],
    [Permissions.VAULT_ACCESS, "/settings"],
    [Permissions.MANAGE_APPEARANCE_VIEW, "/settings/appearance"],
    [Permissions.MANAGE_SPECIAL_THEMES_VIEW, "/settings/appearance"],
    [Permissions.MANAGE_STICKERS_VIEW, "/stickers"],
    [Permissions.VIEW_ERROR_LOGS, "/logs"],
    [Permissions.VIEW_SESSION_LOGS, "/session"],
  ];
  return routes.find(([permission]) => granted?.includes(permission))?.[1];
};
