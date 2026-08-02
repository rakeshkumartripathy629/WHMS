declare module 'express-mongo-sanitize' {
  interface SanitizeOptions {
    replaceWith?: string;
    onSanitize?: (key: string, value: unknown) => void;
    dryRun?: boolean;
  }

  function mongoSanitize(options?: SanitizeOptions): (req: import('express').Request, _res: import('express').Response, next: import('express').NextFunction) => void;

  namespace mongoSanitize {
    function sanitize<T = unknown>(value: T, options?: SanitizeOptions): T;
    function has<T = unknown>(value: T): boolean;
  }

  export = mongoSanitize;
}
