import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronRight,
  HelpCircle,
  Mail,
  Search,
  Tag,
  UserPlus,
} from 'lucide-react'
import { getMailchimpAudiences } from '@/api/mailchimp'
import { Button } from '@/components/ui/button'
import { CreateContactDialog } from './create-contact-dialog'
import { CreateTagDialog } from './create-tag-dialog'

export function MailchimpHome() {
  const [contactDialogOpen, setContactDialogOpen] = useState(false)
  const [tagDialogOpen, setTagDialogOpen] = useState(false)
  const audiencesQuery = useQuery({
    queryKey: ['mailchimp', 'audiences'],
    queryFn: getMailchimpAudiences,
    retry: false,
  })
  const audiences = audiencesQuery.data ?? []

  return (
    <>
      <div className='min-h-screen bg-[#f6f6f4] text-[#1b1b1b]'>
        <header className='border-b border-[#e4e3df] bg-[#f7f6f5]'>
          <div className='flex h-16 items-center justify-between gap-4 px-5'>
            <div className='flex items-center gap-3'>
              <Link
                to='/'
                className='inline-flex items-center gap-2 rounded-xl border border-[#d7d5d2] bg-white px-3 py-2 text-sm font-medium text-[#2d2d2d] transition-colors hover:bg-[#f3f3f1]'
              >
                <ArrowLeft className='h-4 w-4' />
                <span>Go back</span>
              </Link>
            </div>

            <div className='flex flex-1 items-center justify-center px-2'>
              <div className='flex w-full max-w-[680px] items-center gap-3 rounded-xl border border-[#d9d7d3] bg-white px-3 py-2.5 shadow-[0_1px_0_rgba(15,23,42,0.02)]'>
                <Search className='h-4 w-4 text-[#6b6b6b]' />
                <input
                  aria-label='Search'
                  className='w-full border-0 bg-transparent text-sm text-[#1b1b1b] placeholder:text-[#7a7a7a] focus:outline-none'
                  placeholder='Search...'
                />
              </div>
            </div>

            <div className='flex items-center gap-3'>
              <button className='flex items-center gap-2 rounded-full border border-[#d7d5d2] bg-white px-3 py-1.5 text-sm font-medium text-[#2d2d2d]'>
                <HelpCircle className='h-4 w-4' />
                <span>Live expert help</span>
              </button>
              <div className='flex h-9 w-9 items-center justify-center rounded-full bg-[#f1c27d] text-sm font-bold text-[#2a1d12]'>
                M
              </div>
            </div>
          </div>
        </header>

        <main className='mx-auto w-full max-w-[1280px] px-6 pt-8 pb-10'>
          <div className='flex items-center justify-between gap-4 pb-6'>
            <h1 className='text-4xl font-semibold tracking-[-0.04em] text-[#1b1b1b]'>
              Home
            </h1>

            <div className='flex items-center gap-3'>
              <button className='flex items-center gap-2 rounded-xl border border-[#d7d5d2] bg-[#f3f3f1] px-3 py-2 text-sm font-medium text-[#1e1e1e]'>
                <span>Last 30 days</span>
                <CalendarDays className='h-4 w-4 text-[#525252]' />
              </button>
              <Button
                variant='outline'
                className='rounded-xl bg-white'
                onClick={() => setTagDialogOpen(true)}
              >
                <Tag />
                Create tag
              </Button>
              <Button
                className='rounded-xl bg-[#2aa7a1] px-4 py-2 text-sm font-medium text-white hover:bg-[#228f8b]'
                onClick={() => setContactDialogOpen(true)}
              >
                <UserPlus />
                Add contact
              </Button>
            </div>
          </div>

          <section className='rounded-[22px] border border-[#dfe2dc] bg-[#f4f5f2] p-6'>
            <div className='flex items-center justify-between gap-3 pb-5'>
              <div className='flex items-center gap-3'>
                <h2 className='text-[28px] font-semibold tracking-[-0.04em] text-[#1d1d1d]'>
                  Marketing snapshot
                </h2>
                <span className='flex items-center gap-2 text-sm text-[#525252]'>
                  <span className='h-2.5 w-2.5 rounded-full bg-[#28c1d0]' />
                  <span>Bot filtered data</span>
                </span>
              </div>

              <button className='flex items-center gap-2 rounded-xl border border-[#d7d5d2] bg-white px-3 py-2 text-sm text-[#2f2f2f]'>
                <span>Marketing dashboard</span>
                <ArrowUpRight className='h-4 w-4' />
              </button>
            </div>

            <div className='flex min-h-[310px] items-center justify-center rounded-2xl border border-dashed border-[#d3d3d1] bg-[#f0f2ef]'>
              <div className='text-center'>
                <p className='text-[24px] font-medium text-[#202020]'>
                  No emails yet
                </p>
                <p className='mt-2 text-[#6d6d6d]'>
                  There is no data available for the filters provided.
                </p>
                <button className='mt-5 rounded-xl border border-[#d5d5d2] bg-[#f7f7f6] px-4 py-2.5 text-sm font-medium text-[#1f1f1f]'>
                  Create email
                </button>
              </div>
            </div>
          </section>

          <div className='mt-8 grid gap-7 lg:grid-cols-[1.05fr_1.6fr]'>
            <section className='rounded-[22px] border border-[#dfe2dc] bg-[#f4f5f2] p-5'>
              <div className='flex items-center justify-between gap-3'>
                <h3 className='text-[28px] font-semibold tracking-[-0.04em] text-[#1f1f1f]'>
                  Audience
                </h3>
                <button className='flex items-center gap-1 rounded-xl border border-[#d3d3d1] bg-white px-2.5 py-2 text-sm text-[#2d2d2d]'>
                  <span>Audience analytics</span>
                  <ChevronRight className='h-4 w-4' />
                </button>
              </div>

              <div className='mt-5 rounded-2xl border border-[#e5e5e1] bg-[#f0f1ee] p-5'>
                <p className='text-sm text-[#5e5e5e]'>Total contacts</p>
                <p className='mt-4 text-5xl font-semibold tracking-[-0.06em] text-[#171717]'>
                  {audiences.length > 0
                    ? audiences.reduce(
                        (total, audience) =>
                          total + (audience.memberCount ?? 0),
                        0
                      )
                    : '—'}
                </p>
                <p className='mt-6 text-lg text-[#171717]'>—</p>
              </div>

              <div className='mt-5 rounded-2xl border border-[#e5e5e1] bg-[#f0f1ee] p-5'>
                <p className='text-sm text-[#5e5e5e]'>Net subscriber growth</p>
                <p className='mt-4 text-5xl font-semibold tracking-[-0.06em] text-[#171717]'>
                  0
                </p>
              </div>
            </section>

            <section className='rounded-[22px] border border-[#dfe2dc] bg-[#f4f5f2] p-5'>
              <div className='flex items-center justify-between gap-3'>
                <div className='flex items-center gap-3'>
                  <h3 className='text-[28px] font-semibold tracking-[-0.04em] text-[#1f1f1f]'>
                    Recent campaigns
                  </h3>
                  <span className='flex items-center gap-2 text-sm text-[#525252]'>
                    <span className='h-2.5 w-2.5 rounded-full bg-[#28c1d0]' />
                    <span>Bot filtered data</span>
                  </span>
                </div>

                <div className='flex items-center gap-3'>
                  <button className='flex items-center gap-2 rounded-full border border-[#d7d5d2] bg-[#f3f3f1] px-3 py-1.5 text-sm text-[#2a2a2a]'>
                    <span className='h-5 w-5 rounded-full border border-[#3fc8c0] bg-[#3fc8c0] p-0.5'>
                      <Check className='h-full w-full text-white' />
                    </span>
                    <span>Show drafts</span>
                  </button>

                  <button className='rounded-xl border border-[#d7d5d2] bg-white px-3 py-2 text-sm text-[#2d2d2d]'>
                    All campaigns
                  </button>
                </div>
              </div>

              <div className='mt-5 overflow-hidden rounded-2xl border border-[#dfe2dc] bg-[#fbfbf9]'>
                <div className='grid grid-cols-[1.4fr_0.8fr_0.7fr_0.7fr_0.7fr_0.6fr] items-center gap-3 bg-[#eff1ee] px-4 py-3 text-xs font-semibold tracking-[0.08em] text-[#616161] uppercase'>
                  <span>Name</span>
                  <span>Status</span>
                  <span>Recipients</span>
                  <span>Open rate</span>
                  <span>Click rate</span>
                  <span className='text-right'>Edit</span>
                </div>

                {[
                  ['Untitled', 'Draft', '--', '--', '--'],
                  ['Email Campaign - Mar...', 'Draft', '--', '--', '--'],
                  ['Untitled', 'Draft', '--', '--', '--'],
                ].map(([name, status, recipients, open, click], index) => (
                  <div
                    key={`${name}-${index}`}
                    className='grid grid-cols-[1.4fr_0.8fr_0.7fr_0.7fr_0.7fr_0.6fr] items-center gap-3 border-t border-[#eceae5] bg-white px-4 py-3 text-sm text-[#2a2a2a]'
                  >
                    <div className='flex items-center gap-2'>
                      <Mail className='h-4 w-4 text-[#38bdf0]' />
                      <span>{name}</span>
                    </div>
                    <span className='rounded-full bg-[#f0f1ee] px-2 py-1 text-center text-xs font-medium text-[#4a4a4a]'>
                      {status}
                    </span>
                    <span>{recipients}</span>
                    <span>{open}</span>
                    <span>{click}</span>
                    <div className='flex justify-end'>
                      <button className='rounded-lg border border-[#d2d2d1] bg-[#f6f6f5] px-2.5 py-1.5 text-sm font-medium text-[#2d2d2d]'>
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </main>
      </div>

      <CreateContactDialog
        open={contactDialogOpen}
        onOpenChange={setContactDialogOpen}
        audiences={audiences}
        audiencesLoading={audiencesQuery.isPending}
      />
      <CreateTagDialog
        open={tagDialogOpen}
        onOpenChange={setTagDialogOpen}
        audiences={audiences}
        audiencesLoading={audiencesQuery.isPending}
      />
    </>
  )
}
