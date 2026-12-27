/* ============================================================================
   VINYL RUSH — MAIN ENTRY COMPONENT (`#vinyl-rush`)
   - Hitster-inspired 80s Neon Disco timeline music party game
   - Phone-optimized Host Speaker Party Mode (music plays only on Host's phone
     or loudspeaker while friends' phones stay silent & focused on timeline
     placement!) + Remote Online WebRTC broadcast mode!
   - Host Spotify Web Playback SDK on desktop + Spotify Connect API on phones
     + prefetched iOS/Android-safe built-in audio previews!
   - Tap-to-place timeline slots OR type release year (+1 Token if exact!),
     fuzzy Artist + Title bonus token, and 10-second atomic First-to-Buzz Steal!
   ============================================================================ */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  COUNTER_WINDOW_SECONDS,
  PLAYER_COLORS,
} from './data/vinylTracks.js';
import {
  createVinylGame,
  formatGapRange,
  getGapIndexForYear,
  vinylReducer,
} from './engine/vinylEngine.js';
import {
  fetchFallbackPreviewUrl,
  getCachedFallbackPreviewUrl,
  prefetchFallbackPreviewUrl,
  vinylSfx,
} from './audio/fallbackAudio.js';
import {
  clearVinylSpotifyAuth,
  completeVinylSpotifyCallbackIfPresent,
  createSpotifyConnectPlayer,
  createSpotifyHostPlayer,
  importSpotifyPlaylistAsDeck,
  isMobileBrowser,
  loadSavedSpotifyClientId,
  loadVinylSpotifyAuth,
  maskMediaSessionMetadata,
  startVinylSpotifyLogin,
} from './audio/spotifyHost.js';
import {
  startHostAudioBroadcast,
  subscribeGuestAudioBroadcast,
  supportsTabAudioCapture,
} from './audio/webrtcBroadcast.js';
import {
  buildVRInviteUrl,
  getVROnlineClient,
  readVRRoomCodeFromUrl,
} from './net/vinylRoomApi.js';
import { useVinylOnline } from './hooks/useVinylOnline.js';
import { VinylRushMonogram } from './ui/VinylLogo.jsx';
import VinylLobby from './ui/VinylLobby.jsx';
import TurntableDeck from './ui/TurntableDeck.jsx';
import TimelineBoard from './ui/TimelineBoard.jsx';
import RevealModal from './ui/RevealModal.jsx';

export default function VinylRush() {
  const initialRoomCode = useMemo(() => readVRRoomCodeFromUrl(), []);
  const isMobile = useMemo(() => isMobileBrowser(), []);
  const online = useVinylOnline();

  // Local / Solo test session state
  const [localGame, setLocalGame] = useState(null);

  // Host's chosen room audio mode ('speaker' = in-room loudspeaker, 'remote' = online)
  const [roomAudioMode, setRoomAudioMode] = useState(() => (isMobile ? 'speaker' : 'remote'));

  // Spotify Host Auth + Web Playback SDK / Mobile Spotify Connect state
  const [spotifyClientId, setSpotifyClientId] = useState(() => loadSavedSpotifyClientId());
  const [spotifyConnected, setSpotifyConnected] = useState(() => Boolean(loadVinylSpotifyAuth()?.accessToken));
  const [spotifyDeviceReady, setSpotifyDeviceReady] = useState(false);
  const [spotifyMode, setSpotifyMode] = useState('none'); // 'none' | 'sdk' | 'connect'
  const [spotifyDevices, setSpotifyDevices] = useState([]);
  const [selectedSpotifyDeviceId, setSelectedSpotifyDeviceId] = useState('');
  const [spotifyError, setSpotifyError] = useState('');
  const [customDeckInfo, setCustomDeckInfo] = useState(null);
  const [importingPlaylist, setImportingPlaylist] = useState(false);

  // WebRTC Live Broadcast state (Desktop Host -> Remote Friends' browsers)
  const [broadcasting, setBroadcasting] = useState(false);
  const [listenerStats, setListenerStats] = useState({ totalPeers: 0, connected: 0 });
  const [guestAudioStatus, setGuestAudioStatus] = useState('offline');
  const [guestAudioBlocked, setGuestAudioBlocked] = useState(false);

  // Audio Playback UI state
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [audioError, setAudioError] = useState('');
  const [sfxOverride, setSfxOverride] = useState(null);

  // Guess & Counter-Guess form state (auto-resets cleanly whenever round/track changes!)
  const [formState, setFormState] = useState({
    key: '',
    guessYear: '',
    guessArtist: '',
    guessTitle: '',
    manualGapOverride: null,
    counterYear: '',
    counterGapOverride: null,
    showBonusInputs: false,
  });

  // Synchronized 10s Counter-Guess countdown display
  const [counterSecondsLeft, setCounterSecondsLeft] = useState(COUNTER_WINDOW_SECONDS);

  // Inspected rival timeline + mobile drawer tab + chat + invite copy
  const [inspectedPlayerId, setInspectedPlayerId] = useState(null);
  const [mobilePanelTab, setMobilePanelTab] = useState('closed'); // 'closed' | 'feed' | 'chat'
  const [chatInput, setChatInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  // Refs for audio engines & timers
  const spotifyPlayerRef = useRef(null);
  const broadcastHandleRef = useRef(null);
  const guestStreamRef = useRef(null);
  const guestAudioElRef = useRef(null);
  const fallbackAudioElRef = useRef(null);
  const lastSpunKeyRef = useRef('');
  const lastCmdIdRef = useRef('');

  const isOnlineMatch = Boolean(online.roomCode && online.isPlaying && online.gameState);
  const game = isOnlineMatch ? online.gameState : localGame;
  const inMatch = Boolean(game);
  const isSpeakerMode = isOnlineMatch && online.gameAudioMode === 'speaker';
  const isGuestInSpeakerMode = isSpeakerMode && !online.isHost;

  // Page title & unlock Web Audio sfx
  useEffect(() => {
    const prev = document.title;
    document.title = 'Vinyl Rush · Joel Santo';
    const unlock = () => vinylSfx.unlock();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    return () => {
      document.title = prev;
      window.removeEventListener('pointerdown', unlock);
    };
  }, []);

  // Derive effective SFX mute (default muted for guests in Speaker Party Mode so 6 phones don't chime at once)
  const effectiveSfxMuted = sfxOverride !== null ? sfxOverride : isGuestInSpeakerMode;
  useEffect(() => {
    vinylSfx.setMuted(effectiveSfxMuted);
  }, [effectiveSfxMuted]);

  // Keep Host's phone screen awake while hosting music over a loudspeaker!
  useEffect(() => {
    if (!inMatch || (isOnlineMatch && !online.isHost)) return undefined;
    if (typeof navigator === 'undefined' || !navigator.wakeLock?.request) return undefined;

    let sentinel = null;
    let active = true;

    const acquire = async () => {
      try {
        if (active && document.visibilityState === 'visible') {
          sentinel = await navigator.wakeLock.request('screen');
        }
      } catch {
        // ignore if unsupported or denied
      }
    };

    acquire();
    const onVis = () => {
      if (document.visibilityState === 'visible') acquire();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVis);
      sentinel?.release?.().catch(() => {});
    };
  }, [inMatch, isOnlineMatch, online.isHost]);

  // Complete Spotify PKCE callback if returning from Spotify Authorize
  useEffect(() => {
    let active = true;
    completeVinylSpotifyCallbackIfPresent()
      .then((res) => {
        if (!active || !res) return;
        setSpotifyConnected(true);
        setSpotifyError('');
      })
      .catch((err) => {
        if (!active) return;
        setSpotifyError(err?.message || 'Spotify authorization failed.');
      });
    return () => {
      active = false;
    };
  }, []);

  // Spin up Spotify playback (Mobile -> Spotify Connect API, Desktop -> Web Playback SDK w/ Connect fallback!)
  const shouldUseSpotifyHost = Boolean(spotifyConnected && (!isOnlineMatch || online.isHost));
  const effectiveSpotifyReady = shouldUseSpotifyHost && spotifyDeviceReady;
  const effectiveSpotifyMode = shouldUseSpotifyHost ? spotifyMode : 'none';

  useEffect(() => {
    if (!shouldUseSpotifyHost) {
      spotifyPlayerRef.current?.dispose();
      spotifyPlayerRef.current = null;
      return undefined;
    }

    let cancelled = false;

    const startConnectFallback = async () => {
      const pl = await createSpotifyConnectPlayer({
        onReady: () => {
          if (!cancelled) {
            setSpotifyDeviceReady(true);
            setSpotifyMode('connect');
            setSpotifyError('');
          }
        },
        onDevices: (devices, selId) => {
          if (!cancelled) {
            setSpotifyDevices(devices);
            setSelectedSpotifyDeviceId(selId || '');
          }
        },
        onState: ({ paused, positionMs, durationMs }) => {
          if (cancelled) return;
          setIsPlayingAudio(!paused);
          setPositionSec(positionMs / 1000);
          setDurationSec(durationMs / 1000);
        },
        onError: (msg) => {
          if (!cancelled) setSpotifyError(msg);
        },
      });
      if (cancelled) {
        pl.dispose();
      } else {
        spotifyPlayerRef.current = pl;
      }
    };

    if (isMobile) {
      startConnectFallback().catch((err) => {
        if (!cancelled) setSpotifyError(err?.message || 'Could not initialize Spotify Connect.');
      });
    } else {
      createSpotifyHostPlayer({
        onReady: () => {
          if (!cancelled) {
            setSpotifyDeviceReady(true);
            setSpotifyMode('sdk');
            setSpotifyError('');
          }
        },
        onState: ({ paused, positionMs, durationMs }) => {
          if (cancelled) return;
          setIsPlayingAudio(!paused);
          setPositionSec(positionMs / 1000);
          setDurationSec(durationMs / 1000);
        },
        onError: (msg) => {
          if (!cancelled) setSpotifyError(msg);
        },
      })
        .then((pl) => {
          if (cancelled) {
            pl.dispose();
          } else {
            spotifyPlayerRef.current = pl;
          }
        })
        .catch(() => {
          if (!cancelled) {
            startConnectFallback().catch((err) => {
              if (!cancelled) setSpotifyError(err?.message || 'Could not initialize Spotify turntable.');
            });
          }
        });
    }

    return () => {
      cancelled = true;
      spotifyPlayerRef.current?.dispose();
      spotifyPlayerRef.current = null;
    };
  }, [shouldUseSpotifyHost, isMobile]);

  // Smooth position ticker while Spotify is playing
  useEffect(() => {
    if (!isPlayingAudio || !effectiveSpotifyReady) return undefined;
    const t = setInterval(() => {
      setPositionSec((p) => (durationSec > 0 ? Math.min(durationSec, p + 0.5) : p + 0.5));
    }, 500);
    return () => clearInterval(t);
  }, [isPlayingAudio, effectiveSpotifyReady, durationSec]);

  // Prefetch fallback preview URLs for current + next track on Host (so iOS Safari taps play synchronously!)
  useEffect(() => {
    if (!inMatch || !game?.currentTrack) return;
    if (isGuestInSpeakerMode) return;
    if (effectiveSpotifyReady) return;
    prefetchFallbackPreviewUrl(game.currentTrack);
    const nextTrack = game.deck?.[game.deckCursor % game.deck.length];
    if (nextTrack) prefetchFallbackPreviewUrl(nextTrack);
  }, [inMatch, game, isGuestInSpeakerMode, effectiveSpotifyReady]);

  // Guest WebRTC Live Audio Subscription (ONLY in Remote Mode, never in Speaker Mode!)
  const shouldSubscribeGuestRtc = Boolean(online.roomCode && !online.isHost && !isSpeakerMode);
  const effectiveGuestAudioStatus = shouldSubscribeGuestRtc ? guestAudioStatus : 'offline';
  const effectiveGuestAudioBlocked = shouldSubscribeGuestRtc && guestAudioBlocked;

  useEffect(() => {
    if (!shouldSubscribeGuestRtc) {
      return undefined;
    }
    const audioEl = guestAudioElRef.current;
    let cancelled = false;
    let sub = null;
    getVROnlineClient()
      .then(({ db, uid, fb }) => {
        if (cancelled) return;
        sub = subscribeGuestAudioBroadcast({
          roomCode: online.roomCode,
          myUid: uid,
          db,
          fb,
          onStream: (stream) => {
            guestStreamRef.current = stream;
            const el = guestAudioElRef.current;
            if (!el) return;
            el.srcObject = stream || null;
            if (stream) {
              el.play()
                .then(() => setGuestAudioBlocked(false))
                .catch(() => setGuestAudioBlocked(true));
            }
          },
          onStatusChange: (st) => {
            if (!cancelled) setGuestAudioStatus(st);
          },
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      sub?.dispose();
      if (audioEl) audioEl.srcObject = null;
    };
  }, [shouldSubscribeGuestRtc, online.roomCode]);

  // Stop Host broadcast automatically on unmount or room leave
  useEffect(() => {
    if (!online.roomCode && broadcastHandleRef.current) {
      broadcastHandleRef.current.stop();
      broadcastHandleRef.current = null;
    }
  }, [online.roomCode]);

  useEffect(
    () => () => {
      broadcastHandleRef.current?.stop();
    },
    []
  );

  // Dispatch helper (online atomic transaction vs local reducer)
  const dispatchGame = useCallback(
    async (action) => {
      if (isOnlineMatch) {
        return online.dispatchOnline(action);
      }
      setLocalGame((prev) => (prev ? vinylReducer(prev, action) : prev));
      return true;
    },
    [isOnlineMatch, online]
  );

  const activePlayer = game ? game.players[game.turnIndex] : null;
  const myPlayer = useMemo(() => {
    if (!game) return null;
    if (isOnlineMatch) return game.players.find((p) => p.id === online.uid) || null;
    return activePlayer;
  }, [game, isOnlineMatch, online.uid, activePlayer]);

  const isMyTurn = Boolean(
    game &&
      game.phase === 'listening' &&
      activePlayer &&
      (!isOnlineMatch || activePlayer.id === online.uid)
  );

  const isMyCounterInput = Boolean(
    game &&
      game.phase === 'counter_input' &&
      game.counterClaimerId &&
      (!isOnlineMatch || game.counterClaimerId === online.uid)
  );

  const canBuzzCounter = Boolean(
    game &&
      game.phase === 'counter_window' &&
      !game.counterClaimerId &&
      myPlayer &&
      (!isOnlineMatch || myPlayer.id !== activePlayer?.id) &&
      myPlayer.tokens >= 1
  );

  // Derived per-round form values (automatically fresh on every new round/track!)
  const roundFormKey = `${game?.round || 0}_${game?.currentTrack?.id || ''}`;
  const isCurrentForm = formState.key === roundFormKey;
  const guessYear = isCurrentForm ? formState.guessYear : '';
  const guessArtist = isCurrentForm ? formState.guessArtist : '';
  const guessTitle = isCurrentForm ? formState.guessTitle : '';
  const manualGapOverride = isCurrentForm ? formState.manualGapOverride : null;
  const counterYear = isCurrentForm ? formState.counterYear : '';
  const counterGapOverride = isCurrentForm ? formState.counterGapOverride : null;
  const showBonusInputs = isCurrentForm ? formState.showBonusInputs : false;

  const patchForm = useCallback(
    (patch) => {
      setFormState((prev) => {
        const base =
          prev.key === roundFormKey
            ? prev
            : {
                key: roundFormKey,
                guessYear: '',
                guessArtist: '',
                guessTitle: '',
                manualGapOverride: null,
                counterYear: '',
                counterGapOverride: null,
                showBonusInputs: false,
              };
        return { ...base, ...patch };
      });
    },
    [roundFormKey]
  );

  // Mask or reveal OS mediaSession metadata so Host NEVER gets spoiled!
  useEffect(() => {
    if (!game || isGuestInSpeakerMode) return;
    if (game.phase === 'reveal' || game.phase === 'finished') {
      maskMediaSessionMetadata(game.lastResolution?.track || game.currentTrack);
    } else {
      maskMediaSessionMetadata(null);
    }
  }, [game, isGuestInSpeakerMode]);

  // Play Disco SFX on Reveal / Steal / Victory
  const lastResKey = game?.lastResolution ? `${game.seq}_${game.phase}` : '';
  useEffect(() => {
    if (!lastResKey || !game?.lastResolution) return;
    if (game.phase === 'finished') {
      vinylSfx.playVictory();
    } else if (game.phase === 'reveal') {
      if (game.lastResolution.stealSuccess) vinylSfx.playSteal();
      else if (game.lastResolution.activeGapValid) vinylSfx.playCorrect();
      else vinylSfx.playMiss();
    }
  }, [lastResKey, game]);

  // =========================================================================
  // PLAYBACK ENGINE (Host Spotify SDK / Connect OR Prefetched Fallback Audio!)
  // =========================================================================
  const spinCurrentTrack = useCallback(
    async (startSec = 0) => {
      if (!game?.currentTrack || isGuestInSpeakerMode) return;
      setAudioError('');
      vinylSfx.playNeedleDrop();

      // 1. Host Spotify (Desktop Web Playback SDK OR Mobile Spotify Connect!)
      if (effectiveSpotifyReady && spotifyPlayerRef.current) {
        try {
          setAudioLoading(true);
          await spotifyPlayerRef.current.playTrack(game.currentTrack, startSec * 1000);
          setIsPlayingAudio(true);
          setAudioLoading(false);
          return;
        } catch (err) {
          setAudioLoading(false);
          setAudioError(err?.message || 'Spotify playback failed — trying built-in preview...');
        }
      }

      // 2. If Guest in Remote Mode is listening to Host's live WebRTC stream, forward to Host!
      if (isOnlineMatch && !online.isHost && online.rtcLive) {
        online.sendPlaybackCmd({ op: 'play', startSec });
        return;
      }

      // 3. Built-in zero-login fallback audio preview (synchronous cache path for iOS Safari!)
      const audio = fallbackAudioElRef.current;
      if (!audio) return;

      const cachedUrl = getCachedFallbackPreviewUrl(game.currentTrack);
      if (cachedUrl) {
        if (audio.src !== cachedUrl) audio.src = cachedUrl;
        audio.currentTime = Math.min(24, Math.max(0, startSec));
        try {
          await audio.play();
          setIsPlayingAudio(true);
          maskMediaSessionMetadata(null);
          return;
        } catch {
          setAudioError('Tap "Spin Track" again to start audio on this phone.');
          return;
        }
      }

      setAudioLoading(true);
      const url = await fetchFallbackPreviewUrl(game.currentTrack);
      setAudioLoading(false);
      if (!url) {
        setAudioError('No instant preview found for this track — tap Re-Spin or connect Host Spotify.');
        return;
      }
      audio.src = url;
      audio.currentTime = Math.min(24, Math.max(0, startSec));
      try {
        await audio.play();
        setIsPlayingAudio(true);
        maskMediaSessionMetadata(null);
      } catch {
        setAudioError('Audio loaded! Tap "Spin Track" once more to play on this phone.');
      }
    },
    [game, isGuestInSpeakerMode, effectiveSpotifyReady, isOnlineMatch, online]
  );

  // Auto-spin fresh track on Host whenever a new round starts!
  useEffect(() => {
    if (!inMatch || !game || game.phase !== 'listening' || !game.currentTrack) return;
    if (isGuestInSpeakerMode) return;
    const key = `${game.round}_${game.currentTrack.id}`;
    if (key === lastSpunKeyRef.current) return;
    lastSpunKeyRef.current = key;

    if (effectiveSpotifyReady && spotifyPlayerRef.current) {
      spotifyPlayerRef.current
        .playTrack(game.currentTrack, 0)
        .then(() => {
          setAudioError('');
          setIsPlayingAudio(true);
        })
        .catch((err) => setAudioError(err?.message || 'Tap "Spin Track" to play on your Spotify speaker.'));
    } else if (fallbackAudioElRef.current) {
      fallbackAudioElRef.current.pause();
      setIsPlayingAudio(false);
      setPositionSec(0);
      setDurationSec(0);
    }
  }, [inMatch, game, isGuestInSpeakerMode, effectiveSpotifyReady]);

  // Execute remote playback commands sent by the active player (Host obeys for BOTH Spotify & Fallback!)
  useEffect(() => {
    if (!isOnlineMatch || !online.isHost || !online.playbackCmd?.id) return;
    if (online.playbackCmd.id === lastCmdIdRef.current) return;
    lastCmdIdRef.current = online.playbackCmd.id;
    const cmd = online.playbackCmd;
    const sp = spotifyPlayerRef.current;

    if (sp && effectiveSpotifyReady) {
      if (cmd.op === 'play' && game?.currentTrack) {
        sp.playTrack(game.currentTrack, (cmd.startSec || 0) * 1000).catch(() => {});
      } else if (cmd.op === 'toggle') sp.togglePlay().catch(() => {});
      else if (cmd.op === 'restart') sp.seekTo(0).catch(() => {});
      else if (cmd.op === 'seekBy') sp.seekBy((cmd.deltaSec || 20) * 1000).catch(() => {});
      else if (cmd.op === 'seekTo') sp.seekTo((cmd.sec || 45) * 1000).catch(() => {});
      return;
    }

    const audio = fallbackAudioElRef.current;
    if (!audio) return;
    if (cmd.op === 'restart') {
      if (audio.src) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
    } else if (cmd.op === 'seekBy' && audio.duration) {
      audio.currentTime = Math.min(audio.duration - 2, audio.currentTime + 10);
    } else if (cmd.op === 'seekTo' && audio.duration) {
      audio.currentTime = Math.min(audio.duration - 3, 12);
    } else if (cmd.op === 'toggle') {
      if (audio.src && !audio.paused) audio.pause();
      else if (audio.src) audio.play().catch(() => {});
    }
  }, [isOnlineMatch, online.isHost, online.playbackCmd, effectiveSpotifyReady, game]);

  // Playback control handlers (work locally OR forward to Host when remote/speaker guest nudges!)
  const shouldForwardToHost = Boolean(
    isOnlineMatch && !online.isHost && (online.rtcLive || isSpeakerMode)
  );

  const handlePlayToggle = async () => {
    if (shouldForwardToHost) {
      online.sendPlaybackCmd({ op: 'toggle' });
      return;
    }
    if (effectiveSpotifyReady && spotifyPlayerRef.current) {
      if (positionSec === 0 && !isPlayingAudio) {
        await spinCurrentTrack(0);
      } else {
        await spotifyPlayerRef.current.togglePlay().catch(() => spinCurrentTrack(0));
      }
      return;
    }
    const audio = fallbackAudioElRef.current;
    if (!audio) return;
    const cachedUrl = getCachedFallbackPreviewUrl(game?.currentTrack);
    const sameTrackLoaded = Boolean(audio.src && cachedUrl && audio.src === cachedUrl);
    if (sameTrackLoaded && !audio.paused) {
      audio.pause();
      setIsPlayingAudio(false);
    } else if (sameTrackLoaded) {
      audio.play().then(() => setIsPlayingAudio(true)).catch(() => spinCurrentTrack(0));
    } else {
      await spinCurrentTrack(0);
    }
  };

  const handleRestart = () => {
    if (shouldForwardToHost) {
      online.sendPlaybackCmd({ op: 'restart' });
      return;
    }
    if (effectiveSpotifyReady && spotifyPlayerRef.current) {
      spotifyPlayerRef.current.seekTo(0).catch(() => {});
      return;
    }
    if (fallbackAudioElRef.current) fallbackAudioElRef.current.currentTime = 0;
  };

  const handleSeekForward = () => {
    if (shouldForwardToHost) {
      online.sendPlaybackCmd({ op: 'seekBy', deltaSec: 20 });
      return;
    }
    if (effectiveSpotifyReady && spotifyPlayerRef.current) {
      spotifyPlayerRef.current.seekBy(20000).catch(() => {});
      return;
    }
    const audio = fallbackAudioElRef.current;
    if (audio && audio.duration) {
      audio.currentTime = Math.min(audio.duration - 2, audio.currentTime + 10);
    }
  };

  const handleJumpChorus = () => {
    if (shouldForwardToHost) {
      online.sendPlaybackCmd({ op: 'seekTo', sec: 45 });
      return;
    }
    if (effectiveSpotifyReady && spotifyPlayerRef.current) {
      spotifyPlayerRef.current.seekTo(45000).catch(() => {});
      return;
    }
    const audio = fallbackAudioElRef.current;
    if (audio && audio.duration) {
      audio.currentTime = Math.min(audio.duration - 3, 12);
    }
  };

  // =========================================================================
  // SYNCHRONIZED 10-SECOND COUNTER-GUESS WINDOW TIMER!
  // =========================================================================
  const counterEndsAt = game?.phase === 'counter_window' ? game.counterWindowEndsAt : null;
  const displayCounterSeconds = counterEndsAt ? counterSecondsLeft : COUNTER_WINDOW_SECONDS;

  useEffect(() => {
    if (!counterEndsAt) {
      return undefined;
    }
    let closedSent = false;
    const tick = () => {
      const rem = Math.max(0, (counterEndsAt - Date.now()) / 1000);
      setCounterSecondsLeft(rem);
      if (rem <= 0 && !closedSent) {
        closedSent = true;
        if (!isOnlineMatch || online.isHost) {
          dispatchGame({ type: 'CLOSE_COUNTER_WINDOW' });
        }
      }
    };
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [counterEndsAt, isOnlineMatch, online.isHost, dispatchGame]);

  // =========================================================================
  // HOST ACTIONS: SPOTIFY AUTH, PLAYLIST IMPORT & LIVE WEBRTC AUDIO BROADCAST
  // =========================================================================
  const handleConnectSpotify = async (roomCodeForReturn = '') => {
    setSpotifyError('');
    try {
      await startVinylSpotifyLogin(spotifyClientId, roomCodeForReturn);
    } catch (err) {
      setSpotifyError(err?.message || 'Could not start Spotify login.');
    }
  };

  const handleDisconnectSpotify = () => {
    clearVinylSpotifyAuth();
    setSpotifyConnected(false);
    setSpotifyDeviceReady(false);
    setSpotifyMode('none');
    setSpotifyDevices([]);
    setSelectedSpotifyDeviceId('');
  };

  const handleImportPlaylist = async (url) => {
    setImportingPlaylist(true);
    setSpotifyError('');
    try {
      const tracks = await importSpotifyPlaylistAsDeck(url);
      setCustomDeckInfo({ count: tracks.length, tracks });
    } catch (err) {
      setSpotifyError(err?.message || 'Could not import Spotify playlist.');
    } finally {
      setImportingPlaylist(false);
    }
  };

  const handleToggleHostBroadcast = async () => {
    if (!online.roomCode || !online.isHost) return;
    if (broadcasting && broadcastHandleRef.current) {
      await broadcastHandleRef.current.stop();
      broadcastHandleRef.current = null;
      setBroadcasting(false);
      setListenerStats({ totalPeers: 0, connected: 0 });
      return;
    }
    setAudioError('');
    try {
      const { db, uid, fb } = await getVROnlineClient();
      const handle = await startHostAudioBroadcast({
        roomCode: online.roomCode,
        hostUid: uid,
        db,
        fb,
        onListenersChange: (stats) => setListenerStats(stats),
        onStopped: () => {
          broadcastHandleRef.current = null;
          setBroadcasting(false);
          setListenerStats({ totalPeers: 0, connected: 0 });
        },
      });
      broadcastHandleRef.current = handle;
      setBroadcasting(true);
    } catch (err) {
      setAudioError(err?.message || 'Could not start live tab-audio broadcast.');
    }
  };

  const handleUnlockGuestAudio = () => {
    const el = guestAudioElRef.current;
    if (el && guestStreamRef.current) {
      el.srcObject = guestStreamRef.current;
      el.play()
        .then(() => setGuestAudioBlocked(false))
        .catch(() => {});
    }
  };

  const handleStartLocal = ({ names, winTarget, customDeck }) => {
    const players = names.map((nm, i) => ({
      id: `local_${i}`,
      name: nm,
      color: PLAYER_COLORS[i % PLAYER_COLORS.length],
    }));
    setLocalGame(
      createVinylGame({
        players,
        winTarget,
        seed: Math.floor(Math.random() * 900000) + 1000,
        customDeck,
      })
    );
  };

  const handleRematch = () => {
    if (isOnlineMatch) {
      if (online.isHost) {
        online.startOnlineMatch({
          winTarget: game.winTarget,
          customDeck: customDeckInfo?.tracks || null,
          audioMode: online.gameAudioMode || roomAudioMode,
        });
      }
    } else if (localGame) {
      const players = localGame.players.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
      }));
      setLocalGame(
        createVinylGame({
          players,
          winTarget: localGame.winTarget,
          seed: Math.floor(Math.random() * 900000) + 1000,
          customDeck: customDeckInfo?.tracks || null,
        })
      );
    }
  };

  const handleLeave = () => {
    broadcastHandleRef.current?.stop();
    broadcastHandleRef.current = null;
    setBroadcasting(false);
    spotifyPlayerRef.current?.pause().catch(() => {});
    fallbackAudioElRef.current?.pause();
    if (isOnlineMatch) online.leaveRoom();
    else setLocalGame(null);
  };

  const handleCopyRoom = async () => {
    if (!online.roomCode) return;
    const url = buildVRInviteUrl(online.roomCode);
    if (typeof navigator !== 'undefined' && navigator.share && isMobile) {
      try {
        await navigator.share({ title: `Vinyl Rush · ${online.roomCode}`, url });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  if (!inMatch) {
    return (
      <VinylLobby
        initialRoomCode={initialRoomCode}
        online={online}
        roomAudioMode={roomAudioMode}
        onChangeRoomAudioMode={setRoomAudioMode}
        spotifyConnected={spotifyConnected}
        spotifyClientId={spotifyClientId}
        onChangeSpotifyClientId={setSpotifyClientId}
        onConnectSpotify={handleConnectSpotify}
        onDisconnectSpotify={handleDisconnectSpotify}
        spotifyError={spotifyError}
        customDeckInfo={customDeckInfo}
        onImportPlaylist={handleImportPlaylist}
        onClearCustomDeck={() => setCustomDeckInfo(null)}
        importingPlaylist={importingPlaylist}
        onStartLocal={handleStartLocal}
      />
    );
  }

  // Computed Timeline Gap Preview (works BOTH via typing a year OR tapping a gap directly!)
  const parsedYear = Number.parseInt(guessYear, 10);
  const validGuessYear = Number.isFinite(parsedYear) && parsedYear >= 1900 && parsedYear <= 2030;
  const computedPreviewGap =
    game.phase === 'listening' && isMyTurn
      ? manualGapOverride !== null
        ? manualGapOverride
        : validGuessYear && activePlayer
          ? getGapIndexForYear(activePlayer.timeline, parsedYear)
          : null
      : null;

  // Computed Counter-Guess Gap Preview (must be DIFFERENT from activeGuess.gapIndex; tap OR year!)
  const parsedCounterYear = Number.parseInt(counterYear, 10);
  const validCounterYear =
    Number.isFinite(parsedCounterYear) && parsedCounterYear >= 1900 && parsedCounterYear <= 2030;
  const computedCounterGap =
    game.phase === 'counter_input' && isMyCounterInput && activePlayer
      ? counterGapOverride !== null
        ? counterGapOverride
        : validCounterYear
          ? getGapIndexForYear(activePlayer.timeline, parsedCounterYear)
          : null
      : null;
  const counterGapConflict =
    computedCounterGap !== null &&
    game.activeGuess &&
    computedCounterGap === game.activeGuess.gapIndex;

  const canControlPlayback = Boolean(
    game.phase === 'listening' &&
      (!isOnlineMatch ||
        online.isHost ||
        (activePlayer?.id === online.uid && (online.rtcLive || isSpeakerMode)))
  );

  const isShortPreview = !effectiveSpotifyReady && !(isOnlineMatch && !online.isHost && online.rtcLive);

  const audioSourceLabel = effectiveSpotifyReady
    ? effectiveSpotifyMode === 'connect'
      ? '🔊 Host Spotify Speaker'
      : broadcasting
        ? `Spotify Full · 📡 LIVE (${listenerStats.connected})`
        : isSpeakerMode
          ? '🔊 Host Spotify Speaker'
          : 'Host Spotify Full Track'
    : isOnlineMatch && !online.isHost && online.rtcLive
      ? effectiveGuestAudioStatus === 'live'
        ? '📡 Live Stereo Stream'
        : '📡 Joining Audio...'
      : isSpeakerMode
        ? '🔊 Host Speaker Preview'
        : 'Built-In Audio Preview';

  const winnerPlayer = game.winnerId ? game.players.find((p) => p.id === game.winnerId) : null;
  const counterClaimer = game.counterClaimerId
    ? game.players.find((p) => p.id === game.counterClaimerId)
    : null;
  const inspectedPlayer = inspectedPlayerId
    ? game.players.find((p) => p.id === inspectedPlayerId)
    : null;
  const decadeHintValue =
    game.decadeHintShown && game.currentTrack
      ? Math.floor(game.currentTrack.year / 10) * 10
      : null;

  const sortedPlayers = [...game.players].sort(
    (a, b) => b.timeline.length - a.timeline.length || b.tokens - a.tokens
  );

  const handleSubmitGuess = (e) => {
    e.preventDefault();
    if (!isMyTurn || computedPreviewGap === null) return;
    dispatchGame({
      type: 'SUBMIT_GUESS',
      playerId: activePlayer.id,
      year: validGuessYear ? parsedYear : null,
      gapIndex: computedPreviewGap,
      artist: guessArtist,
      title: guessTitle,
      now: Date.now(),
    });
  };

  const handleBuzzCounter = async () => {
    if (!canBuzzCounter) return;
    vinylSfx.playBuzzIn();
    await dispatchGame({
      type: 'CLAIM_COUNTER',
      playerId: isOnlineMatch
        ? online.uid
        : game.players.find((p) => p.id !== activePlayer.id && p.tokens >= 1)?.id,
    });
  };

  const handleSubmitCounter = (e) => {
    e.preventDefault();
    if (!isMyCounterInput || computedCounterGap === null || counterGapConflict) {
      return;
    }
    dispatchGame({
      type: 'SUBMIT_COUNTER',
      playerId: game.counterClaimerId,
      year: validCounterYear ? parsedCounterYear : null,
      gapIndex: computedCounterGap,
    });
  };

  const activeGuessSummary = game.activeGuess
    ? game.activeGuess.year !== null && game.activeGuess.year !== undefined
      ? `${game.activeGuess.year} (${formatGapRange(activePlayer.timeline, game.activeGuess.gapIndex)})`
      : formatGapRange(activePlayer.timeline, game.activeGuess.gapIndex)
    : '';

  return (
    <div className="relative flex min-h-screen flex-col bg-[#080514] pb-6 text-slate-100">
      {/* Hidden Audio Elements (Guest WebRTC Live Stream + Built-In Fallback Player) */}
      <audio ref={guestAudioElRef} autoPlay playsInline className="hidden" />
      <audio
        ref={fallbackAudioElRef}
        playsInline
        className="hidden"
        onTimeUpdate={(e) => {
          setPositionSec(e.currentTarget.currentTime || 0);
          setDurationSec(e.currentTarget.duration || 0);
        }}
        onEnded={() => setIsPlayingAudio(false)}
        onPause={() => setIsPlayingAudio(false)}
        onPlay={() => setIsPlayingAudio(true)}
      />

      {/* Compact Neon 80s Top Bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-fuchsia-500/25 bg-[#0c071c]/95 px-3 py-2 backdrop-blur-md sm:px-4 sm:py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={handleLeave}
            className="shrink-0 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:border-fuchsia-400/50 hover:text-white cursor-pointer"
          >
            ←
            <span className="ml-1 hidden sm:inline">{isOnlineMatch ? 'Leave' : 'Lobby'}</span>
          </button>
          <div className="flex items-center gap-1.5">
            <VinylRushMonogram size={24} />
            <span className="hidden bg-gradient-to-r from-fuchsia-300 to-cyan-300 bg-clip-text text-sm font-black uppercase tracking-wider text-transparent sm:inline">
              Vinyl Rush
            </span>
          </div>
          {isOnlineMatch && (
            <button
              type="button"
              onClick={handleCopyRoom}
              className="truncate rounded-lg border border-cyan-400/40 bg-cyan-400/15 px-2 py-1 font-mono text-[11px] font-bold text-cyan-200 hover:bg-cyan-400/25 cursor-pointer"
            >
              {online.roomCode} {copiedCode ? '✓' : '↗'}
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <span className="rounded-lg border border-amber-400/35 bg-amber-400/10 px-2 py-1 font-mono text-[11px] font-bold text-amber-200">
            🏆 {game.winTarget}
          </span>

          {/* Desktop Remote WebRTC Broadcast Button (hidden in In-Room Speaker Mode!) */}
          {isOnlineMatch && online.isHost && !isSpeakerMode && supportsTabAudioCapture() && (
            <button
              type="button"
              onClick={handleToggleHostBroadcast}
              className={`rounded-xl px-2.5 py-1.5 text-xs font-black transition cursor-pointer ${
                broadcasting
                  ? 'border border-rose-400 bg-rose-500/25 text-rose-100 shadow-[0_0_20px_rgba(244,63,94,0.4)]'
                  : 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow hover:brightness-110'
              }`}
            >
              {broadcasting ? `🔴 LIVE (${listenerStats.connected})` : '📡 Broadcast'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setSfxOverride(!effectiveSfxMuted)}
            title={effectiveSfxMuted ? 'Unmute game sound effects' : 'Mute game sound effects'}
            className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            {effectiveSfxMuted ? '🔇' : '🔊'}
            <span className="ml-1 hidden sm:inline">{effectiveSfxMuted ? 'SFX Off' : 'SFX'}</span>
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-3 p-3 sm:gap-4 sm:p-4 lg:grid-cols-[1fr_320px]">
        {/* Left: Status + Turntable + Timeline + Action Controls */}
        <div className="min-w-0 space-y-3 sm:space-y-4">
          {/* Active Turn Status Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#120b26]/90 px-3.5 py-2.5 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="inline-block h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: activePlayer?.color || '#EC4899' }}
              />
              <span className="truncate font-extrabold text-white">
                {game.phase === 'listening' &&
                  (isMyTurn ? 'Your Turn! Listen & Place' : `${activePlayer?.name}'s Turn`)}
                {game.phase === 'counter_window' && `⚡ 10s Steal Window!`}
                {game.phase === 'counter_input' &&
                  (isMyCounterInput
                    ? '⚡ Your Steal! Pick a Slot'
                    : `⚡ ${counterClaimer?.name} Buzzed In!`)}
                {game.phase === 'reveal' && 'Track Revealed!'}
                {game.phase === 'finished' && `🏆 ${winnerPlayer?.name} Wins!`}
              </span>
            </div>
            {myPlayer && (
              <span className="shrink-0 rounded-full border border-amber-300/40 bg-amber-400/15 px-2.5 py-0.5 font-mono text-[11px] font-black text-amber-200">
                🪙 {myPlayer.tokens}
              </span>
            )}
          </div>

          {/* Mobile Quick Score Strip (tap any player chip to peek at their timeline!) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:hidden">
            {sortedPlayers.map((pl) => {
              const isTurn = pl.id === activePlayer?.id && game.phase !== 'finished';
              const isInspected = inspectedPlayerId === pl.id;
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => setInspectedPlayerId((prev) => (prev === pl.id ? null : pl.id))}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                    isTurn
                      ? 'border-fuchsia-400/80 bg-fuchsia-500/20 text-white'
                      : isInspected
                        ? 'border-cyan-400/80 bg-cyan-400/15 text-cyan-100'
                        : 'border-white/10 bg-[#120b26]/80 text-slate-300'
                  }`}
                >
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: pl.color }}
                  />
                  <span className="max-w-[78px] truncate">{pl.name}</span>
                  <span className="font-mono text-cyan-200">
                    {pl.timeline.length}/{game.winTarget}
                  </span>
                  <span className="font-mono text-amber-300">🪙{pl.tokens}</span>
                </button>
              );
            })}
          </div>

          {/* Neon Spinning Vinyl Turntable (Sleek compact strip for Guests in Speaker Mode!) */}
          <TurntableDeck
            round={game.round}
            isPlayingAudio={isPlayingAudio}
            audioLoading={audioLoading}
            canControlPlayback={canControlPlayback}
            audioSourceLabel={audioSourceLabel}
            audioError={audioError || spotifyError}
            positionSec={positionSec}
            durationSec={durationSec}
            isShortPreview={isShortPreview}
            decadeHint={decadeHintValue}
            compactGuestSpeaker={isGuestInSpeakerMode}
            guestAudioStatus={effectiveGuestAudioStatus}
            guestAudioBlocked={effectiveGuestAudioBlocked}
            spotifyConnectMode={effectiveSpotifyReady && effectiveSpotifyMode === 'connect'}
            spotifyDevices={spotifyDevices}
            selectedSpotifyDeviceId={selectedSpotifyDeviceId}
            onSelectSpotifyDevice={(id) => {
              setSelectedSpotifyDeviceId(id);
              spotifyPlayerRef.current?.setDeviceId?.(id);
            }}
            onRefreshSpotifyDevices={() => spotifyPlayerRef.current?.refreshDevices?.()}
            onUnlockGuestAudio={handleUnlockGuestAudio}
            onPlayToggle={handlePlayToggle}
            onRestart={handleRestart}
            onSeekForward={handleSeekForward}
            onJumpChorus={handleJumpChorus}
          />

          {/* ===================== PHASE 2 BUZZER (TOP PRIORITY ON PHONES!) ===================== */}
          {game.phase === 'counter_window' && game.activeGuess && (
            <div className="rounded-3xl border-2 border-amber-400/75 bg-gradient-to-b from-[#271234]/95 to-[#120922]/95 p-4 text-center shadow-[0_0_45px_rgba(251,191,36,0.3)] sm:p-5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="uppercase tracking-wider text-amber-300">
                  ⚡ Counter-Guess Window
                </span>
                <span className="font-mono text-lg font-black text-white">
                  {displayCounterSeconds.toFixed(1)}s
                </span>
              </div>

              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-black/50">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 via-fuchsia-400 to-rose-500 transition-all duration-100"
                  style={{
                    width: `${Math.min(100, (displayCounterSeconds / COUNTER_WINDOW_SECONDS) * 100)}%`,
                  }}
                />
              </div>

              <p className="mt-2.5 text-sm font-bold text-white">
                {activePlayer?.name} placed it at{' '}
                <span className="font-mono text-fuchsia-300">{activeGuessSummary}</span>
              </p>

              <div className="mt-3.5 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
                {canBuzzCounter ? (
                  <button
                    type="button"
                    onClick={handleBuzzCounter}
                    className="w-full rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 px-6 py-4 text-sm font-black uppercase tracking-wider text-slate-950 shadow-[0_0_32px_rgba(251,191,36,0.65)] transition hover:scale-[1.02] active:scale-95 cursor-pointer sm:w-auto sm:py-3.5"
                  >
                    ⚡ BUZZ IN &amp; STEAL! (-1 🪙)
                  </button>
                ) : (
                  <p className="text-xs font-semibold text-slate-300">
                    {isOnlineMatch && online.uid === activePlayer?.id
                      ? 'Rivals have 10 seconds to challenge your slot...'
                      : 'Need at least 1 🪙 Token to counter-guess!'}
                  </p>
                )}

                {(!isOnlineMatch || online.isHost) && (
                  <button
                    type="button"
                    onClick={() => dispatchGame({ type: 'CLOSE_COUNTER_WINDOW' })}
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-white/10 cursor-pointer sm:w-auto"
                  >
                    No Challenge · Reveal Now
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Active Player's Timeline (Tap ANY slot directly OR type a year below!) */}
          {activePlayer && (
            <TimelineBoard
              ownerName={activePlayer.name}
              ownerColor={activePlayer.color}
              timeline={activePlayer.timeline}
              winTarget={game.winTarget}
              previewGapIndex={computedPreviewGap}
              previewYear={validGuessYear ? parsedYear : null}
              lockedGapIndex={game.activeGuess ? game.activeGuess.gapIndex : null}
              lockedYear={game.activeGuess ? game.activeGuess.year : null}
              counterGapIndex={
                game.counterGuess
                  ? game.counterGuess.gapIndex
                  : computedCounterGap !== null && !counterGapConflict
                    ? computedCounterGap
                    : null
              }
              counterYear={
                game.counterGuess
                  ? game.counterGuess.year
                  : validCounterYear
                    ? parsedCounterYear
                    : null
              }
              disabledGapIndex={
                game.phase === 'counter_input' && game.activeGuess
                  ? game.activeGuess.gapIndex
                  : null
              }
              interactiveHint={
                isMyTurn
                  ? 'Tap a + slot above to place directly, or type a year below for +1 🪙 exact bonus.'
                  : isMyCounterInput
                    ? 'Tap any different + slot above (or type a counter year below) to steal!'
                    : ''
              }
              onSelectGap={
                isMyTurn
                  ? (gapIdx) => patchForm({ manualGapOverride: gapIdx })
                  : isMyCounterInput
                    ? (gapIdx) => {
                        if (gapIdx !== game.activeGuess?.gapIndex) {
                          patchForm({ counterGapOverride: gapIdx });
                        }
                      }
                    : null
              }
            />
          )}

          {/* ===================== PHASE 1: ACTIVE PLAYER GUESS FORM ===================== */}
          {game.phase === 'listening' && (
            <div className="rounded-3xl border border-cyan-400/30 bg-[#110a24]/90 p-4 shadow-xl backdrop-blur-md sm:p-5">
              {isMyTurn ? (
                <form onSubmit={handleSubmitGuess} className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-cyan-200 sm:text-sm">
                      Place Your Card
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={activePlayer.tokens < 1 || game.decadeHintShown}
                        onClick={() =>
                          dispatchGame({ type: 'USE_DECADE_HINT', playerId: activePlayer.id })
                        }
                        className="rounded-xl border border-amber-400/45 bg-amber-400/15 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 transition hover:bg-amber-400/25 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                      >
                        💡 Decade (-1 🪙)
                      </button>
                      <button
                        type="button"
                        disabled={activePlayer.tokens < 1}
                        onClick={() =>
                          dispatchGame({ type: 'SKIP_TRACK', playerId: activePlayer.id })
                        }
                        className="rounded-xl border border-fuchsia-400/45 bg-fuchsia-500/15 px-2.5 py-1.5 text-[11px] font-bold text-fuchsia-200 transition hover:bg-fuchsia-500/25 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                      >
                        ⏭️ Re-Spin (-1 🪙)
                      </button>
                    </div>
                  </div>

                  {/* Year Input + Collapsible Artist/Title Bonus on Mobile (Always visible on Desktop) */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        Year (Optional if slot tapped · +1 🪙 exact!)
                      </label>
                      <div className="relative mt-1">
                        <input
                          type="number"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          min={1920}
                          max={2026}
                          value={guessYear}
                          onChange={(e) =>
                            patchForm({ guessYear: e.target.value, manualGapOverride: null })
                          }
                          placeholder="e.g. 1985"
                          className="w-full rounded-xl border-2 border-amber-400/50 bg-black/45 px-3.5 py-2.5 font-mono text-lg font-black text-white placeholder-slate-500 focus:border-amber-300 focus:outline-none"
                        />
                        {guessYear && (
                          <button
                            type="button"
                            onClick={() => patchForm({ guessYear: '' })}
                            aria-label="Clear year"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg bg-white/10 px-2 py-0.5 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                          >
                            ×
                          </button>
                        )}
                      </div>
                      {computedPreviewGap !== null && (
                        <p className="mt-1 font-mono text-[11px] font-bold text-cyan-300">
                          → Slot: {formatGapRange(activePlayer.timeline, computedPreviewGap)}
                        </p>
                      )}
                    </div>

                    {/* Mobile 1-tap toggle for Artist & Title bonus fields */}
                    <button
                      type="button"
                      onClick={() => patchForm({ showBonusInputs: !showBonusInputs })}
                      className="flex items-center justify-between rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-bold text-cyan-200 sm:hidden cursor-pointer"
                    >
                      <span>
                        🎤 {showBonusInputs ? 'Hide' : 'Add'} Artist &amp; Title Bonus (+1 🪙)
                      </span>
                      <span className="font-mono text-sm">{showBonusInputs ? '−' : '+'}</span>
                    </button>

                    <div className={showBonusInputs ? 'block' : 'hidden sm:block'}>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                        Artist (Both = +1 🪙)
                      </label>
                      <input
                        type="text"
                        maxLength={64}
                        value={guessArtist}
                        onChange={(e) => patchForm({ guessArtist: e.target.value })}
                        placeholder="e.g. Queen"
                        className="mt-1 w-full rounded-xl border border-white/15 bg-black/45 px-3.5 py-2.5 text-base font-semibold text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none sm:py-3 sm:text-sm"
                      />
                    </div>

                    <div className={showBonusInputs ? 'block' : 'hidden sm:block'}>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                        Song Title (Both = +1 🪙)
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={guessTitle}
                        onChange={(e) => patchForm({ guessTitle: e.target.value })}
                        placeholder="e.g. Bohemian Rhapsody"
                        className="mt-1 w-full rounded-xl border border-white/15 bg-black/45 px-3.5 py-2.5 text-base font-semibold text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none sm:py-3 sm:text-sm"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={computedPreviewGap === null}
                    className="w-full rounded-2xl bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 py-3.5 text-sm font-black uppercase tracking-wider text-slate-950 shadow-[0_0_28px_rgba(236,72,153,0.4)] transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                  >
                    {computedPreviewGap === null
                      ? 'Tap a Slot Above or Type a Year'
                      : validGuessYear
                        ? `Lock In Year ${parsedYear} →`
                        : `Lock In Slot (${formatGapRange(activePlayer.timeline, computedPreviewGap)}) →`}
                  </button>
                </form>
              ) : (
                <div className="py-3 text-center">
                  <p className="text-sm font-bold text-white">
                    {activePlayer?.name} is listening &amp; placing the track...
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Stay ready — once they lock in, you have{' '}
                    <strong className="text-amber-300">10 seconds</strong> to buzz in and steal if
                    their slot looks wrong!
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ===================== PHASE 3: CHALLENGER ENTERS COUNTER-GUESS ===================== */}
          {game.phase === 'counter_input' && (
            <div className="rounded-3xl border-2 border-amber-300/75 bg-[#1b0e2e]/95 p-4 shadow-2xl sm:p-5">
              {isMyCounterInput ? (
                <form onSubmit={handleSubmitCounter} className="space-y-3">
                  <h3 className="text-sm font-black uppercase tracking-wider text-amber-300">
                    ⚡ You Buzzed In First! Pick Your Counter Slot
                  </h3>
                  <p className="text-xs text-slate-300">
                    Tap any <strong>different + slot</strong> on {activePlayer?.name}&apos;s
                    timeline above, or type a counter year below (exact year = +1 🪙!).
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="number"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      min={1920}
                      max={2026}
                      value={counterYear}
                      onChange={(e) =>
                        patchForm({ counterYear: e.target.value, counterGapOverride: null })
                      }
                      placeholder="Optional exact year (e.g. 1998)"
                      className="flex-1 rounded-xl border-2 border-amber-300/60 bg-black/50 px-3.5 py-2.5 font-mono text-lg font-black text-white focus:border-amber-300 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={computedCounterGap === null || counterGapConflict}
                      className="rounded-xl bg-gradient-to-r from-amber-300 to-fuchsia-400 px-6 py-3 text-xs font-black uppercase tracking-wider text-slate-950 shadow-lg disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      {computedCounterGap !== null && !counterGapConflict
                        ? validCounterYear
                          ? `Lock Steal (${parsedCounterYear}) →`
                          : `Lock Steal (${formatGapRange(activePlayer.timeline, computedCounterGap)}) →`
                        : 'Tap a Slot or Type Year'}
                    </button>
                  </div>
                  {counterGapConflict && (
                    <p className="text-xs font-bold text-rose-300">
                      That lands in the same slot as {activePlayer?.name}! Pick a different slot on
                      the timeline above.
                    </p>
                  )}
                </form>
              ) : (
                <p className="py-3 text-center text-sm font-bold text-amber-200">
                  ⚡ {counterClaimer?.name} hit the buzzer first and is placing their counter-guess...
                </p>
              )}
            </div>
          )}

          {/* Optional Inspected Rival Timeline (or own timeline when waiting) */}
          {inspectedPlayer && inspectedPlayer.id !== activePlayer?.id && (
            <TimelineBoard
              ownerName={inspectedPlayer.name}
              ownerColor={inspectedPlayer.color}
              timeline={inspectedPlayer.timeline}
              winTarget={game.winTarget}
            />
          )}

          {/* Compact Mobile Feed & Room Chat Toggle Bar */}
          <div className="space-y-2 lg:hidden">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMobilePanelTab((t) => (t === 'feed' ? 'closed' : 'feed'))}
                className={`flex-1 rounded-xl border py-2 text-xs font-bold transition cursor-pointer ${
                  mobilePanelTab === 'feed'
                    ? 'border-cyan-400/60 bg-cyan-400/15 text-cyan-100'
                    : 'border-white/10 bg-[#100a22]/85 text-slate-300'
                }`}
              >
                📜 Turntable Feed
              </button>
              {isOnlineMatch && (
                <button
                  type="button"
                  onClick={() => setMobilePanelTab((t) => (t === 'chat' ? 'closed' : 'chat'))}
                  className={`flex-1 rounded-xl border py-2 text-xs font-bold transition cursor-pointer ${
                    mobilePanelTab === 'chat'
                      ? 'border-fuchsia-400/60 bg-fuchsia-500/15 text-fuchsia-100'
                      : 'border-white/10 bg-[#100a22]/85 text-slate-300'
                  }`}
                >
                  💬 Room Chat {online.chat.length > 0 ? `(${online.chat.length})` : ''}
                </button>
              )}
            </div>

            {mobilePanelTab === 'feed' && (
              <div className="rounded-2xl border border-white/10 bg-[#100a22]/90 p-3.5 text-[11px]">
                <div className="max-h-36 space-y-1 overflow-y-auto text-slate-300">
                  {[...game.log].reverse().slice(0, 10).map((line, i) => (
                    <p key={i} className="leading-snug">
                      • {line}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {mobilePanelTab === 'chat' && isOnlineMatch && (
              <div className="rounded-2xl border border-white/10 bg-[#100a22]/90 p-3.5 text-xs">
                <div className="max-h-36 space-y-1 overflow-y-auto text-[11px]">
                  {online.chat.length === 0 ? (
                    <p className="text-slate-500">Drop a reaction or trash-talk a guess...</p>
                  ) : (
                    online.chat.map((m) => (
                      <div key={m.id}>
                        <span className="font-bold text-cyan-300">{m.name}: </span>
                        <span className="text-slate-200">{m.text}</span>
                      </div>
                    ))
                  )}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!chatInput.trim()) return;
                    online.postChat(chatInput);
                    setChatInput('');
                  }}
                  className="mt-2 flex gap-1.5"
                >
                  <input
                    type="text"
                    maxLength={220}
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Chat..."
                    className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-base text-white focus:border-cyan-400 focus:outline-none sm:text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-cyan-400 px-3.5 py-2 text-xs font-black text-slate-950 cursor-pointer"
                  >
                    Send
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar (Desktop): Scoreboard + Spin Feed + Room Chat */}
        <aside className="hidden flex-col gap-3 lg:flex">
          {/* Player Standings */}
          <div className="rounded-3xl border border-white/10 bg-[#100a22]/90 p-4 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black uppercase tracking-widest text-cyan-300">
                Dancefloor Standings
              </p>
              <span className="text-[10px] text-slate-400">Click to inspect timeline</span>
            </div>
            <div className="mt-2.5 space-y-2">
              {sortedPlayers.map((pl) => {
                const pct = Math.min(100, Math.round((pl.timeline.length / game.winTarget) * 100));
                const isTurn = pl.id === activePlayer?.id && game.phase !== 'finished';
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() =>
                      setInspectedPlayerId((prev) => (prev === pl.id ? null : pl.id))
                    }
                    className={`w-full rounded-2xl border p-2.5 text-left text-xs transition cursor-pointer ${
                      isTurn
                        ? 'border-fuchsia-400/70 bg-fuchsia-500/15 shadow-[0_0_20px_rgba(236,72,153,0.18)]'
                        : 'border-white/10 bg-black/30 hover:border-cyan-400/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 font-bold text-white">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: pl.color }}
                        />
                        {pl.name}
                      </span>
                      <div className="flex items-center gap-2 font-mono text-[11px]">
                        <span className="text-amber-300">🪙{pl.tokens}</span>
                        <span className="font-black text-cyan-200">
                          {pl.timeline.length}/{game.winTarget}
                        </span>
                      </div>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: pl.color }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Spin Log */}
          <div className="rounded-3xl border border-white/10 bg-[#100a22]/85 p-4 text-[11px] backdrop-blur-md">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Turntable Feed
            </p>
            <div className="mt-2 max-h-36 space-y-1 overflow-y-auto text-slate-300">
              {[...game.log].reverse().slice(0, 10).map((line, i) => (
                <p key={i} className="leading-snug">
                  • {line}
                </p>
              ))}
            </div>
          </div>

          {/* Live Online Room Chat */}
          {isOnlineMatch && (
            <div className="rounded-3xl border border-white/10 bg-[#100a22]/85 p-4 text-xs backdrop-blur-md">
              <p className="text-[10px] font-black uppercase tracking-widest text-fuchsia-300">
                Room Chat
              </p>
              <div className="mt-2 max-h-32 space-y-1 overflow-y-auto text-[11px]">
                {online.chat.length === 0 ? (
                  <p className="text-slate-500">Drop a reaction or trash-talk a guess...</p>
                ) : (
                  online.chat.map((m) => (
                    <div key={m.id}>
                      <span className="font-bold text-cyan-300">{m.name}: </span>
                      <span className="text-slate-200">{m.text}</span>
                    </div>
                  ))
                )}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!chatInput.trim()) return;
                  online.postChat(chatInput);
                  setChatInput('');
                }}
                className="mt-2 flex gap-1.5"
              >
                <input
                  type="text"
                  maxLength={220}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Chat..."
                  className="flex-1 rounded-xl border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-cyan-400 px-3 py-1.5 text-xs font-black text-slate-950 cursor-pointer"
                >
                  Send
                </button>
              </form>
            </div>
          )}
        </aside>
      </div>

      {/* Reveal & Winner Modal */}
      {(game.phase === 'reveal' || game.phase === 'finished') && (
        <RevealModal
          resolution={game.lastResolution}
          winnerPlayer={winnerPlayer}
          canAdvance={
            !isOnlineMatch ||
            online.isHost ||
            (game.phase === 'reveal' && activePlayer?.id === online.uid)
          }
          onNextRound={() => dispatchGame({ type: 'NEXT_ROUND' })}
          onRematch={handleRematch}
          onLeave={handleLeave}
        />
      )}
    </div>
  );
}
