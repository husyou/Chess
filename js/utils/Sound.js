// ============================================================
// 音效（Sound）——使用 Web Audio API 產生簡單提示音，無需外部檔案
// ============================================================
export const Sound = {
  ctx: null,
  enabled: true,

  _ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        this.enabled = false;
      }
    }
    return this.ctx;
  },

  /**
   * @param {'move'|'capture'|'win'|'lose'} kind
   */
  play(kind) {
    if (!this.enabled) return;
    const ctx = this._ensure();
    if (!ctx) return;
    const freqs = { move: 440, capture: 660, win: 784, lose: 294 };
    const freq = freqs[kind] || 440;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  },

  setEnabled(flag) {
    this.enabled = flag;
  },
};
