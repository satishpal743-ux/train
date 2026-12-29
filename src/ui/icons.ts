import type { HourKey } from '../data/trainData';

export function hourIconSvg(hour: HourKey): string {
  switch (hour) {
    case 'morning':
      return `<svg class="hour-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
        <path d="M3 13.5h14"/><path d="M6.5 13.5a3.5 3.5 0 0 1 7 0" fill="currentColor" fill-opacity="0.85"/>
        <path d="M10 4v2M4.8 7.5l1.4 1.4M15.2 7.5l-1.4 1.4"/>
      </svg>`;
    case 'sunset':
      return `<svg class="hour-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
        <path d="M3 13h14"/><path d="M6.2 13a3.8 3.8 0 0 1 7.6 0" fill="currentColor" fill-opacity="0.78"/>
        <path d="M5.5 16h9"/>
      </svg>`;
    case 'blue':
      return `<svg class="hour-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
        <path d="M2.5 12h15"/><path d="M6.5 12a3.5 3.5 0 0 1 7 0"/>
        <path d="M5 15.5h10" stroke-opacity="0.65"/>
      </svg>`;
    case 'night':
      return `<svg class="hour-icon" viewBox="0 0 20 20" fill="currentColor">
        <path d="M13.6 12.6A5.6 5.6 0 0 1 7.4 4.2a5.8 5.8 0 1 0 8.4 7.7c-.7.4-1.4.7-2.2.7Z"/>
      </svg>`;
  }
}

export function waveCutSvg(className = 'tk-stub-wave'): string {
  return `<svg class="${className}" viewBox="0 0 90 44" fill="none">
    <path d="M14 26 C24 8, 36 8, 46 24 C56 38, 68 38, 76 18" stroke="#183244" stroke-opacity="0.22" stroke-width="14" stroke-linecap="round"/>
    <path d="M14 26 C24 8, 36 8, 46 24 C56 38, 68 38, 76 18" stroke="#8aaac0" stroke-opacity="0.58" stroke-width="10" stroke-linecap="round"/>
    <path d="M14 26 C24 8, 36 8, 46 24 C56 38, 68 38, 76 18" stroke="#12212c" stroke-opacity="0.28" stroke-width="1.2" stroke-dasharray="3 2" stroke-linecap="round"/>
  </svg>`;
}

export function dateDotIcon(): string {
  return `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
    <circle cx="8" cy="7" r="2.2" fill="currentColor"/><path d="M2 12.5h12"/>
  </svg>`;
}
