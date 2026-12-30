import type { ReactNode } from 'react';

interface MessageProps {
  title: string;
  text: string;
  children: ReactNode;
}

export default function Message({ title, text, children }: MessageProps) {
  return (
    <div className="flex min-h-[60vh] flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-muted-foreground text-sm">{text}</p>
      {children}
    </div>
  );
}
