import { useCallback, useMemo, useState } from 'react'
import { ensureBrands, ensureCategories, upsertProducts } from '../../lib/catalog'
import type { ProductInput } from '../../lib/catalog'
import { friendlyError } from '../../lib/errors'
import { searchProductImages } from '../../lib/imageSearch'
import type { Brand, Category, ImportRow } from '../../lib/types'
import { useToast } from '../toastContext'
import type {
  ImageSearchProgress,
  ImageTarget,
  ImportResultMessage,
  ImportStatus,
  SearchOptions,
} from './importTypes'

const emptyProgress: ImageSearchProgress = { label: '', current: 0, total: 0 }

function rowImages(row: ImportRow): (string | null)[] {
  return [row.image_url, row.image_url_2, row.image_url_3, row.image_url_4]
}

function imageLabel(options: SearchOptions): string {
  if (options.searchImages && options.useApiTitle) return 'imágenes y títulos'
  if (options.searchImages) return 'imágenes'
  return 'títulos'
}

function formatImageStatus(progress: ImageSearchProgress): ImportResultMessage {
  if (!progress.total) return ''
  return `Buscando ${progress.label} (${progress.current}/${progress.total})...`
}

function buildTargets(valid: ImportRow[], options: SearchOptions): ImageTarget[] {
  const targets: ImageTarget[] = []
  for (const row of valid) {
    if (!row.name) continue
    const includeImage = options.searchImages && rowImages(row).some((url) => !url)
    if (!includeImage && !options.useApiTitle) continue
    targets.push({
      row,
      item: { name: row.name, includeImage, includeTitle: options.useApiTitle },
    })
  }
  return targets
}

function findIdByName<T extends { id: string; name: string }>(
  items: T[],
  name: string,
): string | null {
  const target = name.trim().toLowerCase()
  return items.find((item) => item.name.trim().toLowerCase() === target)?.id ?? null
}

function buildPayload(
  valid: ImportRow[],
  imagesByRow: Map<number, (string | null)[]>,
  namesByRow: Map<number, string>,
  nextBrands: Brand[],
  nextCategories: Category[],
  importStatus: ImportStatus,
): ProductInput[] {
  return valid.map((row) => {
    const found = imagesByRow.get(row.row) ?? []
    const images = rowImages(row).map((url, index) => found[index] ?? url)
    return {
      sku: row.sku,
      name: namesByRow.get(row.row) ?? row.name,
      brand_id: findIdByName(nextBrands, row.brand),
      category_id: findIdByName(nextCategories, row.category),
      description: row.description || null,
      sale_price: row.sale_price,
      stock: row.stock,
      status: importStatus,
      image_url: images[0] ?? null,
      image_urls: images.slice(1).filter((url): url is string => Boolean(url)),
    }
  })
}

export function useImportProducts({
  brands,
  categories,
  onRefresh,
}: {
  brands: Brand[]
  categories: Category[]
  onRefresh: () => Promise<void>
}) {
  const notify = useToast()
  const [importing, setImporting] = useState(false)
  const [showStatusModal, setShowStatusModal] = useState(false)
  const [importStatus, setImportStatus] = useState<ImportStatus>('draft')
  const [searchImages, setSearchImages] = useState(true)
  const [useApiTitle, setUseApiTitle] = useState(true)
  const [progress, setProgress] = useState<ImageSearchProgress>(emptyProgress)
  const [result, setResult] = useState<ImportResultMessage>('')

  const imageStatus = useMemo(() => formatImageStatus(progress), [progress])

  const clearResult = useCallback(() => setResult(''), [])

  const openStatusModal = useCallback((valid: ImportRow[]) => {
    if (!valid.length) return
    setImportStatus('draft')
    setShowStatusModal(true)
  }, [])

  const closeStatusModal = useCallback(() => setShowStatusModal(false), [])

  const setStatus = useCallback((status: ImportStatus) => setImportStatus(status), [])

  const confirmImport = useCallback(
    async (valid: ImportRow[]) => {
      if (!valid.length) return
      setShowStatusModal(false)
      setImporting(true)
      try {
        const options: SearchOptions = { searchImages, useApiTitle }
        const imagesByRow = new Map<number, (string | null)[]>()
        const namesByRow = new Map<number, string>()
        const targets = buildTargets(valid, options)

        if (targets.length) {
          const label = imageLabel(options)
          setProgress({ label, current: 0, total: targets.length })
          try {
            for (let offset = 0; offset < targets.length; offset += 10) {
              const batch = targets.slice(offset, offset + 10)
              const matches = await searchProductImages(batch.map((target) => target.item))
              batch.forEach((target, index) => {
                const match = matches[index]
                if (!match) return
                if (target.item.includeImage && match.image_urls.some(Boolean)) {
                  imagesByRow.set(target.row.row, match.image_urls)
                }
                if (target.item.includeTitle && match.title) {
                  namesByRow.set(target.row.row, match.title)
                }
              })
              setProgress({
                label,
                current: Math.min(offset + batch.length, targets.length),
                total: targets.length,
              })
            }
          } catch (error) {
            notify(friendlyError(error, 'No se pudo completar la búsqueda'), 'error')
          } finally {
            setProgress(emptyProgress)
          }
        }

        const nextBrands = await ensureBrands(
          valid.map((row) => row.brand),
          brands,
        )
        const nextCategories = await ensureCategories(
          valid.map((row) => row.category),
          categories,
        )
        const payload = buildPayload(
          valid,
          imagesByRow,
          namesByRow,
          nextBrands,
          nextCategories,
          importStatus,
        )
        const errors = await upsertProducts(payload)
        const withImage = payload.filter((row) => row.image_url || row.image_urls?.length).length
        setResult(
          errors.length
            ? `${payload.length - errors.length} filas importadas con errores: ${errors.join(' | ')}`
            : `${payload.length} productos importados correctamente (${withImage} con imagen)`,
        )
        notify('Importación finalizada', errors.length ? 'error' : 'success')
        await onRefresh()
      } catch (error) {
        notify(friendlyError(error, 'No se pudo importar'), 'error')
      } finally {
        setImporting(false)
      }
    },
    [brands, categories, importStatus, notify, onRefresh, searchImages, useApiTitle],
  )

  return {
    importing,
    showStatusModal,
    importStatus,
    searchImages,
    useApiTitle,
    imageStatus,
    result,
    setSearchImages,
    setUseApiTitle,
    setStatus,
    clearResult,
    openStatusModal,
    closeStatusModal,
    confirmImport,
  }
}
