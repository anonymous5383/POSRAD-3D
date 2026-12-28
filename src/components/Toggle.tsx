export function Toggle({ on, label, change }: { on: boolean; label: string; change: () => void }) {
  return (
    <button className="switch" role="switch" aria-label={label} aria-checked={on} onClick={change}>
      <span />
    </button>
  )
}
