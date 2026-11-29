import { FileSpreadsheet } from 'lucide-react'
import { Button } from '../ui'
import { ImportFileSelector } from '../import/ImportFileSelector'
import { ImportPreviewTable } from '../import/ImportPreviewTable'
import { ImportResult } from '../import/ImportResult'
import { ImportStatusModal } from '../import/ImportStatusModal'
import type { ImportPageProps } from '../import/importTypes'
import { useImportProducts } from '../import/useImportProducts'
import { useImportRows } from '../import/useImportRows'

export function ImportPage({ brands, categories, onRefresh }: ImportPageProps) {
  const products = useImportProducts({ brands, categories, onRefresh })
  const rows = useImportRows({ onReadStart: products.clearResult })

  return (
    <section className="grid gap-6">
      <div>
        <h1 className="text-2xl font-extrabold">Importar Excel</h1>
        <p className="text-sm text-muted">
          Sube un archivo .xlsx con las columnas del catálogo. Las marcas y categorías nuevas se crean
          automáticamente.
        </p>
      </div>

      <ImportFileSelector
        fileName={rows.fileName}
        loading={rows.loading}
        onFile={rows.handleFile}
      >
        <Button
          onClick={() => products.openStatusModal(rows.valid)}
          disabled={!rows.valid.length || products.importing}
          className="justify-self-start"
        >
          <FileSpreadsheet size={16} />
          {products.importing ? 'Importando...' : `Importar ${rows.valid.length} filas válidas`}
        </Button>
        <ImportResult imageStatus={products.imageStatus} result={products.result} />
      </ImportFileSelector>

      <ImportPreviewTable rows={rows.rows} counts={rows.counts} />

      <ImportStatusModal
        open={products.showStatusModal}
        validCount={rows.valid.length}
        importStatus={products.importStatus}
        importing={products.importing}
        searchImages={products.searchImages}
        useApiTitle={products.useApiTitle}
        onClose={products.closeStatusModal}
        onConfirm={() => products.confirmImport(rows.valid)}
        onStatusChange={products.setStatus}
        onSearchImagesChange={products.setSearchImages}
        onUseApiTitleChange={products.setUseApiTitle}
      />
    </section>
  )
}
