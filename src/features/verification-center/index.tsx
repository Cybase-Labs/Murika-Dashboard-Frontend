import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { createLegalDocumentType, deleteLegalDocument, deleteLegalDocumentType, getUnverifiedLegalDocuments, updateLegalDocumentType, verifyLegalDocument } from '@/api/legal-documents'
import { getPaginatedVerificationRequests, getPendingVerificationRequests, reviewVerificationRequest, deleteVerificationRequestsByProfile } from '@/api/verification'

type VerificationReviewStatus = 'APPROVED' | 'REJECTED'

export function VerificationCenterPage() {
  const queryClient = useQueryClient()
  const [allPage, setAllPage] = useState(1)
  const [allLimit, setAllLimit] = useState(10)
  const [allStatus, setAllStatus] = useState('')
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({})

  const [createTypeForm, setCreateTypeForm] = useState({
    document_type_name: '',
    document_category: 'IDENTITY',
    description: '',
    is_active: true,
  })
  const [updateTypeForm, setUpdateTypeForm] = useState({
    typeId: '',
    document_type_name: '',
    document_category: '',
    description: '',
    is_active: true,
  })
  const [deleteTypeId, setDeleteTypeId] = useState('')
  const [deleteProfileId, setDeleteProfileId] = useState('')

  const pendingRequestsQuery = useQuery({
    queryKey: ['verification', 'pending-requests'],
    queryFn: getPendingVerificationRequests,
  })

  const allRequestsQuery = useQuery({
    queryKey: ['verification', 'requests', allPage, allLimit, allStatus],
    queryFn: () => getPaginatedVerificationRequests({
      page: allPage,
      limit: allLimit,
      status: allStatus || undefined,
    }),
  })

  const unverifiedDocumentsQuery = useQuery({
    queryKey: ['legal-documents', 'unverified'],
    queryFn: getUnverifiedLegalDocuments,
  })

  const reviewRequestMutation = useMutation({
    mutationFn: ({ requestId, status, admin_notes }: { requestId: string; status: VerificationReviewStatus; admin_notes?: string }) =>
      reviewVerificationRequest(requestId, { status, admin_notes }),
    onSuccess: () => {
      toast.success('Verification request reviewed.')
      queryClient.invalidateQueries({ queryKey: ['verification'] })
    },
  })

  const deleteRequestsByProfileMutation = useMutation({
    mutationFn: (profileId: string) => deleteVerificationRequestsByProfile(profileId),
    onSuccess: () => {
      toast.success('Verification requests deleted for profile.')
      setDeleteProfileId('')
      queryClient.invalidateQueries({ queryKey: ['verification'] })
    },
  })

  const verifyDocumentMutation = useMutation({
    mutationFn: (documentId: string) => verifyLegalDocument(documentId),
    onSuccess: () => {
      toast.success('Document verified.')
      queryClient.invalidateQueries({ queryKey: ['legal-documents'] })
    },
  })

  const deleteDocumentMutation = useMutation({
    mutationFn: (documentId: string) => deleteLegalDocument(documentId),
    onSuccess: () => {
      toast.success('Legal document deleted.')
      queryClient.invalidateQueries({ queryKey: ['legal-documents'] })
    },
  })

  const createTypeMutation = useMutation({
    mutationFn: createLegalDocumentType,
    onSuccess: () => {
      toast.success('Legal document type created.')
      setCreateTypeForm({
        document_type_name: '',
        document_category: 'IDENTITY',
        description: '',
        is_active: true,
      })
    },
  })

  const updateTypeMutation = useMutation({
    mutationFn: ({
      typeId,
      payload,
    }: {
      typeId: string
      payload: {
        document_type_name?: string
        document_category?: string
        description?: string
        is_active?: boolean
      }
    }) => updateLegalDocumentType(typeId, payload),
    onSuccess: () => {
      toast.success('Legal document type updated.')
      setUpdateTypeForm({
        typeId: '',
        document_type_name: '',
        document_category: '',
        description: '',
        is_active: true,
      })
    },
  })

  const deleteTypeMutation = useMutation({
    mutationFn: (typeId: string) => deleteLegalDocumentType(typeId),
    onSuccess: () => {
      toast.success('Legal document type deleted.')
      setDeleteTypeId('')
    },
  })

  const pendingRequests = pendingRequestsQuery.data?.data ?? []
  const allRequests = allRequestsQuery.data?.data ?? []
  const unverifiedDocuments = unverifiedDocumentsQuery.data?.data ?? []

  const handleReviewRequest = (requestId: string, status: VerificationReviewStatus) => {
    reviewRequestMutation.mutate({
      requestId,
      status,
      admin_notes: reviewNotes[requestId]?.trim() || undefined,
    })
  }

  const handleCreateType = () => {
    if (!createTypeForm.document_type_name.trim() || !createTypeForm.document_category.trim()) {
      toast.error('Document type name and category are required.')
      return
    }

    createTypeMutation.mutate({
      document_type_name: createTypeForm.document_type_name.trim(),
      document_category: createTypeForm.document_category.trim(),
      description: createTypeForm.description.trim() || undefined,
      is_active: createTypeForm.is_active,
    })
  }

  const handleUpdateType = () => {
    if (!updateTypeForm.typeId.trim()) {
      toast.error('Type ID is required.')
      return
    }

    updateTypeMutation.mutate({
      typeId: updateTypeForm.typeId.trim(),
      payload: {
        document_type_name: updateTypeForm.document_type_name.trim() || undefined,
        document_category: updateTypeForm.document_category.trim() || undefined,
        description: updateTypeForm.description.trim() || undefined,
        is_active: updateTypeForm.is_active,
      },
    })
  }

  const handleDeleteType = () => {
    if (!deleteTypeId.trim()) {
      toast.error('Type ID is required.')
      return
    }
    deleteTypeMutation.mutate(deleteTypeId.trim())
  }

  const handleDeleteProfileRequests = () => {
    if (!deleteProfileId.trim()) {
      toast.error('Profile ID is required.')
      return
    }
    deleteRequestsByProfileMutation.mutate(deleteProfileId.trim())
  }

  return (
    <>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>
      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <div>
          <h1 className='text-lg font-semibold tracking-tight'>Verification Center</h1>
          <p className='text-foreground mt-1 text-sm'>
            Review verification requests and manage legal document moderation.
          </p>
        </div>

        <Tabs defaultValue='pending' className='space-y-4'>
          <TabsList>
            <TabsTrigger value='pending'>Pending Requests</TabsTrigger>
            <TabsTrigger value='requests'>All Requests</TabsTrigger>
            <TabsTrigger value='documents'>Unverified Documents</TabsTrigger>
            <TabsTrigger value='types'>Document Types</TabsTrigger>
          </TabsList>

          <TabsContent value='pending' className='space-y-4'>
            <Card>
              <CardHeader>
                <CardTitle>Pending Verification Requests</CardTitle>
                <CardDescription>Approve or reject outstanding requests.</CardDescription>
              </CardHeader>
              <CardContent>
                {pendingRequestsQuery.isLoading ? (
                  <p className='text-sm text-muted-foreground'>Loading pending requests...</p>
                ) : pendingRequests.length === 0 ? (
                  <p className='text-sm text-muted-foreground'>No pending requests found.</p>
                ) : (
                  <div className='space-y-4'>
                    {pendingRequests.map((request) => (
                      <div key={request.id} className='rounded-lg border p-4'>
                        <div className='flex items-center justify-between gap-2'>
                          <div>
                            <p className='font-medium'>Request ID: {request.id}</p>
                            <p className='text-xs text-muted-foreground'>
                              Profile: {request.profile_id ?? 'N/A'} | Created: {request.created_at ?? 'N/A'}
                            </p>
                          </div>
                          <Badge variant='outline'>{request.status ?? 'PENDING'}</Badge>
                        </div>
                        <p className='mt-2 text-sm text-muted-foreground'>
                          Notes: {request.request_notes ?? 'No request notes'}
                        </p>
                        <Textarea
                          className='mt-3'
                          placeholder='Optional admin notes'
                          value={reviewNotes[request.id] ?? ''}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({
                              ...prev,
                              [request.id]: e.target.value,
                            }))
                          }
                        />
                        <div className='mt-3 flex items-center gap-2'>
                          <Button
                            disabled={reviewRequestMutation.isPending}
                            onClick={() => handleReviewRequest(request.id, 'APPROVED')}
                          >
                            Approve
                          </Button>
                          <Button
                            variant='destructive'
                            disabled={reviewRequestMutation.isPending}
                            onClick={() => handleReviewRequest(request.id, 'REJECTED')}
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value='requests' className='space-y-4'>
            <Card>
              <CardHeader>
                <CardTitle>All Verification Requests</CardTitle>
                <CardDescription>Paginated review history and filtering.</CardDescription>
              </CardHeader>
              <CardContent className='space-y-4'>
                <div className='grid gap-3 md:grid-cols-3'>
                  <div>
                    <Label htmlFor='status-filter'>Status filter</Label>
                    <Input
                      id='status-filter'
                      placeholder='e.g. PENDING, APPROVED, REJECTED'
                      value={allStatus}
                      onChange={(e) => {
                        setAllStatus(e.target.value)
                        setAllPage(1)
                      }}
                    />
                  </div>
                  <div>
                    <Label htmlFor='limit-filter'>Page size</Label>
                    <Input
                      id='limit-filter'
                      type='number'
                      min={1}
                      value={allLimit}
                      onChange={(e) => {
                        const nextLimit = Number(e.target.value) || 10
                        setAllLimit(nextLimit)
                        setAllPage(1)
                      }}
                    />
                  </div>
                </div>

                <div className='rounded-md border'>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Request ID</TableHead>
                        <TableHead>Profile ID</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created At</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allRequestsQuery.isLoading ? (
                        <TableRow>
                          <TableCell colSpan={4} className='text-center'>
                            Loading...
                          </TableCell>
                        </TableRow>
                      ) : allRequests.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className='text-center'>
                            No verification requests found.
                          </TableCell>
                        </TableRow>
                      ) : (
                        allRequests.map((request) => (
                          <TableRow key={request.id}>
                            <TableCell>{request.id}</TableCell>
                            <TableCell>{request.profile_id ?? 'N/A'}</TableCell>
                            <TableCell>
                              <Badge variant='outline'>{request.status ?? 'UNKNOWN'}</Badge>
                            </TableCell>
                            <TableCell>{request.created_at ?? 'N/A'}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>

                <div className='flex items-center justify-between'>
                  <p className='text-sm text-muted-foreground'>
                    Page {allRequestsQuery.data?.page ?? allPage} of {allRequestsQuery.data?.totalPages ?? 1}
                  </p>
                  <div className='flex gap-2'>
                    <Button
                      variant='outline'
                      disabled={!allRequestsQuery.data?.hasPrevPage || allRequestsQuery.isFetching}
                      onClick={() => setAllPage((prev) => Math.max(prev - 1, 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      variant='outline'
                      disabled={!allRequestsQuery.data?.hasNextPage || allRequestsQuery.isFetching}
                      onClick={() => setAllPage((prev) => prev + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>

                <div className='rounded-lg border p-4'>
                  <h3 className='font-medium'>Delete requests by profile</h3>
                  <p className='text-sm text-muted-foreground'>
                    Use with caution. This deletes all verification requests for one profile.
                  </p>
                  <div className='mt-3 flex flex-col gap-2 md:flex-row'>
                    <Input
                      placeholder='Profile ID'
                      value={deleteProfileId}
                      onChange={(e) => setDeleteProfileId(e.target.value)}
                    />
                    <Button
                      variant='destructive'
                      disabled={deleteRequestsByProfileMutation.isPending}
                      onClick={handleDeleteProfileRequests}
                    >
                      Delete Profile Requests
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value='documents' className='space-y-4'>
            <Card>
              <CardHeader>
                <CardTitle>Unverified Legal Documents</CardTitle>
                <CardDescription>Verify or delete submitted legal documents.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className='rounded-md border'>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Document ID</TableHead>
                        <TableHead>Profile ID</TableHead>
                        <TableHead>Type ID</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {unverifiedDocumentsQuery.isLoading ? (
                        <TableRow>
                          <TableCell colSpan={4} className='text-center'>
                            Loading...
                          </TableCell>
                        </TableRow>
                      ) : unverifiedDocuments.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className='text-center'>
                            No unverified legal documents.
                          </TableCell>
                        </TableRow>
                      ) : (
                        unverifiedDocuments.map((document) => (
                          <TableRow key={document.id}>
                            <TableCell>{document.id}</TableCell>
                            <TableCell>{document.profile_id ?? 'N/A'}</TableCell>
                            <TableCell>{document.type_id ?? 'N/A'}</TableCell>
                            <TableCell>
                              <div className='flex gap-2'>
                                <Button
                                  size='sm'
                                  disabled={verifyDocumentMutation.isPending}
                                  onClick={() => verifyDocumentMutation.mutate(document.id)}
                                >
                                  Verify
                                </Button>
                                <Button
                                  size='sm'
                                  variant='destructive'
                                  disabled={deleteDocumentMutation.isPending}
                                  onClick={() => deleteDocumentMutation.mutate(document.id)}
                                >
                                  Delete
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value='types' className='space-y-4'>
            <div className='grid gap-4 lg:grid-cols-3'>
              <Card>
                <CardHeader>
                  <CardTitle>Create Document Type</CardTitle>
                  <CardDescription>Create legal document type for onboarding.</CardDescription>
                </CardHeader>
                <CardContent className='space-y-3'>
                  <Input
                    placeholder='Document type name'
                    value={createTypeForm.document_type_name}
                    onChange={(e) => setCreateTypeForm((prev) => ({ ...prev, document_type_name: e.target.value }))}
                  />
                  <Input
                    placeholder='Document category (e.g. IDENTITY)'
                    value={createTypeForm.document_category}
                    onChange={(e) => setCreateTypeForm((prev) => ({ ...prev, document_category: e.target.value }))}
                  />
                  <Textarea
                    placeholder='Description'
                    value={createTypeForm.description}
                    onChange={(e) => setCreateTypeForm((prev) => ({ ...prev, description: e.target.value }))}
                  />
                  <label className='flex items-center gap-2 text-sm'>
                    <input
                      type='checkbox'
                      checked={createTypeForm.is_active}
                      onChange={(e) => setCreateTypeForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                    />
                    Active
                  </label>
                  <Button disabled={createTypeMutation.isPending} onClick={handleCreateType}>
                    Create Type
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Update Document Type</CardTitle>
                  <CardDescription>Update an existing type by ID.</CardDescription>
                </CardHeader>
                <CardContent className='space-y-3'>
                  <Input
                    placeholder='Type ID'
                    value={updateTypeForm.typeId}
                    onChange={(e) => setUpdateTypeForm((prev) => ({ ...prev, typeId: e.target.value }))}
                  />
                  <Input
                    placeholder='Document type name'
                    value={updateTypeForm.document_type_name}
                    onChange={(e) => setUpdateTypeForm((prev) => ({ ...prev, document_type_name: e.target.value }))}
                  />
                  <Input
                    placeholder='Document category'
                    value={updateTypeForm.document_category}
                    onChange={(e) => setUpdateTypeForm((prev) => ({ ...prev, document_category: e.target.value }))}
                  />
                  <Textarea
                    placeholder='Description'
                    value={updateTypeForm.description}
                    onChange={(e) => setUpdateTypeForm((prev) => ({ ...prev, description: e.target.value }))}
                  />
                  <label className='flex items-center gap-2 text-sm'>
                    <input
                      type='checkbox'
                      checked={updateTypeForm.is_active}
                      onChange={(e) => setUpdateTypeForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                    />
                    Active
                  </label>
                  <Button disabled={updateTypeMutation.isPending} onClick={handleUpdateType}>
                    Update Type
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Delete Document Type</CardTitle>
                  <CardDescription>Permanently remove a legal document type.</CardDescription>
                </CardHeader>
                <CardContent className='space-y-3'>
                  <Input
                    placeholder='Type ID'
                    value={deleteTypeId}
                    onChange={(e) => setDeleteTypeId(e.target.value)}
                  />
                  <Button variant='destructive' disabled={deleteTypeMutation.isPending} onClick={handleDeleteType}>
                    Delete Type
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </Main>
    </>
  )
}
