import type { ProductInput } from '../../lib/catalog'
import type { Brand, Category, Product, Status } from '../../lib/types'

export type ProductForm = Omit<ProductInput, 'image_url' | 'image_urls'> & {
  images: (string | null)[]
}

export type BrandFilter = { id: string; name: string }

export type StatusFilter = 'all' | Status

export type UpdateProductField = <K extends keyof ProductForm>(
  key: K,
  value: ProductForm[K],
) => void

export type ProductsPageProps = {
  products: Product[]
  brands: Brand[]
  categories: Category[]
  brandFilter?: BrandFilter | null
  onClearBrandFilter?: () => void
  onRefresh: () => Promise<void>
}
