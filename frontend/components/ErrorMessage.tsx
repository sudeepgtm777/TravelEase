import type { ReactNode } from 'react';

interface ErrorMessageProps {
  message: string;
  children?: ReactNode;
}

export default function ErrorMessage({ message, children }: ErrorMessageProps) {
  return (
    <main className="main">
      <div className="error">
        <div className="error__title">
          <h2 className="heading-secondary heading-secondary--error">
            Oh! Something went wrong!
          </h2>
          <h2 className="error__emoji">Error!!!</h2>
        </div>
        <div className="error__msg">{message}</div>
        {children}
      </div>
    </main>
  );
}
