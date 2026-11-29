import { FileSpreadsheet } from 'lucide-react'
import { Button, Field, Modal, inputClass } from '../ui'
import type { ImportStatus, ImportStatusOption } from './importTypes'
import { ImportOptions } from './ImportOptions'

const statusOptions: ImportStatusOption[] = [
  { value: 'draft', label: 'Borrador' },
  { value: 'review', label: 'Revisión' },
  { value: 'published', label: 'Publicado' },
  { value: 'archived', label: 'Archivado' },
]

function parseStatus(value: string): ImportStatus {
  if (value === 'draft' || value === 'review' || value === 'published' || value === 'archived') {
    return value
  }
  return 'draft'
}

type ImportStatusModalProps = {
  open: boolean
  validCount: number
  importStatus: ImportStatus
  importing: boolean
  searchImages: boolean
  useApiTitle: boolean
  onClose: () => void
  onConfirm: () => void
  onStatusChange: (status: ImportStatus) => void
  onSearchImagesChange: (value: boolean) => void
  onUseApiTitleChange: (value: boolean) => void
}

export function ImportStatusModal({
  open,
  validCount,
  importStatus,
  importing,
  searchImages,
  useApiTitle,
  onClose,
  onConfirm,
  onStatusChange,
  onSearchImagesChange,
  onUseApiTitleChange,
}: ImportStatusModalProps) {
  return (
    <Modal open={open} title="Estado de la importación" onClose={onClose}>
      <div className="grid gap-5">
        <p className="text-sm text-muted">
          Selecciona el estado con el que se importarán las {validCount} filas válidas.
        </p>
        <Field label="Estado">
          <select
            className={inputClass}
            value={importStatus}
            onChange={(event) => onStatusChange(parseStatus(event.target.value))}
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
        <ImportOptions
          searchImages={searchImages}
          useApiTitle={useApiTitle}
          disabled={importing}
          onSearchImagesChange={onSearchImagesChange}
          onUseApiTitleChange={onUseApiTitleChange}
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={onConfirm} disabled={importing}>
            <FileSpreadsheet size={16} /> Importar {validCount} filas
          </Button>
        </div>
      </div>
    </Modal>
  )
}
