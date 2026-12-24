import { useCallback, useState } from "react";

type FormState<T> = {
  /** Current (editable) values. */
  form: T;
  /** Last values known to be saved on the server. `null` until hydrated. */
  saved: T | null;
};

/**
 * Object-based form state for multi-step profile screens.
 *
 * - One `form` object instead of a `useState` per field.
 * - Hydrates exactly once from `source` (e.g. the profile query), so background
 *   refetches never overwrite what the user is typing. Hydration happens
 *   during render (React's "derive state" pattern), so no effect is needed.
 * - Tracks per-field dirtiness against the last saved snapshot, so each step
 *   can save only what changed.
 */
export function useStepForm<T extends Record<string, string>>(
  empty: T,
  source: unknown,
  hydrate: (source: NonNullable<unknown>) => T,
) {
  const [state, setState] = useState<FormState<T>>({
    form: empty,
    saved: null,
  });

  if (source && state.saved === null) {
    const loaded = hydrate(source as NonNullable<unknown>);
    setState({ form: loaded, saved: loaded });
  }

  const hydrated = state.saved !== null;

  /** Update one field. */
  const setField = useCallback(
    <K extends keyof T>(key: K, value: T[K]) =>
      setState((prev) => ({ ...prev, form: { ...prev.form, [key]: value } })),
    [],
  );

  /** Update several fields at once (e.g. religion resets caste). */
  const patch = useCallback(
    (changes: Partial<T>) =>
      setState((prev) => ({ ...prev, form: { ...prev.form, ...changes } })),
    [],
  );

  /** Fields in `keys` whose value differs from the last saved snapshot. */
  const dirtyKeys = useCallback(
    (keys: readonly (keyof T)[]) =>
      state.saved
        ? keys.filter((key) => state.form[key] !== state.saved![key])
        : [],
    [state],
  );

  /** Mark `keys` as saved so they are not sent again. */
  const markSaved = useCallback(
    (keys: readonly (keyof T)[]) =>
      setState((prev) => {
        if (!prev.saved) return prev;
        const saved = { ...prev.saved };
        for (const key of keys) saved[key] = prev.form[key];
        return { ...prev, saved };
      }),
    [],
  );

  return {
    form: state.form,
    hydrated,
    setField,
    patch,
    dirtyKeys,
    markSaved,
  };
}

/** Zero-based step cursor with bounds. */
export function useStepper(total: number) {
  const [step, setStep] = useState(0);
  const next = useCallback(
    () => setStep((s) => Math.min(s + 1, total - 1)),
    [total],
  );
  const back = useCallback(() => setStep((s) => Math.max(s - 1, 0)), []);
  return { step, next, back, isFirst: step === 0, isLast: step === total - 1 };
}
