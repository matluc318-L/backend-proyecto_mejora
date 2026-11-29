import type { AdminPage } from './types'

export type ChatAction =
  | { type: 'navigate'; page: AdminPage }
  | { type: 'filter'; brandName?: string }

const validChatPages: AdminPage[] = ['products', 'brands', 'categories', 'import', 'audit']

export function parseChatAction(value: unknown): ChatAction | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  if (record.type === 'navigate') {
    const page = record.page
    if (typeof page === 'string' && validChatPages.includes(page as AdminPage)) {
      return { type: 'navigate', page: page as AdminPage }
    }
    return null
  }
  if (record.type === 'filter') {
    const brandName = record.brandName
    if (brandName === undefined || brandName === null) return { type: 'filter' }
    if (typeof brandName === 'string' && brandName.trim() && brandName.trim().length <= 120) {
      return { type: 'filter', brandName: brandName.trim() }
    }
  }
  return null
}
