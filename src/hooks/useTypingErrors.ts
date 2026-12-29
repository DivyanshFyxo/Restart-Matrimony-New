import { useEffect, useRef } from 'react';
import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form';

type Form<T extends FieldValues> = Pick<
  UseFormReturn<T>,
  'clearErrors' | 'getFieldState' | 'getValues' | 'subscribe' | 'trigger'
>;

/**
 * When a form shows its messages: never while a field is half typed. A message
 * goes away as soon as the answer changes, and a field is checked once it is
 * complete, when it is left with something in it, or on submit.
 *
 * Use with `mode: 'onSubmit'` and `reValidateMode: 'onSubmit'`, and pass the
 * returned function to each field's `onBlur`.
 */
export function useTypingErrors<T extends FieldValues>(
  { clearErrors, getFieldState, getValues, subscribe, trigger }: Form<T>,
  isComplete: (name: FieldPath<T>, value: unknown) => boolean,
) {
  const seen = useRef(new Map<FieldPath<T>, unknown>());
  const completeRef = useRef(isComplete);
  useEffect(() => {
    completeRef.current = isComplete;
  });

  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: ({ name }) => {
          const field = name as FieldPath<T> | undefined;
          if (!field) return;
          const value: unknown = getValues(field);
          // Showing or clearing a message also ends up here.
          if (seen.current.get(field) === value) return;
          seen.current.set(field, value);
          if (completeRef.current(field, value)) void trigger(field);
          else if (getFieldState(field).invalid) clearErrors(field);
        },
      }),
    [clearErrors, getFieldState, getValues, subscribe, trigger],
  );

  return (name: FieldPath<T>) => {
    if (getValues(name)) void trigger(name);
  };
}
