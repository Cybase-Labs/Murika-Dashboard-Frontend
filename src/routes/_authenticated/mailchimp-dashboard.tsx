import { createFileRoute, Outlet } from '@tanstack/react-router'
import { MailchimpNavigationProvider } from '@/features/mailchimp-home/navigation'

export const Route = createFileRoute('/_authenticated/mailchimp-dashboard')({
  component: () => (
    <MailchimpNavigationProvider>
      <Outlet />
    </MailchimpNavigationProvider>
  ),
})
