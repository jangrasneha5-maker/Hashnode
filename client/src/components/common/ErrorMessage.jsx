import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export const ErrorMessage = ({ message, type = 'error', onDismiss }) => {
  if (!message) return null;

  const isSuccess = type === 'success';
  const Icon = isSuccess ? CheckCircle2 : AlertCircle;

  return (
    <div
      className={`alert ${isSuccess ? 'alert-success' : 'alert-error'}`}
      role={isSuccess ? 'status' : 'alert'}
    >
      <div className="alert-content">
        <Icon size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: '1px' }} />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          className="alert-dismiss"
          onClick={onDismiss}
          aria-label="Dismiss message"
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

export default ErrorMessage;
