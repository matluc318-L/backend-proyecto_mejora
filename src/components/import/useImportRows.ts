import { useCallback, useMemo, useState } from 'react'
import { parseExcel } from '../../lib/excel'
import { friendlyError } from '../../lib/errors'
import type { ImportRow } from '../../lib/types'
import { useToast } from '../toastContext'
import type { ImportCounts } from './importTypes'

export function useImportRows({ onReadStart }: { onReadStart?: () => void } = {}) {
  const notify = useToast()
  const [rows, setRows] = useState<ImportRow[]>([])
  const [fileName, setFileName] = useState('')
  const [loading, setLoading] = useState(false)

  const valid = useMemo(() => rows.filter((row) => row.errors.length === 0), [rows])
  const invalid = rows.length - valid.length
  const counts = useMemo<ImportCounts>(
    () => ({ total: rows.length, valid: valid.length, invalid }),
    [rows.length, valid.length, invalid],
  )

  const handleFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return
      setLoading(true)
      onReadStart?.()
      try {
        const parsed = await parseExcel(file)
        setRows(parsed)
        setFileName(file.name)
        notify(`${parsed.length} filas leídas de ${file.name}`)
      } catch (error) {
        notify(friendlyError(error, 'No se pudo leer el Excel'), 'error')
      } finally {
        setLoading(false)
      }
    },
    [notify, onReadStart],
  )

  return { rows, fileName, loading, valid, invalid, counts, handleFile }
}
