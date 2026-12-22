export const LoadingSpinner = ({ message = 'Loading…', fullPage = false }) => (
  <div
    className={`spinner-wrap ${fullPage ? 'spinner-full' : ''}`}
    role="status"
    aria-live="polite"
  >
    <div className="spinner" aria-hidden="true" />
    <span>{message}</span>
  </div>
);

export default LoadingSpinner;
