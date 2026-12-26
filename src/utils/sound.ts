// Professional Web Audio API loud bell chime - works reliably across all browsers
export const playNotificationSound = () => {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;

    // Vibrant 2-stage Ding-Dong chime frequencies (High clear tone followed by rich ring)
    // Stage 1: Ding (880Hz A5 + 1320Hz overtone)
    // Stage 2: Dong (1046Hz C6 + 1568Hz overtone)
    const tones = [
      { f: 880, start: 0, duration: 0.8, vol: 0.6 },
      { f: 1320, start: 0, duration: 0.7, vol: 0.3 },
      { f: 1046.5, start: 0.18, duration: 1.0, vol: 0.7 },
      { f: 1568, start: 0.18, duration: 0.9, vol: 0.35 }
    ];

    tones.forEach((t) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle'; // rich crisp chime timbre
      osc.frequency.setValueAtTime(t.f, now + t.start);

      // Attack and natural ringing decay
      gain.gain.setValueAtTime(0.0001, now + t.start);
      gain.gain.linearRampToValueAtTime(t.vol, now + t.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t.start + t.duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + t.start);
      osc.stop(now + t.start + t.duration + 0.05);
    });
  } catch (e) {
    console.warn('Audio chime playback blocked or not supported:', e);
  }
};

// Request browser native desktop notification permission
export const requestDesktopNotificationPermission = () => {
  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  }
};

// Show system desktop notification (appears even if Chrome is minimized or on another tab)
export const showDesktopNotification = (title: string, body: string, onClick?: () => void) => {
  try {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      const notification = new Notification(title, {
        body,
        icon: '/favicon.ico',
        tag: 'new-lead-alert',
        silent: false
      });

      notification.onclick = () => {
        window.focus();
        if (onClick) onClick();
        notification.close();
      };
    }
  } catch (e) {
    console.warn('Desktop notification error:', e);
  }
};
