import type { ImportResultMessage } from './importTypes'

type ImportResultProps = {
  imageStatus: ImportResultMessage
  result: ImportResultMessage
}

export function ImportResult({ imageStatus, result }: ImportResultProps) {
  return (
    <>
      {imageStatus && <p className="text-sm font-semibold text-blue-bright">{imageStatus}</p>}
      {result && <p className="rounded-lg bg-surface-2 px-3 py-2 text-sm font-semibold">{result}</p>}
    </>
  )
}
