import {
  ArrowLeftRight,
  Bell,
  Calendar,
  CheckCircle2,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Package,
  Sparkles,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { RoleEnum } from "../../types";

export interface SidebarProps {
  alertCount: number;
}

interface NavigationItem {
  label: string;
  path: string;
  icon: LucideIcon;
  adminOnly?: boolean;
  showAlertBadge?: boolean;
}

const OPERATIONAL_LINKS: NavigationItem[] = [
  { label: "Inicio", path: "/app/dashboard", icon: LayoutDashboard },
  { label: "Inventario", path: "/app/inventory", icon: Package },
  { label: "Movimientos", path: "/app/movements", icon: ArrowLeftRight },
  {
    label: "Alertas",
    path: "/app/alerts",
    icon: Bell,
    showAlertBadge: true,
  },
  {
    label: "Predicción",
    path: "/app/predictions",
    icon: TrendingUp,
    adminOnly: true,
  },
  { label: "Reportes", path: "/app/reports", icon: FileSpreadsheet },
  {
    label: "Disponibilidad",
    path: "/disponibilidad",
    icon: CheckCircle2,
    adminOnly: true,
  },
  {
    label: "Usuarios",
    path: "/app/users",
    icon: Users,
    adminOnly: true,
  },
];

const COMMERCIAL_LINKS: NavigationItem[] = [
  {
    label: "Disponibilidad",
    path: "/disponibilidad",
    icon: CheckCircle2,
  },
];

function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function formatRoleLabel(role: string): string {
  if (role === RoleEnum.ADMIN) return "Administrador";
  if (role === RoleEnum.WORKER) return "Operador de Almacén";
  if (role === RoleEnum.COMMERCIAL) return "Asesor de Ventas";
  return role;
}

function resolveNavLinkClass({ isActive }: { isActive: boolean }): string {
  return isActive
    ? "menu-link active bg-[#E9F1FF] text-[#0F52BA] font-bold"
    : "menu-link text-[#5B6782]";
}

function formatTodayLabel(): string {
  const formatted = new Intl.DateTimeFormat("es-PE", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function Sidebar({ alertCount }: SidebarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isCommercial = user?.rol === RoleEnum.COMMERCIAL;
  const isAdmin = user?.rol === RoleEnum.ADMIN;
  const todayLabel = formatTodayLabel();

  const visibleLinks = isCommercial
    ? COMMERCIAL_LINKS
    : OPERATIONAL_LINKS.filter((item) => !item.adminOnly || isAdmin);

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <aside className="sidebar bg-white border-r border-[#E8EDF5]">
      <div className="brand">
        <span className="brand-mark">R</span>
        <div className="brand-copy">
          <strong>RESEP</strong>
          <small>
            SmartPrint <b>Predict</b>
          </small>
        </div>
      </div>

      <div className="sidebar-date-pill" title="Fecha actual del sistema">
        <Calendar size={15} strokeWidth={2} aria-hidden="true" />
        <span>{todayLabel}</span>
      </div>

      <nav className="menu" aria-label="Navegación principal">
        {visibleLinks.map((item) => {
          const IconComponent = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end
              className={resolveNavLinkClass}
            >
              <span className="menu-link-main">
                <IconComponent
                  size={19}
                  strokeWidth={2}
                  className="menu-link-icon"
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </span>
              {item.showAlertBadge && alertCount > 0 && (
                <span className="alert-badge">{alertCount}</span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="ai-status-pill">
          <Sparkles size={15} strokeWidth={2.2} aria-hidden="true" />
          <span>Asistente IA activo</span>
        </div>

        {user && (
          <div className="sidebar-user-card">
            <div className="sidebar-user-info">
              <span className="avatar">{getInitials(user.nombre)}</span>
              <div className="sidebar-user-meta">
                <strong title={user.nombre}>{user.nombre}</strong>
                <small title={user.email}>{formatRoleLabel(user.rol)}</small>
              </div>
            </div>

            <button
              type="button"
              className="sidebar-logout-btn"
              onClick={handleLogout}
            >
              <LogOut size={16} strokeWidth={2} aria-hidden="true" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
