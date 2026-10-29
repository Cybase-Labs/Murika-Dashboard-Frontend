import { AxiosError } from 'axios'
import { toast } from 'sonner'

export function handleServerError(error: unknown) {
  // eslint-disable-next-line no-console
  console.log(error)

  let errMsg = 'Something went wrong!'

  if (
    error &&
    typeof error === 'object' &&
    'status' in error &&
    Number(error.status) === 204
  ) {
    errMsg = 'Content not found.'
  }

  if (error instanceof AxiosError) {
    const data = error.response?.data as
      | { message?: string | string[]; title?: string; error?: string; detail?: string }
      | undefined

    if (Array.isArray(data?.message)) {
      errMsg = data.message.filter(Boolean).join(', ')
    } else if (typeof data?.message === 'string' && data.message.trim()) {
      errMsg = data.message
    } else if (typeof data?.title === 'string' && data.title.trim()) {
      errMsg = data.title
    } else if (typeof data?.detail === 'string' && data.detail.trim()) {
      errMsg = data.detail
    } else if (typeof data?.error === 'string' && data.error.trim()) {
      errMsg = data.error
    } else if (typeof error.message === 'string' && error.message.trim()) {
      errMsg = error.message
    }
  }

  toast.error(errMsg)
}
