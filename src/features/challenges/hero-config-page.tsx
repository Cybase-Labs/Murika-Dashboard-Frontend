import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  challengesApi,
  getApiErrorMessage,
  type HeroApi,
  type HeroSection,
  type HeroType,
} from './api'
import {
  ChallengesErrorState,
  ChallengesPageShell,
} from './components/challenges-page-shell'

interface HeroConfigPageProps {
  section: HeroSection
  api: HeroApi
  title: string
  description: string
  defaultHeroLabel: string
}

export function HeroConfigPage({
  section,
  api,
  title,
  description,
  defaultHeroLabel,
}: HeroConfigPageProps) {
  const queryClient = useQueryClient()
  const queryKey = [`${section.toLowerCase()}-hero-config`]
  const [draft, setDraft] = useState<{
    heroType: HeroType
    selectedChallengeId: string
  } | null>(null)

  const {
    data: configuration,
    isLoading: configLoading,
    error: configError,
  } = useQuery({
    queryKey,
    queryFn: api.getConfiguration,
  })

  const heroType = draft?.heroType ?? configuration?.hero_type ?? section
  const selectedChallengeId =
    draft?.selectedChallengeId ?? configuration?.selected_challenge_id ?? ''

  const setHeroType = (type: HeroType) =>
    setDraft({ heroType: type, selectedChallengeId })
  const setSelectedChallengeId = (id: string) =>
    setDraft({ heroType, selectedChallengeId: id })

  const { data: challenges, isLoading: challengesLoading } = useQuery({
    queryKey: ['challenges-published'],
    queryFn: () => challengesApi.getPublished(),
  })

  const updateMutation = useMutation({
    mutationFn: ({
      heroType,
      selectedChallengeId,
    }: {
      heroType: HeroType
      selectedChallengeId?: string
    }) => api.updateConfiguration(heroType, selectedChallengeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey })
      toast.success(`${title} updated`)
    },
    onError: (error: unknown) => {
      toast.error(getApiErrorMessage(error, 'Failed to update configuration'))
    },
  })

  const handleSave = () => {
    updateMutation.mutate({
      heroType,
      selectedChallengeId:
        heroType === 'CHALLENGE' ? selectedChallengeId : undefined,
    })
  }

  const selectedChallenge = challenges?.find(
    (c) => c.id === selectedChallengeId
  )

  if (configLoading || challengesLoading) {
    return (
      <ChallengesPageShell title={title} description={description}>
        <div className='flex h-24 items-center justify-center text-sm text-muted-foreground'>
          Loading...
        </div>
      </ChallengesPageShell>
    )
  }

  if (configError) {
    return (
      <ChallengesPageShell title={title} description={description}>
        <ChallengesErrorState error={configError} />
      </ChallengesPageShell>
    )
  }

  return (
    <ChallengesPageShell title={title} description={description}>
      <div className='grid gap-4 sm:gap-6 lg:grid-cols-3'>
        <Card className='rounded-2xl border border-border/70 bg-background shadow-sm lg:col-span-2'>
          <CardHeader className='border-b border-border/60 pb-4'>
            <CardTitle className='text-base font-semibold'>Hero Type</CardTitle>
            <CardDescription className='mt-1 text-xs'>
              Choose what hero section to display on the public page
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-6 pt-4'>
            <RadioGroup
              value={heroType}
              onValueChange={(value) => setHeroType(value as HeroType)}
              className='space-y-3'
            >
              <div className='flex items-center space-x-2'>
                <RadioGroupItem value={section} id={`${section}-default`} />
                <Label htmlFor={`${section}-default`}>{defaultHeroLabel}</Label>
              </div>
              <div className='flex items-center space-x-2'>
                <RadioGroupItem value='CHALLENGE' id={`${section}-challenge`} />
                <Label htmlFor={`${section}-challenge`}>
                  Featured Challenge Hero
                </Label>
              </div>
            </RadioGroup>

            {heroType === 'CHALLENGE' && (
              <div className='space-y-2'>
                <Label>Select Challenge</Label>
                <Select
                  value={selectedChallengeId}
                  onValueChange={setSelectedChallengeId}
                >
                  <SelectTrigger className='h-10 w-full rounded-xl sm:w-[320px]'>
                    <SelectValue placeholder='Select a published challenge' />
                  </SelectTrigger>
                  <SelectContent>
                    {challenges?.map((challenge) => (
                      <SelectItem key={challenge.id} value={challenge.id}>
                        {challenge.title}
                        {challenge.is_featured ? ' (Featured)' : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className='text-xs text-muted-foreground'>
                  The selected challenge replaces the default hero using the
                  same layout and style as the Home hero section.
                </p>
              </div>
            )}

            {heroType === 'CHALLENGE' && selectedChallenge && (
              <div className='rounded-xl border border-border/70 bg-muted/30 p-4'>
                <h3 className='mb-2 font-medium'>Preview</h3>
                <div className='space-y-1 text-sm'>
                  <div>
                    <strong>Title:</strong> {selectedChallenge.title}
                  </div>
                  <div>
                    <strong>Type:</strong> {selectedChallenge.type}
                  </div>
                  <div>
                    <strong>Prize:</strong>{' '}
                    {selectedChallenge.prize_amount
                      ? `${Number(selectedChallenge.prize_amount).toLocaleString()} ${selectedChallenge.prize_currency || 'RWF'}`
                      : 'TBD'}
                  </div>
                  <div>
                    <strong>Status:</strong> {selectedChallenge.status}
                  </div>
                </div>
              </div>
            )}

            <div className='flex justify-end border-t border-border/60 pt-4'>
              <Button
                onClick={handleSave}
                className='h-10 rounded-xl px-5'
                disabled={
                  updateMutation.isPending ||
                  (heroType === 'CHALLENGE' && !selectedChallengeId)
                }
              >
                {updateMutation.isPending ? 'Saving...' : 'Save Configuration'}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className='h-fit rounded-2xl border border-border/70 bg-background shadow-sm'>
          <CardHeader className='border-b border-border/60 pb-4'>
            <CardTitle className='text-base font-semibold'>
              Current Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className='pt-4'>
            <div className='space-y-2 text-sm'>
              <div>
                <strong>Hero Type:</strong>{' '}
                {configuration?.hero_type || section}
              </div>
              {configuration?.hero_type === 'CHALLENGE' &&
                configuration.selected_challenge_id && (
                  <div>
                    <strong>Selected Challenge:</strong>{' '}
                    {challenges?.find(
                      (c) => c.id === configuration.selected_challenge_id
                    )?.title || 'Unknown'}
                  </div>
                )}
              <div>
                <strong>Last Updated:</strong>{' '}
                {configuration?.updated_at
                  ? new Date(configuration.updated_at).toLocaleString()
                  : 'Never'}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </ChallengesPageShell>
  )
}
