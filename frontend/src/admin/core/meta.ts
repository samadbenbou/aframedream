import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { AdminMeta, Wrapped } from '@/lib/types';

export function useMeta() {
  return useQuery({
    queryKey: ['admin', 'meta'],
    queryFn: () => api.get<Wrapped<AdminMeta>>('admin/meta').then((r) => r.data),
    staleTime: 10 * 60_000,
  });
}
