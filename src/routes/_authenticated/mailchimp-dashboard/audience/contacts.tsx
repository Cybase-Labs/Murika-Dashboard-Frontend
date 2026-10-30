import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { AudiencePageShell } from '@/features/mailchimp-home/audience-page-shell'
import { AudienceContacts } from '@/features/mailchimp-home/contacts'

function ContactsPage() {
  const navigate = useNavigate()

  return (
    <AudiencePageShell>
      <AudienceContacts
        onAnalytics={() =>
          void navigate({
            to: '/mailchimp-dashboard',
            search: { tab: 'campaigns', page: 'analytics' },
          })
        }
        onManageTags={() =>
          void navigate({ to: '/mailchimp-dashboard/audience/tags' })
        }
        onImport={() =>
          void navigate({ to: '/mailchimp-dashboard/audience/import' })
        }
        onAudiencePage={(page) => {
          if (page === 'settings') {
            void navigate({ to: '/mailchimp-dashboard/audience/settings' })
            return
          }
          if (page === 'fields') {
            void navigate({ to: '/mailchimp-dashboard/audience/fields' })
            return
          }
          void navigate({ to: '/mailchimp-dashboard/audience/groups' })
        }}
      />
    </AudiencePageShell>
  )
}

export const Route = createFileRoute(
  '/_authenticated/mailchimp-dashboard/audience/contacts'
)({
  component: ContactsPage,
})
