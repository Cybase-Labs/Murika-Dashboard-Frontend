
import { EventsManagementPage } from '@/features/events'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/events/')({
  component: EventsManagementPage,
})
