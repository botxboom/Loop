const API_BASE = 'http://localhost:8000/api/v1';

interface UploadPayload {
  content_type: string;
  title?: string;
  source_url?: string;
  raw_text?: string;
  metadata?: Record<string, unknown>;
}

export async function saveToLoop(payload: UploadPayload) {
  const res = await fetch(`${API_BASE}/memories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Failed to save: ${res.statusText}`);
  }

  return res.json();
}

export async function searchMemories(query: string, limit = 20) {
  const res = await fetch(
    `${API_BASE}/memories/search?q=${encodeURIComponent(query || ' ')}&limit=${limit}`,
  );
  if (!res.ok) throw new Error('Search failed');
  return res.json();
}

export async function getMemory(id: string) {
  const res = await fetch(`${API_BASE}/memories/${id}`);
  if (!res.ok) throw new Error('Failed to get memory');
  return res.json();
}
