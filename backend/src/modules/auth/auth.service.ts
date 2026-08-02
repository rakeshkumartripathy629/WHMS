import { env } from '@config/env';
import { Logger } from '@config/logger';
import { userRepository } from '@modules/users/user.repository';
import { sessionRepository } from '@modules/auth/session.repository';
import type { IUser } from '@modules/users/user.model';
import { passwordService } from '@shared/services/password.service';
import { jwtService } from '@shared/services/jwt.service';
import { emailService } from '@shared/services/email.service';
import { otpService } from '@shared/services/otp.service';
import { tokenDenylist } from '@shared/services/tokenDenylist.service';
import { generateUniqueToken, hashToken } from '@shared/utils/generators';
import { addDays, addMinutes, parseDurationToMs } from '@shared/utils/time';
import { EventBus, DomainEvents } from '@core/events/eventBus';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AuditAction, EntityName, Role } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException
} from '@core/exceptions';
import type { ChangePasswordInput, LoginInput, RegisterInput } from '@modules/auth/auth.validation';

export interface TokenBundle {
  accessToken: string;
  refreshToken: string;
  sessionId: string;
}

interface SessionContext {
  ip?: string;
  userAgent?: string;
}

const REFRESH_TTL_MS = parseDurationToMs(env.jwt.refreshExpiresIn);

function refreshTtlMs(): number {
  return REFRESH_TTL_MS;
}

function buildTokens(user: IUser, sessionId: string): { accessToken: string; refreshToken: string } {
  return {
    accessToken: jwtService.signAccessToken({
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
      name: user.name,
      warehouseId: user.warehouseId?.toString() ?? null,
      sessionId
    }),
    refreshToken: jwtService.signRefreshToken({ sub: user._id.toString(), sessionId })
  };
}

export const authService = {
  async register(input: RegisterInput, context: SessionContext = {}): Promise<{ user: IUser }> {
    const existing = await userRepository.findByEmail(input.email);
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const strength = passwordService.validateStrength(input.password);
    if (!strength.valid) {
      throw new BadRequestException(strength.message ?? 'Password is not strong enough');
    }

    const verificationToken = generateUniqueToken(32);
    const user = await userRepository.create({
      name: input.name,
      email: input.email.toLowerCase(),
      password: input.password,
      phone: input.phone || undefined,
      role: Role.OPERATOR,
      isEmailVerified: false,
      emailVerificationToken: hashToken(verificationToken),
      emailVerificationExpiresAt: addHours(24)
    });

    EventBus.emit(DomainEvents.USER_CREATED, { userId: user._id.toString(), email: user.email });

    await emailService.sendVerificationEmail({
      email: user.email,
      name: user.name,
      link: `${env.clientUrl}/verify-email?token=${verificationToken}`
    });

    Logger.info(`New user registered: ${user.email} from ${context.ip ?? 'unknown'}`);
    return { user };
  },

  async verifyEmail(token: string): Promise<void> {
    const user = await userRepository.findByVerificationToken(hashToken(token));
    if (!user) {
      throw new BadRequestException('Verification link is invalid or has expired');
    }

    await userRepository.updateById(user._id.toString(), {
      isEmailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpiresAt: null
    });

    EventBus.emit(DomainEvents.EMAIL_VERIFIED, { userId: user._id.toString() });
  },

  async resendVerification(email: string): Promise<void> {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new NotFoundException('User');
    }
    if (user.isEmailVerified) {
      throw new ConflictException('Email is already verified');
    }

    const verificationToken = generateUniqueToken(32);
    await userRepository.updateById(user._id.toString(), {
      emailVerificationToken: hashToken(verificationToken),
      emailVerificationExpiresAt: addHours(24)
    });

    await emailService.sendVerificationEmail({
      email: user.email,
      name: user.name,
      link: `${env.clientUrl}/verify-email?token=${verificationToken}`
    });
  },

  async login(input: LoginInput, context: SessionContext): Promise<{ user: IUser; tokens: TokenBundle }> {
    const user = await userRepository.findByEmail(input.email, true);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const now = new Date();
    if (user.lockedUntil && user.lockedUntil > now) {
      throw new UnauthorizedException(
        `Account locked. Try again after ${user.lockedUntil.toISOString()}`
      );
    }

    if (!user.isActive) {
      throw new UnauthorizedException('This account has been disabled');
    }

    const passwordOk = await user.comparePassword(input.password);
    if (!passwordOk) {
      await this.registerFailedAttempt(user);
      EventBus.emit(DomainEvents.LOGIN_FAILED, { userId: user._id.toString(), email: user.email });
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isEmailVerified) {
      await userRepository.updateById(user._id.toString(), {
        lastLoginAt: null
      });
      throw new UnauthorizedException('Please verify your email before signing in');
    }

    await userRepository.updateById(user._id.toString(), {
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: now,
      lastLoginIp: context.ip
    });

    const tokens = await this.createSession(user, context);

    EventBus.emit(DomainEvents.USER_LOGGED_IN, { userId: user._id.toString(), sessionId: tokens.sessionId });

    void auditService.log({
      action: AuditAction.LOGIN,
      entity: EntityName.USER,
      entityId: user._id.toString(),
      metadata: { ip: context.ip, userAgent: context.userAgent },
      req: undefined
    });

    return { user, tokens };
  },

  async registerFailedAttempt(user: IUser): Promise<void> {
    const attempts = user.failedLoginAttempts + 1;
    const shouldLock = attempts >= env.security.loginMaxAttempts;

    if (shouldLock) {
      const lockedUntil = addMinutes(new Date(), env.security.loginLockDurationMin);
      await userRepository.updateById(user._id.toString(), {
        failedLoginAttempts: 0,
        lockedUntil
      });
      EventBus.emit(DomainEvents.USER_LOCKED, {
        userId: user._id.toString(),
        lockedUntil: lockedUntil.toISOString()
      });
      return;
    }

    await userRepository.updateById(user._id.toString(), {
      failedLoginAttempts: attempts
    });
  },

  async createSession(user: IUser, context: SessionContext): Promise<TokenBundle> {
    const sessionId = generateUniqueToken(16);
    const tokens = buildTokens(user, sessionId);

    await sessionRepository.create({
      userId: user._id,
      tokenHash: hashToken(tokens.refreshToken),
      previousTokenHash: null,
      userAgent: context.userAgent,
      ip: context.ip,
      expiresAt: addDays(new Date(), 7),
      lastUsedAt: new Date()
    });

    return { ...tokens, sessionId };
  },

  async refreshToken(refreshToken: string, context: SessionContext): Promise<{ user: IUser; tokens: TokenBundle }> {
    jwtService.verifyRefreshToken(refreshToken);
    const tokenHash = hashToken(refreshToken);

    const session = await sessionRepository.findActiveByTokenHash(tokenHash);
    if (!session) {
      throw new UnauthorizedException('Invalid refresh token', 'INVALID_REFRESH_TOKEN');
    }

    if (session.revokedAt) {
      throw new UnauthorizedException('Session has been revoked', 'SESSION_REVOKED');
    }

    if (session.previousTokenHash && session.previousTokenHash === tokenHash) {
      await sessionRepository.revokeAllByUser(session.userId);
      Logger.warn(
        `Refresh token reuse detected for user ${session.userId.toString()}; all sessions revoked`
      );
      throw new UnauthorizedException('Refresh token reuse detected', 'TOKEN_REUSE');
    }

    if (session.expiresAt.getTime() < Date.now()) {
      await sessionRepository.revokeById(session.userId, session._id.toString());
      throw new UnauthorizedException('Refresh token has expired', 'REFRESH_EXPIRED');
    }

    const user = await userRepository.findByIdActive(session.userId.toString());
    if (!user || !user.isActive) {
      throw new UnauthorizedException('User account is unavailable');
    }

    const nextSessionId = generateUniqueToken(16);
    const tokens: TokenBundle = {
      ...buildTokens(user, nextSessionId),
      sessionId: nextSessionId
    };

    const newHash = hashToken(tokens.refreshToken);
    session.previousTokenHash = session.tokenHash;
    session.tokenHash = newHash;
    session.expiresAt = addDays(new Date(), 7);
    session.lastUsedAt = new Date();
    session.userAgent = context.userAgent ?? session.userAgent;
    session.ip = context.ip ?? session.ip;
    await session.save();

    EventBus.emit(DomainEvents.AUTH_TOKEN_REFRESHED, { userId: user._id.toString() });

    return { user, tokens };
  },

  async logout(user: AuthUser, refreshToken: string | undefined): Promise<void> {
    if (refreshToken) {
      try {
        const claims = jwtService.verifyRefreshToken(refreshToken);
        await sessionRepository.revokeByTokenHash(hashToken(refreshToken));
        EventBus.emit(DomainEvents.AUTH_LOGOUT, {
          userId: claims.sub,
          sessionId: claims.sessionId
        });
      } catch {
        Logger.warn('Logout attempted with invalid refresh token');
      }
    }

    if (user.jti && user.exp) {
      const ttl = Math.max(user.exp - Math.floor(Date.now() / 1000), 0);
      if (ttl > 0) {
        await tokenDenylist.add(user.jti, ttl);
      }
    }

    void auditService.log({
      user,
      action: AuditAction.LOGOUT,
      entity: EntityName.USER,
      entityId: user.id
    });
  },

  async logoutAll(user: AuthUser, refreshToken: string | undefined): Promise<void> {
    await sessionRepository.revokeAllByUser(user.id);
    if (user.jti && user.exp) {
      const ttl = Math.max(user.exp - Math.floor(Date.now() / 1000), 0);
      if (ttl > 0) {
        await tokenDenylist.add(user.jti, ttl);
      }
    }
    if (refreshToken) {
      await sessionRepository.revokeByTokenHash(hashToken(refreshToken));
    }
    EventBus.emit(DomainEvents.AUTH_LOGOUT, { userId: user.id });
  },

  async forgotPassword(email: string): Promise<void> {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      Logger.info(`Password reset requested for unknown email: ${email}`);
      return;
    }

    const resetToken = generateUniqueToken(32);
    await userRepository.updateById(user._id.toString(), {
      resetPasswordToken: hashToken(resetToken),
      resetPasswordExpiresAt: addHours(1)
    });

    EventBus.emit(DomainEvents.PASSWORD_RESET_REQUESTED, { userId: user._id.toString() });

    await emailService.sendPasswordResetEmail({
      email: user.email,
      name: user.name,
      link: `${env.clientUrl}/reset-password?token=${resetToken}`
    });
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const user = await userRepository.findByResetToken(hashToken(token));
    if (!user) {
      throw new BadRequestException('Password reset link is invalid or has expired');
    }

    const strength = passwordService.validateStrength(newPassword);
    if (!strength.valid) {
      throw new BadRequestException(strength.message ?? 'Password is not strong enough');
    }

    const sameAsOld = await user.comparePassword(newPassword);
    if (sameAsOld) {
      throw new BadRequestException('New password must be different from the current password');
    }

    const hashedPassword = await passwordService.hash(newPassword);
    await userRepository.updateById(user._id.toString(), {
      password: hashedPassword,
      resetPasswordToken: null,
      resetPasswordExpiresAt: null,
      failedLoginAttempts: 0,
      lockedUntil: null
    });

    await sessionRepository.revokeAllByUser(user._id);

    EventBus.emit(DomainEvents.PASSWORD_CHANGED, { userId: user._id.toString() });
    await emailService.sendPasswordChangedEmail(user.email, user.name);
  },

  async changePassword(user: AuthUser, input: ChangePasswordInput): Promise<void> {
    const current = await userRepository.findByIdActive(user.id, true);
    if (!current) {
      throw new NotFoundException('User');
    }

    const ok = await current.comparePassword(input.oldPassword);
    if (!ok) {
      throw new BadRequestException('Current password is incorrect');
    }

    if (input.oldPassword === input.newPassword) {
      throw new BadRequestException('New password must be different from the current password');
    }

    const strength = passwordService.validateStrength(input.newPassword);
    if (!strength.valid) {
      throw new BadRequestException(strength.message ?? 'Password is not strong enough');
    }

    const hashedPassword = await passwordService.hash(input.newPassword);
    await userRepository.updateById(user.id, {
      password: hashedPassword,
      failedLoginAttempts: 0,
      lockedUntil: null
    });

    await sessionRepository.revokeAllByUser(user.id);
    EventBus.emit(DomainEvents.PASSWORD_CHANGED, { userId: user.id });

    await emailService.sendPasswordChangedEmail(current.email, current.name);
    void auditService.log({
      user,
      action: AuditAction.UPDATE,
      entity: EntityName.USER,
      entityId: user.id,
      metadata: { change: 'password' }
    });
  },

  async sendOtp(email: string, purpose: string): Promise<void> {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new NotFoundException('User');
    }

    const { otp } = await otpService.generate(purpose, email);
    await emailService.sendOtpEmail(user.email, user.name, otp);
  },

  async verifyOtp(email: string, purpose: string, otp: string): Promise<void> {
    await otpService.verify(purpose, email, otp);
  },

  async listSessions(userId: string) {
    return sessionRepository.listActiveByUser(userId);
  },

  async revokeSession(userId: string, sessionId: string): Promise<boolean> {
    const revoked = await sessionRepository.revokeById(userId, sessionId);
    if (!revoked) {
      throw new NotFoundException('Session');
    }
    return true;
  }
};

function addHours(hours: number): Date {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

export function refreshTokenTtlMs(): number {
  return refreshTtlMs();
}
