'use client';

import { useState, useRef } from 'react';
import { api, ApiError } from '@/lib/api';

interface UploadZoneProps {
  onSaved: () => void;
}

export function UploadZone({ onSaved }: UploadZoneProps) {
  const [url, setUrl] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const saveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setUploading(true);
    setMessage(null);
    try {
      await api.post('/memories', {
        content_type: 'link',
        source_url: url.trim(),
        title: url.trim(),
      });
      setUrl('');
      setMessage('Link saved!');
      onSaved();
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : 'Failed to save link');
    } finally {
      setUploading(false);
    }
  };

  const handleFile = async (file: File) => {
    if (!file.type.match(/^(image\/(png|jpeg|webp)|application\/pdf)$/)) {
      setMessage('Only PNG, JPEG, WebP, and PDF files are supported');
      return;
    }

    setUploading(true);
    setProgress(0);
    setMessage(null);
    try {
      await api.upload(file, setProgress);
      setMessage('File saved! Processing...');
      onSaved();
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
          dragOver
            ? 'border-primary bg-primary/5'
            : 'border-border hover:border-primary/50 hover:bg-muted/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,application/pdf"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        />
        <div className="flex flex-col items-center gap-2">
          <svg className="h-8 w-8 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-sm font-medium">
            {uploading ? `Uploading... ${progress}%` : 'Drop a screenshot or click to browse'}
          </p>
          <p className="text-xs text-muted-foreground">
            PNG, JPEG, WebP, PDF (max 50MB)
          </p>
        </div>
      </div>

      {uploading && progress > 0 && (
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}

      <form onSubmit={saveLink} className="flex gap-2">
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Or paste a link / URL..."
          className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <button
          type="submit"
          disabled={uploading || !url.trim()}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          Save
        </button>
      </form>

      {message && (
        <p className={`text-sm ${message.includes('saved') || message.includes('Saved') ? 'text-green-600' : 'text-red-600'}`}>
          {message}
        </p>
      )}
    </div>
  );
}
