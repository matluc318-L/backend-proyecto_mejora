import { Field, inputClass } from '../ui'
import type { ProductForm } from './productTypes'

type ProductImageFieldsProps = {
  images: ProductForm['images']
  onSetFile: (index: number, file: File | null) => void
  onSetImage: (index: number, url: string | null) => void
}

export function ProductImageFields({ images, onSetFile, onSetImage }: ProductImageFieldsProps) {
  return (
    <>
      {images.map((url, index) => (
        <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2" key={index}>
          <Field label={`Imagen ${index + 1} · archivo`}>
            <input
              className={inputClass}
              type="file"
              accept="image/*"
              onChange={(event) => onSetFile(index, event.target.files?.[0] ?? null)}
            />
          </Field>
          <Field label={`Imagen ${index + 1} · URL`} hint="Pega una URL o sube un archivo">
            <input
              className={inputClass}
              value={url ?? ''}
              onChange={(event) => onSetImage(index, event.target.value || null)}
              placeholder="https://..."
            />
          </Field>
        </div>
      ))}
    </>
  )
}
