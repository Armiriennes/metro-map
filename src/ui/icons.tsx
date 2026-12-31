/** Petites icônes dessinées à la main. Sans `label`, elles sont ignorées par les lecteurs d'écran. */
import type { ReactNode } from 'react';

interface IconProps {
  viewBox: string;
  width: number;
  label?: string;
  children: ReactNode;
}

function Icon({ viewBox, width, label, children }: IconProps) {
  const [, , boxWidth, boxHeight] = viewBox.split(' ').map(Number);

  return (
    <svg
      viewBox={viewBox}
      width={width}
      height={(width * boxHeight) / boxWidth}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flex: 'none' }}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {children}
    </svg>
  );
}

export function CloseIcon() {
  return (
    <Icon viewBox="0 0 16 16" width={13}>
      <path d="M3 3l10 10M13 3 3 13" />
    </Icon>
  );
}

export function SearchIcon() {
  return (
    <Icon viewBox="0 0 20 20" width={17}>
      <circle cx="9" cy="9" r="6" />
      <path d="M13.5 13.5 18 18" />
    </Icon>
  );
}

export function ChevronIcon({ width = 7 }: { width?: number }) {
  return (
    <Icon viewBox="0 0 8 14" width={width}>
      <path d="M1 1l6 6-6 6" />
    </Icon>
  );
}

/** Un trajet, du départ (cercle vide) à l'arrivée (cercle plein). */
export function TripIcon() {
  return (
    <Icon viewBox="0 0 20 20" width={18}>
      <circle cx="4.5" cy="4" r="2.5" />
      <circle cx="15.5" cy="16" r="2.5" fill="currentColor" />
      <path d="M7 4h6a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h6" />
    </Icon>
  );
}

/** Un trajet sans détour. */
export function DirectIcon() {
  return (
    <Icon viewBox="0 0 16 16" width={14}>
      <circle cx="3.5" cy="8" r="2.5" />
      <circle cx="12.5" cy="8" r="2.5" fill="currentColor" />
      <path d="M6 8h4" />
    </Icon>
  );
}

/** Viseur : suivre un joueur. */
export function TargetIcon() {
  return (
    <Icon viewBox="0 0 16 16" width={14}>
      <circle cx="8" cy="8" r="4.5" />
      <path d="M8 1v2.5M8 12.5V15M1 8h2.5M12.5 8H15" />
    </Icon>
  );
}

export function SwapIcon() {
  return (
    <Icon viewBox="0 0 16 18" width={14}>
      <path d="M4.5 16V2M1.5 5l3-3 3 3M11.5 2v14M8.5 13l3 3 3-3" />
    </Icon>
  );
}

export function WalkIcon({ width }: { width: number }) {
  return (
    <Icon viewBox="0 0 16 22" width={width} label="À pied">
      <circle cx="9" cy="2.6" r="1.6" fill="currentColor" stroke="none" />
      <path d="M8.5 7 7 13l3.5 3 1 5M7 13l-1 4-3 4M8.5 7l-4 2.5L4 13M8.5 7l2 3.5L14 12" />
    </Icon>
  );
}

/** Le personnage prend la couleur --icon-cutout, blanche par défaut. */
export function AccessibleIcon({ width }: { width: number }) {
  return (
    <Icon viewBox="0 0 16 16" width={width} label="Accessible PMR">
      <rect width="16" height="16" rx="2" fill="currentColor" stroke="none" />
      <circle cx="7" cy="3.2" r="1.2" fill="var(--icon-cutout, white)" stroke="none" />
      <path
        d="M7 5.2v3.6h3.4l1.6 3M7 6.8h2.6M5.6 7.6a3 3 0 1 0 4 3.8"
        stroke="var(--icon-cutout, white)"
        strokeWidth={1.5}
      />
    </Icon>
  );
}
