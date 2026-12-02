import { createFileRoute } from '@tanstack/react-router';
import { SubmissionsPage } from '@/features/challenges';

export const Route = createFileRoute('/_authenticated/challenges/submissions/')({
  component: SubmissionsPage,
});
