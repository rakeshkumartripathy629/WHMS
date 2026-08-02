export const APP_CONSTANTS = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  REFERENCE_PREFIX: {
    PURCHASE_ORDER: 'PO',
    SALES_ORDER: 'SO',
    TRANSFER: 'TRF',
    ADJUSTMENT: 'ADJ',
    RETURN: 'RET',
    RESERVATION: 'RSV',
    INVOICE: 'INV',
    PRODUCT: 'PRD',
    BATCH: 'BCH',
    WAREHOUSE: 'WH',
    CUSTOMER: 'CUS',
    SUPPLIER: 'SUP'
  },
  INVENTORY_DECIMAL_PLACES: 3,
  CURRENCY: 'USD',
  DATE_FORMAT: 'YYYY-MM-DD'
} as const;

export const MESSAGES = {
  AUTH: {
    LOGIN_SUCCESS: 'Login successful',
    LOGOUT_SUCCESS: 'Logged out successfully',
    REGISTERED: 'Registration successful, please verify your email',
    EMAIL_VERIFIED: 'Email verified successfully',
    VERIFICATION_LINK_SENT: 'Verification link sent',
    OTP_SENT: 'OTP sent successfully',
    OTP_VERIFIED: 'OTP verified successfully',
    PASSWORD_RESET_SENT: 'If the email exists, a reset link has been sent',
    PASSWORD_CHANGED: 'Password changed successfully',
    PASSWORD_RESET_SUCCESS: 'Password reset successful',
    TOKEN_REFRESHED: 'Token refreshed successfully',
    ACCOUNT_LOCKED: 'Account temporarily locked due to too many attempts',
    INVALID_CREDENTIALS: 'Invalid email or password',
    EMAIL_NOT_VERIFIED: 'Please verify your email before signing in',
    ACCOUNT_DISABLED: 'This account has been disabled'
  },
  COMMON: {
    FETCHED: 'Data fetched successfully',
    CREATED: 'Created successfully',
    UPDATED: 'Updated successfully',
    DELETED: 'Deleted successfully',
    NOT_FOUND: 'Resource not found'
  }
} as const;
