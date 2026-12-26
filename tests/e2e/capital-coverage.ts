const representativeCapitals = new Set([
  'ch', 'fr', 'es', 'dk', 'no', 'ug', 'cn', 'jp', 'mz', 'ec', 'nz',
])

export function includeCapital(id: string): boolean {
  return process.env.E2E_ALL_CAPITALS === '1' || representativeCapitals.has(id)
}
