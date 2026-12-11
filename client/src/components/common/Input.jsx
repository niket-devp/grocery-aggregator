import './Input.css';

function Input({ label, id, error, className = '', ...props }) {
  return (
    <div className={`field ${className}`.trim()}>
      {label && (
        <label className="field-label" htmlFor={id}>
          {label}
        </label>
      )}
      <input id={id} className="field-input" {...props} />
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

export default Input;
