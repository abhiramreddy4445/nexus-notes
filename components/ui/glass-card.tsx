'use client';
import { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}

export function GlassCard({ children, className = '', hover = false, onClick }: GlassCardProps) {
  const Component = hover ? motion.div : 'div';
  const props = hover
    ? {
        whileHover: { scale: 1.01, borderColor: 'rgba(255,255,255,0.2)' },
        transition: { duration: 0.2 },
      }
    : {};

  return (
    <Component
      onClick={onClick}
      className={`bg-white/[0.03] backdrop-blur-xl border border-white/[0.06] rounded-xl shadow-lg shadow-black/20 ${hover ? 'cursor-pointer' : ''} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}
