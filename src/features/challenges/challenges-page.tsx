import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { challengesApi, Challenge } from './api';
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

export function ChallengesPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const { data: challenges, isLoading } = useQuery({
    queryKey: ['challenges', statusFilter],
    queryFn: () =>
      challengesApi.getAll({
        status: statusFilter === 'all' ? undefined : statusFilter,
      }),
  });

  const createMutation = useMutation({
    mutationFn: challengesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      setIsCreateOpen(false);
      toast.success('Challenge created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create challenge');
    },
  });

  const publishMutation = useMutation({
    mutationFn: challengesApi.publish,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      toast.success('Challenge published successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to publish challenge');
    },
  });

  const closeMutation = useMutation({
    mutationFn: challengesApi.close,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      toast.success('Challenge closed successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to close challenge');
    },
  });

  const archiveMutation = useMutation({
    mutationFn: challengesApi.archive,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      toast.success('Challenge archived successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to archive challenge');
    },
  });

  const featureMutation = useMutation({
    mutationFn: ({ id, isFeatured }: { id: string; isFeatured: boolean }) =>
      challengesApi.feature(id, isFeatured),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      toast.success('Challenge featured status updated');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update featured status');
    },
  });

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      DRAFT: 'secondary',
      PUBLISHED: 'default',
      CLOSED: 'outline',
      ARCHIVED: 'destructive',
    };
    return <Badge variant={variants[status] || 'secondary'}>{status}</Badge>;
  };

  const formatPrize = (amount: number | null, currency: string | null) => {
    if (!amount) return 'TBD';
    return `${Number(amount).toLocaleString()} ${currency || 'RWF'}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Challenges Management</h1>
          <p className="text-muted-foreground">Create and manage creative challenges</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button>Create Challenge</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Challenge</DialogTitle>
              <DialogDescription>Fill in the details to create a new challenge</DialogDescription>
            </DialogHeader>
            <ChallengeForm
              onSubmit={(data) => createMutation.mutate(data)}
              isLoading={createMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>All Challenges</CardTitle>
              <CardDescription>View and manage all challenges</CardDescription>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="PUBLISHED">Published</SelectItem>
                <SelectItem value="CLOSED">Closed</SelectItem>
                <SelectItem value="ARCHIVED">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading...</div>
          ) : !challenges?.length ? (
            <div className="text-center py-8 text-muted-foreground">No challenges found</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Prize</TableHead>
                  <TableHead>Categories</TableHead>
                  <TableHead>Featured</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {challenges.map((challenge) => (
                  <TableRow key={challenge.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {challenge.cover_image_url ? (
                          <img
                            src={challenge.cover_image_url}
                            alt={challenge.title}
                            className="w-12 h-12 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-[#F6144E] to-[#FF8628] flex items-center justify-center">
                            <span className="text-white font-bold text-xs">✦</span>
                          </div>
                        )}
                        <span className="font-medium">{challenge.title}</span>
                      </div>
                    </TableCell>
                    <TableCell>{challenge.type}</TableCell>
                    <TableCell>{getStatusBadge(challenge.status)}</TableCell>
                    <TableCell>{formatPrize(challenge.prize_amount, challenge.prize_currency)}</TableCell>
                    <TableCell>{challenge.categories?.length || 0}</TableCell>
                    <TableCell>{challenge.is_featured ? 'Yes' : 'No'}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {challenge.status === 'DRAFT' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => publishMutation.mutate(challenge.id)}
                          >
                            Publish
                          </Button>
                        )}
                        {challenge.status === 'PUBLISHED' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => closeMutation.mutate(challenge.id)}
                          >
                            Close
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            featureMutation.mutate({
                              id: challenge.id,
                              isFeatured: !challenge.is_featured,
                            })
                          }
                        >
                          {challenge.is_featured ? 'Unfeature' : 'Feature'}
                        </Button>
                        {challenge.status !== 'PUBLISHED' && (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => archiveMutation.mutate(challenge.id)}
                          >
                            Archive
                          </Button>
                        )}
                      </div>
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

function ChallengeForm({
  onSubmit,
  isLoading,
}: {
  onSubmit: (data: Partial<Challenge>) => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState<Partial<Challenge>>({
    title: '',
    slug: '',
    type: 'CREATIVE_COMPETITION',
    tagline: '',
    short_description: '',
    description: '',
    cover_image_url: null,
    prize_amount: null,
    prize_currency: 'RWF',
    application_opening_date: '',
    application_deadline: '',
    submission_deadline: '',
  });
  const [uploadingImage, setUploadingImage] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      const uploadFormData = new FormData();
      uploadFormData.append('file', file);
      uploadFormData.append('fileType', 'email_image');
      uploadFormData.append('description', `Challenge cover image for ${formData.title}`);

      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_BASE_URL}/v1/files/upload`, uploadFormData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      });

      setFormData((prev) => ({ ...prev, cover_image_url: response.data.url }));
      toast.success('Image uploaded successfully');
    } catch (error: any) {
      console.error('Error uploading image:', error);
      toast.error(error.response?.data?.message || 'Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.cover_image_url) {
      toast.error('Cover image is required');
      return;
    }
    
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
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
          <Label htmlFor="slug">Slug *</Label>
          <Input
            id="slug"
            value={formData.slug}
            onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="type">Type *</Label>
          <Select
            value={formData.type}
            onValueChange={(value) => setFormData({ ...formData, type: value as any })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CREATIVE_COMPETITION">Creative Competition</SelectItem>
              <SelectItem value="STORYTELLING">Storytelling</SelectItem>
              <SelectItem value="PHOTOGRAPHY">Photography</SelectItem>
              <SelectItem value="DESIGN">Design</SelectItem>
              <SelectItem value="VIDEO">Video</SelectItem>
              <SelectItem value="MUSIC">Music</SelectItem>
              <SelectItem value="OTHER">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="prize_amount">Prize Amount</Label>
          <Input
            id="prize_amount"
            type="number"
            value={formData.prize_amount || ''}
            onChange={(e) => setFormData({ ...formData, prize_amount: e.target.value ? Number(e.target.value) : null })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="tagline">Tagline</Label>
        <Input
          id="tagline"
          value={formData.tagline || ''}
          onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="cover_image">Cover Image *</Label>
        <div className="flex flex-col gap-2">
          <Input
            id="cover_image"
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            disabled={uploadingImage}
            required={!formData.cover_image_url}
          />
          {uploadingImage && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <div className="w-4 h-4 border-2 border-t-[#F6144E] border-gray-200 rounded-full animate-spin" />
              Uploading image...
            </div>
          )}
          {formData.cover_image_url && (
            <div className="relative h-64 w-full rounded-lg overflow-hidden border border-gray-200">
              <img
                src={formData.cover_image_url}
                alt="Cover preview"
                className="object-cover w-full h-full"
              />
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="absolute top-2 right-2"
                onClick={() => setFormData({ ...formData, cover_image_url: null })}
              >
                Remove
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="short_description">Short Description</Label>
        <Textarea
          id="short_description"
          value={formData.short_description || ''}
          onChange={(e) => setFormData({ ...formData, short_description: e.target.value })}
          rows={2}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Full Description *</Label>
        <Textarea
          id="description"
          value={formData.description || ''}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={4}
          required
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="application_opening_date">Application Opening</Label>
          <Input
            id="application_opening_date"
            type="datetime-local"
            value={formData.application_opening_date || ''}
            onChange={(e) => setFormData({ ...formData, application_opening_date: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="application_deadline">Application Deadline</Label>
          <Input
            id="application_deadline"
            type="datetime-local"
            value={formData.application_deadline || ''}
            onChange={(e) => setFormData({ ...formData, application_deadline: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="submission_deadline">Submission Deadline</Label>
          <Input
            id="submission_deadline"
            type="datetime-local"
            value={formData.submission_deadline || ''}
            onChange={(e) => setFormData({ ...formData, submission_deadline: e.target.value })}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => {}}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Creating...' : 'Create Challenge'}
        </Button>
      </div>
    </form>
  );
}
