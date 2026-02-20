import { EAIStatus, EStatus } from "@/api/types/common";

export const callTypes = new Map<EStatus | EAIStatus, string>([
  [EStatus.ACTIVE, 'bg-teal-100/30 text-teal-900 dark:text-teal-200 border-teal-200'],
  [EStatus.INACTIVE, 'bg-neutral-300/40 border-neutral-300'],
  [
    EStatus.DELETED,
    'bg-destructive/10 dark:bg-destructive/50 text-destructive dark:text-primary border-destructive/10',
  ],
])