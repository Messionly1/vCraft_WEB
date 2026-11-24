import { input } from './ui';
import { labels, type TextField } from './validation';

const inputs = {
  email: { type: 'email', autoComplete: 'email' },
  password: { type: 'password', autoComplete: 'new-password' },
  ownerName: { type: 'text', autoComplete: 'name' },
  nationalId: { type: 'text', inputMode: 'numeric', autoComplete: 'off' },
  phone: { type: 'tel', autoComplete: 'tel' },
  workshopAddress: { type: 'text', autoComplete: 'street-address' },
} as const;

export function ProfileTextInput({
  field,
  value,
  error,
  onChange,
}: {
  field: TextField;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={field} className="mb-1 block font-medium">
        {labels[field]}
      </label>
      <input
        id={field}
        name={field}
        {...inputs[field]}
        className={input}
        required
        value={value}
        aria-invalid={!!error}
        aria-describedby={error ? field + '-error' : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {field === 'password' && (
        <p className="text-sm text-ink-muted">8–72 ký tự, gồm cả chữ và số.</p>
      )}
      {error && (
        <p role="alert" id={field + '-error'} className="text-sm text-accent">
          {error}
        </p>
      )}
    </div>
  );
}
