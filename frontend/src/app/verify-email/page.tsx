'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Boxes } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert } from '@/components/ui/alert';
import { post, ApiError } from '@/lib/api';

const verifySchema = z.object({
  token: z.string().min(20, 'Verification token looks invalid')
});

const resendSchema = z.object({
  email: z.string().email('Enter a valid email address')
});

type VerifyForm = z.infer<typeof verifySchema>;
type ResendForm = z.infer<typeof resendSchema>;

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading…</div>}>
      <VerifyEmailInner />
    </Suspense>
  );
}

function VerifyEmailInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialToken = searchParams.get('token') ?? '';
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [resendSent, setResendSent] = useState(false);

  const verifyForm = useForm<VerifyForm>({
    resolver: zodResolver(verifySchema),
    defaultValues: { token: initialToken }
  });

  const resendForm = useForm<ResendForm>({
    resolver: zodResolver(resendSchema)
  });

  const onVerify = async (values: VerifyForm) => {
    setError(null);
    try {
      await post('/auth/verify-email', values);
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Verification failed. Please try again.');
    }
  };

  const onResend = async (values: ResendForm) => {
    setError(null);
    try {
      await post('/auth/resend-verification', values);
      setResendSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not resend verification email.');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/10 via-background to-background px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
            <Boxes className="h-7 w-7" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight">Verify your email</h1>
            <p className="text-sm text-muted-foreground">Paste the verification link token to activate your account.</p>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-6 shadow-sm">
          {done ? (
            <div className="space-y-4 text-center">
              <Alert variant="success" icon="success">Your email has been verified. You can now sign in.</Alert>
              <Button className="w-full" onClick={() => router.push('/login')}>Go to login</Button>
            </div>
          ) : (
            <>
              {error && <Alert variant="destructive" icon="error" className="mb-4">{error}</Alert>}
              <form onSubmit={verifyForm.handleSubmit(onVerify)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="v-token">Verification token *</Label>
                  <Input
                    id="v-token"
                    placeholder="Paste the token from your email link"
                    {...verifyForm.register('token')}
                  />
                  {verifyForm.formState.errors.token && (
                    <p className="text-xs text-destructive">{verifyForm.formState.errors.token.message}</p>
                  )}
                </div>
                <Button type="submit" className="w-full" loading={verifyForm.formState.isSubmitting}>
                  {verifyForm.formState.isSubmitting ? 'Verifying...' : 'Verify email'}
                </Button>
              </form>

              <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
                <div className="h-px flex-1 bg-border" />
                or
                <div className="h-px flex-1 bg-border" />
              </div>

              {resendSent ? (
                <Alert variant="success" icon="success">If the account exists, a new verification email was sent.</Alert>
              ) : (
                <form onSubmit={resendForm.handleSubmit(onResend)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="v-email">Email</Label>
                    <Input id="v-email" type="email" placeholder="you@company.com" autoComplete="email" {...resendForm.register('email')} />
                    {resendForm.formState.errors.email && (
                      <p className="text-xs text-destructive">{resendForm.formState.errors.email.message}</p>
                    )}
                  </div>
                  <Button type="submit" variant="outline" className="w-full" loading={resendForm.formState.isSubmitting}>
                    Resend verification email
                  </Button>
                </form>
              )}
            </>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link href="/login" className="font-medium text-primary hover:underline">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
