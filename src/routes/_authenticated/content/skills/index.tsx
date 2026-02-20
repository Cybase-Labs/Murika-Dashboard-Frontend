import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/content/skills/')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/_authenticated/content/skills/"!</div>
}
