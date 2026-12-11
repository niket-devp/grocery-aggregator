import { useId } from 'react';
import './Input.css';

function Dropdown({
  label,
  id,
  options = [],
  placeholder,
  error,
  helperText,
  required = false,
  className = '',
  children,
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const helperId = helperText ? `${selectId}-helper` : undefined;
  const errorId = error ? `${selectId}-error` : undefined;
  const describedBy = [errorId, helperId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`field ${className}`.trim()}>
      {label && (
        <label
          className={`field-label ${required ? 'is-required' : ''}`.trim()}
          htmlFor={selectId}
        >
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`field-input ${error ? 'is-error' : ''}`.trim()}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy}
        required={required}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
        {children}
      </select>
      {helperText && !error && (
        <span id={helperId} className="field-helper">
          {helperText}
        </span>
      )}
      {error && (
        <span id={errorId} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

export default Dropdown;
