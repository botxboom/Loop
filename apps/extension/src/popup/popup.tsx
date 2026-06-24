import React from 'react';
import { createRoot } from 'react-dom/client';

const API_BASE = 'http://localhost:8000/api/v1';

function Popup() {
  const [recentMemories, setRecentMemories] = React.useState<unknown[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch(`${API_BASE}/memories/search?q=&limit=5&offset=0`)
      .then((res) => res.json())
      .then((data) => setRecentMemories(data.items || []))
      .catch(() => setRecentMemories([]))
      .finally(() => setLoading(false));
  }, []);

  const saveCurrentPage = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.url) return;

    try {
      await fetch(`${API_BASE}/memories/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content_type: 'bookmark',
          source_url: tab.url,
          title: tab.title,
        }),
      });
    } catch (err) {
      console.error('Failed to save:', err);
    }
  };

  return (
    <div style={{ padding: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h1 style={{ fontSize: '18px', fontWeight: 600, margin: 0 }}>Loop</h1>
        <button
          onClick={saveCurrentPage}
          style={{
            padding: '6px 12px',
            background: '#1a73e8',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '13px',
          }}
        >
          Save page
        </button>
      </div>

      <div style={{ marginBottom: '12px' }}>
        <input
          placeholder="Search your memories..."
          style={{
            width: '100%',
            padding: '8px 12px',
            border: '1px solid #ddd',
            borderRadius: '6px',
            fontSize: '14px',
            boxSizing: 'border-box',
          }}
        />
      </div>

      <div>
        <h2 style={{ fontSize: '14px', fontWeight: 500, margin: '0 0 8px', color: '#666' }}>
          Recent
        </h2>
        {loading ? (
          <p style={{ fontSize: '13px', color: '#999' }}>Loading...</p>
        ) : recentMemories.length === 0 ? (
          <p style={{ fontSize: '13px', color: '#999' }}>
            No memories yet. Save something!
          </p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {(recentMemories as Array<{ id: string; title: string | null; content_type: string }>).map((m) => (
              <li
                key={m.id}
                style={{
                  padding: '8px 0',
                  borderBottom: '1px solid #f0f0f0',
                  fontSize: '13px',
                }}
              >
                {m.title || 'Untitled'}
                <span style={{ color: '#999', marginLeft: '6px', fontSize: '11px' }}>
                  {m.content_type}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

const root = createRoot(document.getElementById('root')!);
root.render(<Popup />);
