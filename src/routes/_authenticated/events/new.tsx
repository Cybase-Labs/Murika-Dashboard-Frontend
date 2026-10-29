import { NewEventPage } from '@/features/events/new-event-page'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/events/new')({
  component: NewEventPage,
})
