import type { ReactNode } from 'react'
import { Download, UploadCloud } from 'lucide-react'
import { downloadTemplate } from '../../lib/excel'
import { Button } from '../ui'

type ImportFileSelectorProps = {
  fileName: string
  loading: boolean
  onFile: (file: File | undefined) => void
  children: ReactNode
}

export function ImportFileSelector({
  fileName,
  loading,
  onFile,
  children,
}: ImportFileSelectorProps) {
  return (
    <div className="grid gap-4 rounded-xl border border-line bg-white p-6 sm:grid-cols-2">
      <label className="grid cursor-pointer place-items-center gap-2 rounded-xl border-2 border-dashed border-line bg-surface-2 p-8 text-center hover:border-blue">
        <UploadCloud className="text-blue-bright" size={30} />
        <span className="text-sm font-semibold">
          {loading ? 'Leyendo archivo...' : fileName || 'Seleccionar archivo .xlsx o .xls'}
        </span>
        <input
          className="hidden"
          type="file"
          accept=".xlsx,.xls"
          onChange={(event) => onFile(event.target.files?.[0])}
        />
      </label>
      <div className="grid content-center gap-3">
        <p className="text-sm text-muted">
          Columnas aceptadas: sku, name/nombre, brand/marca, category/categoría, description,
          sale_price/precio, stock, status/estado, image_url, image_url_2, image_url_3 e
          image_url_4. Los precios se leen en dólares y
          se convierten a soles (x3.46). Si el stock está dividido por distrito (stock_lima,
          stock_arequipa...), se suma automáticamente.
        </p>
        <Button variant="secondary" onClick={downloadTemplate} className="justify-self-start">
          <Download size={16} /> Descargar plantilla
        </Button>
        {children}
      </div>
    </div>
  )
}
