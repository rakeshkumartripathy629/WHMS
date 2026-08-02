import type { Response } from 'express';
import { env } from '@config/env';
import { ApiResponse } from '@core/responses/ApiResponse';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { authService } from '@modules/auth/auth.service';
import { parseDurationToMs } from '@shared/utils/time';
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  VerifyEmailInput,
  OtpSendInput,
  OtpVerifyInput
} from '@modules/auth/auth.validation';

function setRefreshCookie(res: Response, token: string): void {
  res.cookie(env.jwt.cookieName, token, {
    httpOnly: true,
    secure: env.jwt.cookieSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: parseDurationToMs(env.jwt.refreshExpiresIn)
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(env.jwt.cookieName, { httpOnly: true, path: '/' });
}

function extractRefreshToken(req: AuthenticatedRequest): string | undefined {
  const fromCookie = req.cookies?.[env.jwt.cookieName] as string | undefined;
  const fromBody = (req.body?.refreshToken as string | undefined) ?? undefined;
  return fromCookie ?? fromBody;
}

export const authController = {
  register: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const input = req.body as RegisterInput;
    const { user } = await authService.register(input, {
      ip: req.ip,
      userAgent: req.headers['user-agent']
    });
    res.status(201).json(
      ApiResponse.success(
        { id: user._id, email: user.email, name: user.name },
        'Registration successful. Please verify your email.',
        201
      )
    );
  }),

  verifyEmail: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { token } = req.body as VerifyEmailInput;
    await authService.verifyEmail(token);
    res.status(200).json(ApiResponse.success(null, 'Email verified successfully'));
  }),

  resendVerification: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await authService.resendVerification((req.body as { email: string }).email);
    res.status(200).json(ApiResponse.success(null, 'Verification link sent'));
  }),

  login: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const input = req.body as LoginInput;
    const { user, tokens } = await authService.login(input, {
      ip: req.ip,
      userAgent: req.headers['user-agent']
    });
    setRefreshCookie(res, tokens.refreshToken);
    res.status(200).json(
      ApiResponse.success(
        {
          user: { id: user._id, email: user.email, name: user.name, role: user.role },
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiresIn: parseDurationToMs(env.jwt.accessExpiresIn) / 1000
        },
        'Login successful'
      )
    );
  }),

  refresh: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const refreshToken = extractRefreshToken(req);
    if (!refreshToken) {
      res.status(401).json({
        success: false,
        statusCode: 401,
        message: 'Refresh token is required',
        timestamp: new Date().toISOString()
      });
      return;
    }

    const { user, tokens } = await authService.refreshToken(refreshToken, {
      ip: req.ip,
      userAgent: req.headers['user-agent']
    });

    setRefreshCookie(res, tokens.refreshToken);
    res.status(200).json(
      ApiResponse.success(
        {
          user: { id: user._id, email: user.email, name: user.name, role: user.role },
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiresIn: parseDurationToMs(env.jwt.accessExpiresIn) / 1000
        },
        'Token refreshed successfully'
      )
    );
  }),

  logout: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const refreshToken = extractRefreshToken(req);
    await authService.logout(req.user!, refreshToken);
    clearRefreshCookie(res);
    res.status(200).json(ApiResponse.success(null, 'Logged out successfully'));
  }),

  logoutAll: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const refreshToken = extractRefreshToken(req);
    await authService.logoutAll(req.user!, refreshToken);
    clearRefreshCookie(res);
    res.status(200).json(ApiResponse.success(null, 'All sessions terminated'));
  }),

  forgotPassword: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await authService.forgotPassword((req.body as { email: string }).email);
    res.status(200).json(
      ApiResponse.success(null, 'If the email exists, a password reset link has been sent')
    );
  }),

  resetPassword: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { token, password } = req.body as { token: string; password: string };
    await authService.resetPassword(token, password);
    clearRefreshCookie(res);
    res.status(200).json(ApiResponse.success(null, 'Password reset successful. Please sign in.'));
  }),

  changePassword: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await authService.changePassword(req.user!, req.body as ChangePasswordInput);
    clearRefreshCookie(res);
    res.status(200).json(
      ApiResponse.success(null, 'Password changed successfully. Please sign in again.')
    );
  }),

  sendOtp: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { email, purpose = 'LOGIN' } = req.body as OtpSendInput;
    await authService.sendOtp(email, purpose);
    res.status(200).json(ApiResponse.success(null, 'OTP sent successfully'));
  }),

  verifyOtp: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { email, purpose = 'LOGIN', otp } = req.body as OtpVerifyInput;
    await authService.verifyOtp(email, purpose, otp);
    res.status(200).json(ApiResponse.success(null, 'OTP verified successfully'));
  }),

  me: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    res.status(200).json(ApiResponse.success(req.user, 'Profile fetched successfully'));
  }),

  listSessions: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const sessions = await authService.listSessions(req.user!.id);
    res.status(200).json(ApiResponse.success(sessions, 'Sessions fetched successfully'));
  }),

  revokeSession: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await authService.revokeSession(req.user!.id, req.params.sessionId);
    res.status(200).json(ApiResponse.success(null, 'Session revoked successfully'));
  })
};
