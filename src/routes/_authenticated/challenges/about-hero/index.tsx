import { createFileRoute } from '@tanstack/react-router';
import { AboutHeroPage } from '@/features/challenges';

export const Route = createFileRoute('/_authenticated/challenges/about-hero/')({
  component: AboutHeroPage,
});
