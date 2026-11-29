import { useEffect, useMemo, useState } from 'react'
import type { Product } from '../../lib/types'
import type { BrandFilter, StatusFilter } from './productTypes'

export const PRODUCTS_PAGE_SIZE = 15

export function parseStatusFilter(value: string): StatusFilter {
  if (
    value === 'draft' ||
    value === 'review' ||
    value === 'published' ||
    value === 'archived'
  ) {
    return value
  }
  return 'all'
}

export function filterProducts(
  products: Product[],
  search: string,
  status: StatusFilter,
  brandFilterId?: string | null,
): Product[] {
  const query = search.toLowerCase()
  return products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(query) || product.sku.toLowerCase().includes(query)
    const matchesBrand = !brandFilterId || product.brand_id === brandFilterId
    return matchesBrand && matchesSearch && (status === 'all' || product.status === status)
  })
}

export function getPageNumbers(currentPage: number, totalPages: number): number[] {
  const pageWindow = Math.min(5, totalPages)
  const firstPage = Math.max(1, Math.min(currentPage - 2, totalPages - pageWindow + 1))
  return Array.from({ length: pageWindow }, (_, index) => firstPage + index)
}

export function useProductTable({
  products,
  brandFilter,
}: {
  products: Product[]
  brandFilter?: BrandFilter | null
}) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [pageNumber, setPageNumber] = useState(1)
  const brandFilterId = brandFilter?.id

  const visible = useMemo(
    () => filterProducts(products, search, status, brandFilterId),
    [products, search, status, brandFilterId],
  )

  const totalPages = Math.max(1, Math.ceil(visible.length / PRODUCTS_PAGE_SIZE))
  const currentPage = Math.min(pageNumber, totalPages)
  const pageProducts = useMemo(
    () =>
      visible.slice((currentPage - 1) * PRODUCTS_PAGE_SIZE, currentPage * PRODUCTS_PAGE_SIZE),
    [visible, currentPage],
  )
  const pageNumbers = useMemo(() => getPageNumbers(currentPage, totalPages), [currentPage, totalPages])

  useEffect(() => {
    setPageNumber(1)
  }, [search, status, brandFilterId])

  return {
    search,
    setSearch,
    status,
    setStatus,
    pageNumber,
    setPageNumber,
    pageSize: PRODUCTS_PAGE_SIZE,
    visible,
    totalPages,
    currentPage,
    pageProducts,
    pageNumbers,
  }
}
