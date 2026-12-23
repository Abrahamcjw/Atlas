import type { CSSProperties } from 'react';

export type NoticeTone = 'info' | 'warn' | 'error';
export type ButtonVariant =
  | 'primary'
  | 'primaryBlock'
  | 'secondary'
  | 'secondaryCompact'
  | 'danger'
  | 'dangerCompact'
  | 'icon';

export const panelAsideStyle: CSSProperties = {
  position: 'fixed',
  top: 52,
  right: 12,
  bottom: 128,
  width: 430,
  maxWidth: 'calc(100vw - 24px)',
  background: '#ffffff',
  border: '1px solid var(--border)',
  borderRadius: 6,
  boxShadow: '0 8px 28px rgba(15, 23, 42, 0.14)',
  zIndex: 22,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
};

export const panelHeaderStyle: CSSProperties = {
  padding: '10px 14px',
  borderBottom: '1px solid var(--border)',
  background: '#f8fafc',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
};

export const exportLinkStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  fontSize: 11.5,
  padding: '4px 8px',
  borderRadius: 4,
  border: '1px solid var(--border)',
  background: '#ffffff',
  color: 'var(--ink)',
  textDecoration: 'none',
};

export const tabsBarStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr 1fr',
  borderBottom: '1px solid var(--border)',
  background: '#ffffff',
};

export function tabButtonStyle(active: boolean): CSSProperties {
  return {
    height: 34,
    border: 'none',
    borderBottom: active ? '2px solid #25589c' : '2px solid transparent',
    background: active ? '#f8fafc' : '#ffffff',
    color: active ? '#1d4ed8' : 'var(--muted)',
    fontSize: 11.5,
    fontWeight: active ? 700 : 500,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    cursor: 'pointer',
  };
}

export function noticeBannerStyle(tone: NoticeTone): CSSProperties {
  return {
    padding: '7px 12px',
    fontSize: 11.5,
    display: 'flex',
    alignItems: 'flex-start',
    gap: 6,
    background: tone === 'error' ? '#fef2f2' : tone === 'warn' ? '#fffbeb' : '#f0fdf4',
    color: tone === 'error' ? '#991b1b' : tone === 'warn' ? '#92400e' : '#166534',
    borderBottom: '1px solid var(--border)',
  };
}

export const deleteBlockedStyle: CSSProperties = {
  padding: '8px 12px',
  background: '#fffbeb',
  borderBottom: '1px solid #fde68a',
  fontSize: 11.5,
  color: '#92400e',
};

export const panelBodyStyle: CSSProperties = {
  flex: 1,
  overflowY: 'auto',
  padding: '12px 14px',
  fontSize: 12,
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
};

export function cardStyle(tone: 'default' | 'highlight' = 'default'): CSSProperties {
  return {
    padding: '10px 12px',
    background: tone === 'highlight' ? '#eff6ff' : '#f8fafc',
    border: tone === 'highlight' ? '1px solid #bfdbfe' : '1px solid var(--border)',
    borderRadius: 5,
  };
}

export const cardTitleStyle: CSSProperties = {
  fontSize: 11.5,
  fontWeight: 700,
  color: 'var(--ink)',
  marginBottom: 8,
};

export function inputStyle(size: 'default' | 'compact' = 'default'): CSSProperties {
  return {
    flex: 1,
    minWidth: 0,
    height: size === 'compact' ? 24 : 28,
    padding: '0 8px',
    border: '1px solid #cbd5e1',
    borderRadius: 4,
    background: '#ffffff',
    fontSize: size === 'compact' ? 11 : 12,
  };
}

export function itemCardStyle(density: 'default' | 'compact' | 'citation' = 'default'): CSSProperties {
  return {
    padding: density === 'default' ? '7px 9px' : '6px 8px',
    background: '#ffffff',
    border: '1px solid var(--border)',
    borderRadius: 4,
    ...(density === 'citation' ? { fontSize: 11.5 } : {}),
  };
}

export const emptyHintStyle: CSSProperties = {
  fontSize: 11.5,
  color: 'var(--muted)',
};

export function buttonStyle(variant: ButtonVariant, dimmed = false): CSSProperties {
  if (variant === 'icon') {
    return {
      border: 'none',
      background: 'transparent',
      color: 'var(--muted)',
      cursor: 'pointer',
    };
  }
  if (variant === 'primary' || variant === 'primaryBlock') {
    return {
      height: 28,
      padding: '0 10px',
      border: 'none',
      borderRadius: 4,
      background: '#25589c',
      color: '#ffffff',
      fontSize: 11.5,
      fontWeight: 600,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: variant === 'primaryBlock' ? 'center' : 'flex-start',
      gap: 4,
      opacity: dimmed ? 0.5 : 1,
      cursor: 'pointer',
    };
  }
  const compact = variant === 'secondaryCompact' || variant === 'dangerCompact';
  const danger = variant === 'danger' || variant === 'dangerCompact';
  return {
    height: compact ? 22 : 24,
    padding: '0 8px',
    border: '1px solid var(--border)',
    borderRadius: 4,
    background: '#ffffff',
    color: danger ? '#b91c1c' : 'var(--ink)',
    fontSize: 11,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 3,
    cursor: 'pointer',
  };
}
