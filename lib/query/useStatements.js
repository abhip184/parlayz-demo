import { useQuery } from '@tanstack/react-query';
import { STATEMENTS_BY_CAT } from '@/lib/constants';

async function fetchStatements(slug) {
  const res = await fetch(`/api/statements/${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error('Failed to fetch statements');
  return res.json();
}

// Falls back to static constants if the DB isn't available yet.
export function useStatements(categoryName) {
  const slug = categoryName?.toLowerCase() ?? '';
  return useQuery({
    queryKey:  ['statements', slug],
    queryFn:   () => fetchStatements(slug),
    enabled:   !!slug,
    placeholderData: (STATEMENTS_BY_CAT[categoryName] ?? []).map((text, i) => ({
      id:   String(i + 1),
      text,
      agree_count:    0,
      disagree_count: 0,
      is_active:      true,
    })),
  });
}
