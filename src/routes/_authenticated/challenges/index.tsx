import { createFileRoute } from '@tanstack/react-router';
import { ChallengesPage } from '@/features/challenges';

export const Route = createFileRoute('/_authenticated/challenges/')({
  component: ChallengesPage,
});
