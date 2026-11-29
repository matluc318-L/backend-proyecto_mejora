import { useCallback, useState } from 'react'
import { deleteProduct, saveProduct } from '../../lib/catalog'
import { friendlyError } from '../../lib/errors'
import { uploadImage } from '../../lib/supabase'
import { PRODUCT_IMAGE_COUNT, type Product } from '../../lib/types'
import { useToast } from '../toastContext'
import type { ProductForm } from './productTypes'

export function blankImages<T = null>(): (T | null)[] {
  return Array.from({ length: PRODUCT_IMAGE_COUNT }, () => null)
}

export const blankProductForm: ProductForm = {
  sku: '',
  name: '',
  brand_id: null,
  category_id: null,
  description: '',
  sale_price: null,
  stock: 0,
  status: 'draft',
  images: blankImages<string>(),
}

export function productToForm(product: Product): ProductForm {
  return {
    sku: product.sku,
    name: product.name,
    brand_id: product.brand_id,
    category_id: product.category_id,
    description: product.description ?? '',
    sale_price: product.sale_price,
    stock: product.stock,
    status: product.status,
    images: Array.from({ length: PRODUCT_IMAGE_COUNT }, (_, index) =>
      index === 0 ? product.image_url : (product.image_urls?.[index - 1] ?? null),
    ),
  }
}

export function useProductForm(onRefresh: () => Promise<void>) {
  const notify = useToast()
  const [editing, setEditing] = useState<Product | 'new' | null>(null)
  const [form, setForm] = useState<ProductForm>(blankProductForm)
  const [files, setFiles] = useState<(File | null)[]>(blankImages)
  const [saving, setSaving] = useState(false)

  const openForm = useCallback((product: Product | 'new') => {
    setEditing(product)
    setFiles(blankImages<File>())
    if (product === 'new') {
      setForm(blankProductForm)
      return
    }
    setForm(productToForm(product))
  }, [])

  const closeForm = useCallback(() => setEditing(null), [])

  const updateField = useCallback(<K extends keyof ProductForm>(key: K, value: ProductForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
  }, [])

  const setImageUrl = useCallback((index: number, url: string | null) => {
    setForm((current) => {
      const images = [...current.images]
      images[index] = url
      return { ...current, images }
    })
  }, [])

  const setFile = useCallback((index: number, file: File | null) => {
    setFiles((current) => {
      const next = [...current]
      next[index] = file
      return next
    })
  }, [])

  const handleSave = useCallback(async () => {
    if (!form.sku.trim() || !form.name.trim()) {
      notify('SKU y nombre son obligatorios', 'error')
      return
    }
    setSaving(true)
    try {
      const { images, ...fields } = form
      const imageUrls = [...images]
      for (let index = 0; index < files.length; index++) {
        const file = files[index]
        if (!file) continue
        imageUrls[index] = await uploadImage(file, 'products')
      }
      await saveProduct({
        ...fields,
        id: editing !== 'new' ? editing?.id : undefined,
        image_url: imageUrls[0] ?? null,
        image_urls: imageUrls.slice(1).filter((url): url is string => Boolean(url)),
      })
      notify(editing === 'new' ? 'Producto creado' : 'Producto actualizado')
      setEditing(null)
      await onRefresh()
    } catch (error) {
      notify(friendlyError(error, 'No se pudo guardar'), 'error')
    } finally {
      setSaving(false)
    }
  }, [editing, files, form, notify, onRefresh])

  const handleDelete = useCallback(
    async (product: Product) => {
      if (!window.confirm(`¿Eliminar el producto "${product.name}"?`)) return
      try {
        await deleteProduct(product.id!)
        notify('Producto eliminado')
        await onRefresh()
      } catch (error) {
        notify(friendlyError(error, 'No se pudo eliminar'), 'error')
      }
    },
    [notify, onRefresh],
  )

  return {
    editing,
    form,
    files,
    saving,
    openForm,
    closeForm,
    updateField,
    setImageUrl,
    setFile,
    handleSave,
    handleDelete,
  }
}
