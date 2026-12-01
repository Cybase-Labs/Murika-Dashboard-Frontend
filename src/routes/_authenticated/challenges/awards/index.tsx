import { createFileRoute } from '@tanstack/react-router';
import { AwardsPage } from '@/features/challenges';

export const Route = createFileRoute('/_authenticated/challenges/awards/')({
  component: AwardsPage,
});
