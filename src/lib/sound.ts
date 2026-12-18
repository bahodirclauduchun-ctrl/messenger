let ctx: AudioContext | null = null;

/** Qisqa, yumshoq bildirishnoma ovozi (Web Audio, fayl kerak emas) */
export function playNotificationSound() {
  try {
    ctx ??= new AudioContext();
    const now = ctx.currentTime;
    [880, 1320].forEach((freq, i) => {
      const osc = ctx!.createOscillator();
      const gain = ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = now + i * 0.09;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
      osc.connect(gain).connect(ctx!.destination);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  } catch {
    /* brauzer ovozni bloklagan bo'lishi mumkin */
  }
}
