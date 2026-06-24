'use client';

import { useState, useEffect, useCallback } from 'react';
import { MemoryCard } from './MemoryCard';
import { api } from '@/lib/api';

interface Memory {
  id: string;
  content_type: string;
  title: string | null;
  source_url: string | null;
  raw_text: string | null;
  extracted_data: { category?: string; intent?: string; summary?: string; tags?: string[] } | null;
  created_at: string | null;
  is_archived: boolean;
}

interface Props {
  refreshKey: number;
}

export function MemoryFeed({ refreshKey }: Props) {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('');
  const [total, setTotal] = useState(0);

  const fetchMemories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ q: query || ' ', limit: '50', offset: '0' });
      if (category) params.set('category', category);
      const data = await api.get<{ items: Memory[]; total: number }>(
        `/memories/search?${params}`,
      );
      setMemories(data.items);
      setTotal(data.total);
    } catch (err) {
      setError('Failed to load memories. Is the API running on :8000?');
      setMemories([]);
    } finally {
      setLoading(false);
    }
  }, [query, category]);

  useEffect(() => {
    fetchMemories();
  }, [fetchMemories, refreshKey]);

  const categories = [
    { value: '', label: 'All' },
    { value: 'job', label: 'Jobs' },
    { value: 'recipe', label: 'Recipes' },
    { value: 'learning', label: 'Learning' },
    { value: 'travel', label: 'Travel' },
    { value: 'shopping', label: 'Shopping' },
    { value: 'work', label: 'Work' },
    { value: 'personal', label: 'Personal' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your memories..."
            className="w-full rounded-lg border border-input bg-background py-2 pl-10 pr-3 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <div className="flex gap-1 overflow-x-auto">
          {categories.map((c) => (
            <button
              key={c.value}
              onClick={() => setCategory(c.value)}
              className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                category === c.value
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="animate-pulse rounded-xl border border-border bg-card p-4">
              <div className="h-4 w-3/4 rounded bg-muted" />
              <div className="mt-2 h-3 w-1/2 rounded bg-muted" />
              <div className="mt-3 h-3 w-full rounded bg-muted" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm text-red-600">{error}</p>
          <button
            onClick={fetchMemories}
            className="mt-2 text-sm font-medium text-red-600 underline hover:text-red-700"
          >
            Try again
          </button>
        </div>
      ) : memories.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <p className="text-lg font-medium">No memories yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Drop a screenshot or save a link above to get started.
          </p>
        </div>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            {total} memory{total !== 1 ? 'ies' : 'y'}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {memories.map((m) => (
              <MemoryCard key={m.id} memory={m} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
