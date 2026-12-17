import type { ComponentProps } from 'react'

// Only the standalone build defines the map. The regular app keeps cacheable URLs.
declare const __HCID_IMAGES__: Record<string, string>
const embedded = typeof __HCID_IMAGES__ === 'undefined' ? undefined : __HCID_IMAGES__

export function Asset({ src, ...props }: ComponentProps<'img'> & { src: string }) {
  return <img {...props} src={embedded?.[src] ?? src} />
}
