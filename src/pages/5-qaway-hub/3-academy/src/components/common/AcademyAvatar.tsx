import { useState } from 'react'

export type AcademyAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
export type AcademyAvatarTone = 'primary' | 'amber' | 'rose' | 'emerald' | 'surface'

const SIZE_CLASSES: Record<AcademyAvatarSize, string> = {
  xs: 'h-6 w-6 text-xs',
  sm: 'h-8 w-8 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-10 w-10 text-sm',
  xl: 'h-12 w-12 text-base',
  '2xl': 'h-20 w-20 text-2xl',
}

const TONE_CLASSES: Record<AcademyAvatarTone, string> = {
  primary: 'border-primary-100 bg-primary-50 text-primary-700',
  amber: 'border-amber-200/80 bg-amber-50 text-amber-700',
  rose: 'border-rose-200/80 bg-rose-50 text-rose-700',
  emerald: 'border-emerald-200/80 bg-emerald-50 text-emerald-700',
  surface: 'border-surface-200 bg-surface-100 text-surface-700',
}

export function getAvatarInitials(name?: string | null, fallback = '?'): string {
  const clean = (name || '').trim()
  if (!clean) return fallback
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
  }
  return (parts[0]?.slice(0, 2) || fallback).toUpperCase()
}

interface AcademyAvatarProps {
  src?: string | null
  name?: string | null
  alt?: string
  size?: AcademyAvatarSize
  tone?: AcademyAvatarTone
  className?: string
  fallback?: string
}

export default function AcademyAvatar({
  src,
  name,
  alt,
  size = 'md',
  tone = 'primary',
  className = '',
  fallback = '?',
}: AcademyAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const cleanSrc = src?.trim() || null
  const showImage = Boolean(cleanSrc) && failedSrc !== cleanSrc
  const initials = getAvatarInitials(name, fallback)

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border font-bold select-none ${SIZE_CLASSES[size]} ${TONE_CLASSES[tone]} ${className}`}
    >
      {showImage ? (
        <img
          src={cleanSrc!}
          alt={alt || name || 'Avatar'}
          className="h-full w-full object-cover"
          onError={() => setFailedSrc(cleanSrc)}
        />
      ) : (
        initials
      )}
    </span>
  )
}
