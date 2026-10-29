import { Link } from '@tanstack/react-router'
import { Menu } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

type TopNavProps = React.HTMLAttributes<HTMLElement> & {
  links: {
    title: string
    href: string
    isActive: boolean
    disabled?: boolean
  }[]
}

export function TopNav({ className, links, ...props }: TopNavProps) {
  return (
    <nav className={cn('flex items-center', className)} {...props}>
      {/* Mobile dropdown */}
      <div className='md:hidden'>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant='ghost'
              size='icon'
              className='relative h-9 w-9 rounded-full border border-border bg-background/90 text-foreground hover:bg-accent hover:text-accent-foreground dark:border-neutral-700 dark:bg-neutral-900/80 dark:text-neutral-200 dark:hover:bg-neutral-800 dark:hover:text-white'
            >
              <Menu className='h-5 w-5' />
              <span className='sr-only'>Toggle menu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align='start'
            sideOffset={8}
            className='min-w-[180px] rounded-xl border border-border bg-popover p-1.5 shadow-lg dark:border-neutral-700 dark:bg-neutral-900'
          >
            {links.map(({ title, href, isActive, disabled }) => (
              <DropdownMenuItem
                key={`${title}-${href}`}
                asChild
                disabled={disabled}
                className={cn(
                  'cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-accent text-accent-foreground dark:bg-neutral-800 dark:text-white'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground dark:text-neutral-300 dark:hover:bg-neutral-800/80 dark:hover:text-white'
                )}
              >
                <Link to={href} disabled={disabled}>
                  {title}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Desktop nav */}
      <div className='hidden items-center rounded-xl border border-border bg-background/80 p-1 dark:border-neutral-800 dark:bg-neutral-900/70 md:flex'>
        {links.map(({ title, href, isActive, disabled }) => (
          <Link
            key={`${title}-${href}`}
            to={href}
            disabled={disabled}
            className={cn(
              'rounded-lg px-3 py-1.5 text-sm font-medium tracking-[0.01em] transition-all duration-200',
              'focus-visible:outline-none',
              isActive
                ? 'bg-accent text-accent-foreground shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] dark:bg-white/10 dark:text-white'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground dark:text-neutral-400 dark:hover:bg-white/5 dark:hover:text-neutral-200',
              disabled && 'pointer-events-none opacity-40'
            )}
          >
            {title}
          </Link>
        ))}
      </div>
    </nav>
  )
}
