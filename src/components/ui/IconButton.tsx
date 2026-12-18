import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
  variant?: 'ghost' | 'filled' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

const sizes = { sm: 'h-8 w-8', md: 'h-9 w-9', lg: 'h-11 w-11' };
const variants = {
  ghost: 'text-muted hover:bg-field hover:text-text',
  filled: 'bg-field text-text hover:bg-field-hover',
  danger: 'bg-field text-danger hover:bg-danger/15',
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, children, variant = 'ghost', size = 'md', className = '', type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      className={`inline-flex shrink-0 items-center justify-center rounded-xl transition-colors duration-150 ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});
