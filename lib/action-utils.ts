export type ActionState = {
  error?: string
  ok?: string
  credentials?: { email: string; password: string; name?: string }
}

export function str(fd: FormData, key: string) {
  const v = fd.get(key)
  return typeof v === 'string' ? v.trim() : ''
}

export function optStr(fd: FormData, key: string) {
  const v = str(fd, key)
  return v === '' ? null : v
}

export function optNum(fd: FormData, key: string) {
  const v = str(fd, key)
  if (v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}
