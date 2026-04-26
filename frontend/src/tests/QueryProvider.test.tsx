import { render, screen, waitFor } from '@testing-library/react';
import { useQuery } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import QueryProvider from '../app/providers/QueryProvider';

function Sample() {
  const { data, isPending } = useQuery({
    queryKey: ['hello'],
    queryFn: async () => 'world',
  });
  return <div>{isPending ? 'loading' : data}</div>;
}

describe('QueryProvider', () => {
  it('предоставляет работающий QueryClient детям', async () => {
    render(
      <QueryProvider>
        <Sample />
      </QueryProvider>,
    );
    await waitFor(() => {
      expect(screen.getByText('world')).toBeInTheDocument();
    });
  });
});
