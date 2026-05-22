'use client';
import { useState, useEffect } from 'react';

export type Platform = 'mac' | 'windows' | 'linux';

export function usePlatform(): Platform {
  const [platform, setPlatform] = useState<Platform>('windows');

  useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes('mac')) setPlatform('mac');
    else if (ua.includes('linux')) setPlatform('linux');
    else setPlatform('windows');
  }, []);

  return platform;
}

export function useModifierKey(): string {
  const platform = usePlatform();
  return platform === 'mac' ? '⌘' : 'Ctrl';
}

export function formatShortcut(keys: string[], platform?: Platform): string {
  const mod = platform === 'mac' ? '⌘' : 'Ctrl';
  return keys
    .map((k) => {
      if (k === 'mod') return mod;
      if (k === 'shift') return platform === 'mac' ? '⇧' : 'Shift';
      if (k === 'alt') return platform === 'mac' ? '⌥' : 'Alt';
      if (k === 'enter') return '↵';
      if (k === '\\') return '\\';
      return k.toUpperCase();
    })
    .join(' ');
}
