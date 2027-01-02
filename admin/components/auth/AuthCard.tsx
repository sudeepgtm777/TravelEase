import type { ReactNode } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function AuthCard({
  title,
  text,
  children,
}: {
  title: string;
  text?: string;
  children: ReactNode;
}) {
  return (
    <main className="bg-muted flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm py-8">
        <CardHeader className="justify-items-center text-center">
          <img src="/logo.png" alt="TravelEase" className="size-36" />
          <CardTitle className="text-xl">
            <h1>{title}</h1>
          </CardTitle>
          {text && <CardDescription>{text}</CardDescription>}
        </CardHeader>
        <CardContent className="grid gap-4">{children}</CardContent>
      </Card>
    </main>
  );
}
