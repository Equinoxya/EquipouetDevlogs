// Helpers for server actions and the forms that call them.
export type FormState = {
  ok?: boolean;
  message?: string;
  // Shown with a copy button.
  link?: string;
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isUuid = (v: string) => UUID.test(v);

const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
export const isEmail = (v: string) => v.length <= 254 && EMAIL.test(v);

// FormData values can be File objects: only keep strings.
export const field = (formData: FormData, key: string) => {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim() : "";
};

// Passwords are kept exactly as typed.
export const rawField = (formData: FormData, key: string) => {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
};

// Postgres error code: unique constraint violated.
export const DUPLICATE = "23505";
