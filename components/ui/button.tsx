'use client';
import { forwardRef, ButtonHTMLAttributes } from 'react';
import { motion } from 'framer-motion';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'ghost' | 'outline' | 'destructive' | 'accent';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

const variants = {
  default: 'bg-white/10 text-white hover:bg-white/20 border border-white/10',
  ghost: 'bg-transparent text-white/70 hover:text-white hover:bg-white/10',
  outline: 'bg-transparent text-white/70 hover:text-white border border-white/20 hover:border-white/40',
  destructive: 'bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/20',
  accent: 'bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 border border-cyan-500/20',
};

const sizes = {
  sm: 'px-2.5 py-1 text-xs',
  md: 'px-3.5 py-2 text-sm',
  lg: 'px-5 py-2.5 text-base',
  icon: 'p-2',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'default', size = 'md', children, ...props }, ref) => (
    <motion.button
      ref={ref}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors backdrop-blur-sm disabled:opacity-50 disabled:pointer-events-none ${variants[variant]} ${sizes[size]} ${className}`}
      {...(props as any)}
    >
      {children}
    </motion.button>
  )
);
Button.displayName = 'Button';
