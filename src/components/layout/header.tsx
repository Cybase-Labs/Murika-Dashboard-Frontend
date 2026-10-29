import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'

type HeaderProps = React.HTMLAttributes<HTMLElement> & {
  fixed?: boolean
  ref?: React.Ref<HTMLElement>
}

export function Header({ className, fixed, children, ...props }: HeaderProps) {
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    const onScroll = (event: Event) => {
      const target = event.target

      if (target instanceof HTMLElement) {
        setOffset(target.scrollTop)
        return
      }

      setOffset(window.scrollY || document.documentElement.scrollTop)
    }

    document.addEventListener('scroll', onScroll, {
      capture: true,
      passive: true,
    })

    return () => document.removeEventListener('scroll', onScroll, true)
  }, [])

  return (
    <header
      className={cn(
        'z-50 h-16 shrink-0',
        fixed && 'header-fixed peer/header sticky top-0 w-[inherit]',
        offset > 10 && fixed ? 'shadow' : 'shadow-none', // If you want to add a shadow only when scrolled, change to: offset > 10 && fixed ? 'shadow' : 'shadow-none'
        className
      )}
      {...props}
    >
      <div
        className={cn(
          'relative flex h-full items-center gap-3 border-b border-border/70 bg-background/95 px-4 text-foreground sm:gap-4',
          offset > 10 &&
            fixed &&
            'after:absolute after:inset-0 after:-z-10 after:bg-background/70 after:backdrop-blur-lg dark:after:bg-neutral-900/90'
        )}
      >
        <SidebarTrigger
          variant='outline'
          className='rounded-full border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground max-md:scale-125 md:hidden dark:border-neutral-700 dark:bg-neutral-800/80 dark:text-neutral-200 dark:hover:bg-neutral-800 dark:hover:text-white'
        />
        <Separator
          orientation='vertical'
          className='h-7 bg-border dark:bg-neutral-700'
        />
        {children}
      </div>
    </header>
  )
}
