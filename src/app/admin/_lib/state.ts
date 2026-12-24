/** What every admin server action returns. Shared by server and client. */
export type FormState = {
  ok?: boolean;
  message?: string;
  /** Field name -> problem. */
  errors?: Record<string, string>;
  /** Where the browser goes next. */
  to?: string;
};
export type Action = (prev: FormState, fd: FormData) => Promise<FormState>;
export const done = (message: string, to?: string): FormState => ({ ok: true, message, to });
export const fail = (message: string, errors?: Record<string, string>): FormState => ({ ok: false, message, errors });
