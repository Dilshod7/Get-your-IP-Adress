export const DOC_KINDS = ['license', 'insurance', 'photo'] as const
export type DocKind = (typeof DOC_KINDS)[number]

export const DOC_LABELS: Record<DocKind, string> = {
  license: 'Haydovchilik guvohnomasi',
  insurance: 'Sug‘urta',
  photo: 'Shaxsiy rasm',
}

export const MAX_DOC_BYTES = 4 * 1024 * 1024

export type DocMime = 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf'

/** Detects the real file type from its first bytes; the browser-supplied type is never trusted. */
export function sniffMime(b: Uint8Array): DocMime | null {
  if (b.length < 12) return null
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png'
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp'
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return 'application/pdf'
  return null
}

export function isDocKind(v: unknown): v is DocKind {
  return typeof v === 'string' && (DOC_KINDS as readonly string[]).includes(v)
}
