import { PostJobPage } from '@/features/jobs-marketplace/post-job'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/jobs-marketplace/post')({
  component: PostJobPage,
})
