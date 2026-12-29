import { useId, useState } from 'react';
import { format, parse } from '../../engine/money';
import type { Minor } from '../../engine/types';

interface Props {
  label: string;
  value: string;
  onChange: (raw: string) => void;
  suffix?: string;
  provenance?: { href: string; text: string };
  hint?: string;
  autoFocus?: boolean;
}

export function NumberField({
  label,
  value,
  onChange,
  suffix,
  provenance,
  hint,
  autoFocus,
}: Props) {
  const id = useId();
  const descId = `${id}-desc`;
  const [touched, setTouched] = useState(false);

  const parsed = value === '' ? null : parse(value);
  const invalid = touched && value !== '' && parsed === null;

  const onBlur = () => {
    setTouched(true);
    const m = parse(value);
    if (m !== null) onChange(format(m as Minor));
  };

  return (
    <div className="field">
      <label htmlFor={id} className="field__label">
        {label}
        {suffix ? <span className="field__suffix"> {suffix}</span> : null}
      </label>
      <input
        id={id}
        className="field__input"
        value={value}
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        autoFocus={autoFocus}
        aria-invalid={invalid}
        aria-describedby={descId}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
      />
      <p id={descId} className="field__desc">
        {invalid ? (
          <span className="field__error">Not a number yet.</span>
        ) : (
          hint
        )}
        {provenance ? (
          <>
            {' '}
            <a className="provenance" href={provenance.href}>
              {provenance.text}
            </a>
          </>
        ) : null}
      </p>
    </div>
  );
}
