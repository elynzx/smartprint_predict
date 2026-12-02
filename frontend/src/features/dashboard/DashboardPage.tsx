import { useEffect, useMemo, useState } from "react";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { RoleEnum } from "../../types";
import { useAuth } from "../auth/hooks/useAuth";
import { getPrediction } from "../predictions/services/predictionService";
import type { PredictionResponse } from "../predictions/types";
import { KpiGrid } from "./components/KpiGrid";
import { MainTrendChart } from "./components/MainTrendChart";
import { PriorityInsumosCard } from "./components/PriorityInsumosCard";
import { WarehouseHealthCard } from "./components/WarehouseHealthCard";
import { getDashboardSummary } from "./services/dashboardService";
import type { DashboardSummary, PrioritySupplyItem } from "./types";

export function DashboardPage() {
  const { token, user } = useAuth();
  const isAdmin = user?.rol === RoleEnum.ADMIN;
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [selectedSupplyId, setSelectedSupplyId] = useState<number | null>(null);
  const [selectedPrediction, setSelectedPrediction] =
    useState<PredictionResponse | null>(null);
  const [isLoadingPrediction, setIsLoadingPrediction] =
    useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    setError("");

    getDashboardSummary(token)
      .then((data) => {
        if (isMounted) {
          setSummary(data);
          setSelectedSupplyId(
            (current) => current ?? data.insumos_prioritarios[0]?.id ?? null,
          );
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : "No se pudo cargar el resumen.",
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [token]);

  const selectedSupply = useMemo<PrioritySupplyItem | null>(() => {
    if (!summary || summary.insumos_prioritarios.length === 0) return null;
    return (
      summary.insumos_prioritarios.find(
        (item) => item.id === selectedSupplyId,
      ) ??
      summary.insumos_prioritarios[0] ??
      null
    );
  }, [summary, selectedSupplyId]);

  const selectedSupplyPrediction =
    selectedSupply && selectedPrediction?.insumo_id === selectedSupply.id
      ? selectedPrediction
      : null;

  useEffect(() => {
    if (!token || !selectedSupply || !isAdmin) {
      setSelectedPrediction(null);
      setIsLoadingPrediction(false);
      return;
    }

    let isMounted = true;
    setSelectedPrediction(null);
    setIsLoadingPrediction(true);

    getPrediction(selectedSupply.id, 30, token)
      .then((data) => {
        if (isMounted) {
          setSelectedPrediction(data);
        }
      })
      .catch(() => {
        if (isMounted) {
          setSelectedPrediction(null);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingPrediction(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [token, selectedSupply, isAdmin]);

  return (
    <div className="inventory-view">
      <header className="inventory-header">
        <div>
          <h1 className="text-[#17233D]">Resumen del Almacén</h1>
          <p className="muted text-[#64748B]">
            Panorama general del stock y apoyo para decidir qué materiales
            reponer.
          </p>
        </div>
      </header>

      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}

      {isLoading || !summary ? (
        <LoadingSpinner label="Cargando resumen..." />
      ) : (
        <>
          <KpiGrid
            totalInsumos={summary.total_insumos}
            stockCriticoCount={summary.stock_critico_count}
            alertasActivasCount={summary.alertas_activas_count}
            prediccionSemanalTotal={summary.prediccion_semanal_total}
            priorityItems={summary.insumos_prioritarios}
          />

          <div className="dashboard-workspace-grid">
            <PriorityInsumosCard
              items={summary.insumos_prioritarios}
              selectedSupplyId={selectedSupply?.id ?? null}
              onSelectSupply={(item) => setSelectedSupplyId(item.id)}
            />

            <div className="dashboard-charts-column">
              <MainTrendChart
                data={summary.tendencia_semanal}
                weeklyPredictionTotal={summary.prediccion_semanal_total}
                referenceSupply={selectedSupply}
                prediction={selectedSupplyPrediction}
                isLoadingPrediction={isLoadingPrediction}
              />

              <WarehouseHealthCard
                items={summary.insumos_prioritarios}
                selectedSupply={selectedSupply}
                prediction={selectedSupplyPrediction}
                isLoadingPrediction={isLoadingPrediction}
                canViewPredictions={isAdmin}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
