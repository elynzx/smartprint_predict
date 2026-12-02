import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "../auth/hooks/useAuth";
import { AvailabilityList } from "./components/AvailabilityList";
import { fetchCommercialAvailability } from "./services/commercialService";
import type { CommercialSupplyItem } from "./types";

export function CommercialPage() {
  const { token } = useAuth();
  const [query, setQuery] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [items, setItems] = useState<CommercialSupplyItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    if (!token) {
      setItems([]);
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    setError("");

    fetchCommercialAvailability(token, debouncedQuery)
      .then((data) => {
        if (isMounted) {
          setItems(data);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setItems([]);
          setError(
            err instanceof Error
              ? err.message
              : "No se pudo consultar la disponibilidad comercial.",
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
  }, [token, debouncedQuery]);

  return (
    <div className="availability-view">
      <header className="availability-header">
        <div>
          <h1 className="text-[#17233D]">Disponibilidad de Materiales</h1>
          <p className="muted text-[#75819A]">
            Verifique si hay stock antes de confirmar un pedido con el cliente.
          </p>
        </div>
      </header>

      <div className="page-toolbar">
        <div className="toolbar-group toolbar-group-grow">
          <label
            htmlFor="commercial-search-input"
            className="toolbar-label"
            style={{ margin: 0 }}
          >
            Buscar material disponible
          </label>
          <div className="availability-search-box">
            <div className="inventory-search-wrapper">
              <Search
                size={17}
                className="search-input-icon"
                aria-hidden="true"
              />
              <input
                id="commercial-search-input"
                type="search"
                className="availability-search-input with-left-icon"
                placeholder="Escriba nombre o categoría (ej. Papel couché, Tintas, Planchas)..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            {query && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setQuery("")}
                title="Limpiar búsqueda"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>

        <div className="toolbar-group">
          <span className="toolbar-label">Referencia de estados</span>
          <div className="availability-legend">
            <span className="legend-pill bg-[#E9FBF5] text-[#10B981]">
              <i className="status-dot dot-good" /> Disponible
            </span>
            <span className="legend-pill bg-[#FFF8E7] text-[#F59E0B]">
              <i className="status-dot dot-warning" /> Stock Limitado
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}

      <AvailabilityList
        items={items}
        isLoading={isLoading}
        searchTerm={debouncedQuery}
      />
    </div>
  );
}
