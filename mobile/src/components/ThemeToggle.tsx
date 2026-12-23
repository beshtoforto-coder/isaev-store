interface ThemeToggleProps {
  theme: 'dark' | 'light'
  onToggle: () => void
  className?: string
}

export function ThemeToggle({ theme, onToggle, className = '' }: ThemeToggleProps) {
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
      onClick={onToggle}
      className={`relative inline-flex h-10 w-[64px] shrink-0 cursor-pointer items-center rounded-full border p-1 transition-colors duration-300 outline-none focus-visible:ring-2 focus-visible:ring-[#ff6b4a] ${
        isDark
          ? 'border-white/15 bg-black/35 shadow-[inset_0_2px_6px_rgba(0,0,0,0.45)]'
          : 'border-black/10 bg-black/[0.07] shadow-[inset_0_2px_5px_rgba(29,27,25,0.12),inset_0_-1px_2px_rgba(255,255,255,0.85)]'
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className={`flex size-8 items-center justify-center rounded-full transition-transform duration-300 ease-out ${
          isDark
            ? 'translate-x-6 bg-[#262830] text-[#ff6b4a] shadow-[0_3px_10px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.22)]'
            : 'translate-x-0 bg-white text-[#e85d3f] shadow-[0_3px_10px_rgba(29,27,25,0.16),inset_0_1px_1px_rgba(255,255,255,1)]'
        }`}
      >
        {isDark ? (
          <svg
            className="size-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
          </svg>
        ) : (
          <svg
            className="size-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
          </svg>
        )}
      </span>
    </button>
  )
}
