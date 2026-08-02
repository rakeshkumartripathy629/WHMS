import { Router } from 'express';
import { authController } from '@modules/auth/auth.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authRateLimiter } from '@core/middlewares/rateLimiter';
import { validate } from '@core/middlewares/validate';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  logoutSchema,
  otpSendSchema,
  otpVerifySchema,
  refreshSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  revokeSessionSchema,
  verifyEmailSchema
} from '@modules/auth/auth.validation';

export const authRouter: Router = Router();

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new operator account
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string }
 *               email: { type: string, format: email }
 *               password: { type: string, format: password }
 *               phone: { type: string }
 *     responses:
 *       201:
 *         description: Account created, verification email sent
 *       409:
 *         description: Email already registered
 */
authRouter.post('/register', authRateLimiter, validate({ body: registerSchema }), authController.register);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Sign in and receive access + refresh tokens
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string, format: password }
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Invalid credentials
 */
authRouter.post('/login', authRateLimiter, validate({ body: loginSchema }), authController.login);

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Rotate the refresh token and issue a new access token
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200:
 *         description: Tokens refreshed
 *       401:
 *         description: Invalid or reused refresh token
 */
authRouter.post('/refresh', authRateLimiter, validate({ body: refreshSchema }), authController.refresh);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Revoke current session and invalidate the access token
 *     tags: [Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200:
 *         description: Logged out
 */
authRouter.post('/logout', authenticate, validate({ body: logoutSchema }), authController.logout);

/**
 * @swagger
 * /auth/logout-all:
 *   post:
 *     summary: Terminate all active sessions for the user
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: All sessions terminated
 */
authRouter.post('/logout-all', authenticate, authController.logoutAll);

/**
 * @swagger
 * /auth/verify-email:
 *   post:
 *     summary: Verify email using the token from the verification link
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token]
 *             properties:
 *               token: { type: string }
 *     responses:
 *       200:
 *         description: Email verified
 */
authRouter.post('/verify-email', authRateLimiter, validate({ body: verifyEmailSchema }), authController.verifyEmail);

authRouter.post(
  '/resend-verification',
  authRateLimiter,
  validate({ body: resendVerificationSchema }),
  authController.resendVerification
);

/**
 * @swagger
 * /auth/forgot-password:
 *   post:
 *     summary: Request a password reset link
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email }
 *     responses:
 *       200:
 *         description: Reset link sent (if the account exists)
 */
authRouter.post('/forgot-password', authRateLimiter, validate({ body: forgotPasswordSchema }), authController.forgotPassword);

/**
 * @swagger
 * /auth/reset-password:
 *   post:
 *     summary: Set a new password using the reset token
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token, password]
 *             properties:
 *               token: { type: string }
 *               password: { type: string, format: password }
 *     responses:
 *       200:
 *         description: Password reset
 */
authRouter.post('/reset-password', authRateLimiter, validate({ body: resetPasswordSchema }), authController.resetPassword);

/**
 * @swagger
 * /auth/change-password:
 *   post:
 *     summary: Change the current user's password (revokes other sessions)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [oldPassword, newPassword]
 *             properties:
 *               oldPassword: { type: string }
 *               newPassword: { type: string }
 *     responses:
 *       200:
 *         description: Password changed
 */
authRouter.post('/change-password', authenticate, validate({ body: changePasswordSchema }), authController.changePassword);

/**
 * @swagger
 * /auth/otp/send:
 *   post:
 *     summary: Send a one-time passcode by email
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string }
 *               purpose: { type: string, enum: [EMAIL_VERIFY, PASSWORD_RESET, LOGIN] }
 *     responses:
 *       200:
 *         description: OTP sent
 */
authRouter.post('/otp/send', authRateLimiter, validate({ body: otpSendSchema }), authController.sendOtp);

/**
 * @swagger
 * /auth/otp/verify:
 *   post:
 *     summary: Verify a one-time passcode
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, otp]
 *             properties:
 *               email: { type: string }
 *               purpose: { type: string, enum: [EMAIL_VERIFY, PASSWORD_RESET, LOGIN] }
 *               otp: { type: string }
 *     responses:
 *       200:
 *         description: OTP verified
 */
authRouter.post('/otp/verify', authRateLimiter, validate({ body: otpVerifySchema }), authController.verifyOtp);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get the authenticated user's profile
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: Current user
 */
authRouter.get('/me', authenticate, authController.me);

/**
 * @swagger
 * /auth/sessions:
 *   get:
 *     summary: List all active sessions for the user
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: Active sessions
 */
authRouter.get('/sessions', authenticate, authController.listSessions);

/**
 * @swagger
 * /auth/sessions/{sessionId}:
 *   delete:
 *     summary: Revoke a specific session
 *     tags: [Auth]
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Session revoked
 */
authRouter.delete(
  '/sessions/:sessionId',
  authenticate,
  validate({ params: revokeSessionSchema }),
  authController.revokeSession
);

export default authRouter;
