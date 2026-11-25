import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 5,       // Data considered fresh for 5 seconds (instant 0ms cache rendering)
      gcTime: 1000 * 60 * 5,      // Retain in RAM for 5 minutes, auto-garbage collected
      refetchOnWindowFocus: true, // Auto-sync when trader switches back to browser tab
      retry: 1
    }
  }
});
