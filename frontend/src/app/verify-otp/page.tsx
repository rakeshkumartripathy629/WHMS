'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Boxes } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Alert } from '@/components/ui/alert';
import { post, ApiError } from '@/lib/api';

const purposes = ['EMAIL_VERIFY', 'PASSWORD_RESET', 'LOGIN'] as const;

const sendSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  purpose: z.enum(purposes).default('EMAIL_VERIFY')
});

const verifySchema = z.object({
  otp: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits')
});

type SendForm = z.infer<typeof sendSchema>;
type VerifyForm = z.infer<typeof verifySchema>;

export default function VerifyOtpPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [purpose, setPurpose] = useState<'EMAIL_VERIFY' | 'PASSWORD_RESET' | 'LOGIN'>('EMAIL_VERIFY');
  const [verified, setVerified] = useState(false);

  const sendForm = useForm<SendForm>({
    resolver: zodResolver(sendSchema),
    defaultValues: { purpose: 'EMAIL_VERIFY' }
  });

  const verifyForm = useForm<VerifyForm>({ resolver: zodResolver(verifySchema) });

  const onSend = async (values: SendForm) => {
    setError(null);
    try {
      await post('/auth/otp/send', values);
      setPurpose(values.purpose);
      setSentTo(values.email);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send OTP.');
    }
  };

  const onVerify = async (values: VerifyForm) => {
    setError(null);
    if (!sentTo) return;
    try {
      await post('/auth/otp/verify', { email: sentTo, purpose, otp: values.otp });
      setVerified(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'OTP verification failed.');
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
            <h1 className="text-2xl font-semibold tracking-tight">One-time passcode</h1>
            <p className="text-sm text-muted-foreground">Verify your identity with an emailed OTP.</p>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-6 shadow-sm">
          {verified ? (
            <div className="space-y-4 text-center">
              <Alert variant="success" icon="success">OTP verified successfully.</Alert>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => router.push('/login')}>Go to login</Button>
                {purpose === 'PASSWORD_RESET' && (
                  <Button className="flex-1" onClick={() => router.push('/forgot-password')}>Reset password</Button>
                )}
              </div>
            </div>
          ) : !sentTo ? (
            <>
              {error && <Alert variant="destructive" icon="error" className="mb-4">{error}</Alert>}
              <form onSubmit={sendForm.handleSubmit(onSend)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="o-email">Email</Label>
                  <Input id="o-email" type="email" placeholder="you@company.com" autoComplete="email" {...sendForm.register('email')} />
                  {sendForm.formState.errors.email && (
                    <p className="text-xs text-destructive">{sendForm.formState.errors.email.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="o-purpose">Purpose</Label>
                  <Select id="o-purpose" {...sendForm.register('purpose')}>
                    {purposes.map((p) => (
                      <option key={p} value={p}>{p.replace('_', ' ')}</option>
                    ))}
                  </Select>
                </div>
                <Button type="submit" className="w-full" loading={sendForm.formState.isSubmitting}>
                  {sendForm.formState.isSubmitting ? 'Sending...' : 'Send OTP'}
                </Button>
              </form>
            </>
          ) : (
            <>
              <Alert variant="info" icon="info" className="mb-4">
                A 6-digit code was sent to <span className="font-medium">{sentTo}</span>.
              </Alert>
              {error && <Alert variant="destructive" icon="error" className="mb-4">{error}</Alert>}
              <form onSubmit={verifyForm.handleSubmit(onVerify)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="o-otp">OTP</Label>
                  <Input
                    id="o-otp"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="000000"
                    className="text-center font-mono text-lg tracking-[0.5em]"
                    {...verifyForm.register('otp')}
                  />
                  {verifyForm.formState.errors.otp && (
                    <p className="text-xs text-destructive">{verifyForm.formState.errors.otp.message}</p>
                  )}
                </div>
                <Button type="submit" className="w-full" loading={verifyForm.formState.isSubmitting}>
                  {verifyForm.formState.isSubmitting ? 'Verifying...' : 'Verify OTP'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => { setSentTo(null); setError(null); }}
                >
                  Change email
                </Button>
              </form>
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
