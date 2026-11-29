import type { ImageSearchItem } from '../../lib/imageSearch'
import type { Brand, Category, ImportRow, Status } from '../../lib/types'

export type ImportStatus = Status

export type SearchOptions = {
  searchImages: boolean
  useApiTitle: boolean
}

export type ImageSearchProgress = {
  label: string
  current: number
  total: number
}

export type ImageTarget = {
  row: ImportRow
  item: ImageSearchItem
}

export type ImportCounts = {
  total: number
  valid: number
  invalid: number
}

export type ImportStatusOption = { value: Status; label: string }

export type ImportResultMessage = string

export type ImportPageProps = {
  brands: Brand[]
  categories: Category[]
  onRefresh: () => Promise<void>
}
