import type { ComponentProps } from 'react';

interface FormFieldProps extends ComponentProps<'input'> {
  id: string;
  label: string;
  groupClassName?: string;
}

export default function FormField({
  id,
  label,
  groupClassName = '',
  ...input
}: FormFieldProps) {
  return (
    <div className={`form__group ${groupClassName}`.trim()}>
      <label className="form__label" htmlFor={id}>
        {label}
      </label>
      <input id={id} name={id} className="form__input" required {...input} />
    </div>
  );
}

export function PasswordField(props: FormFieldProps) {
  return (
    <FormField
      type="password"
      placeholder="••••••••"
      minLength={8}
      {...props}
    />
  );
}
