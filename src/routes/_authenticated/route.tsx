import { createFileRoute } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { useAuthStore } from '@/stores/auth-store'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ }) => {
    if(window) {
      const { auth } = useAuthStore.getState();
      if (!auth || !auth.accessToken || auth.accessToken === '') {
        window.location.href = '/sign-in';
      }
    }
  },
  component: AuthenticatedLayout,
})
