import { UserPlus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/hooks/useAuth";
import { UserFormModal } from "./components/UserFormModal";
import { UserTable } from "./components/UserTable";
import { fetchUsers, updateUser } from "./services/userService";
import type { UserItem } from "./types";

export function UsersPage() {
  const { token, user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [toastMessage, setToastMessage] = useState<string>("");

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null);

  const notifyToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? "" : current));
    }, 3800);
  }, []);

  const loadUsers = useCallback(async () => {
    if (!token) {
      setUsers([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const list = await fetchUsers(token);
      setUsers(list);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cargar el listado de usuarios.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function handleUserSaved(saved: UserItem, mode: "create" | "edit") {
    await loadUsers();
    notifyToast(
      mode === "create"
        ? `Usuario "${saved.nombre}" (${saved.email}) creado exitosamente.`
        : `Usuario "${saved.nombre}" actualizado correctamente.`,
    );
  }

  async function handleToggleUserStatus(target: UserItem) {
    if (!token) return;
    try {
      const updated = await updateUser(
        target.id,
        { activo: !target.activo },
        token,
      );
      setUsers((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      notifyToast(
        `Cuenta de "${updated.nombre}" marcada como ${updated.activo ? "Activa" : "Inactiva"}.`,
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar el estado del usuario.",
      );
    }
  }

  return (
    <div className="inventory-view">
      {toastMessage && (
        <div className="toast-notification" role="status" aria-live="polite">
          <span className="toast-dot" />
          <span>{toastMessage}</span>
        </div>
      )}

      <header className="inventory-header">
        <div>
          <h1 className="text-[#17233D]">Usuarios del Sistema</h1>
          <p className="muted text-[#75819A]">
            Administre las cuentas, cargos y permisos de acceso del personal.
          </p>
        </div>
      </header>

      <div className="page-toolbar">
        <div className="toolbar-group">
          <span className="toolbar-label">Personal registrado</span>
          <strong className="toolbar-stat-value tabular-nums">
            {users.length} {users.length === 1 ? "cuenta" : "cuentas"}
          </strong>
        </div>

        <div className="toolbar-group">
          <span className="toolbar-label">Gestión de accesos</span>
          <div className="toolbar-actions-row">
            <button
              type="button"
              className="btn-primary bg-[#0F52BA]"
              onClick={() => {
                setSelectedUser(null);
                setModalMode("create");
              }}
            >
              <UserPlus size={17} aria-hidden="true" />
              <span>Nuevo usuario</span>
            </button>
          </div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <section className="inventory-table-panel bg-white border border-[#E8EDF5] rounded-[12px]">
        <UserTable
          users={users}
          currentUserId={currentUser?.id}
          isLoading={isLoading}
          onEditUser={(target) => {
            setSelectedUser(target);
            setModalMode("edit");
          }}
          onToggleUserStatus={(target) => void handleToggleUserStatus(target)}
        />
      </section>

      <UserFormModal
        isOpen={modalMode !== null}
        mode={modalMode ?? "create"}
        user={selectedUser}
        onClose={() => setModalMode(null)}
        onSaved={handleUserSaved}
      />
    </div>
  );
}
