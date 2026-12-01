import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

interface Award {
  id: string;
  challenge_id: string;
  recipient_user_id: string | null;
  submission_id: string | null;
  title: string;
  description: string | null;
  prize_amount: number | null;
  prize_currency: string | null;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  challenge: {
    id: string;
    title: string;
  };
}

export function AwardsPage() {
  const queryClient = useQueryClient();
  const [challengeFilter, setChallengeFilter] = useState<string>('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const { data: awards, isLoading } = useQuery({
    queryKey: ['awards', challengeFilter],
    queryFn: async () => {
      const params: any = {};
      if (challengeFilter !== 'all') params.challenge_id = challengeFilter;
      const response = await axios.get(`${API_BASE_URL}/v1/challenges/awards`, { params });
      return response.data;
    },
  });

  const { data: challenges } = useQuery({
    queryKey: ['challenges'],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE_URL}/v1/challenges`);
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: Partial<Award>) => axios.post(`${API_BASE_URL}/v1/challenges/awards`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['awards'] });
      setIsCreateOpen(false);
      toast.success('Award created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create award');
    },
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
      axios.put(`${API_BASE_URL}/v1/challenges/awards/${id}/publish`, { is_published: isPublished }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['awards'] });
      toast.success('Award publication status updated');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update publication status');
    },
  });

  const filteredAwards = awards?.filter((award: Award) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      award.title.toLowerCase().includes(query) ||
      award.description?.toLowerCase().includes(query) ||
      award.challenge?.title.toLowerCase().includes(query)
    );
  });

  const formatPrize = (amount: number | null, currency: string | null) => {
    if (!amount) return 'TBD';
    return `${Number(amount).toLocaleString()} ${currency || 'RWF'}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Awards Management</h1>
          <p className="text-muted-foreground">Create and manage challenge awards</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button>Create Award</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Award</DialogTitle>
              <DialogDescription>Fill in the details to create a new award</DialogDescription>
            </DialogHeader>
            <AwardForm
              challenges={challenges || []}
              onSubmit={(data) => createMutation.mutate(data)}
              isLoading={createMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle>All Awards</CardTitle>
              <CardDescription>View and manage awards across all challenges</CardDescription>
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Search by title, description, or challenge..."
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
                  {challenges?.map((challenge: any) => (
                    <SelectItem key={challenge.id} value={challenge.id}>
                      {challenge.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading...</div>
          ) : !filteredAwards?.length ? (
            <div className="text-center py-8 text-muted-foreground">No awards found</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Challenge</TableHead>
                  <TableHead>Prize</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAwards.map((award: Award) => (
                  <TableRow key={award.id}>
                    <TableCell className="font-medium">{award.title}</TableCell>
                    <TableCell>{award.challenge?.title}</TableCell>
                    <TableCell>{formatPrize(award.prize_amount, award.prize_currency)}</TableCell>
                    <TableCell>
                      <Badge variant={award.is_published ? 'default' : 'secondary'}>
                        {award.is_published ? 'Published' : 'Draft'}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(award.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          publishMutation.mutate({
                            id: award.id,
                            isPublished: !award.is_published,
                          })
                        }
                      >
                        {award.is_published ? 'Unpublish' : 'Publish'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AwardForm({
  challenges,
  onSubmit,
  isLoading,
}: {
  challenges: any[];
  onSubmit: (data: Partial<Award>) => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState<Partial<Award>>({
    challenge_id: '',
    title: '',
    description: '',
    prize_amount: null,
    prize_currency: 'RWF',
    display_order: 0,
    is_published: false,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="challenge_id">Challenge *</Label>
        <Select
          value={formData.challenge_id}
          onValueChange={(value) => setFormData({ ...formData, challenge_id: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select a challenge" />
          </SelectTrigger>
          <SelectContent>
            {challenges.map((challenge) => (
              <SelectItem key={challenge.id} value={challenge.id}>
                {challenge.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="title">Title *</Label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description || ''}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={3}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="prize_amount">Prize Amount</Label>
          <Input
            id="prize_amount"
            type="number"
            value={formData.prize_amount || ''}
            onChange={(e) => setFormData({ ...formData, prize_amount: e.target.value ? Number(e.target.value) : null })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="prize_currency">Prize Currency</Label>
          <Input
            id="prize_currency"
            value={formData.prize_currency || 'RWF'}
            onChange={(e) => setFormData({ ...formData, prize_currency: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="display_order">Display Order</Label>
        <Input
          id="display_order"
          type="number"
          value={formData.display_order || 0}
          onChange={(e) => setFormData({ ...formData, display_order: Number(e.target.value) })}
        />
      </div>

      <div className="flex items-center space-x-2">
        <input
          type="checkbox"
          id="is_published"
          checked={formData.is_published}
          onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
        />
        <Label htmlFor="is_published">Publish immediately</Label>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => {}}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Creating...' : 'Create Award'}
        </Button>
      </div>
    </form>
  );
}
