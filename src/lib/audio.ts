'use client';

class SoundManager {
    private ctx: AudioContext | null = null;
    private osc: OscillatorNode | null = null;
    private gain: GainNode | null = null;

    constructor() {
        if (typeof window !== 'undefined') {
            // AudioContext must be resumed after user interaction usually
        }
    }

    private init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
    }

    public playClick() {
        this.init();
        if (!this.ctx) return;

        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, t);
        osc.frequency.exponentialRampToValueAtTime(100, t + 0.1);

        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.1);
    }

    public playPortalHum() {
        this.init();
        if (!this.ctx) return;
        // Ambient hum - only call once or manage state
        // For simplicity, let's make a "Level Start" drone
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(50, t);

        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.05, t + 1);
        gain.gain.linearRampToValueAtTime(0, t + 4);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 4);
    }

    public playWin() {
        this.init();
        if (!this.ctx) return;

        const t = this.ctx.currentTime;
        // Arpeggio
        [440, 554, 659, 880].forEach((freq, i) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, t + i * 0.1);

            gain.gain.setValueAtTime(0.1, t + i * 0.1);
            gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.5);

            osc.connect(gain);
            gain.connect(this.ctx!.destination);

            osc.start(t + i * 0.1);
            osc.stop(t + i * 0.1 + 0.5);
        });
    }
}

export const soundManager = new SoundManager();
