import { Plus } from 'lucide-react'
import { Button } from '../ui'
import { ProductFilters } from '../products/ProductFilters'
import { ProductModal } from '../products/ProductModal'
import { ProductPagination } from '../products/ProductPagination'
import { ProductTable } from '../products/ProductTable'
import type { ProductsPageProps } from '../products/productTypes'
import { useProductForm } from '../products/useProductForm'
import { useProductTable } from '../products/useProductTable'

export function ProductsPage({
  products,
  brands,
  categories,
  brandFilter,
  onClearBrandFilter,
  onRefresh,
}: ProductsPageProps) {
  const table = useProductTable({ products, brandFilter })
  const form = useProductForm(onRefresh)

  return (
    <section className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">
            {brandFilter ? `Productos · ${brandFilter.name}` : 'Productos'}
          </h1>
          <p className="text-sm text-muted">
            {brandFilter
              ? `${table.visible.length} productos de ${brandFilter.name}`
              : `${products.length} productos en el catálogo`}
          </p>
        </div>
        <Button onClick={() => form.openForm('new')}>
          <Plus size={17} /> Nuevo producto
        </Button>
      </div>

      <ProductFilters
        search={table.search}
        status={table.status}
        brandFilter={brandFilter}
        onSearchChange={table.setSearch}
        onStatusChange={table.setStatus}
        onClearBrandFilter={onClearBrandFilter}
      />

      <ProductTable
        pageProducts={table.pageProducts}
        isEmpty={!table.visible.length}
        onEdit={form.openForm}
        onDelete={form.handleDelete}
      />

      <ProductPagination
        visibleCount={table.visible.length}
        currentPage={table.currentPage}
        totalPages={table.totalPages}
        pageNumbers={table.pageNumbers}
        pageSize={table.pageSize}
        onPageChange={table.setPageNumber}
      />

      <ProductModal
        editing={form.editing}
        form={form.form}
        brands={brands}
        categories={categories}
        saving={form.saving}
        onClose={form.closeForm}
        onSave={form.handleSave}
        onUpdateField={form.updateField}
        onSetImage={form.setImageUrl}
        onSetFile={form.setFile}
      />
    </section>
  )
}
