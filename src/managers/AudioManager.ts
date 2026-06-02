class AudioManager {
  private audioCtx: AudioContext | null = null;
  private sfxEnabled = true;
  private bgmEnabled = true;
  private bgmIntervalId: any = null;
  private bgmStep = 0;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private getCtx(): AudioContext {
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.audioCtx = new AudioContextClass();
      
      this.bgmGain = this.audioCtx.createGain();
      this.bgmGain.gain.value = this.bgmEnabled ? 0.3 : 0;
      this.bgmGain.connect(this.audioCtx.destination);
      
      this.sfxGain = this.audioCtx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 1.0 : 0;
      this.sfxGain.connect(this.audioCtx.destination);
    }
    
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().then(() => {
        if (this.bgmEnabled) {
          this.startBgm();
        }
      });
    } else {
      if (this.bgmEnabled) {
        this.startBgm();
      }
    }
    return this.audioCtx;
  }

  get isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }
  get isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  toggleSfx(): boolean {
    this.sfxEnabled = !this.sfxEnabled;
    if (this.sfxGain) this.sfxGain.gain.value = this.sfxEnabled ? 1 : 0;
    return this.sfxEnabled;
  }

  toggleBgm(): boolean {
    this.bgmEnabled = !this.bgmEnabled;
    if (this.bgmGain) this.bgmGain.gain.value = this.bgmEnabled ? 0.3 : 0;
    if (this.bgmEnabled) {
      this.startBgm();
    } else {
      this.stopBgm();
    }
    return this.bgmEnabled;
  }

  /** 啟動背景音樂 (合成音樂循環) */
  startBgm(): void {
    if (this.bgmIntervalId) return;
    if (!this.audioCtx) return;
    const ctx = this.audioCtx;

    // 旋律：五聲音階，營造輕鬆博弈感
    const bassline = [
      130.81, 0, 0, 0, // C3
      110.00, 0, 0, 0, // A2
      87.31,  0, 0, 0, // F2
      98.00,  0, 0, 0  // G2
    ];
    
    const melody = [
      261.63, 329.63, 392.00, 440.00, // C4, E4, G4, A4
      523.25, 440.00, 392.00, 329.63, // C5, A4, G4, E4
      440.00, 523.25, 587.33, 523.25, // A4, C5, D5, C5
      392.00, 440.00, 329.63, 293.66  // G4, A4, E4, D4
    ];

    const stepDuration = 0.28; // 每個步驟時間間隔

    this.bgmIntervalId = setInterval(() => {
      if (!this.bgmEnabled) return;
      
      const currentTime = ctx.currentTime;
      const step = this.bgmStep % 16;
      
      // 播放低音 (Bass)
      const bassFreq = bassline[step];
      if (bassFreq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(bassFreq, currentTime);
        
        gain.gain.setValueAtTime(0.04, currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, currentTime + stepDuration * 3);
        
        osc.connect(gain);
        gain.connect(this.bgmGain || ctx.destination);
        osc.start(currentTime);
        osc.stop(currentTime + stepDuration * 3);
      }

      // 播放旋律 (Melody)
      const melFreq = melody[step];
      if (melFreq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle'; // 柔和三角波
        osc.frequency.setValueAtTime(melFreq, currentTime);
        
        gain.gain.setValueAtTime(0.03, currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, currentTime + stepDuration * 1.5);
        
        osc.connect(gain);
        gain.connect(this.bgmGain || ctx.destination);
        osc.start(currentTime);
        osc.stop(currentTime + stepDuration * 1.5);
      }

      this.bgmStep++;
    }, 280);
  }

  /** 停止背景音樂 */
  stopBgm(): void {
    if (this.bgmIntervalId) {
      clearInterval(this.bgmIntervalId);
      this.bgmIntervalId = null;
    }
  }

  /** 播放點擊音效 */
  playClick(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(this.sfxGain || ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.1);
  }

  /** 播放金幣收集音效 */
  playCoin(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1800, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(this.sfxGain || ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.15);
  }

  /** 播放寶箱開啟音效 */
  playChestOpen(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.getCtx();
    // 上行琶音
    [0, 0.08, 0.16].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 600 + i * 300;
      gain.gain.setValueAtTime(0.1, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + offset + 0.2,
      );
      osc.connect(gain);
      gain.connect(this.sfxGain || ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.2);
    });
  }

  /** 播放爆炸音效 */
  playExplosion(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.getCtx();
    // 噪音爆炸
    const bufferSize = ctx.sampleRate * 0.5;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 800;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain || ctx.destination);
    source.start(ctx.currentTime);
  }

  /** 播放核爆音效 */
  playNuke(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.getCtx();
    // 低頻轟鳴 + 噪音
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(20, ctx.currentTime + 1);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1);
    osc.connect(gain);
    gain.connect(this.sfxGain || ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 1);
    // 加上噪音
    this.playExplosion();
  }

  /** 播放假炸彈音效 (卡通彈簧) */
  playFakeBomb(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(2000, ctx.currentTime + 0.15);
    osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(this.sfxGain || ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.4);
  }

  /** 播放勝利音效 */
  playWin(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.getCtx();
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const offset = i * 0.12;
      gain.gain.setValueAtTime(0.15, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + offset + 0.3,
      );
      osc.connect(gain);
      gain.connect(this.sfxGain || ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.3);
    });
  }
}

export const audioManager = new AudioManager();
