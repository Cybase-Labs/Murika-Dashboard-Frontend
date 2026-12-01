import { isAxiosError } from 'axios'
import { fileClient } from './client'
import type { EFileType, FileDTO } from './types/files'

function fileUploadError(error: unknown) {
  if (isAxiosError(error)) {
    if (error.response?.status === 413) {
      return new Error(
        'This image is larger than the file server currently allows. Increase the API proxy upload limit and try again.'
      )
    }
    if (!error.response && error.code === 'ERR_NETWORK') {
      return new Error(
        'The file server rejected or blocked this upload. If the browser shows “413 Content Too Large”, increase the API proxy upload limit.'
      )
    }
  }
  return error instanceof Error
    ? error
    : new Error('Image could not be uploaded')
}

export async function getFileInfo(fileId: string) {
  return fileClient
    .get<FileDTO>(`/v1/files/info/${fileId}`)
    .then((response) => {
      return response.data
    })
    .catch((error) => {
      throw error
    })
}

export async function uploadFile(
  file: File,
  fileType: EFileType,
  description?: string
) {
  const formData = new FormData()
  formData.append('fileType', fileType)
  formData.append('description', description ?? 'uploaded file')
  formData.append('file', file)

  return fileClient
    .post<FileDTO>('/v1/files/upload', formData)
    .then((response) => response.data)
    .catch((error) => {
      throw fileUploadError(error)
    })
}

export async function deleteFile(id: string) {
  return fileClient
    .delete<{ message: string }>(`/v1/files/${id}`)
    .then((response) => {
      return response.data
    })
    .catch((error) => {
      throw error
    })
}

export async function getFileObject(
  fileId: string | null,
  filename: string | null
): Promise<File | undefined> {
  if (!fileId) return undefined

  const blobPart = await fileClient
    .get<Blob>(`/v1/files/stream/id/${fileId}`, { responseType: 'blob' })
    .then((response) => response.data)
    .catch(() => null)

  if (!blobPart) return undefined
  return new File([blobPart], filename || fileId)
}
