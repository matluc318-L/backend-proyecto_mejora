import { Search, X } from 'lucide-react'
import { Button, inputClass } from '../ui'
import type { BrandFilter, StatusFilter } from './productTypes'
import { parseStatusFilter } from './useProductTable'

type ProductFiltersProps = {
  search: string
  status: StatusFilter
  brandFilter?: BrandFilter | null
  onSearchChange: (value: string) => void
  onStatusChange: (value: StatusFilter) => void
  onClearBrandFilter?: () => void
}

export function ProductFilters({
  search,
  status,
  brandFilter,
  onSearchChange,
  onStatusChange,
  onClearBrandFilter,
}: ProductFiltersProps) {
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={17} />
          <input
            className={`${inputClass} pl-10`}
            placeholder="Buscar por nombre o SKU..."
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>
        <select
          className={inputClass}
          value={status}
          onChange={(event) => onStatusChange(parseStatusFilter(event.target.value))}
        >
          <option value="all">Todos los estados</option>
          <option value="draft">Borrador</option>
          <option value="review">Revisión</option>
          <option value="published">Publicado</option>
          <option value="archived">Archivado</option>
        </select>
      </div>

      {brandFilter && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue/20 bg-blue-soft px-4 py-3 text-sm">
          <span className="font-semibold text-blue-bright">
            Mostrando solo productos de {brandFilter.name}
          </span>
          {onClearBrandFilter && (
            <Button variant="ghost" onClick={onClearBrandFilter}>
              <X size={15} /> Ver todos
            </Button>
          )}
        </div>
      )}
    </>
  )
}
