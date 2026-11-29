type ImportOptionsProps = {
  searchImages: boolean
  useApiTitle: boolean
  disabled: boolean
  onSearchImagesChange: (value: boolean) => void
  onUseApiTitleChange: (value: boolean) => void
}

export function ImportOptions({
  searchImages,
  useApiTitle,
  disabled,
  onSearchImagesChange,
  onUseApiTitleChange,
}: ImportOptionsProps) {
  return (
    <div className="grid gap-2">
      <label className="flex items-start gap-3 rounded-lg bg-surface-2 p-3 text-sm">
        <input
          type="checkbox"
          className="mt-0.5"
          checked={searchImages}
          disabled={disabled}
          onChange={(event) => onSearchImagesChange(event.target.checked)}
        />
        <span>
          Buscar hasta 4 imágenes con Serper. Solo se buscarán filas con algún espacio vacío
          y las imágenes encontradas se subirán a Supabase.
        </span>
      </label>
      <label className="flex items-start gap-3 rounded-lg bg-surface-2 p-3 text-sm">
        <input
          type="checkbox"
          className="mt-0.5"
          checked={useApiTitle}
          disabled={disabled}
          onChange={(event) => onUseApiTitleChange(event.target.checked)}
        />
        <span>Usar el título que devuelve Serper como nombre del producto.</span>
      </label>
    </div>
  )
}
