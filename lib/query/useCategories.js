import { useQuery } from '@tanstack/react-query';
import { CATEGORIES } from '@/lib/constants';

async function fetchCategories() {
  const res = await fetch('/api/categories');
  if (!res.ok) throw new Error('Failed to fetch categories');
  return res.json();
}

// Falls back to static constants if the DB isn't available yet.
export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn:  fetchCategories,
    placeholderData: CATEGORIES.map((c, i) => ({
      id:         String(i + 1),
      slug:       c.name.toLowerCase(),
      name:       c.name,
      icon:       c.icon,
      sort_order: i + 1,
      is_active:  true,
    })),
  });
}
