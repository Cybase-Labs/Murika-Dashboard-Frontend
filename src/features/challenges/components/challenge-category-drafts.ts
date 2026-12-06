import { filesBaseURL } from '@/api/client'
import { uploadFile } from '@/api/files'
import { addCreativeCategory, updateCreativeCategory } from '@/api/portfolio'
import { EFileType } from '@/api/types/files'
import {
  challengesApi,
  type Challenge,
  type ProfessionalCategory,
} from '../api'

export type BriefDraft = {
  key: string
  title: string
  description: string
}

export type CategoryImageState = 'idle' | 'uploading' | 'error'

export type CategoryDraft = {
  key: string
  professionalCategoryId?: string
  name: string
  image?: File
  imageFileId?: string | null
  imageUrl?: string | null
  imageState?: CategoryImageState
  imageError?: string | null
  coverUrl?: string | null
  briefs: BriefDraft[]
}

const FILE_ID_IN_URL = /\/files\/([a-f0-9-]{36})(?:\/|$|\.)/i

/**
 * Cover image URL for a professional category. The categories API only
 * guarantees `category_attachment_id`; the stored `category_attachment_url`
 * can be missing or point at a different environment, so prefer the file
 * streaming endpoint like the rest of the dashboard does.
 */
export function professionalCategoryCoverUrl(
  category?: Pick<
    ProfessionalCategory,
    'category_attachment_url' | 'category_attachment_id'
  > | null
): string | null {
  if (!category) return null
  const fileId =
    category.category_attachment_id ||
    category.category_attachment_url?.match(FILE_ID_IN_URL)?.[1]
  if (fileId) return `${filesBaseURL}/v1/files/stream/id/${fileId}`
  return category.category_attachment_url || null
}

export function getCategoryDrafts(challenge?: Challenge): CategoryDraft[] {
  return [...(challenge?.categories ?? [])]
    .sort((a, b) => a.display_order - b.display_order)
    .map((category) => ({
      key: category.id,
      professionalCategoryId: category.professional_category_id,
      name: category.professional_category?.category_name ?? '',
      coverUrl: professionalCategoryCoverUrl(category.professional_category),
      briefs: [...(category.briefs ?? [])]
        .sort((a, b) => a.display_order - b.display_order)
        .map(({ id, title, description }) => ({ key: id, title, description })),
    }))
}

type SavedCategory = {
  id: string
  nextBriefOrder: number
  briefs: Map<string, { id: string; title: string; description: string }>
}

export function createCategorySaveState(challenge?: Challenge) {
  const linkedCategories = new Map<string, SavedCategory>()
  const categories = challenge?.categories ?? []
  for (const category of categories) {
    const briefs = category.briefs ?? []
    linkedCategories.set(category.id, {
      id: category.id,
      nextBriefOrder:
        Math.max(-1, ...briefs.map((brief) => brief.display_order ?? 0)) + 1,
      briefs: new Map(
        briefs.map(({ id, title, description }) => [
          id,
          { id, title, description },
        ])
      ),
    })
  }

  // Keep the IDs of completed writes so a retry can resume after a partial save.
  return {
    linkedCategories,
    nextCategoryOrder:
      Math.max(
        -1,
        ...categories.map((category) => category.display_order ?? 0)
      ) + 1,
    createdCategories: new Map<string, { id: string; name: string }>(),
    uploadedImages: new Map<File, string>(),
    appliedImages: new Map<string, File>(),
  }
}

type CategorySaveState = ReturnType<typeof createCategorySaveState>

export async function saveChallengeCategories(
  challengeId: string,
  drafts: CategoryDraft[],
  state: CategorySaveState
) {
  const activeKeys = new Set(drafts.map((draft) => draft.key))

  for (const category of drafts) {
    const existing = state.createdCategories.get(category.key)
    let professionalId = category.professionalCategoryId ?? existing?.id
    const name = category.name.trim()
    let fileId = category.image
      ? (category.imageFileId ?? state.uploadedImages.get(category.image))
      : undefined

    if (category.image && !fileId) {
      const file = await uploadFile(
        category.image,
        EFileType.EMAIL_IMAGE,
        `Challenge category cover for ${name}`
      )
      fileId = file.id
      state.uploadedImages.set(category.image, fileId)
    }

    if (!professionalId) {
      const { data } = await addCreativeCategory({
        category_name: name,
        category_attachment_id: fileId,
      })
      professionalId = data.id
      state.createdCategories.set(category.key, { id: professionalId, name })
      if (category.image) state.appliedImages.set(category.key, category.image)
    } else {
      const nextName = existing && existing.name !== name ? name : undefined
      const nextImage =
        category.image !== state.appliedImages.get(category.key)
          ? fileId
          : undefined
      if (nextName || nextImage) {
        await updateCreativeCategory(professionalId, {
          category_name: nextName,
          category_attachment_id: nextImage,
        })
        if (existing && nextName) existing.name = nextName
        if (category.image && nextImage)
          state.appliedImages.set(category.key, category.image)
      }
    }

    let linked = state.linkedCategories.get(category.key)
    if (!linked) {
      const { id } = await challengesApi.addCategory(
        challengeId,
        professionalId,
        state.nextCategoryOrder
      )
      state.nextCategoryOrder += 1
      linked = { id, nextBriefOrder: 0, briefs: new Map() }
      state.linkedCategories.set(category.key, linked)
    }

    for (const { key, title, description } of category.briefs) {
      const previous = linked.briefs.get(key)
      const content = { title: title.trim(), description: description.trim() }

      if (!previous) {
        const { id } = await challengesApi.createBrief(linked.id, {
          ...content,
          display_order: linked.nextBriefOrder,
        })
        linked.nextBriefOrder += 1
        linked.briefs.set(key, { id, ...content })
      } else if (
        content.title !== previous.title.trim() ||
        content.description !== previous.description.trim()
      ) {
        await challengesApi.updateBrief(previous.id, content)
        linked.briefs.set(key, { id: previous.id, ...content })
      }
    }

    const activeBriefs = new Set(category.briefs.map(({ key }) => key))
    for (const [key, brief] of linked.briefs) {
      if (!activeBriefs.has(key)) {
        await challengesApi.deleteBrief(brief.id)
        linked.briefs.delete(key)
      }
    }
  }

  for (const [key, category] of state.linkedCategories) {
    if (!activeKeys.has(key)) {
      await challengesApi.removeCategory(challengeId, category.id)
      state.linkedCategories.delete(key)
    }
  }
}

export function draftForProfessionalCategory(
  category: ProfessionalCategory
): CategoryDraft {
  return {
    key: crypto.randomUUID(),
    professionalCategoryId: category.id,
    name: category.category_name,
    briefs: [],
  }
}
