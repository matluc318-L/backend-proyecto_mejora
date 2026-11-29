import { Pencil, Trash2 } from 'lucide-react'
import type { Product } from '../../lib/types'
import { Button, Empty, StatusBadge } from '../ui'

type ProductTableProps = {
  pageProducts: Product[]
  isEmpty: boolean
  onEdit: (product: Product) => void
  onDelete: (product: Product) => void
}

export function ProductTable({ pageProducts, isEmpty, onEdit, onDelete }: ProductTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-white">
      <table className="w-full min-w-[860px] text-left text-sm">
        <thead className="border-b border-line bg-surface-2 text-xs uppercase tracking-wide text-muted">
          <tr>
            <th className="px-5 py-3">SKU</th>
            <th className="px-5 py-3">Producto</th>
            <th className="px-5 py-3">Marca</th>
            <th className="px-5 py-3">Precio</th>
            <th className="px-5 py-3">Stock</th>
            <th className="px-5 py-3">Estado</th>
            <th className="px-5 py-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {pageProducts.map((product) => (
            <tr key={product.id} className="border-b border-line last:border-0">
              <td className="px-5 py-3 font-mono text-xs text-muted">{product.sku}</td>
              <td className="px-5 py-3 font-semibold">{product.name}</td>
              <td className="px-5 py-3 text-muted">{product.brand?.name ?? '—'}</td>
              <td className="px-5 py-3">{product.sale_price ?? '—'}</td>
              <td className="px-5 py-3">{product.stock}</td>
              <td className="px-5 py-3">
                <StatusBadge status={product.status} />
              </td>
              <td className="px-5 py-3">
                <div className="flex justify-end gap-2">
                  <Button variant="secondary" onClick={() => onEdit(product)}>
                    <Pencil size={15} /> Editar
                  </Button>
                  <Button variant="danger" onClick={() => onDelete(product)}>
                    <Trash2 size={15} /> Eliminar
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {isEmpty && <Empty text="No hay productos para mostrar" />}
    </div>
  )
}
