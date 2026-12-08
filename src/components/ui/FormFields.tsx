import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';

import { Input, type InputProps } from './Input';
import { TextArea, type TextAreaProps } from './TextArea';

type ControlledProps<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
};

/** <Input> bound to react-hook-form: value, change, blur, ref (for setFocus) and error message. */
export function FormInput<T extends FieldValues>({
  control,
  name,
  ...props
}: ControlledProps<T> & Omit<InputProps, 'value' | 'onChangeText' | 'error' | 'ref'>) {
  const {
    field: { ref: fieldRef, value, onChange, onBlur },
    fieldState: { error },
  } = useController({ control, name });
  return (
    <Input
      {...props}
      ref={fieldRef}
      value={typeof value === 'string' ? value : ''}
      onChangeText={onChange}
      onBlur={(e) => {
        onBlur();
        props.onBlur?.(e);
      }}
      error={error?.message}
    />
  );
}

/** <TextArea> bound to react-hook-form. */
export function FormTextArea<T extends FieldValues>({
  control,
  name,
  ...props
}: ControlledProps<T> & Omit<TextAreaProps, 'value' | 'onChangeText' | 'error' | 'ref'>) {
  const {
    field: { ref: fieldRef, value, onChange, onBlur },
    fieldState: { error },
  } = useController({ control, name });
  return (
    <TextArea
      {...props}
      ref={fieldRef}
      value={typeof value === 'string' ? value : ''}
      onChangeText={onChange}
      onBlur={(e) => {
        onBlur();
        props.onBlur?.(e);
      }}
      error={error?.message}
    />
  );
}
