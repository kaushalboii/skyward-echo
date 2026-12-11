(() => {
  const ICONS = {
    crest: `
      <svg viewBox="0 0 64 64" class="se-crest-svg" aria-hidden="true">
        <defs>
          <linearGradient id="seCrestGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fff5d9"/>
            <stop offset="100%" stop-color="#dfb162"/>
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="27" fill="none" stroke="#f6dfae" stroke-opacity="0.28" stroke-width="1.4" stroke-dasharray="4 4"/>
        <circle cx="32" cy="32" r="21" fill="none" stroke="#9ff5d8" stroke-opacity="0.35" stroke-width="1.3"/>
        <path d="M32 4 L34.5 9 L32 11.5 L29.5 9 Z" fill="#f6dfae"/>
        <path d="M18 40 L32 19 L46 40" fill="none" stroke="url(#seCrestGold)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M23 46 L32 32.5 L41 46" fill="none" stroke="#9ff5d8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.85"/>
        <path d="M32 25 L36.5 32 L32 39 L27.5 32 Z" fill="#fffaf0"/>
        <circle cx="50" cy="14" r="2" fill="#eef0ff"/>
        <circle cx="14" cy="19" r="1.4" fill="#9ff5d8"/>
      </svg>
    `,
    play: `
      <svg viewBox="0 0 24 24" class="se-ico-solid se-flip" aria-hidden="true">
        <path d="M7.5 4.8c0-.9 1-1.45 1.8-.98l11.2 6.7c.75.45.75 1.52 0 1.96l-11.2 6.7c-.8.47-1.8-.08-1.8-.98V4.8z"/>
      </svg>
    `,
    duel: `
      <svg viewBox="0 0 24 24" class="se-ico" aria-hidden="true">
        <path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/>
        <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/>
        <path d="M16.5 10.5a2.8 2.8 0 1 0 0-5.6"/>
        <path d="M17.5 14.2c2.5.6 4.2 2.5 4.2 5.8"/>
      </svg>
    `,
    stats: `
      <svg viewBox="0 0 24 24" class="se-ico" aria-hidden="true">
        <path d="M5 20v-7M12 20V5M19 20v-10"/>
        <circle cx="5" cy="11" r="1.3" fill="currentColor" stroke="none"/>
        <circle cx="12" cy="3.5" r="1.3" fill="currentColor" stroke="none"/>
        <circle cx="19" cy="8.5" r="1.3" fill="currentColor" stroke="none"/>
      </svg>
    `,
    guide: `
      <svg viewBox="0 0 24 24" class="se-ico" aria-hidden="true">
        <circle cx="12" cy="12" r="9"/>
        <path d="M12 11v5M12 7.5h.01"/>
      </svg>
    `,
    sound: `
      <svg viewBox="0 0 24 24" class="se-ico" aria-hidden="true">
        <path d="M4 9.5h4l5-4.5v14l-5-4.5H4z"/>
        <path d="M16.5 9a4.5 4.5 0 0 1 0 6M19.2 6.5a8 8 0 0 1 0 11"/>
      </svg>
    `,
    haptic: `
      <svg viewBox="0 0 24 24" class="se-ico" aria-hidden="true">
        <rect x="8" y="4" width="8" height="16" rx="2"/>
        <path d="M4.2 9v6M1.8 11v2M19.8 9v6M22.2 11v2"/>
      </svg>
    `,
    globe: `
      <svg viewBox="0 0 24 24" class="se-ico" aria-hidden="true">
        <circle cx="12" cy="12" r="9"/>
        <ellipse cx="12" cy="12" rx="4" ry="9"/>
        <path d="M3.5 9h17M3.5 15h17"/>
      </svg>
    `,
    pause: `
      <svg viewBox="0 0 24 24" class="se-ico" aria-hidden="true">
        <rect x="6.5" y="5" width="3.5" height="14" rx="1.2"/>
        <rect x="14" y="5" width="3.5" height="14" rx="1.2"/>
      </svg>
    `,
    starlight: `
      <svg viewBox="0 0 24 24" class="se-ico-solid se-ico-gold" aria-hidden="true">
        <path d="M12 2.2 L14.6 9.4 L21.8 12 L14.6 14.6 L12 21.8 L9.4 14.6 L2.2 12 L9.4 9.4 Z"/>
      </svg>
    `,
    echo: `
      <svg viewBox="0 0 24 24" class="se-ico se-ico-cyan" aria-hidden="true">
        <path d="M4 15l8-8 8 8"/>
        <path d="M7.5 19l4.5-4.5L16.5 19" opacity="0.7"/>
      </svg>
    `,
    crown: `
      <svg viewBox="0 0 24 24" class="se-ico-solid se-ico-gold" aria-hidden="true">
        <path d="M3.5 18.5h17l1-10.5-5.2 4-4.3-6.5L7.7 12l-5.2-4 1 10.5z"/>
      </svg>
    `,
    altitude: `
      <svg viewBox="0 0 24 24" class="se-ico" aria-hidden="true">
        <path d="M12 19V5M6.5 10.5L12 5l5.5 5.5"/>
        <path d="M7 19h10" opacity="0.6"/>
      </svg>
    `,
    clock: `
      <svg viewBox="0 0 24 24" class="se-ico" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5"/>
        <path d="M12 7.5v4.8l3.2 2"/>
      </svg>
    `,
    zone: `
      <svg viewBox="0 0 24 24" class="se-ico" aria-hidden="true">
        <path d="M12 3l2.2 4.6L19 9.8l-4.8 2.2L12 16.6 9.8 12 5 9.8l4.8-2.2z"/>
        <path d="M5 19.5c2.2-1.5 4.8-1.5 7 0s4.8 1.5 7 0" opacity="0.7"/>
      </svg>
    `,
    chevronLeft: `
      <svg viewBox="0 0 24 24" class="se-ico" aria-hidden="true">
        <path d="M15 6l-6 6 6 6"/>
      </svg>
    `,
    chevronRight: `
      <svg viewBox="0 0 24 24" class="se-ico" aria-hidden="true">
        <path d="M9 6l6 6-6 6"/>
      </svg>
    `,
    // Custom SVG Platform Illustrations for the Guide Modal
    legendSolid: `
      <svg viewBox="0 0 64 34" class="se-legend-svg" aria-hidden="true">
        <path d="M10 14 H54 L46 25 L34 31 L20 26 Z" fill="#323a66"/>
        <ellipse cx="32" cy="14" rx="22" ry="4.5" fill="#9ea6d4"/>
        <ellipse cx="32" cy="14" rx="14" ry="2.2" fill="none" stroke="#9ff5d8" stroke-opacity="0.7" stroke-width="1.3"/>
      </svg>
    `,
    legendSpring: `
      <svg viewBox="0 0 64 34" class="se-legend-svg" aria-hidden="true">
        <ellipse cx="32" cy="7" rx="10" ry="2.5" fill="none" stroke="#9ff5d8" stroke-width="1.6" opacity="0.5"/>
        <ellipse cx="32" cy="12" rx="13" ry="3" fill="none" stroke="#9ff5d8" stroke-width="1.8" opacity="0.8"/>
        <path d="M12 20 H52 L44 30 L32 33 L18 29 Z" fill="#214d63"/>
        <ellipse cx="32" cy="20" rx="20" ry="4" fill="#9ff5d8"/>
      </svg>
    `,
    legendMoving: `
      <svg viewBox="0 0 64 34" class="se-legend-svg" aria-hidden="true">
        <line x1="6" y1="18" x2="58" y2="18" stroke="#f6dfae" stroke-opacity="0.55" stroke-width="1.6" stroke-dasharray="3 4"/>
        <path d="M18 18 H46 L40 28 L32 31 L23 27 Z" fill="#4a5280"/>
        <ellipse cx="32" cy="18" rx="14" ry="3.5" fill="#d9c69e"/>
      </svg>
    `,
    legendCrumble: `
      <svg viewBox="0 0 64 34" class="se-legend-svg" aria-hidden="true">
        <path d="M12 14 H52 L45 27 L32 31 L18 26 Z" fill="#4a3140"/>
        <ellipse cx="32" cy="14" rx="20" ry="4" fill="#a87b88"/>
        <path d="M27 10 L34 16 L29 22 L35 29" fill="none" stroke="#ff9d8a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `,
    legendCloud: `
      <svg viewBox="0 0 64 34" class="se-legend-svg" aria-hidden="true">
        <ellipse cx="32" cy="19" rx="20" ry="6" fill="#eef0ff" fill-opacity="0.4"/>
        <ellipse cx="24" cy="17" rx="11" ry="4.5" fill="#ffffff" fill-opacity="0.55"/>
        <ellipse cx="40" cy="17" rx="10" ry="4" fill="#ffffff" fill-opacity="0.5"/>
      </svg>
    `,
    legendLight: `
      <svg viewBox="0 0 64 34" class="se-legend-svg" aria-hidden="true">
        <circle cx="32" cy="17" r="14" fill="#ffe9b8" fill-opacity="0.24"/>
        <path d="M32 6 L37 17 L32 28 L27 17 Z" fill="#fffaf0"/>
      </svg>
    `
  };

  window.SkywardIcons = ICONS;
})();
