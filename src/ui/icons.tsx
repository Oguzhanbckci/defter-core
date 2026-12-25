interface IconProps {
  className?: string;
}

/**
 * Katmanlı kâğıt kenarlarını çağrıştıran DefterCore marka sembolü (tek renk mürekkep).
 */
export function LayeredNotebookMark({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect x="3" y="6" width="14" height="15" stroke="currentColor" strokeWidth="1.4" opacity="0.45" />
      <rect x="6" y="3" width="15" height="16" fill="var(--sidebar-bg, #14213d)" stroke="currentColor" strokeWidth="1.6" />
      <line x1="9.5" y1="8" x2="17.5" y2="8" stroke="currentColor" strokeWidth="1.6" />
      <line x1="9.5" y1="12" x2="15" y2="12" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg className={className} width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M2 6.2L4.7 9L10 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
    </svg>
  );
}

export function SearchIcon({ className }: IconProps) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="4.6" stroke="currentColor" strokeWidth="1.5" />
      <line x1="10.6" y1="10.6" x2="14" y2="14" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function PlusIcon({ className }: IconProps) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <line x1="8" y1="3" x2="8" y2="13" stroke="currentColor" strokeWidth="1.5" />
      <line x1="3" y1="8" x2="13" y2="8" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function TrashIcon({ className }: IconProps) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <line x1="2.5" y1="4.5" x2="13.5" y2="4.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6 4.5V2.8H10V4.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M4.2 4.5L4.8 13.2H11.2L11.8 4.5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function MenuIcon({ className }: IconProps) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <line x1="2.5" y1="4.5" x2="15.5" y2="4.5" stroke="currentColor" strokeWidth="1.6" />
      <line x1="2.5" y1="9" x2="15.5" y2="9" stroke="currentColor" strokeWidth="1.6" />
      <line x1="2.5" y1="13.5" x2="15.5" y2="13.5" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <line x1="3.5" y1="3.5" x2="12.5" y2="12.5" stroke="currentColor" strokeWidth="1.5" />
      <line x1="12.5" y1="3.5" x2="3.5" y2="12.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function AlertIcon({ className }: IconProps) {
  return (
    <svg className={className} width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.2" stroke="currentColor" strokeWidth="1.5" />
      <line x1="8" y1="4.5" x2="8" y2="8.8" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="8" cy="11.4" r="0.9" fill="currentColor" />
    </svg>
  );
}

export function LayersIcon({ className }: IconProps) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2.2L14 5.4L8 8.6L2 5.4L8 2.2Z" stroke="currentColor" strokeWidth="1.35" />
      <path d="M2 8.2L8 11.4L14 8.2" stroke="currentColor" strokeWidth="1.35" />
      <path d="M2 10.9L8 14.1L14 10.9" stroke="currentColor" strokeWidth="1.35" />
    </svg>
  );
}

export function ChevronDownIcon({ className }: IconProps) {
  return (
    <svg className={className} width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3.5 6L8 10.5L12.5 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
    </svg>
  );
}
