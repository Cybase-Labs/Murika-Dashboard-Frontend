import { EmailSignIn } from '@/features/auth/sign-in/email-sign-in'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/(auth)/email-sign-in')({
  component: EmailSignIn,
})
