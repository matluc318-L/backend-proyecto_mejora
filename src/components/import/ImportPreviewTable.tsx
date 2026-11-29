import type { ImportRow } from '../../lib/types'
import { Empty } from '../ui'
import type { ImportCounts } from './importTypes'

type ImportPreviewTableProps = {
  rows: ImportRow[]
  counts: ImportCounts
}

export function ImportPreviewTable({ rows, counts }: ImportPreviewTableProps) {
  return (
    <>
      {!!counts.total && (
        <div className="flex flex-wrap gap-3 text-sm">
          <span className="rounded-full bg-blue-soft px-3 py-1 font-semibold text-blue-bright">
            {counts.total} filas
          </span>
          <span className="rounded-full bg-emerald-100 px-3 py-1 font-semibold text-emerald-700">
            {counts.valid} válidas
          </span>
          {!!counts.invalid && (
            <span className="rounded-full bg-red-100 px-3 py-1 font-semibold text-red-600">
              {counts.invalid} con errores
            </span>
          )}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full min-w-[900px] text-left text-xs">
          <thead className="border-b border-line bg-surface-2 uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Fila</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Nombre</th>
              <th className="px-4 py-3">Marca</th>
              <th className="px-4 py-3">Precio</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">Validación</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 100).map((row) => (
              <tr key={row.row} className="border-b border-line last:border-0">
                <td className="px-4 py-2 text-muted">{row.row}</td>
                <td className="px-4 py-2 font-mono">{row.sku}</td>
                <td className="px-4 py-2 font-semibold">{row.name}</td>
                <td className="px-4 py-2">{row.brand || '—'}</td>
                <td className="px-4 py-2">{row.sale_price ?? '—'}</td>
                <td className="px-4 py-2">{row.stock}</td>
                <td className="px-4 py-2">{row.status}</td>
                <td className="px-4 py-2">
                  {row.errors.length ? (
                    <span className="font-semibold text-red-600">{row.errors.join(', ')}</span>
                  ) : (
                    <span className="font-semibold text-emerald-600">OK</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <Empty text="Selecciona un archivo para previsualizar los productos" />}
        {rows.length > 100 && (
          <p className="px-4 py-3 text-xs text-muted">Mostrando las primeras 100 filas.</p>
        )}
      </div>
    </>
  )
}
