'use client';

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

const contentIcons: Record<string, string> = {
  screenshot: '📷',
  bookmark: '🔖',
  link: '🔗',
  pdf: '📄',
  note: '📝',
  image: '🖼️',
  document: '📃',
};

const categoryColors: Record<string, string> = {
  job: 'bg-blue-100 text-blue-700',
  recipe: 'bg-orange-100 text-orange-700',
  learning: 'bg-purple-100 text-purple-700',
  travel: 'bg-green-100 text-green-700',
  shopping: 'bg-pink-100 text-pink-700',
  health: 'bg-red-100 text-red-700',
  finance: 'bg-yellow-100 text-yellow-700',
  social: 'bg-teal-100 text-teal-700',
  work: 'bg-gray-100 text-gray-700',
  personal: 'bg-indigo-100 text-indigo-700',
};

interface MemoryCardProps {
  memory: Memory;
  onClick?: () => void;
}

export function MemoryCard({ memory, onClick }: MemoryCardProps) {
  const icon = contentIcons[memory.content_type] || '📦';
  const category = memory.extracted_data?.category;
  const colorClass = category ? (categoryColors[category] || 'bg-gray-100 text-gray-600') : '';

  return (
    <div
      onClick={onClick}
      className="cursor-pointer rounded-xl border border-border bg-card p-4 transition-all hover:shadow-md hover:border-primary/30"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-lg">{icon}</span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">
              {memory.title || 'Untitled'}
            </p>
            {memory.source_url && (
              <p className="truncate text-xs text-muted-foreground">
                {memory.source_url.replace(/^https?:\/\//, '')}
              </p>
            )}
          </div>
        </div>
        {colorClass && (
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${colorClass}`}>
            {category}
          </span>
        )}
      </div>

      {memory.extracted_data?.summary && (
        <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
          {memory.extracted_data.summary}
        </p>
      )}

      <div className="mt-3 flex items-center gap-2 text-[10px] text-muted-foreground">
        <span>{new Date(memory.created_at || '').toLocaleDateString()}</span>
        {memory.extracted_data?.intent && (
          <>
            <span>·</span>
            <span className="capitalize">{memory.extracted_data.intent}</span>
          </>
        )}
        {memory.extracted_data?.tags && memory.extracted_data.tags.length > 0 && (
          <>
            <span>·</span>
            <span>{memory.extracted_data.tags.slice(0, 2).join(', ')}</span>
          </>
        )}
      </div>
    </div>
  );
}
