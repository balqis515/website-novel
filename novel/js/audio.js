/**
 * ============================================================================
 * SINGLE AUDIO CONTROLLER — "365 DAYS"
 * ============================================================================
 * Mengelola SATU elemen <audio> agar music/novel.mp3 dan music/memories.mp3
 * tidak pernah berputar bersamaan.
 */

(function () {
  const TRACKS = {
    novel: {
      key: 'novel',
      src: 'music/novel.mp3',
      title: 'Novel Theme — 365 Days'
    },
    memories: {
      key: 'memories',
      src: 'music/memories.mp3',
      title: 'Memories Theme — 365 Days'
    }
  };

  class SingleAudioController {
    constructor() {
      this.audio = new Audio();
      this.audio.loop = true;
      this.audio.preload = 'metadata';

      this.isUnlocked = false;
      this.currentTrackKey = null;
      this.isMuted = false;

      // Simpan posisi & status pemutaran sebelumnya per lagu
      this.trackState = {
        novel: { currentTime: 0, shouldPlay: true, hasStarted: false },
        memories: { currentTime: 0, shouldPlay: true, hasStarted: false }
      };

      // Referensi UI
      this.playBtn = document.getElementById('player-play-btn');
      this.muteBtn = document.getElementById('player-mute-btn');
      this.iconPlay = document.getElementById('icon-play');
      this.iconPause = document.getElementById('icon-pause');
      this.iconUnmuted = document.getElementById('icon-unmuted');
      this.iconMuted = document.getElementById('icon-muted');
      this.trackNameEl = document.getElementById('player-track-name');
      this.equalizerEl = document.getElementById('player-equalizer');

      this._bindEvents();
      this._updateUI();
    }

    _bindEvents() {
      if (this.playBtn) {
        this.playBtn.addEventListener('click', () => this.togglePlayPause());
      }

      if (this.muteBtn) {
        this.muteBtn.addEventListener('click', () => this.toggleMute());
      }

      this.audio.addEventListener('play', () => this._updateUI());
      this.audio.addEventListener('pause', () => this._updateUI());

      // Tangani error file mp3 yang belum ditambahkan secara tenang tanpa error console
      this.audio.addEventListener('error', () => {
        if (this.trackNameEl && this.currentTrackKey) {
          const track = TRACKS[this.currentTrackKey];
          this.trackNameEl.textContent = `${track.title} (Tambahkan ${track.src})`;
        }
        this._updateUI(false);
      });
    }

    /**
     * Dipanggil saat tombol "OPEN OUR STORY ♡" diklik sebagai interaksi pertama user.
     */
    unlock() {
      this.isUnlocked = true;
    }

    /**
     * Berpindah ke lagu fitur tertentu ('novel' atau 'memories').
     * Jika sudah berada di lagu yang sama (misal pindah bab di OUR NOVEL),
     * musik tidak di-restart dan tetap berjalan mulus.
     */
    switchToTrack(trackKey) {
      const target = TRACKS[trackKey];
      if (!target) return;

      // Aturan A: Jika sudah memutar lagu yang sama (pindah bab novel), jangan restart
      if (this.currentTrackKey === trackKey) {
        return;
      }

      // Simpan posisi & status lagu sebelumnya sebelum berhenti
      if (this.currentTrackKey && this.trackState[this.currentTrackKey]) {
        const prevKey = this.currentTrackKey;
        this.trackState[prevKey].currentTime = this.audio.currentTime || 0;
        this.trackState[prevKey].shouldPlay = !this.audio.paused;
      }

      // Hentikan audio yang sedang berjalan agar tidak pernah bertabrakan
      this.audio.pause();

      // Set lagu baru pada elemen audio tunggal
      this.currentTrackKey = trackKey;
      this.audio.src = target.src;
      this.audio.load();

      const nextState = this.trackState[trackKey];
      const restoreTime = nextState.currentTime || 0;

      const startPlayback = () => {
        if (restoreTime > 0 && isFinite(this.audio.duration)) {
          this.audio.currentTime = Math.min(restoreTime, this.audio.duration);
        }

        if (this.isUnlocked && nextState.shouldPlay) {
          this._safePlay();
        } else {
          this._updateUI();
        }
      };

      if (this.audio.readyState >= 1) {
        startPlayback();
      } else {
        this.audio.addEventListener('loadedmetadata', startPlayback, { once: true });
        // Tetap coba play langsung jika browser mengizinkan
        if (this.isUnlocked && nextState.shouldPlay) {
          this._safePlay();
        }
      }

      nextState.hasStarted = true;
      this._updateUI();
    }

    _safePlay() {
      const playPromise = this.audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Jangan lempar error ke console jika file belum ada atau diblokir
          this._updateUI(false);
        });
      }
    }

    togglePlayPause() {
      this.isUnlocked = true;

      // Jika belum ada lagu yang dipilih (misal di HOME), default ke novel
      if (!this.currentTrackKey) {
        this.trackState.novel.shouldPlay = true;
        this.switchToTrack('novel');
        return;
      }

      if (this.audio.paused) {
        this.trackState[this.currentTrackKey].shouldPlay = true;
        this._safePlay();
      } else {
        this.trackState[this.currentTrackKey].shouldPlay = false;
        this.audio.pause();
      }

      this._updateUI();
    }

    toggleMute() {
      this.isMuted = !this.isMuted;
      this.audio.muted = this.isMuted;
      this._updateUI();
    }

    _updateUI(forcePlayingState) {
      const isPlaying =
        typeof forcePlayingState === 'boolean'
          ? forcePlayingState
          : !this.audio.paused && !this.audio.ended && Boolean(this.currentTrackKey);

      if (this.iconPlay && this.iconPause) {
        this.iconPlay.classList.toggle('is-hidden', isPlaying);
        this.iconPause.classList.toggle('is-hidden', !isPlaying);
      }

      if (this.iconUnmuted && this.iconMuted) {
        this.iconUnmuted.classList.toggle('is-hidden', this.isMuted);
        this.iconMuted.classList.toggle('is-hidden', !this.isMuted);
      }

      if (this.equalizerEl) {
        this.equalizerEl.classList.toggle('is-playing', isPlaying);
      }

      if (this.trackNameEl) {
        if (!this.currentTrackKey) {
          this.trackNameEl.textContent = 'Pilih Our Novel / Memories';
        } else if (!this.audio.error) {
          this.trackNameEl.textContent = TRACKS[this.currentTrackKey].title;
        }
      }
    }
  }

  window.AudioController = new SingleAudioController();
})();
