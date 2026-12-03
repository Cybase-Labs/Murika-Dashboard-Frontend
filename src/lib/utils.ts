import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function sleep(ms: number = 1000) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Generates page numbers for pagination with ellipsis
 * @param currentPage - Current page number (1-based)
 * @param totalPages - Total number of pages
 * @returns Array of page numbers and ellipsis strings
 *
 * Examples:
 * - Small dataset (≤5 pages): [1, 2, 3, 4, 5]
 * - Near beginning: [1, 2, 3, 4, '...', 10]
 * - In middle: [1, '...', 4, 5, 6, '...', 10]
 * - Near end: [1, '...', 7, 8, 9, 10]
 */
export function getPageNumbers(currentPage: number, totalPages: number) {
  const maxVisiblePages = 5 // Maximum number of page buttons to show
  const rangeWithDots = []

  if (totalPages <= maxVisiblePages) {
    // If total pages is 5 or less, show all pages
    for (let i = 1; i <= totalPages; i++) {
      rangeWithDots.push(i)
    }
  } else {
    // Always show first page
    rangeWithDots.push(1)

    if (currentPage <= 3) {
      // Near the beginning: [1] [2] [3] [4] ... [10]
      for (let i = 2; i <= 4; i++) {
        rangeWithDots.push(i)
      }
      rangeWithDots.push('...', totalPages)
    } else if (currentPage >= totalPages - 2) {
      // Near the end: [1] ... [7] [8] [9] [10]
      rangeWithDots.push('...')
      for (let i = totalPages - 3; i <= totalPages; i++) {
        rangeWithDots.push(i)
      }
    } else {
      // In the middle: [1] ... [4] [5] [6] ... [10]
      rangeWithDots.push('...')
      for (let i = currentPage - 1; i <= currentPage + 1; i++) {
        rangeWithDots.push(i)
      }
      rangeWithDots.push('...', totalPages)
    }
  }

  return rangeWithDots
}

export function clipTextEllipsis(text: string, maxLength: number) {
  if (!text) return ''
  if (text.length <= maxLength) {
    return text
  }
  return text.slice(0, maxLength) + '...'
}

const PUBLIC_PROFILE_TYPE_PATHS: Record<string, string> = {
  CREATIVE_ARTIST: 'creative',
  CREATIVE_SUPPORTER: 'creative-supporter',
  CLIENT: 'client',
  CREATIVE_HUB: 'hub',
}

export function getPublicProfileUrl(
  username?: string | null,
  userType?: string | null,
  locale = 'en'
) {
  if (!username) return ''
  const profilePath =
    PUBLIC_PROFILE_TYPE_PATHS[(userType || '').toUpperCase()] || 'creative'
  const appUrl = (
    import.meta.env.VITE_PUBLIC_API_APP_URL || 'https://murika.rw'
  ).replace(/\/+$/, '')
  return `${appUrl}/${locale}/${profilePath}/${encodeURIComponent(username)}`
}

export function formatEnumValue(value: string) {
  if(!value) return ''
  return value
    .toLowerCase()
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}