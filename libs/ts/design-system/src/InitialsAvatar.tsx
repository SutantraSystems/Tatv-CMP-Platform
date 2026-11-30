import { initials } from './format';

/** Round avatar with a person's initials. */
export function InitialsAvatar({ name, size = 'md', className }: { name?: string; size?: 'sm' | 'md'; className?: string }) {
  return (
    <span className={`initials-avatar initials-avatar--${size}${className ? ` ${className}` : ''}`} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
