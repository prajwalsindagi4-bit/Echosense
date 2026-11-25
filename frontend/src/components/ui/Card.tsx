import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
  glow?: 'primary' | 'secondary' | 'success';
}

export function Card({ children, className = '', hover = false, onClick, glow }: CardProps) {
  const glowClasses: Record<string, string> = {
    primary: 'glow-primary',
    secondary: 'glow-secondary',
    success: 'glow-success',
  };

  return (
    <div
      onClick={onClick}
      className={`bg-bg-card border border-border rounded-xl p-5
        ${hover ? 'hover:border-border-hover hover:bg-bg-elevated cursor-pointer transition-all duration-200' : ''}
        ${glow ? glowClasses[glow] : ''}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}`}
    >
      {children}
    </div>
  );
}

