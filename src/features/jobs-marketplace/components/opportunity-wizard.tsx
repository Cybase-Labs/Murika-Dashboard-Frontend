import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Clock, FileText, GraduationCap, X } from 'lucide-react'
import { toast } from 'sonner'
import { createOpportunity, updateOpportunity } from '@/api/opportunities'
import { getCreativeCategoriesList, getPaginatedSkills } from '@/api/portfolio'
import type {
  CreateOpportunityDTO,
  OpportunityDTO,
} from '@/api/types/opportunities'
import type { CreativeCategoryDTO, SkillDTO } from '@/api/types/portfolio'
import { RichTextEditor } from '@/components/editor'

type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'internship'
type WorkArrangement = 'onsite' | 'hybrid' | 'remote'
type HiringType = 'creative-hub' | 'individual'
type BudgetFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM'

const NOT_APPLICABLE_VALUE = 'NOT_APPLICABLE'

const EMPLOYMENT_TYPE_MAP: Record<EmploymentType, string> = {
  'full-time': 'FULL_TIME',
  'part-time': 'PART_TIME',
  contract: 'CONTRACT',
  internship: 'VOLUNTEER_UNPAID',
}

const WORK_LOCATION_MAP: Record<WorkArrangement, string> = {
  onsite: 'ON_SITE',
  hybrid: 'HYBRID',
  remote: 'REMOTE',
}

const TARGET_AUDIENCE_MAP: Record<HiringType, string> = {
  individual: 'INDIVIDUALS',
  'creative-hub': 'FIRMS',
}

const REV_EMPLOYMENT_MAP: Record<string, EmploymentType> = {
  FULL_TIME: 'full-time',
  PART_TIME: 'part-time',
  CONTRACT: 'contract',
  VOLUNTEER_UNPAID: 'internship',
}

const REV_WORK_LOCATION_MAP: Record<string, WorkArrangement> = {
  ON_SITE: 'onsite',
  HYBRID: 'hybrid',
  REMOTE: 'remote',
}

const REV_TARGET_AUDIENCE_MAP: Record<string, HiringType> = {
  INDIVIDUALS: 'individual',
  FIRMS: 'creative-hub',
}

const readIdsFromRelationArray = (value: unknown, key: string): string[] => {
  if (!Array.isArray(value)) return []

  return value
    .map((item) => {
      if (!item || typeof item !== 'object') return ''
      const record = item as Record<string, unknown>
      return String(record[key] || '')
    })
    .filter(Boolean)
}

const pickFirstString = (
  record: Record<string, unknown>,
  keys: string[],
  fallback = ''
) => {
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) return value
  }
  return fallback
}

export interface OpportunityWizardProps {
  mode: 'create' | 'edit'
  initialData?: OpportunityDTO
  onSuccess?: () => void
  onCancel?: () => void
}

export function OpportunityWizard(props: OpportunityWizardProps) {
  return (
    <OpportunityWizardForm key={props.initialData?.id ?? 'new'} {...props} />
  )
}

function OpportunityWizardForm({
  mode,
  initialData,
  onSuccess,
  onCancel,
}: OpportunityWizardProps) {
  const queryClient = useQueryClient()
  const initialDataRecord = (initialData ?? {}) as Record<string, unknown>
  const fallbackSkillIds = readIdsFromRelationArray(
    initialDataRecord.opportunity_skills,
    'skill_id'
  )
  const fallbackCategoryIds = readIdsFromRelationArray(
    initialDataRecord.opportunity_categories,
    'category_id'
  )
  const rawDeadline = String(
    initialDataRecord.application_deadline || initialDataRecord.deadline || ''
  )

  const [step, setStep] = useState(1)
  const [error, setError] = useState('')

  // Step 1
  const [jobCompanyName, setJobCompanyName] = useState(() =>
    initialData
      ? String(
          initialData.hiring_company_name || initialData.company_name || ''
        )
      : ''
  )
  const [jobTitle, setJobTitle] = useState(() =>
    initialData ? String(initialData.title || '') : ''
  )
  const [jobSubtitle, setJobSubtitle] = useState(() =>
    initialData
      ? pickFirstString(initialDataRecord, [
          'jobSubtitle',
          'job_subtitle',
          'subtitle',
        ])
      : ''
  )
  const [employmentType, setEmploymentType] = useState<EmploymentType>(() =>
    initialData
      ? (REV_EMPLOYMENT_MAP[initialData.employment_type as string] ??
        'full-time')
      : 'full-time'
  )
  const [workArrangement, setWorkArrangement] = useState<WorkArrangement>(() =>
    initialData
      ? (REV_WORK_LOCATION_MAP[initialData.work_location as string] ?? 'onsite')
      : 'onsite'
  )
  const [officeLocation, setOfficeLocation] = useState(() =>
    initialData
      ? [initialData.city, initialData.country].filter(Boolean).join(', ')
      : ''
  )

  // Step 2
  const [jobDescription, setJobDescription] = useState(() =>
    initialData
      ? pickFirstString(initialDataRecord, [
          'job_description',
          'description',
          'jobDescription',
        ])
      : ''
  )

  // Step 3
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>(() =>
    initialData
      ? Array.isArray(initialData.skill_ids)
        ? initialData.skill_ids.map(String)
        : fallbackSkillIds
      : []
  )
  const [skillSearchTerm, setSkillSearchTerm] = useState('')
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    () =>
      initialData
        ? Array.isArray(initialDataRecord.category_ids)
          ? (initialDataRecord.category_ids as string[]).map(String)
          : fallbackCategoryIds
        : []
  )
  const [categorySearchTerm, setCategorySearchTerm] = useState('')
  const [minEducation, setMinEducation] = useState(() =>
    initialData
      ? String(
          initialDataRecord.minimum_education_level || NOT_APPLICABLE_VALUE
        )
      : "Bachelor's Degree"
  )
  const [yearsExperience, setYearsExperience] = useState(() =>
    initialData
      ? initialDataRecord.years_of_experience != null
        ? String(initialDataRecord.years_of_experience)
        : NOT_APPLICABLE_VALUE
      : '3'
  )
  const [responsibilities, setResponsibilities] = useState(() =>
    initialData
      ? pickFirstString(initialDataRecord, [
          'responsibilities',
          'responsibility',
        ])
      : ''
  )
  const [qualifications, setQualifications] = useState(() =>
    initialData
      ? pickFirstString(initialDataRecord, [
          'qualifications',
          'qualification',
          'requirements',
        ])
      : ''
  )
  const [bonusSkills, setBonusSkills] = useState(() =>
    initialData
      ? pickFirstString(initialDataRecord, [
          'bonus_skills',
          'bonusSkills',
          'preferred_skills',
        ])
      : ''
  )

  // Step 4
  const [hiringType, setHiringType] = useState<HiringType>(() =>
    initialData
      ? (REV_TARGET_AUDIENCE_MAP[initialData.target_audience as string] ??
        'individual')
      : 'individual'
  )
  const [currency, setCurrency] = useState(() =>
    initialData ? String(initialData.budget_currency || 'RWF') : 'RWF'
  )
  const [budgetMin, setBudgetMin] = useState(() =>
    initialData ? (initialDataRecord.budget_min?.toString() ?? '') : ''
  )
  const [budgetMax, setBudgetMax] = useState(() =>
    initialData ? (initialDataRecord.budget_max?.toString() ?? '') : ''
  )
  const [applicationDeadline, setApplicationDeadline] = useState(() =>
    initialData ? (rawDeadline ? rawDeadline.split('T')[0] : '') : ''
  )
  const [applicationExternalLink, setApplicationExternalLink] = useState(() =>
    initialData
      ? pickFirstString(initialDataRecord, [
          'application_external_link',
          'applicationExternalLink',
          'apply_link',
        ])
      : ''
  )
  const [isBudgetNegotiable, setIsBudgetNegotiable] = useState(() =>
    initialData ? Boolean(initialDataRecord.is_budget_negotiable) : false
  )
  const [hasBudget, setHasBudget] = useState(() =>
    initialData ? Boolean(initialDataRecord.has_budget) : true
  )
  const [isBudgetTaxInclusive, setIsBudgetTaxInclusive] = useState(() =>
    initialData ? Boolean(initialDataRecord.is_budget_tax_inclusive) : false
  )
  const [budgetFrequency, setBudgetFrequency] = useState<BudgetFrequency>(() =>
    initialData
      ? (initialDataRecord.budget_frequency as BudgetFrequency) || 'MONTHLY'
      : 'MONTHLY'
  )
  const [customBudgetFrequency, setCustomBudgetFrequency] = useState(() =>
    initialData ? String(initialDataRecord.custom_budget_frequency || '') : ''
  )

  // Fetch all categories
  const categoriesQuery = useQuery({
    queryKey: ['categories', 'all-list'],
    queryFn: () => getCreativeCategoriesList(),
  })

  // Fetch all skills (paginate through all pages)
  const skillsQuery = useQuery({
    queryKey: ['skills', 'filter-options'],
    queryFn: async () => {
      const firstPage = await getPaginatedSkills(1, 50)
      const totalPages = Math.max(firstPage.totalPages ?? 1, 1)
      if (totalPages === 1) return firstPage.data ?? []
      const remaining = await Promise.all(
        Array.from({ length: totalPages - 1 }, (_, i) =>
          getPaginatedSkills(i + 2, 50)
        )
      )
      return [
        ...(firstPage.data ?? []),
        ...remaining.flatMap((p) => p.data ?? []),
      ]
    },
  })

  const categories = useMemo<CreativeCategoryDTO[]>(
    () => categoriesQuery.data?.data ?? [],
    [categoriesQuery.data]
  )
  const allSkills = useMemo<SkillDTO[]>(
    () => skillsQuery.data ?? [],
    [skillsQuery.data]
  )

  const filteredCategories = useMemo(
    () =>
      categories.filter((c) =>
        c.category_name.toLowerCase().includes(categorySearchTerm.toLowerCase())
      ),
    [categories, categorySearchTerm]
  )

  const filteredSkills = useMemo(
    () =>
      allSkills.filter((s) =>
        s.skill_name.toLowerCase().includes(skillSearchTerm.toLowerCase())
      ),
    [allSkills, skillSearchTerm]
  )

  const selectedCategoryObjects = categories.filter((c) =>
    selectedCategoryIds.includes(c.id)
  )
  const selectedSkillObjects = allSkills.filter((s) =>
    selectedSkillIds.includes(s.id)
  )

  const toggleCategory = (id: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const toggleSkill = (id: string) => {
    setSelectedSkillIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const hasMeaningfulRichText = (html: string) => {
    const text = html
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .trim()
    return Boolean(text || /<img[\s>]/i.test(html))
  }

  const mutation = useMutation({
    mutationFn: () => {
      const yearsExpVal =
        yearsExperience === NOT_APPLICABLE_VALUE
          ? undefined
          : Number(yearsExperience)
      const minEdVal =
        minEducation === NOT_APPLICABLE_VALUE ? undefined : minEducation

      const dto: CreateOpportunityDTO = {
        hiring_company_name: jobCompanyName,
        title: jobTitle,
        jobSubtitle: jobSubtitle || undefined,
        description: jobDescription,
        job_description: jobDescription,
        opportunity_type: 'PROJECT' as const,
        target_audience: TARGET_AUDIENCE_MAP[hiringType] as
          | 'INDIVIDUALS'
          | 'FIRMS',
        work_location: WORK_LOCATION_MAP[workArrangement] as
          | 'REMOTE'
          | 'ON_SITE'
          | 'HYBRID',
        employment_type: EMPLOYMENT_TYPE_MAP[employmentType] as
          | 'FULL_TIME'
          | 'PART_TIME'
          | 'CONTRACT'
          | 'VOLUNTEER_UNPAID',
        category_ids: selectedCategoryIds,
        has_budget: hasBudget ? !!budgetMin || !!budgetMax : false,
        budget_min: hasBudget && budgetMin ? parseFloat(budgetMin) : undefined,
        budget_max: hasBudget && budgetMax ? parseFloat(budgetMax) : undefined,
        budget_currency: hasBudget ? currency : undefined,
        is_volunteer: false,
        city: officeLocation.split(',')[0]?.trim() || 'Kigali',
        country: officeLocation.split(',')[1]?.trim() || 'Rwanda',
        skill_ids: selectedSkillIds,
        years_of_experience: yearsExpVal,
        minimum_education_level: minEdVal,
        bonus_skills: bonusSkills || undefined,
        responsibilities,
        qualifications,
        application_deadline: applicationDeadline,
        application_external_link: applicationExternalLink || undefined,
        is_budget_negotiable: hasBudget ? isBudgetNegotiable : undefined,
        is_budget_tax_inclusive: hasBudget ? isBudgetTaxInclusive : undefined,
        budget_frequency: hasBudget ? budgetFrequency : undefined,
        custom_budget_frequency:
          hasBudget &&
          budgetFrequency === 'CUSTOM' &&
          customBudgetFrequency.trim()
            ? customBudgetFrequency.trim()
            : undefined,
      }

      if (mode === 'edit' && initialData?.id) {
        return updateOpportunity(String(initialData.id), {
          ...dto,
          opportunity_type:
            initialData.opportunity_type || dto.opportunity_type,
          is_volunteer: initialData.is_volunteer ?? dto.is_volunteer,
          // Explicit nulls clear optional fields; omitted properties preserve them.
          jobSubtitle: jobSubtitle || null,
          budget_min: hasBudget && budgetMin ? parseFloat(budgetMin) : null,
          budget_max: hasBudget && budgetMax ? parseFloat(budgetMax) : null,
          years_of_experience: yearsExpVal ?? null,
          minimum_education_level: minEdVal ?? null,
          bonus_skills: bonusSkills || null,
          application_external_link: applicationExternalLink || null,
          is_budget_negotiable: hasBudget && isBudgetNegotiable,
          is_budget_tax_inclusive: hasBudget && isBudgetTaxInclusive,
          budget_frequency: hasBudget ? budgetFrequency : null,
          custom_budget_frequency:
            hasBudget && budgetFrequency === 'CUSTOM'
              ? customBudgetFrequency.trim() || null
              : null,
        })
      }
      return createOpportunity(dto)
    },
    onSuccess: async () => {
      toast.success(
        mode === 'edit'
          ? 'Opportunity updated successfully.'
          : 'Opportunity posted successfully.'
      )
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['opportunities'] }),
        queryClient.invalidateQueries({ queryKey: ['opportunity'] }),
        queryClient.invalidateQueries({
          queryKey: ['dashboard', 'recent-opportunities'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['dashboard', 'opportunity-detail'],
        }),
      ])
      onSuccess?.()
    },
    onError: (err: unknown) => {
      const apiErr = err as {
        response?: { data?: { message?: string | string[] } }
      }
      const message = apiErr?.response?.data?.message
      setError(
        (Array.isArray(message) ? message.join('\n') : message) ||
          (mode === 'edit'
            ? 'Failed to update opportunity.'
            : 'Failed to post opportunity.')
      )
    },
  })

  const validateTextLengths = (throughStep: number) => {
    const fields = [
      {
        value: jobCompanyName,
        label: 'Company name',
        min: 1,
        max: 255,
        step: 1,
      },
      { value: jobTitle, label: 'Job title', min: 5, max: 255, step: 1 },
      { value: jobSubtitle, label: 'Job subtitle', min: 0, max: 255, step: 1 },
      {
        value: jobDescription,
        label: 'Job description',
        min: 50,
        max: 5000,
        step: 2,
      },
    ]
    const invalid = fields.find(
      ({ value, min, max, step }) =>
        step <= throughStep &&
        (Array.from(value).length < min || Array.from(value).length > max)
    )
    if (!invalid) return true
    setError(
      `${invalid.label} must be ${invalid.min ? `between ${invalid.min} and` : 'at most'} ${invalid.max} characters.${invalid.step === 2 ? ' Formatting counts toward this limit.' : ''}`
    )
    setStep(invalid.step)
    return false
  }

  const handleNext = () => {
    setError('')
    if (step === 1) {
      if (
        !jobCompanyName.trim() ||
        !jobTitle.trim() ||
        !officeLocation.trim()
      ) {
        setError('Please fill in Company Name, Job Title and Office Location.')
        return
      }
    }
    if (step === 2) {
      if (!hasMeaningfulRichText(jobDescription)) {
        setError('Please enter a job description (at least some text).')
        return
      }
    }
    if (step === 3) {
      if (selectedCategoryIds.length === 0) {
        setError('Please select at least one category.')
        return
      }
      if (selectedSkillIds.length === 0) {
        setError('Please select at least one skill.')
        return
      }
      if (!hasMeaningfulRichText(responsibilities)) {
        setError('Please enter responsibilities.')
        return
      }
      if (!hasMeaningfulRichText(qualifications)) {
        setError('Please enter qualifications.')
        return
      }
    }
    if (!validateTextLengths(step)) return
    if (step < 4) setStep(step + 1)
  }

  const handleBack = () => {
    setError('')
    if (step > 1) setStep(step - 1)
  }

  const handleSubmit = () => {
    setError('')
    if (!validateTextLengths(4)) return
    if (!applicationDeadline.trim()) {
      setError('Please provide an application deadline.')
      return
    }
    if (hasBudget && !budgetMin && !budgetMax) {
      setError('Please enter at least a minimum or maximum budget.')
      return
    }
    if (
      hasBudget &&
      budgetFrequency === 'CUSTOM' &&
      !customBudgetFrequency.trim()
    ) {
      setError('Please enter a custom budget frequency label.')
      return
    }
    mutation.mutate()
  }

  const totalSteps = 4

  return (
    <div className='mx-auto w-full max-w-4xl rounded-lg border border-gray-200 bg-background p-8'>
      {/* Progress indicator */}
      <div className='mb-8'>
        <div className='mb-4 flex items-center justify-between'>
          <div className='text-sm font-medium text-primary'>
            Step {step} of {totalSteps}
          </div>
          <button
            type='button'
            className='text-sm text-muted-foreground hover:text-foreground'
            onClick={() => onCancel?.()}
          >
            {mode === 'edit' ? 'Edit Opportunity' : 'Job Details'}
          </button>
        </div>
        <div className='h-1 w-full overflow-hidden rounded-full bg-gray-200'>
          <div
            className='h-full bg-primary transition-all duration-300'
            style={{ width: `${(step / totalSteps) * 100}%` }}
          />
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div
          role='alert'
          className='mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm whitespace-pre-line text-red-600'
        >
          {error}
        </div>
      )}

      {/* ─── Step 1: Basic Info ─── */}
      {step === 1 && (
        <div className='space-y-6'>
          <div>
            <p className='mb-1 text-2xl font-bold'>Basic Information</p>
            <p className='text-sm text-muted-foreground'>
              Tell us about the company and the role.
            </p>
          </div>

          <div>
            <label className='mb-2 block text-sm font-medium'>
              Company Name <span className='text-red-500'>*</span>
            </label>
            <input
              type='text'
              placeholder='e.g. Bank of Kigali'
              value={jobCompanyName}
              onChange={(e) => setJobCompanyName(e.target.value)}
              className='w-full rounded-lg border border-gray-300 bg-background px-4 py-3 focus:ring-2 focus:ring-primary focus:outline-none'
            />
          </div>

          <div>
            <label className='mb-2 block text-sm font-medium'>
              Job Title <span className='text-red-500'>*</span>
            </label>
            <input
              type='text'
              placeholder='e.g. Senior React Developer'
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              className='w-full rounded-lg border border-gray-300 bg-background px-4 py-3 focus:ring-2 focus:ring-primary focus:outline-none'
            />
          </div>

          <div>
            <label className='mb-2 block text-sm font-medium'>
              Job Subtitle{' '}
              <span className='text-muted-foreground'>(optional)</span>
            </label>
            <input
              type='text'
              placeholder='e.g. Full-time position with competitive benefits'
              value={jobSubtitle}
              onChange={(e) => setJobSubtitle(e.target.value)}
              className='w-full rounded-lg border border-gray-300 bg-background px-4 py-3 focus:ring-2 focus:ring-primary focus:outline-none'
            />
          </div>

          <div>
            <label className='mb-3 block text-sm font-medium'>
              Employment Type
            </label>
            <div className='grid grid-cols-2 gap-3 md:grid-cols-4'>
              {(
                [
                  { type: 'full-time', icon: Clock, label: 'Full-time' },
                  { type: 'part-time', icon: Clock, label: 'Part-time' },
                  {
                    type: 'contract',
                    icon: FileText,
                    label: 'Contract',
                  },
                  {
                    type: 'internship',
                    icon: GraduationCap,
                    label: 'Internship',
                  },
                ] as const
              ).map(({ type, icon: Icon, label }) => (
                <button
                  key={type}
                  type='button'
                  onClick={() => setEmploymentType(type)}
                  className={`flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-all ${
                    employmentType === type
                      ? 'border-primary bg-primary/5'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <Icon
                    className={`h-6 w-6 ${employmentType === type ? 'text-primary' : 'text-muted-foreground'}`}
                  />
                  <span className='text-xs font-medium'>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className='mb-3 block text-sm font-medium'>
              Work Arrangement
            </label>
            <div className='flex gap-3'>
              {(['onsite', 'hybrid', 'remote'] as WorkArrangement[]).map(
                (type) => (
                  <button
                    key={type}
                    type='button'
                    onClick={() => setWorkArrangement(type)}
                    className={`flex-1 rounded-lg border px-4 py-2 font-medium capitalize transition-all ${
                      workArrangement === type
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-gray-300 bg-background hover:border-gray-400'
                    }`}
                  >
                    {type}
                  </button>
                )
              )}
            </div>
          </div>

          <div>
            <label className='mb-2 block text-sm font-medium'>
              Office Location <span className='text-red-500'>*</span>
            </label>
            <input
              type='text'
              placeholder='e.g. Kigali, Rwanda'
              value={officeLocation}
              onChange={(e) => setOfficeLocation(e.target.value)}
              className='w-full rounded-lg border border-gray-300 bg-background px-4 py-3 focus:ring-2 focus:ring-primary focus:outline-none'
            />
            <p className='mt-2 text-xs text-muted-foreground'>
              Format: City, Country
            </p>
          </div>

          <div className='flex items-center justify-end pt-4'>
            <button
              type='button'
              onClick={handleNext}
              className='flex items-center gap-2 rounded-full bg-primary px-8 py-3 font-medium text-primary-foreground transition-colors hover:bg-primary/90'
            >
              Continue to Description
              <svg
                className='h-5 w-5'
                fill='none'
                stroke='currentColor'
                viewBox='0 0 24 24'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={2}
                  d='M9 5l7 7-7 7'
                />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* ─── Step 2: Job Description ─── */}
      {step === 2 && (
        <div className='space-y-6'>
          <div>
            <p className='mb-1 text-2xl font-bold'>Job Description</p>
            <p className='text-sm text-muted-foreground'>
              Describe the role, responsibilities and key details.
            </p>
          </div>

          <div className='h-[340px]'>
            <RichTextEditor
              value={jobDescription}
              onEditorChange={(content) => {
                setJobDescription(content)
                if (error) setError('')
              }}
            />
          </div>

          <div className='flex items-center justify-between pt-4'>
            <button
              type='button'
              onClick={handleBack}
              className='flex items-center gap-2 font-medium text-muted-foreground hover:text-foreground'
            >
              <svg
                className='h-5 w-5'
                fill='none'
                stroke='currentColor'
                viewBox='0 0 24 24'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={2}
                  d='M15 19l-7-7 7-7'
                />
              </svg>
              Back
            </button>
            <button
              type='button'
              onClick={handleNext}
              className='flex items-center gap-2 rounded-full bg-primary px-8 py-3 font-medium text-primary-foreground transition-colors hover:bg-primary/90'
            >
              Continue to Qualifications
              <svg
                className='h-5 w-5'
                fill='none'
                stroke='currentColor'
                viewBox='0 0 24 24'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={2}
                  d='M9 5l7 7-7 7'
                />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* ─── Step 3: Qualifications ─── */}
      {step === 3 && (
        <div className='space-y-6'>
          <div>
            <p className='mb-1 text-2xl font-bold'>Qualifications</p>
            <p className='text-sm text-muted-foreground'>
              Specify the required skills, education and experience.
            </p>
          </div>

          {/* Categories */}
          <div>
            <label className='mb-1 block text-sm font-medium'>
              Categories <span className='text-red-500'>*</span>
            </label>
            <p className='mb-3 text-xs text-muted-foreground'>
              Select the creative categories that apply to this opportunity.
            </p>

            <input
              type='text'
              value={categorySearchTerm}
              onChange={(e) => setCategorySearchTerm(e.target.value)}
              placeholder='Search categories...'
              className='mb-3 w-full rounded-lg border border-gray-300 bg-background px-4 py-2 text-sm focus:ring-2 focus:ring-primary focus:outline-none'
            />

            {selectedCategoryObjects.length > 0 && (
              <div className='mb-3 flex flex-wrap gap-2 rounded-lg bg-muted/30 p-3'>
                {selectedCategoryObjects.map((cat) => (
                  <span
                    key={cat.id}
                    className='flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-sm text-emerald-700'
                  >
                    {cat.category_name}
                    <button
                      type='button'
                      onClick={() => toggleCategory(cat.id)}
                      className='cursor-pointer hover:text-emerald-900'
                    >
                      <X className='h-3 w-3' />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className='max-h-48 overflow-y-auto rounded-lg border border-gray-300'>
              {categoriesQuery.isLoading ? (
                <div className='p-4 text-center text-sm text-muted-foreground'>
                  Loading categories...
                </div>
              ) : filteredCategories.length === 0 ? (
                <div className='p-4 text-center text-sm text-muted-foreground'>
                  No categories found.
                </div>
              ) : (
                filteredCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type='button'
                    onClick={() => toggleCategory(cat.id)}
                    className={`flex w-full items-center justify-between border-b border-gray-200 px-4 py-2 text-left last:border-b-0 hover:bg-muted/50 ${
                      selectedCategoryIds.includes(cat.id)
                        ? 'bg-emerald-50'
                        : ''
                    }`}
                  >
                    <span className='text-sm'>{cat.category_name}</span>
                    {selectedCategoryIds.includes(cat.id) && (
                      <span className='text-emerald-600'>✓</span>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Skills */}
          <div>
            <label className='mb-1 block text-sm font-medium'>
              Technical Skills <span className='text-red-500'>*</span>
            </label>
            <p className='mb-3 text-xs text-muted-foreground'>
              Select the skills required for this role.
            </p>

            {skillsQuery.isLoading ? (
              <div className='py-4 text-sm text-muted-foreground'>
                Loading skills...
              </div>
            ) : (
              <>
                <input
                  type='text'
                  value={skillSearchTerm}
                  onChange={(e) => setSkillSearchTerm(e.target.value)}
                  placeholder='Search skills...'
                  className='mb-3 w-full rounded-lg border border-gray-300 bg-background px-4 py-2 text-sm focus:ring-2 focus:ring-primary focus:outline-none'
                />

                {selectedSkillObjects.length > 0 && (
                  <div className='mb-3 flex flex-wrap gap-2 rounded-lg bg-muted/30 p-3'>
                    {selectedSkillObjects.map((skill) => (
                      <span
                        key={skill.id}
                        className='flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1 text-sm text-blue-700'
                      >
                        {skill.skill_name}
                        <button
                          type='button'
                          onClick={() => toggleSkill(skill.id)}
                          className='cursor-pointer hover:text-blue-900'
                        >
                          <X className='h-3 w-3' />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className='max-h-48 overflow-y-auto rounded-lg border border-gray-300'>
                  {filteredSkills.length === 0 ? (
                    <div className='p-4 text-center text-sm text-muted-foreground'>
                      No skills found.
                    </div>
                  ) : (
                    filteredSkills.map((skill) => (
                      <button
                        key={skill.id}
                        type='button'
                        onClick={() => toggleSkill(skill.id)}
                        className={`flex w-full items-center justify-between border-b border-gray-200 px-4 py-2 text-left last:border-b-0 hover:bg-muted/50 ${
                          selectedSkillIds.includes(skill.id)
                            ? 'bg-blue-50'
                            : ''
                        }`}
                      >
                        <span className='text-sm'>{skill.skill_name}</span>
                        {selectedSkillIds.includes(skill.id) && (
                          <span className='text-blue-600'>✓</span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </>
            )}
          </div>

          {/* Education & Experience */}
          <div className='grid grid-cols-2 gap-4'>
            <div>
              <label className='mb-2 block text-sm font-medium'>
                Minimum Education
              </label>
              <select
                value={minEducation}
                onChange={(e) => setMinEducation(e.target.value)}
                className='w-full rounded-lg border border-gray-300 bg-background px-4 py-3 focus:ring-2 focus:ring-primary focus:outline-none'
              >
                <option>High School</option>
                <option>{"Bachelor's Degree"}</option>
                <option>{"Master's Degree"}</option>
                <option>PhD</option>
                <option value={NOT_APPLICABLE_VALUE}>Not Applicable</option>
              </select>
            </div>
            <div>
              <label className='mb-2 block text-sm font-medium'>
                Years of Experience
              </label>
              <select
                value={yearsExperience}
                onChange={(e) => setYearsExperience(e.target.value)}
                className='w-full rounded-lg border border-gray-300 bg-background px-4 py-3 focus:ring-2 focus:ring-primary focus:outline-none'
              >
                <option value='0'>Entry Level (0–2 years)</option>
                <option value='3'>Mid-Senior (3–5 years)</option>
                <option value='5'>Senior (5+ years)</option>
                <option value={NOT_APPLICABLE_VALUE}>Not Applicable</option>
              </select>
            </div>
          </div>

          {/* Responsibilities */}
          <div>
            <label className='mb-2 block text-sm font-medium'>
              Responsibilities <span className='text-red-500'>*</span>
            </label>
            <div className='h-[260px]'>
              <RichTextEditor
                value={responsibilities}
                onEditorChange={(content) => {
                  setResponsibilities(content)
                  if (error) setError('')
                }}
              />
            </div>
          </div>

          {/* Qualifications */}
          <div>
            <label className='mb-2 block text-sm font-medium'>
              Qualifications <span className='text-red-500'>*</span>
            </label>
            <div className='h-[260px]'>
              <RichTextEditor
                value={qualifications}
                onEditorChange={(content) => {
                  setQualifications(content)
                  if (error) setError('')
                }}
              />
            </div>
          </div>

          {/* Bonus Skills */}
          <div>
            <label className='mb-2 block text-sm font-medium'>
              Bonus Skills{' '}
              <span className='text-muted-foreground'>(optional)</span>
            </label>
            <textarea
              value={bonusSkills}
              onChange={(e) => setBonusSkills(e.target.value)}
              placeholder='e.g. Experience with AWS, Docker'
              rows={3}
              className='w-full resize-none rounded-lg border border-gray-300 bg-background px-4 py-3 text-sm focus:ring-2 focus:ring-primary focus:outline-none'
            />
          </div>

          <div className='flex items-center justify-between pt-4'>
            <button
              type='button'
              onClick={handleBack}
              className='flex items-center gap-2 font-medium text-muted-foreground hover:text-foreground'
            >
              <svg
                className='h-5 w-5'
                fill='none'
                stroke='currentColor'
                viewBox='0 0 24 24'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={2}
                  d='M15 19l-7-7 7-7'
                />
              </svg>
              Back
            </button>
            <button
              type='button'
              onClick={handleNext}
              className='flex items-center gap-2 rounded-full bg-primary px-8 py-3 font-medium text-primary-foreground transition-colors hover:bg-primary/90'
            >
              Continue to Budget
              <svg
                className='h-5 w-5'
                fill='none'
                stroke='currentColor'
                viewBox='0 0 24 24'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={2}
                  d='M9 5l7 7-7 7'
                />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* ─── Step 4: Budget & Application ─── */}
      {step === 4 && (
        <div className='space-y-6'>
          <div>
            <p className='mb-1 text-2xl font-bold'>Budget & Application</p>
            <p className='text-sm text-muted-foreground'>
              Set budget expectations and application details.
            </p>
          </div>

          {/* Who are you hiring */}
          <div>
            <label className='mb-4 block text-sm font-semibold'>
              Who are you hiring?
            </label>
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
              <button
                type='button'
                onClick={() => setHiringType('creative-hub')}
                className={`rounded-lg border-2 p-6 text-left transition-all ${
                  hiringType === 'creative-hub'
                    ? 'border-primary bg-primary/5'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className='flex items-start gap-4'>
                  <div
                    className={`rounded-lg p-3 ${hiringType === 'creative-hub' ? 'bg-blue-100' : 'bg-gray-100'}`}
                  >
                    <svg
                      className='h-6 w-6 text-blue-600'
                      fill='currentColor'
                      viewBox='0 0 24 24'
                    >
                      <path d='M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z' />
                    </svg>
                  </div>
                  <div className='flex-1'>
                    <div className='mb-1 font-semibold'>
                      Creative Hub / Firm
                    </div>
                    <div className='text-sm text-muted-foreground'>
                      Hiring a company or creative agency
                    </div>
                  </div>
                  <input
                    type='radio'
                    readOnly
                    checked={hiringType === 'creative-hub'}
                    className='mt-1'
                  />
                </div>
              </button>

              <button
                type='button'
                onClick={() => setHiringType('individual')}
                className={`rounded-lg border-2 p-6 text-left transition-all ${
                  hiringType === 'individual'
                    ? 'border-primary bg-primary/5'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className='flex items-start gap-4'>
                  <div
                    className={`rounded-lg p-3 ${hiringType === 'individual' ? 'bg-blue-100' : 'bg-gray-100'}`}
                  >
                    <svg
                      className='h-6 w-6 text-blue-600'
                      fill='currentColor'
                      viewBox='0 0 24 24'
                    >
                      <path d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z' />
                    </svg>
                  </div>
                  <div className='flex-1'>
                    <div className='mb-1 font-semibold'>Individual</div>
                    <div className='text-sm text-muted-foreground'>
                      Hiring a freelancer or individual
                    </div>
                  </div>
                  <input
                    type='radio'
                    readOnly
                    checked={hiringType === 'individual'}
                    className='mt-1'
                  />
                </div>
              </button>
            </div>
          </div>

          {/* Budget section */}
          <div className='rounded-lg'>
            <label className='mb-4 flex items-center gap-3 text-sm font-semibold'>
              <svg
                className='h-6 w-6 text-emerald-600'
                fill='currentColor'
                viewBox='0 0 24 24'
              >
                <path d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1.41 16.09V20h-2.67v-1.93c-1.71-.36-3.16-1.46-3.27-3.4h1.96c.1 1.05.82 1.87 2.65 1.87 1.96 0 2.4-.98 2.4-1.59 0-.83-.44-1.61-2.67-2.14-2.48-.6-4.18-1.62-4.18-3.67 0-1.72 1.39-2.84 3.11-3.21V4h2.67v1.95c1.86.45 2.79 1.86 2.85 3.39H14.3c-.05-1.11-.64-1.87-2.22-1.87-1.5 0-2.4.68-2.4 1.64 0 .84.65 1.39 2.67 1.91s4.18 1.39 4.18 3.91c-.01 1.83-1.38 2.83-3.12 3.16z' />
              </svg>
              Estimated Budget
            </label>

            <div className='space-y-4'>
              <div>
                <label className='mb-2 block text-sm text-muted-foreground'>
                  Has Budget?
                </label>
                <select
                  value={hasBudget ? 'yes' : 'no'}
                  onChange={(e) => {
                    const next = e.target.value === 'yes'
                    setHasBudget(next)
                    if (!next) {
                      setBudgetMin('')
                      setBudgetMax('')
                      setIsBudgetNegotiable(false)
                      setIsBudgetTaxInclusive(false)
                      setBudgetFrequency('MONTHLY')
                      setCustomBudgetFrequency('')
                    }
                  }}
                  className='w-full rounded-lg border border-gray-300 bg-background px-4 py-3 focus:ring-2 focus:ring-primary focus:outline-none'
                >
                  <option value='yes'>Yes</option>
                  <option value='no'>No</option>
                </select>
              </div>

              {hasBudget && (
                <div>
                  <label className='mb-2 block text-sm text-muted-foreground'>
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className='w-full rounded-lg border border-gray-300 bg-background px-4 py-3 focus:ring-2 focus:ring-primary focus:outline-none'
                  >
                    <option value='RWF'>RWF — Rwandan Franc</option>
                    <option value='USD'>$ USD — US Dollar</option>
                    <option value='EUR'>€ EUR — Euro</option>
                  </select>
                </div>
              )}

              {hasBudget && (
                <div className='grid grid-cols-2 gap-4'>
                  <div>
                    <label className='mb-2 block text-sm text-muted-foreground'>
                      Minimum Budget
                    </label>
                    <input
                      type='number'
                      value={budgetMin}
                      onChange={(e) => setBudgetMin(e.target.value)}
                      placeholder='e.g. 500000'
                      className='w-full rounded-lg border border-gray-300 bg-background px-4 py-3 focus:ring-2 focus:ring-primary focus:outline-none'
                    />
                  </div>
                  <div>
                    <label className='mb-2 block text-sm text-muted-foreground'>
                      Maximum Budget
                    </label>
                    <input
                      type='number'
                      value={budgetMax}
                      onChange={(e) => setBudgetMax(e.target.value)}
                      placeholder='e.g. 1000000'
                      className='w-full rounded-lg border border-gray-300 bg-background px-4 py-3 focus:ring-2 focus:ring-primary focus:outline-none'
                    />
                  </div>
                </div>
              )}

              {hasBudget && (
                <div>
                  <label className='mb-2 block text-sm text-muted-foreground'>
                    Budget Frequency
                  </label>
                  <select
                    value={budgetFrequency}
                    onChange={(e) =>
                      setBudgetFrequency(e.target.value as BudgetFrequency)
                    }
                    className='w-full rounded-lg border border-gray-300 bg-background px-4 py-3 focus:ring-2 focus:ring-primary focus:outline-none'
                  >
                    <option value='DAILY'>Daily</option>
                    <option value='WEEKLY'>Weekly</option>
                    <option value='MONTHLY'>Monthly</option>
                    <option value='CUSTOM'>Custom</option>
                  </select>
                </div>
              )}

              {hasBudget && budgetFrequency === 'CUSTOM' && (
                <div>
                  <label className='mb-2 block text-sm text-muted-foreground'>
                    Custom Frequency Label
                  </label>
                  <input
                    type='text'
                    maxLength={100}
                    value={customBudgetFrequency}
                    onChange={(e) => setCustomBudgetFrequency(e.target.value)}
                    placeholder='e.g. Per project, USD 50/hour'
                    className='w-full rounded-lg border border-gray-300 bg-background px-4 py-3 focus:ring-2 focus:ring-primary focus:outline-none'
                  />
                </div>
              )}
            </div>

            {hasBudget && (
              <p className='mt-3 text-xs text-muted-foreground'>
                Budget info helps applicants understand compensation
                expectations.
              </p>
            )}
          </div>

          {/* Application Details */}
          <div className='space-y-4 rounded-lg pt-2'>
            <div>
              <label className='mb-2 block text-sm font-semibold'>
                Application Deadline <span className='text-red-500'>*</span>
              </label>
              <input
                type='date'
                value={applicationDeadline}
                onChange={(e) => {
                  setApplicationDeadline(e.target.value)
                  if (error) setError('')
                }}
                required
                className='w-full rounded-lg border border-gray-300 bg-background px-4 py-3 focus:ring-2 focus:ring-primary focus:outline-none'
              />
            </div>

            <div>
              <label className='mb-2 block text-sm font-semibold'>
                External Application Link{' '}
                <span className='text-muted-foreground'>(optional)</span>
              </label>
              <input
                type='url'
                value={applicationExternalLink}
                onChange={(e) => setApplicationExternalLink(e.target.value)}
                placeholder='https://company.com/apply/...'
                className='w-full rounded-lg border border-gray-300 bg-background px-4 py-3 focus:ring-2 focus:ring-primary focus:outline-none'
              />
            </div>

            {hasBudget && (
              <label className='flex items-center gap-3'>
                <input
                  type='checkbox'
                  checked={isBudgetNegotiable}
                  onChange={(e) => setIsBudgetNegotiable(e.target.checked)}
                  className='h-4 w-4'
                />
                <span className='text-sm'>Budget is negotiable</span>
              </label>
            )}

            {hasBudget && (
              <label className='flex items-center gap-3'>
                <input
                  type='checkbox'
                  checked={isBudgetTaxInclusive}
                  onChange={(e) => setIsBudgetTaxInclusive(e.target.checked)}
                  className='h-4 w-4'
                />
                <span className='text-sm'>Budget is tax inclusive</span>
              </label>
            )}
          </div>

          <div className='flex items-center justify-between pt-4'>
            <button
              type='button'
              onClick={handleBack}
              className='flex items-center gap-2 font-medium text-muted-foreground hover:text-foreground'
            >
              <svg
                className='h-5 w-5'
                fill='none'
                stroke='currentColor'
                viewBox='0 0 24 24'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={2}
                  d='M15 19l-7-7 7-7'
                />
              </svg>
              Back
            </button>
            <button
              type='button'
              onClick={handleSubmit}
              disabled={mutation.isPending}
              className='flex items-center gap-2 rounded-full bg-primary px-8 py-3 font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50'
            >
              {mutation.isPending
                ? mode === 'edit'
                  ? 'Saving...'
                  : 'Submitting...'
                : mode === 'edit'
                  ? 'Save Changes'
                  : 'Post Opportunity'}
              <svg
                className='h-5 w-5'
                fill='none'
                stroke='currentColor'
                viewBox='0 0 24 24'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth={2}
                  d='M9 5l7 7-7 7'
                />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
