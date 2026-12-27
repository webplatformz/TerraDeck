export function DirectionArrow({ direction }: { direction: number }) {
  return (
    <svg className="direction-arrow" viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
      <path d="M16 3 28 15 24.5 18.5 18.5 12.5 18.5 29 13.5 29 13.5 12.5 7.5 18.5 4 15Z"
        transform={`rotate(${direction * 45} 16 16)`} fill="currentColor" />
    </svg>
  )
}
