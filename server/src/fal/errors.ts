const MAX_DETAIL = 200;

/** Drops links and long tokens (signed URLs, keys) from a provider message, so it is safe to log. */
const redact = (text: string): string =>
  text
    .replace(/https?:\/\/\S+/gi, '[url]')
    .replace(/[A-Za-z0-9_\-:]{24,}/g, '[token]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_DETAIL);

/** `detail` of a fal error body: a string, or validation issues of which only the messages are kept (never the input). */
function detailOf(body: unknown): string {
  const detail = (body as { detail?: unknown } | null | undefined)?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail.map((d) => (d as { msg?: unknown } | null)?.msg).filter((m) => typeof m === 'string').join('; ');
  return '';
}

/** One log line for a failed fal call: error name, HTTP status and the provider's reason, without URLs, keys or inputs. */
export function describeFalError(e: unknown): string {
  const err = e as { name?: unknown; message?: unknown; status?: unknown; body?: unknown } | null | undefined;
  const name = typeof err?.name === 'string' ? err.name : 'Error';
  const status = typeof err?.status === 'number' ? ` ${err.status}` : '';
  // A zod error's message lists what it received, so only its name is logged.
  const reason = name === 'ZodError' ? '' : redact(detailOf(err?.body) || (typeof err?.message === 'string' ? err.message : ''));
  return `${name}${status}${reason ? `: ${reason}` : ''}`;
}
