import { z } from 'zod'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { AudiencePageShell } from '@/features/mailchimp-home/audience-page-shell'
import { AudienceTagDetails } from '@/features/mailchimp-home/tag-details'
import { AudienceTags } from '@/features/mailchimp-home/tags'

const tagsSearchSchema = z.object({
  tagId: z.string().optional().catch(undefined),
})

function AudienceTagsPage() {
  const navigate = useNavigate()
  const { tagId } = Route.useSearch()

  return (
    <AudiencePageShell>
      {tagId ? (
        <AudienceTagDetails
          tagId={tagId}
          onBack={() =>
            void navigate({
              to: '/mailchimp-dashboard/audience/tags',
              search: { tagId: undefined },
            })
          }
        />
      ) : (
        <AudienceTags
          onViewDetails={(selectedTagId) =>
            void navigate({
              to: '/mailchimp-dashboard/audience/tags',
              search: { tagId: selectedTagId },
            })
          }
        />
      )}
    </AudiencePageShell>
  )
}

export const Route = createFileRoute(
  '/_authenticated/mailchimp-dashboard/audience/tags'
)({
  validateSearch: tagsSearchSchema,
  component: AudienceTagsPage,
})
