import { create } from 'zustand';
import { useDesignStore } from '@/store/design/useDesignStore';
import type {
  GenerationRuntime,
  GenerationState,
  ProvideGenerationRuntime
} from '@/store/generation/types';
import { usePreferencesStore } from '@/store/preferences/usePreferencesStore';

// STUB(WS2): runs the provided runtime with no year validation, cancellation or analytics, and succeeds at once when
// there's no runtime. WS2-09 implements and tests the real flow (Q13, progress, errors, abort, analytics).

let runtime: GenerationRuntime | undefined;

export const provideGenerationRuntime: ProvideGenerationRuntime = (next) => {
  runtime = next;
};

export const useGenerationStore = create<GenerationState>()((set, get) => ({
  year: new Date().getFullYear(),
  includeBlanks: false,
  status: 'idle',
  progress: null,
  error: null,
  setYear: (year) => {
    set({ year });
  },
  setIncludeBlanks: (includeBlanks) => {
    set({ includeBlanks });
  },
  start: async () => {
    if (!runtime) {
      set({ status: 'success', progress: null, error: null });
      return;
    }
    set({ status: 'generating', progress: null, error: null });
    try {
      const { year, includeBlanks } = get();
      const result = await runtime.generatePack(
        {
          design: useDesignStore.getState().design,
          year,
          includeBlanks,
          locale: usePreferencesStore.getState().locale
        },
        (progress) => {
          set({ progress });
        }
      );
      runtime.downloadBlob(result.blob, result.fileName);
      set({ status: 'success' });
    } catch (error) {
      set({ status: 'error', error: String(error) });
    }
  },
  cancel: () => {
    set({ status: 'idle', progress: null });
  },
  acknowledge: () => {
    set({ status: 'idle', progress: null, error: null });
  }
}));
