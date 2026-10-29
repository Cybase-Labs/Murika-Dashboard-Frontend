import { getRouteApi } from '@tanstack/react-router'
import { EventEditorForm } from './components/event-editor-form'

const route = getRouteApi('/_authenticated/events/new')

export function NewEventPage() {
  const navigate = route.useNavigate()

  return (
    <EventEditorForm
      mode='create'
      onCancel={() => navigate({ href: '/events' })}
      onSuccess={() => navigate({ href: '/events', replace: true })}
    />
  )
}
