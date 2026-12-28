import { toast } from 'sonner';

/** Shows a message at the top of the page, replacing any earlier one. */
export function showAlert(type: 'success' | 'error', message: string): void {
  toast.custom(
    () => (
      <div className="toast-row">
        <div
          className={`alert alert--${type}`}
          role={type === 'error' ? 'alert' : 'status'}
        >
          {message}
        </div>
      </div>
    ),
    { id: 'alert', duration: type === 'error' ? 4000 : 2000 },
  );
}
