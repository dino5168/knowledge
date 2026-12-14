import { useRouteLoaderData } from 'react-router'
import type { Manifest } from './types'

export const ROOT_ROUTE_ID = 'root'

/**
 * Read the manifest loaded by the root route.
 *
 * Returns:
 *   The manifest; always present below the root route because its loader must resolve first.
 *
 * Raises:
 *   Error: If used outside the root route tree (programming error).
 */
export function useManifest(): Manifest {
  const data = useRouteLoaderData(ROOT_ROUTE_ID) as Manifest | undefined
  if (!data) throw new Error('useManifest must be used under the root route')
  return data
}
