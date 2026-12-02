import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { Pagination } from "../../components/ui/Pagination";
import { AlertCard } from "./components/AlertCard";
import { AlertFilterBar } from "./components/AlertFilterBar";
import { IncidentsTimeline } from "./components/IncidentsTimeline";
import { useAlerts } from "./hooks/useAlerts";

const ALERTS_PAGE_SIZE = 4;

export function AlertsPage() {
  const {
    alerts,
    activeFilter,
    criticalCount,
    reviewCount,
    totalCount,
    incidents,
    loading,
    error,
    setActiveFilter,
  } = useAlerts();
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    setPage(1);
  }, [activeFilter, alerts.length]);

  const startIdx = (page - 1) * ALERTS_PAGE_SIZE;
  const paginatedAlerts = alerts.slice(startIdx, startIdx + ALERTS_PAGE_SIZE);

  return (
    <div className="inventory-view">
      <header className="inventory-header">
        <div>
          <h1 className="text-[#17233D]">Alertas de Stock</h1>
          <p className="muted text-[#64748B]">
            Materiales por debajo del mínimo recomendado que requieren
            reposición.
          </p>
        </div>
      </header>

      <div className="page-toolbar">
        <div className="toolbar-group">
          <span className="toolbar-label">Filtrar por nivel de urgencia</span>
          <AlertFilterBar
            activeFilter={activeFilter}
            totalCount={totalCount}
            criticalCount={criticalCount}
            reviewCount={reviewCount}
            onSelectFilter={setActiveFilter}
          />
        </div>

        <div className="toolbar-group">
          <span className="toolbar-label">Acción recomendada</span>
          <div className="toolbar-actions-row">
            <Link
              to="/app/movements?type=ENTRADA"
              className="btn-primary bg-[#0F52BA] link-btn"
            >
              <Plus size={17} aria-hidden="true" />
              <span>Registrar compra</span>
            </Link>
          </div>
        </div>
      </div>

      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Evaluando niveles de stock y alertas activas..." />
      ) : (
        <div className="inventory-layout alerts-layout-grid">
          <section
            className="alerts-list-panel"
            aria-label="Listado de alertas activas"
          >
            <div className="alerts-list-body">
              {alerts.length === 0 ? (
                <div className="availability-empty">
                  No existen alertas activas para el filtro seleccionado. Todos
                  los insumos monitoreados cumplen con el umbral de seguridad.
                </div>
              ) : (
                paginatedAlerts.map((alert) => (
                  <AlertCard key={alert.insumo_id} alert={alert} />
                ))
              )}
            </div>

            {alerts.length > 0 && (
              <Pagination
                page={page}
                pageSize={ALERTS_PAGE_SIZE}
                totalItems={alerts.length}
                onPageChange={setPage}
              />
            )}
          </section>

          <IncidentsTimeline incidents={incidents} />
        </div>
      )}
    </div>
  );
}
