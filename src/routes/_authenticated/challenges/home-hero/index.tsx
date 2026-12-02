import { createFileRoute } from '@tanstack/react-router';
import { HomeHeroPage } from '@/features/challenges';

export const Route = createFileRoute('/_authenticated/challenges/home-hero/')({
  component: HomeHeroPage,
});
