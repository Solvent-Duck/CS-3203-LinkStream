/**
 * Where to go after signing in: the `next` query parameter when it is a path
 * on this site, otherwise the dashboard. Absolute and protocol-relative URLs
 * (//evil.example) are ignored so the parameter cannot redirect off-site.
 */
export function safeNextPath(search: string = window.location.search): string {
  const next = new URLSearchParams(search).get("next");
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return "/dashboard";
  }
  return next;
}

/** The login URL that returns to the current page afterwards. */
export function loginUrlForCurrentPage(): string {
  const here = window.location.pathname + window.location.search;
  return `/login?next=${encodeURIComponent(here)}`;
}
