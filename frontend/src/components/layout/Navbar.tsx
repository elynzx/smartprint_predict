import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { RoleEnum } from "../../types";

function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function formatRoleLabel(role: string): string {
  if (role === RoleEnum.ADMIN) return "Compras / Administrador";
  if (role === RoleEnum.WORKER) return "Operador de Almacén";
  if (role === RoleEnum.COMMERCIAL) return "Asesor de Ventas";
  return role;
}

function getDefaultEmailForRole(role: string): string {
  if (role === RoleEnum.ADMIN) return "admin@resep.pe";
  if (role === RoleEnum.WORKER) return "almacen@resep.pe";
  if (role === RoleEnum.COMMERCIAL) return "comercial@resep.pe";
  return "usuario@resep.pe";
}

function resolveSectionLabel(pathname: string): string {
  if (pathname.includes("/dashboard")) return "Inicio";
  if (pathname.includes("/inventory") || pathname.includes("/inventario")) {
    return "Inventario";
  }
  if (pathname.includes("/movements") || pathname.includes("/movimientos")) {
    return "Movimientos";
  }
  if (pathname.includes("/alerts") || pathname.includes("/alertas")) {
    return "Alertas";
  }
  if (pathname.includes("/predictions") || pathname.includes("/prediccion")) {
    return "Predicción de Compras";
  }
  if (pathname.includes("/reports") || pathname.includes("/reportes")) {
    return "Reportes";
  }
  if (pathname.includes("/users") || pathname.includes("/usuarios")) {
    return "Usuarios";
  }
  if (pathname.includes("/disponibilidad")) return "Disponibilidad Comercial";
  return "Panel Operativo";
}

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const dropdownContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isDropdownOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownContainerRef.current &&
        !dropdownContainerRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDropdownOpen]);

  function handleLogout() {
    setIsDropdownOpen(false);
    logout();
    navigate("/login", { replace: true });
  }

  const userEmail =
    user?.email || (user ? getDefaultEmailForRole(user.rol) : "");
  const sectionLabel = resolveSectionLabel(location.pathname);

  return (
    <header className="navbar bg-white/85 backdrop-blur-md border-b border-[#E8EDF5]">
      <div className="navbar-context">
        <span className="navbar-brand-pill">RESEP</span>
        <span className="navbar-section-sep" aria-hidden="true">
          /
        </span>
        <span className="navbar-section-name">{sectionLabel}</span>
      </div>

      <div className="navbar-right">
        {user && (
          <div className="profile-dropdown-wrapper" ref={dropdownContainerRef}>
            <button
              type="button"
              className="profile"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              aria-expanded={isDropdownOpen}
              aria-haspopup="menu"
              title="Haga clic aquí para ver su cuenta o salir del sistema"
            >
              <span className="avatar">{getInitials(user.nombre)}</span>
              <span className="profile-text">
                <strong>{user.nombre}</strong>
                <small>{formatRoleLabel(user.rol)}</small>
              </span>
              <span className="profile-caret" aria-hidden="true">
                ▾
              </span>
            </button>

            {isDropdownOpen && (
              <div
                className="profile-dropdown-menu bg-white border border-[#E8EDF5] rounded-[12px]"
                role="menu"
                aria-label="Menú de usuario"
              >
                <div className="profile-dropdown-header">
                  <strong className="text-[#17233D]">{user.nombre}</strong>
                  <small className="text-[#75819A]">{userEmail}</small>
                  <span className="profile-role-badge bg-[#E9F1FF] text-[#0F52BA]">
                    {formatRoleLabel(user.rol)}
                  </span>
                </div>

                {user.rol === RoleEnum.ADMIN && (
                  <>
                    <div className="profile-dropdown-divider" />
                    <Link
                      to="/app/users"
                      className="profile-dropdown-item text-[#17233D]"
                      role="menuitem"
                      onClick={() => setIsDropdownOpen(false)}
                    >
                      <span>Gestión de usuarios</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </>
                )}

                <div className="profile-dropdown-divider" />

                <button
                  type="button"
                  className="profile-dropdown-item profile-logout-btn text-[#EF4444]"
                  role="menuitem"
                  onClick={handleLogout}
                >
                  <span>Cerrar sesión (Salir)</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
