import { createFileRoute } from '@tanstack/react-router';
import { EvaluationsPage } from '@/features/challenges';

export const Route = createFileRoute('/_authenticated/challenges/evaluations/')({
  component: EvaluationsPage,
});
