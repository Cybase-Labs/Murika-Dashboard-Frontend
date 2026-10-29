import { getRouteApi } from '@tanstack/react-router'
import { EventEditorForm } from './components/event-editor-form'

const route = getRouteApi('/_authenticated/events/$eventId/edit')

export function EditEventPage() {
  const navigate = route.useNavigate()
  const { eventId } = route.useParams()

  return (
    <EventEditorForm
      mode='edit'
      eventId={eventId}
      onCancel={() => navigate({ href: '/events' })}
      onSuccess={() => navigate({ href: '/events', replace: true })}
    />
  )
}
