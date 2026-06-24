import { create } from 'zustand';

interface UploadState {
  isUploading: boolean;
  progress: number;
  error: string | null;
  setUploading: (uploading: boolean) => void;
  setProgress: (progress: number) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export const useUploadStore = create<UploadState>((set) => ({
  isUploading: false,
  progress: 0,
  error: null,
  setUploading: (isUploading) => set({ isUploading }),
  setProgress: (progress) => set({ progress }),
  setError: (error) => set({ error }),
  reset: () => set({ isUploading: false, progress: 0, error: null }),
}));

interface SearchState {
  query: string;
  category: string | null;
  setQuery: (query: string) => void;
  setCategory: (category: string | null) => void;
}

export const useSearchStore = create<SearchState>((set) => ({
  query: '',
  category: null,
  setQuery: (query) => set({ query }),
  setCategory: (category) => set({ category }),
}));
