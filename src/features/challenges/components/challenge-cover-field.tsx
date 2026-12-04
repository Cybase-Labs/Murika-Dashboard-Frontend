import { useEffect, useRef } from 'react'
import { Image, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function ChallengeCoverField({
  label,
  image,
  file,
  hint,
  accept,
  onSelect,
  onClear,
}: {
  label: string
  image?: string | null
  file?: File
  hint?: string
  accept: string
  onSelect: (file: File) => void
  onClear?: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const preview = useRef<HTMLImageElement>(null)

  useEffect(() => {
    if (!file || !preview.current) return
    const url = URL.createObjectURL(file)
    preview.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])

  return (
    <div className='flex flex-wrap items-center gap-3 rounded-xl border bg-muted/35 p-3 sm:gap-4'>
      <div className='grid aspect-video w-24 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted sm:w-28'>
        {image || file ? (
          <img
            ref={preview}
            src={file ? undefined : (image ?? undefined)}
            alt=''
            className='size-full object-cover'
          />
        ) : (
          <Image aria-hidden='true' className='size-5 text-muted-foreground' />
        )}
      </div>
      <div className='min-w-0 flex-1 space-y-2'>
        <div>
          <p className='text-sm font-semibold'>{label}</p>
          {(file || hint) && (
            <p className='mt-1 text-xs wrap-anywhere text-muted-foreground'>
              {file?.name ?? hint}
            </p>
          )}
        </div>
        <input
          ref={input}
          type='file'
          accept={accept}
          aria-hidden='true'
          tabIndex={-1}
          className='sr-only'
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) onSelect(file)
          }}
        />
        <div className='flex flex-wrap items-center gap-2'>
          <Button
            type='button'
            size='sm'
            variant='outline'
            aria-label={`${image || file ? 'Replace' : 'Choose'} ${label.toLowerCase()}`}
            onClick={() => input.current?.click()}
          >
            <Upload aria-hidden='true' />
            {image || file ? 'Replace image' : 'Choose image'}
          </Button>
          {file && onClear && (
            <Button type='button' variant='ghost' size='sm' onClick={onClear}>
              Clear selection
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
