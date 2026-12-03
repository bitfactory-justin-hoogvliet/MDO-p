/** Deep link that always shows the local demo data, so a demo can be started at any time. */
export const DEMO_PATH = '/demo-data'

/** True when the path is /demo-data (also under a sub path, with or without a trailing slash). */
export function isDemoPath(pathname: string): boolean {
  return pathname.replace(/\/+$/, '').endsWith(DEMO_PATH)
}
