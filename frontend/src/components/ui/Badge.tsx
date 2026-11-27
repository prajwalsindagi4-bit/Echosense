import React from 'react';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'primary' | 'muted';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-white/[0.05] text-text-secondary border-white/10',
  success: 'bg-accent-primary/15 text-accent-primary border-accent-primary/35',
  warning: 'bg-accent-primary/12 text-accent-primary border-accent-primary/25',
  danger: 'bg-white/[0.04] text-text-muted border-white/10',
  info: 'bg-accent-primary/15 text-accent-primary border-accent-primary/35',
  primary: 'bg-accent-primary/15 text-accent-primary border-accent-primary/35',
  muted: 'bg-white/[0.04] text-text-muted border-white/10',
};

export function Badge({ children, variant = 'default', dot = false, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border
        ${variantClasses[variant]} ${className}`}
    >
      {dot && (
        <span className={`w-1.5 h-1.5 rounded-full ${
          variant === 'success' ? 'bg-success' :
          variant === 'warning' ? 'bg-warning' :
          variant === 'danger' ? 'bg-danger' :
          variant === 'info' ? 'bg-accent-secondary' :
          variant === 'primary' ? 'bg-accent-primary' :
          'bg-text-muted'
        }`} />
      )}
      {children}
    </span>
  );
}

