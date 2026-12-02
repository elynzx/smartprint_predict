import { PauseCircle, Pencil, PlayCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { LoadingSpinner } from "../../../components/ui/LoadingSpinner";
import { Pagination } from "../../../components/ui/Pagination";
import {
  formatRoleDisplayName,
  formatUserCode,
} from "../services/userService";
import type { UserItem } from "../types";

const USERS_PAGE_SIZE = 7;

export interface UserTableProps {
  users: UserItem[];
  currentUserId?: number;
  isLoading: boolean;
  onEditUser: (user: UserItem) => void;
  onToggleUserStatus: (user: UserItem) => void;
}

function getRoleBadgeClass(role: string): string {
  if (role === "administrador") {
    return "kpi-tag tag-blue";
  }
  if (role === "trabajador") {
    return "kpi-tag tag-cyan";
  }
  return "kpi-tag tag-amber";
}

export function UserTable({
  users,
  currentUserId,
  isLoading,
  onEditUser,
  onToggleUserStatus,
}: UserTableProps) {
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    setPage(1);
  }, [users.length]);

  if (isLoading) {
    return <LoadingSpinner label="Cargando directorio de usuarios..." />;
  }

  if (users.length === 0) {
    return (
      <div className="availability-empty">
        No se encontraron usuarios registrados en el sistema.
      </div>
    );
  }

  const startIdx = (page - 1) * USERS_PAGE_SIZE;
  const paginatedUsers = users.slice(startIdx, startIdx + USERS_PAGE_SIZE);

  return (
    <>
      <div className="table-scroll">
        <table className="inventory-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Nombre de la Persona</th>
              <th>Correo para Entrar</th>
              <th>Cargo / Función</th>
              <th>¿Puede Entrar?</th>
              <th className="num-col">Opciones</th>
            </tr>
          </thead>
          <tbody>
            {paginatedUsers.map((user) => {
              const isSelf = currentUserId === user.id;
              return (
                <tr key={user.id} className="inventory-row">
                  <td className="tabular-nums code-cell">
                    {formatUserCode(user.id)}
                  </td>
                  <td>
                    <div className="insumo-cell">
                      <strong className="insumo-row-name text-[#17233D]">
                        {user.nombre}
                      </strong>
                      {isSelf && (
                        <small className="insumo-row-meta">Sesión actual</small>
                      )}
                    </div>
                  </td>
                  <td className="text-[#64748B]">{user.email}</td>
                  <td>
                    <span className={getRoleBadgeClass(user.rol)}>
                      {formatRoleDisplayName(user.rol)}
                    </span>
                  </td>
                  <td>
                    <span
                      className={
                        user.activo
                          ? "status good bg-[#E9FBF5] text-[#10B981]"
                          : "status critical bg-[#FFF0F0] text-[#EF4444]"
                      }
                    >
                      <i
                        className={
                          user.activo
                            ? "status-dot dot-good"
                            : "status-dot dot-critical"
                        }
                      />
                      {user.activo ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="num-col row-actions-cell">
                    <button
                      type="button"
                      className="row-action-btn"
                      onClick={() => onEditUser(user)}
                      title="Cambiar datos de esta persona"
                    >
                      <Pencil size={15} aria-hidden="true" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      className="row-action-btn"
                      disabled={isSelf && user.activo}
                      title={
                        isSelf
                          ? "No puede desactivar su propia cuenta mientras la está usando"
                          : user.activo
                            ? "Suspender acceso"
                            : "Reactivar acceso"
                      }
                      onClick={() => onToggleUserStatus(user)}
                    >
                      {user.activo ? (
                        <>
                          <PauseCircle size={15} aria-hidden="true" />
                          <span>Suspender</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle size={15} aria-hidden="true" />
                          <span>Activar</span>
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Pagination
        page={page}
        pageSize={USERS_PAGE_SIZE}
        totalItems={users.length}
        onPageChange={setPage}
      />
    </>
  );
}
