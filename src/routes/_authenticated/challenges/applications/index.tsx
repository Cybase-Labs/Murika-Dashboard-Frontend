import { createFileRoute } from '@tanstack/react-router';
import { ApplicationsPage } from '@/features/challenges';

export const Route = createFileRoute('/_authenticated/challenges/applications/')({
  component: ApplicationsPage,
});
