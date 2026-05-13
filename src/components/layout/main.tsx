// src/components/layout/main.tsx

import { cn } from '@/lib/utils'

type MainProps = React.HTMLAttributes<HTMLElement> & {
  fixed?: boolean
}

export function Main({ fixed, className, children, ...props }: MainProps) {
  return (
    <main
      className={cn(
        'min-w-0 flex-1 overflow-x-hidden px-4 py-4 md:px-6',
        fixed
          ? 'h-[calc(100vh-4rem)] min-h-0 overflow-hidden'
          : 'overflow-y-auto',
        className
      )}
      {...props}
    >
      {children}
    </main>
  )
}