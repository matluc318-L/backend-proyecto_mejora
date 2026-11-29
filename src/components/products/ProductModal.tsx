import { Upload } from 'lucide-react'
import type { Brand, Category, Product, Status } from '../../lib/types'
import { Button, Field, Modal, inputClass } from '../ui'
import type { ProductForm, UpdateProductField } from './productTypes'
import { ProductImageFields } from './ProductImageFields'

type ProductModalProps = {
  editing: Product | 'new' | null
  form: ProductForm
  brands: Brand[]
  categories: Category[]
  saving: boolean
  onClose: () => void
  onSave: () => void
  onUpdateField: UpdateProductField
  onSetImage: (index: number, url: string | null) => void
  onSetFile: (index: number, file: File | null) => void
}

export function ProductModal({
  editing,
  form,
  brands,
  categories,
  saving,
  onClose,
  onSave,
  onUpdateField,
  onSetImage,
  onSetFile,
}: ProductModalProps) {
  return (
    <Modal
      open={editing !== null}
      title={editing === 'new' ? 'Nuevo producto' : 'Editar producto'}
      onClose={onClose}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="SKU">
          <input
            className={inputClass}
            value={form.sku}
            onChange={(event) => onUpdateField('sku', event.target.value)}
          />
        </Field>
        <Field label="Nombre">
          <input
            className={inputClass}
            value={form.name}
            onChange={(event) => onUpdateField('name', event.target.value)}
          />
        </Field>
        <Field label="Marca">
          <select
            className={inputClass}
            value={form.brand_id ?? ''}
            onChange={(event) => onUpdateField('brand_id', event.target.value || null)}
          >
            <option value="">Sin marca</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Categoría">
          <select
            className={inputClass}
            value={form.category_id ?? ''}
            onChange={(event) => onUpdateField('category_id', event.target.value || null)}
          >
            <option value="">Sin categoría</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Precio de venta">
          <input
            className={inputClass}
            type="number"
            min="0"
            step="0.01"
            value={form.sale_price ?? ''}
            onChange={(event) =>
              onUpdateField('sale_price', event.target.value === '' ? null : Number(event.target.value))
            }
          />
        </Field>
        <Field label="Stock">
          <input
            className={inputClass}
            type="number"
            min="0"
            value={form.stock}
            onChange={(event) => onUpdateField('stock', Number(event.target.value))}
          />
        </Field>
        <Field label="Estado">
          <select
            className={inputClass}
            value={form.status}
            onChange={(event) => onUpdateField('status', event.target.value as Status)}
          >
            <option value="draft">Borrador</option>
            <option value="review">Revisión</option>
            <option value="published">Publicado</option>
            <option value="archived">Archivado</option>
          </select>
        </Field>
        <ProductImageFields
          images={form.images}
          onSetFile={onSetFile}
          onSetImage={onSetImage}
        />
        <div className="sm:col-span-2">
          <Field label="Descripción">
            <textarea
              className={inputClass}
              rows={3}
              value={form.description ?? ''}
              onChange={(event) => onUpdateField('description', event.target.value)}
            />
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={onSave} disabled={saving}>
            <Upload size={16} /> {saving ? 'Guardando...' : 'Guardar'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
