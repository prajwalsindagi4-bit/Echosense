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
      className={`glass-surface rounded-2xl p-5
        ${hover ? 'glass-surface-hover cursor-pointer' : ''}
        ${glow ? glowClasses[glow] : ''}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}`}
    >
      {children}
    </div>
  );
}

