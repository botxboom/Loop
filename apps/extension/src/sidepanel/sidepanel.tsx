import React from 'react';
import { createRoot } from 'react-dom/client';

const API_BASE = 'http://localhost:8000/api/v1';

interface Memory {
  id: string;
  title: string | null;
  content_type: string;
  extracted_data: { category?: string; summary?: string } | null;
  created_at: string | null;
}

function SidePanel() {
  const [query, setQuery] = React.useState('');
  const [results, setResults] = React.useState<Memory[]>([]);
  const [loading, setLoading] = React.useState(false);

  const search = React.useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/memories/search?q=${encodeURIComponent(q)}&limit=20`);
      const data = await res.json();
      setResults(data.items || []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const timer = setTimeout(() => search(query), 300);
    return () => clearTimeout(timer);
  }, [query, search]);

  return (
    <div style={{ padding: '12px' }}>
      <h1 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px' }}>Loop</h1>

      <input
        placeholder="Search your memories..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{
          width: '100%',
          padding: '8px 12px',
          border: '1px solid #ddd',
          borderRadius: '6px',
          fontSize: '14px',
          boxSizing: 'border-box',
          marginBottom: '12px',
        }}
      />

      {loading ? (
        <p style={{ fontSize: '13px', color: '#999' }}>Searching...</p>
      ) : results.length > 0 ? (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {results.map((m) => (
            <li
              key={m.id}
              style={{
                padding: '10px',
                marginBottom: '8px',
                background: '#f8f9fa',
                borderRadius: '8px',
                fontSize: '13px',
              }}
            >
              <div style={{ fontWeight: 500 }}>{m.title || 'Untitled'}</div>
              {m.extracted_data?.summary && (
                <div style={{ color: '#666', marginTop: '4px', fontSize: '12px' }}>
                  {m.extracted_data.summary}
                </div>
              )}
              <div style={{ color: '#999', marginTop: '4px', fontSize: '11px' }}>
                {m.content_type} · {m.created_at?.split('T')[0]}
              </div>
            </li>
          ))}
        </ul>
      ) : query ? (
        <p style={{ fontSize: '13px', color: '#999' }}>No results found.</p>
      ) : (
        <p style={{ fontSize: '13px', color: '#999' }}>
          Search your saved memories from any page.
        </p>
      )}
    </div>
  );
}

const root = createRoot(document.getElementById('root')!);
root.render(<SidePanel />);
