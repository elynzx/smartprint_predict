import { useEffect, useState } from "react";
import { LoadingSpinner } from "../../../components/ui/LoadingSpinner";
import { Pagination } from "../../../components/ui/Pagination";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import {
  formatUnitLabel,
  resolveCategoryLabel,
  resolveCommercialNote,
} from "../services/commercialService";
import type { CommercialSupplyItem } from "../types";

const AVAILABILITY_PAGE_SIZE = 6;

export interface AvailabilityListProps {
  items: CommercialSupplyItem[];
  isLoading: boolean;
  searchTerm: string;
}

export function AvailabilityList({
  items,
  isLoading,
  searchTerm,
}: AvailabilityListProps) {
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, items.length]);

  if (isLoading) {
    return (
      <LoadingSpinner label="Consultando disponibilidad de insumos en planta..." />
    );
  }

  if (items.length === 0) {
    return (
      <div className="availability-empty">
        No se encontraron insumos que coincidan con{" "}
        <strong>"{searchTerm}"</strong>.
      </div>
    );
  }

  const startIdx = (page - 1) * AVAILABILITY_PAGE_SIZE;
  const paginatedItems = items.slice(
    startIdx,
    startIdx + AVAILABILITY_PAGE_SIZE,
  );

  return (
    <section className="availability-panel">
      <div className="availability-grid-body">
        <div className="availability-grid">
          {paginatedItems.map((item) => {
            const isAvailable = item.estado_disponibilidad === "Disponible";
            const category = resolveCategoryLabel(item.nombre, item.categoria);
            const formattedUnit = formatUnitLabel(item.unidad);
            const commercialNote = resolveCommercialNote(item);

            return (
              <article
                key={item.insumo_id}
                className="availability-card bg-white border border-[#E8EDF5] rounded-[12px]"
              >
                <div className="availability-card-top">
                  <span className="availability-meta-chip">
                    {category} / {formattedUnit}
                  </span>
                  <StatusBadge status={item.estado_disponibilidad} />
                </div>

                <h2 className="availability-title text-[#17233D]">
                  {item.nombre}
                </h2>

                <dl className="availability-specs">
                  <div>
                    <dt>Categoría</dt>
                    <dd>{category}</dd>
                  </div>
                  <div>
                    <dt>Unidad de medida</dt>
                    <dd>{formattedUnit}</dd>
                  </div>
                </dl>

                <div
                  className={
                    isAvailable
                      ? "availability-note note-good"
                      : "availability-note note-warning"
                  }
                >
                  <span className="availability-note-label">
                    Orientación comercial
                  </span>
                  <p>{commercialNote}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <Pagination
        page={page}
        pageSize={AVAILABILITY_PAGE_SIZE}
        totalItems={items.length}
        onPageChange={setPage}
      />
    </section>
  );
}
