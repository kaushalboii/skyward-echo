(() => {
  const STATS_KEY = "skyward-echo:stats-v2";
  const LEGACY_STATS_KEY = "sky-hop:stats-v1";
  const SETTINGS_KEY = "skyward-echo:settings-v2";

  const HAPTIC_PATTERNS = {
    tap: 14,
    bounce: 8,
    spring: 18,
    light: 10,
    fall: [30, 40, 30]
  };

  let hapticEnabled = true;

  const canVibrate = () =>
    typeof navigator !== "undefined" && typeof navigator.vibrate === "function";

  function isAppleTouch() {
    if (typeof navigator === "undefined") return false;
    const ua = navigator.userAgent;
    return /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  }

  function hasHapticSupport() {
    return canVibrate() || isAppleTouch();
  }

  function setHapticEnabled(enabled) {
    hapticEnabled = !!enabled;
  }

  function pulseHaptic(kind) {
    if (hapticEnabled && canVibrate()) {
      try {
        navigator.vibrate(HAPTIC_PATTERNS[kind]);
      } catch {}
    }
  }

  const nonNegInt = (v) =>
    typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;

  function defaultStats() {
    return { best: 0, runs: 0, lights: 0, wins: 0, peakEcho: 0 };
  }

  function defaultSettings() {
    return { sound: true, haptic: true, locale: "en" };
  }

  function normalizeStats(raw) {
    if (!raw || typeof raw !== "object") return defaultStats();
    return {
      best: nonNegInt(raw.best),
      runs: nonNegInt(raw.runs),
      lights: nonNegInt(raw.lights),
      wins: nonNegInt(raw.wins),
      peakEcho: nonNegInt(raw.peakEcho)
    };
  }

  function loadStats() {
    try {
      const raw = window.localStorage.getItem(STATS_KEY) || window.localStorage.getItem(LEGACY_STATS_KEY);
      return raw ? normalizeStats(JSON.parse(raw)) : defaultStats();
    } catch {
      return defaultStats();
    }
  }

  function saveStats(stats) {
    try {
      window.localStorage.setItem(STATS_KEY, JSON.stringify(normalizeStats(stats)));
    } catch {}
  }

  function recordRun(stats, run) {
    return {
      best: Math.max(stats.best, nonNegInt(run.height)),
      runs: stats.runs + 1,
      lights: stats.lights + nonNegInt(run.lights),
      wins: stats.wins,
      peakEcho: Math.max(stats.peakEcho || 0, nonNegInt(run.peakEcho))
    };
  }

  function loadSettings() {
    const def = defaultSettings();
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return def;
      return {
        sound: typeof parsed.sound === "boolean" ? parsed.sound : def.sound,
        haptic: typeof parsed.haptic === "boolean" ? parsed.haptic : def.haptic,
        locale: typeof parsed.locale === "string" ? parsed.locale : def.locale
      };
    } catch {
      return def;
    }
  }

  function saveSettings(settings) {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {}
  }

  window.SkyHopStorage = {
    defaultStats,
    defaultSettings,
    loadStats,
    saveStats,
    recordRun,
    loadSettings,
    saveSettings,
    hasHapticSupport,
    setHapticEnabled,
    pulseHaptic
  };
})();
