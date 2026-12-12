import type { PostgrestError } from "@supabase/supabase-js";
import { ConflictError, NotFoundError } from "@/lib/errors";

const UNIQUE_VIOLATION = "23505";

interface QueryResult {
  data: unknown;
  error: PostgrestError | null;
}

export class DatabaseError extends Error {
  constructor(operation: string, error: PostgrestError) {
    super(`${operation} falló: ${error.message} (${error.code})`);
    this.name = "DatabaseError";
  }
}

export function assertOk(result: Pick<QueryResult, "error">, operation: string): void {
  if (result.error) throw new DatabaseError(operation, result.error);
}

export function rowsOf<T>(result: QueryResult, operation: string): T[] {
  assertOk(result, operation);
  return (result.data ?? []) as T[];
}

export function rowOf<T>(result: QueryResult, operation: string, notFoundMessage: string): T {
  assertOk(result, operation);
  if (result.data === null || result.data === undefined) throw new NotFoundError(notFoundMessage);
  return result.data as T;
}

/** Turns a unique-constraint violation into a ConflictError with a friendly message. */
export function rowOrConflict<T>(result: QueryResult, operation: string, conflictMessage: string): T {
  if (result.error?.code === UNIQUE_VIOLATION) throw new ConflictError(conflictMessage);
  return rowOf<T>(result, operation, `${operation}: sin resultado`);
}
