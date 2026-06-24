'use client';

import { useState } from 'react';
import { useSession, signIn, signOut } from 'next-auth/react';
import { UploadZone } from '@/components/UploadZone';
import { MemoryFeed } from '@/components/MemoryFeed';

export default function Home() {
  const { data: session, status } = useSession();
  const [showUpload, setShowUpload] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-8 px-4">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight">Loop</h1>
          <p className="mt-2 text-lg text-muted-foreground">
            Save anything. Never forget why.
          </p>
        </div>
        <button
          onClick={() => signIn('google')}
          className="rounded-lg bg-primary px-6 py-3 font-medium text-primary-foreground hover:bg-primary/90"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold">Loop</h1>
            <span className="hidden text-xs text-muted-foreground sm:inline">
              Your intent-aware memory
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowUpload(!showUpload)}
              className="rounded-lg bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              {showUpload ? 'Close' : '+ Save'}
            </button>
            <div className="flex items-center gap-2">
              {session.user?.image ? (
                <img
                  src={session.user.image}
                  alt=""
                  className="h-7 w-7 rounded-full"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-medium">
                  {session.user?.email?.[0]?.toUpperCase() || '?'}
                </div>
              )}
              <button
                onClick={() => signOut()}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-6">
          {showUpload && (
            <section className="mb-8">
              <UploadZone onSaved={() => { setRefreshKey((k) => k + 1); setShowUpload(false); }} />
            </section>
          )}

          <section>
            <MemoryFeed refreshKey={refreshKey} />
          </section>
        </div>
      </main>
    </div>
  );
}
