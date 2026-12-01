import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { applicationsApi, challengesApi, ChallengeApplication } from './api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';

export function ApplicationsPage() {
  const queryClient = useQueryClient();
  const [challengeFilter, setChallengeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApplication, setSelectedApplication] = useState<ChallengeApplication | null>(null);

  const { data: applications, isLoading } = useQuery({
    queryKey: ['applications', challengeFilter, statusFilter],
    queryFn: () =>
      applicationsApi.getAll({
        challenge_id: challengeFilter === 'all' ? undefined : challengeFilter,
        status: statusFilter === 'all' ? undefined : statusFilter,
      }),
  });

  const { data: challenges } = useQuery({
    queryKey: ['challenges'],
    queryFn: () => challengesApi.getAll(),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status, reason }: { id: string; status: string; reason?: string }) =>
      applicationsApi.updateStatus(id, status, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast.success('Application status updated');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update status');
    },
  });

  const addNoteMutation = useMutation({
    mutationFn: ({ id, note, isInternal }: { id: string; note: string; isInternal: boolean }) =>
      applicationsApi.addNote(id, note, isInternal),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast.success('Note added');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to add note');
    },
  });

  const filteredApplications = applications?.filter((app) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      app.applicant_full_name.toLowerCase().includes(query) ||
      app.applicant_email.toLowerCase().includes(query) ||
      app.applicant_username?.toLowerCase().includes(query) ||
      app.reference_number.toLowerCase().includes(query)
    );
  });

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      PENDING: 'secondary',
      UNDER_REVIEW: 'outline',
      APPROVED: 'default',
      REJECTED: 'destructive',
      WITHDRAWN: 'outline',
    };
    return <Badge variant={variants[status] || 'secondary'}>{status}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Challenge Applications</h1>
        <p className="text-muted-foreground">Review and manage all challenge applications</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle>All Applications</CardTitle>
              <CardDescription>View and manage applications across all challenges</CardDescription>
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Search by name, email, username, or reference..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-[300px]"
              />
              <Select value={challengeFilter} onValueChange={setChallengeFilter}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Filter by challenge" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Challenges</SelectItem>
                  {challenges?.map((challenge) => (
                    <SelectItem key={challenge.id} value={challenge.id}>
                      {challenge.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                  <SelectItem value="APPROVED">Approved</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                  <SelectItem value="WITHDRAWN">Withdrawn</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading...</div>
          ) : !filteredApplications?.length ? (
            <div className="text-center py-8 text-muted-foreground">No applications found</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Applicant</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Challenge</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Eligibility</TableHead>
                  <TableHead>Applied</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredApplications.map((application) => (
                  <TableRow key={application.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{application.applicant_full_name}</div>
                        <div className="text-sm text-muted-foreground">{application.applicant_email}</div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{application.reference_number}</TableCell>
                    <TableCell>{application.challenge?.title}</TableCell>
                    <TableCell>
                      {application.challenge_category ? 'Selected' : 'General'}
                    </TableCell>
                    <TableCell>{getStatusBadge(application.status)}</TableCell>
                    <TableCell>
                      <Badge variant={application.eligibility_snapshot.is_eligible ? 'default' : 'destructive'}>
                        {application.eligibility_snapshot.is_eligible ? 'Eligible' : 'Ineligible'}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(application.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedApplication(application)}
                      >
                        Review
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {selectedApplication && (
        <ApplicationDetailDialog
          application={selectedApplication}
          onClose={() => setSelectedApplication(null)}
          onUpdateStatus={(status, reason) =>
            updateStatusMutation.mutate({
              id: selectedApplication.id,
              status,
              reason,
            })
          }
          onAddNote={(note, isInternal) =>
            addNoteMutation.mutate({
              id: selectedApplication.id,
              note,
              isInternal,
            })
          }
          isUpdating={updateStatusMutation.isPending || addNoteMutation.isPending}
        />
      )}
    </div>
  );
}

function ApplicationDetailDialog({
  application,
  onClose,
  onUpdateStatus,
  onAddNote,
  isUpdating,
}: {
  application: ChallengeApplication;
  onClose: () => void;
  onUpdateStatus: (status: string, reason?: string) => void;
  onAddNote: (note: string, isInternal: boolean) => void;
  isUpdating: boolean;
}) {
  const [newStatus, setNewStatus] = useState(application.status);
  const [statusReason, setStatusReason] = useState('');
  const [note, setNote] = useState('');
  const [isInternal, setIsInternal] = useState(true);

  const handleStatusUpdate = () => {
    onUpdateStatus(newStatus, statusReason || undefined);
    onClose();
  };

  const handleAddNote = () => {
    if (!note.trim()) return;
    onAddNote(note, isInternal);
    setNote('');
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Application Details</DialogTitle>
          <DialogDescription>
            Reference: {application.reference_number}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Applicant Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Full Name</Label>
              <p className="font-medium">{application.applicant_full_name}</p>
            </div>
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Email</Label>
              <p className="font-medium">{application.applicant_email}</p>
            </div>
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Username</Label>
              <p className="font-medium">{application.applicant_username || 'N/A'}</p>
            </div>
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Phone</Label>
              <p className="font-medium">{application.applicant_phone || 'N/A'}</p>
            </div>
          </div>

          {/* Challenge Information */}
          <div>
            <Label className="text-sm font-medium text-muted-foreground">Challenge</Label>
            <p className="font-medium">{application.challenge?.title}</p>
          </div>

          {/* Eligibility Snapshot */}
          <div>
            <Label className="text-sm font-medium text-muted-foreground">Eligibility at Application Time</Label>
            <div className="grid grid-cols-3 gap-4 mt-2">
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-sm text-muted-foreground">Services</div>
                <div className="text-2xl font-bold">{application.eligibility_snapshot.services_count}/2</div>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-sm text-muted-foreground">Social Links</div>
                <div className="text-2xl font-bold">{application.eligibility_snapshot.social_links_count}/2</div>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-sm text-muted-foreground">Portfolio Items</div>
                <div className="text-2xl font-bold">{application.eligibility_snapshot.portfolio_items_count}/4</div>
              </div>
            </div>
          </div>

          {/* Status History */}
          <div>
            <Label className="text-sm font-medium text-muted-foreground">Status History</Label>
            <div className="space-y-2 mt-2">
              {application.status_history?.map((history) => (
                <div key={history.id} className="text-sm border-l-2 border-gray-200 pl-3">
                  <div className="font-medium">
                    {history.previous_status} → {history.new_status}
                  </div>
                  <div className="text-muted-foreground">
                    {new Date(history.created_at).toLocaleString()}
                    {history.reason && ` • ${history.reason}`}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Review Notes */}
          <div>
            <Label className="text-sm font-medium text-muted-foreground">Review Notes</Label>
            <div className="space-y-2 mt-2">
              {application.review_notes?.map((note) => (
                <div key={note.id} className="p-3 bg-gray-50 rounded-lg text-sm">
                  <div className="font-medium">{note.is_internal ? 'Internal' : 'Public'}</div>
                  <div>{note.note}</div>
                  <div className="text-muted-foreground text-xs mt-1">
                    {new Date(note.created_at).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Update Status */}
          <div className="border-t pt-4">
            <Label className="text-sm font-medium text-muted-foreground">Update Status</Label>
            <div className="flex gap-2 mt-2">
              <Select value={newStatus} onValueChange={(value) => setNewStatus(value as any)}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                  <SelectItem value="APPROVED">Approved</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                  <SelectItem value="WITHDRAWN">Withdrawn</SelectItem>
                </SelectContent>
              </Select>
              <Input
                placeholder="Reason (optional)"
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                className="flex-1"
              />
              <Button onClick={handleStatusUpdate} disabled={isUpdating || newStatus === application.status}>
                Update
              </Button>
            </div>
          </div>

          {/* Add Note */}
          <div>
            <Label className="text-sm font-medium text-muted-foreground">Add Note</Label>
            <Textarea
              placeholder="Enter your note..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-2"
              rows={3}
            />
            <div className="flex items-center gap-2 mt-2">
              <input
                type="checkbox"
                id="isInternal"
                checked={isInternal}
                onChange={(e) => setIsInternal(e.target.checked)}
              />
              <Label htmlFor="isInternal" className="text-sm">Internal note (not visible to applicant)</Label>
            </div>
            <Button onClick={handleAddNote} disabled={isUpdating || !note.trim()} className="mt-2">
              Add Note
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
