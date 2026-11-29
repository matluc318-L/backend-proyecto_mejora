import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '../ui'

type ProductPaginationProps = {
  visibleCount: number
  currentPage: number
  totalPages: number
  pageNumbers: number[]
  pageSize: number
  onPageChange: (page: number) => void
}

export function ProductPagination({
  visibleCount,
  currentPage,
  totalPages,
  pageNumbers,
  pageSize,
  onPageChange,
}: ProductPaginationProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted">
        {visibleCount
          ? `Mostrando ${(currentPage - 1) * pageSize + 1}-${Math.min(currentPage * pageSize, visibleCount)} de ${visibleCount}`
          : '0 productos'}
      </p>
      <div className="flex items-center gap-3">
        <Button
          variant="secondary"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
        >
          <ChevronLeft size={16} /> Anterior
        </Button>
        <div className="flex items-center gap-1">
          {pageNumbers.map((number) => (
            <Button
              key={number}
              variant={number === currentPage ? 'primary' : 'secondary'}
              className="min-w-9 px-3"
              onClick={() => onPageChange(number)}
              aria-current={number === currentPage ? 'page' : undefined}
            >
              {number}
            </Button>
          ))}
        </div>
        <Button
          variant="secondary"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
        >
          Siguiente <ChevronRight size={16} />
        </Button>
      </div>
    </div>
  )
}
