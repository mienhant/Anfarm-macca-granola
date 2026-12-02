import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * Trích xuất nguyên văn mã lỗi và thông báo tiếng Anh từ Supabase/PostgREST error.
 */
export function formatSupabaseError(err: unknown): string {
  if (err && typeof err === 'object') {
    const e = err as {
      code?: string;
      message?: string;
      details?: string | null;
      hint?: string | null;
    };

    const parts: string[] = [];
    if (e.code) parts.push(`Code: ${e.code}`);
    if (e.message) parts.push(e.message);
    if (e.details) parts.push(`Details: ${e.details}`);
    if (e.hint) parts.push(`Hint: ${e.hint}`);

    if (parts.length > 0) {
      return parts.join(' | ');
    }
  }

  if (err instanceof Error) {
    return err.message;
  }

  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}
