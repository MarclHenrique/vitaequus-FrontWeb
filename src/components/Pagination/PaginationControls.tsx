import type { PageResponse } from "../../types/api";

export const PAGE_SIZE_OPTIONS = [8, 10, 20, 50];

export default function PaginationControls<T>({
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: {
  page: PageResponse<T>;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}) {
  const current = page.number + 1;
  const total = Math.max(1, page.totalPages);

  return (
    <div className="flex flex-col gap-3 border-t border-neutral-100 px-6 py-4 text-sm text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
      <span>
        Página {current} de {total} · {page.totalElements} registros
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <select value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))} className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-sm font-semibold text-neutral-600 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20">
          {PAGE_SIZE_OPTIONS.map((size) => <option key={size} value={size}>{size} por página</option>)}
        </select>
        <button type="button" onClick={() => onPageChange(Math.max(0, page.number - 1))} disabled={page.first} className="rounded-lg border border-neutral-200 px-3 py-1.5 font-semibold transition hover:bg-neutral-50 disabled:opacity-50">
          Anterior
        </button>
        <button type="button" onClick={() => onPageChange(Math.min(total - 1, page.number + 1))} disabled={page.last} className="rounded-lg border border-neutral-200 px-3 py-1.5 font-semibold transition hover:bg-neutral-50 disabled:opacity-50">
          Próxima
        </button>
      </div>
    </div>
  );
}
