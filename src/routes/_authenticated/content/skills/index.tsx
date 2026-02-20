import { SkillsHome } from '@/features/content/skills'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/content/skills/')({
  component: SkillsHome,
})
