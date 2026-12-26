/* ============================================================================
   VINYL RUSH — LIVE BROWSER AUDIO BROADCAST (PEER-TO-PEER WEBRTC VIA FIREBASE)
   - Host clicks "Broadcast Tab Audio" on desktop Chrome/Edge -> captures crisp
     stereo audio straight from the Vinyl Rush tab (Spotify Web Playback SDK!)
     and streams it live via WebRTC to EVERY friend's phone or laptop browser!
   - Zero Discord needed, zero Spotify logins for friends, zero backend server!
   - Signaling runs over the existing free Firebase Realtime Database under
     `vr_rooms/{CODE}/rtc/`.
   ============================================================================ */

const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function supportsTabAudioCapture() {
  return Boolean(
    typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getDisplayMedia === 'function' &&
      typeof window !== 'undefined' &&
      typeof window.RTCPeerConnection === 'function'
  );
}

/**
 * Host captures the current Vinyl Rush tab's stereo audio and broadcasts it
 * automatically to every guest in `vr_rooms/{roomCode}/rtc/requests`.
 */
export async function startHostAudioBroadcast({
  roomCode,
  hostUid,
  db,
  fb,
  onListenersChange,
  onStopped,
}) {
  if (!supportsTabAudioCapture()) {
    throw new Error('Live tab-audio broadcast requires desktop Chrome or Edge.');
  }

  const rawStream = await navigator.mediaDevices.getDisplayMedia({
    video: true, // Required by spec to show the tab picker; stopped immediately after capture!
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    },
    preferCurrentTab: true,
    selfBrowserSurface: 'include',
  });

  // Immediately drop the dummy video track so we stream pure stereo music only!
  for (const vt of rawStream.getVideoTracks()) {
    vt.stop();
    rawStream.removeTrack(vt);
  }

  const audioTracks = rawStream.getAudioTracks();
  if (audioTracks.length === 0) {
    throw new Error('No audio track shared! Re-click and check "Share tab audio" in the picker.');
  }

  const audioOnlyStream = new MediaStream(audioTracks);
  const peers = new Map(); // guestUid -> { pc, unsubs: [] }
  let disposed = false;

  const notifyCount = () => {
    let connected = 0;
    for (const entry of peers.values()) {
      if (entry.pc.connectionState === 'connected' || entry.pc.iceConnectionState === 'connected') {
        connected += 1;
      }
    }
    onListenersChange?.({ totalPeers: peers.size, connected });
  };

  // Mark room broadcast as live!
  const rtcRoot = fb.ref(db, `vr_rooms/${roomCode}/rtc`);
  await fb.set(fb.ref(db, `vr_rooms/${roomCode}/rtc/live`), {
    active: true,
    hostUid,
    startedAt: Date.now(),
  });

  const closePeer = (guestUid) => {
    const existing = peers.get(guestUid);
    if (!existing) return;
    for (const u of existing.unsubs) {
      try {
        u();
      } catch {
        // ignore
      }
    }
    try {
      existing.pc.close();
    } catch {
      // ignore
    }
    peers.delete(guestUid);
    notifyCount();
  };

  const connectGuest = async (guestUid, reqNonce) => {
    if (disposed || guestUid === hostUid) return;
    const prev = peers.get(guestUid);
    if (prev && prev.nonce === reqNonce) return;
    if (prev) closePeer(guestUid);

    const pc = new RTCPeerConnection(RTC_CONFIG);
    const unsubs = [];
    const peerPath = `vr_rooms/${roomCode}/rtc/peers/${guestUid}`;
    peers.set(guestUid, { pc, unsubs, nonce: reqNonce });

    for (const track of audioOnlyStream.getAudioTracks()) {
      pc.addTrack(track, audioOnlyStream);
    }

    pc.onconnectionstatechange = notifyCount;
    pc.oniceconnectionstatechange = notifyCount;

    // Clear old signaling state for this guest before writing fresh offer
    await fb.remove(fb.ref(db, peerPath));

    pc.onicecandidate = (ev) => {
      if (!ev.candidate || disposed) return;
      const cKey = `h_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      fb.set(fb.ref(db, `${peerPath}/hostIce/${cKey}`), ev.candidate.toJSON()).catch(() => {});
    };

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await fb.set(fb.ref(db, `${peerPath}/offer`), {
      type: offer.type,
      sdp: offer.sdp,
      nonce: reqNonce,
    });

    const answerUnsub = fb.onValue(fb.ref(db, `${peerPath}/answer`), async (snap) => {
      if (!snap.exists() || disposed) return;
      const ans = snap.val();
      if (!ans?.sdp || pc.currentRemoteDescription) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription({ type: ans.type, sdp: ans.sdp }));
      } catch {
        // ignore duplicate answer
      }
    });
    unsubs.push(answerUnsub);

    const seenGuestIce = new Set();
    const iceUnsub = fb.onValue(fb.ref(db, `${peerPath}/guestIce`), (snap) => {
      if (!snap.exists() || disposed) return;
      const all = snap.val() || {};
      for (const [k, cand] of Object.entries(all)) {
        if (seenGuestIce.has(k)) continue;
        seenGuestIce.add(k);
        pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      }
    });
    unsubs.push(iceUnsub);
    notifyCount();
  };

  // Watch all guests requesting the live audio stream!
  const reqUnsub = fb.onValue(fb.ref(db, `vr_rooms/${roomCode}/rtc/requests`), (snap) => {
    if (disposed) return;
    const reqs = snap.exists() ? snap.val() : {};
    for (const [guestUid, val] of Object.entries(reqs || {})) {
      if (val?.nonce) {
        connectGuest(guestUid, val.nonce).catch(() => {});
      }
    }
    for (const existingUid of peers.keys()) {
      if (!reqs || !reqs[existingUid]) {
        closePeer(existingUid);
      }
    }
  });

  const stop = async () => {
    if (disposed) return;
    disposed = true;
    try {
      reqUnsub();
    } catch {
      // ignore
    }
    for (const guestUid of Array.from(peers.keys())) {
      closePeer(guestUid);
    }
    for (const tr of audioOnlyStream.getTracks()) {
      tr.stop();
    }
    try {
      await fb.remove(rtcRoot);
    } catch {
      // ignore
    }
    onStopped?.();
  };

  // If host hits browser's "Stop sharing" pill, clean up automatically
  audioTracks[0].addEventListener('ended', () => {
    stop();
  });

  return { stop };
}

/**
 * Guest connects to the Host's live WebRTC audio broadcast inside `vr_rooms/{roomCode}/rtc/`.
 */
export function subscribeGuestAudioBroadcast({
  roomCode,
  myUid,
  db,
  fb,
  onStream,
  onStatusChange,
}) {
  let disposed = false;
  let pc = null;
  let peerUnsubs = [];
  let activeNonce = '';

  const teardownPeer = () => {
    for (const u of peerUnsubs) {
      try {
        u();
      } catch {
        // ignore
      }
    }
    peerUnsubs = [];
    if (pc) {
      try {
        pc.close();
      } catch {
        // ignore
      }
      pc = null;
    }
  };

  const startHandshake = async () => {
    teardownPeer();
    if (disposed) return;

    onStatusChange?.('connecting');
    activeNonce = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const peerPath = `vr_rooms/${roomCode}/rtc/peers/${myUid}`;

    pc = new RTCPeerConnection(RTC_CONFIG);

    pc.ontrack = (ev) => {
      const stream = ev.streams?.[0] || new MediaStream([ev.track]);
      onStream?.(stream);
      onStatusChange?.('live');
    };

    pc.onconnectionstatechange = () => {
      if (!pc) return;
      if (pc.connectionState === 'connected') onStatusChange?.('live');
      else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        onStatusChange?.('reconnecting');
      }
    };

    pc.onicecandidate = (ev) => {
      if (!ev.candidate || disposed) return;
      const cKey = `g_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      fb.set(fb.ref(db, `${peerPath}/guestIce/${cKey}`), ev.candidate.toJSON()).catch(() => {});
    };

    const offerUnsub = fb.onValue(fb.ref(db, `${peerPath}/offer`), async (snap) => {
      if (!snap.exists() || disposed || !pc) return;
      const offer = snap.val();
      if (!offer?.sdp || offer.nonce !== activeNonce || pc.currentRemoteDescription) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription({ type: offer.type, sdp: offer.sdp }));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await fb.set(fb.ref(db, `${peerPath}/answer`), {
          type: answer.type,
          sdp: answer.sdp,
          nonce: activeNonce,
        });
      } catch {
        // ignore
      }
    });
    peerUnsubs.push(offerUnsub);

    const seenHostIce = new Set();
    const iceUnsub = fb.onValue(fb.ref(db, `${peerPath}/hostIce`), (snap) => {
      if (!snap.exists() || disposed || !pc) return;
      const all = snap.val() || {};
      for (const [k, cand] of Object.entries(all)) {
        if (seenHostIce.has(k)) continue;
        seenHostIce.add(k);
        pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      }
    });
    peerUnsubs.push(iceUnsub);

    // Signal to the Host that we are ready for an Offer!
    await fb.set(fb.ref(db, `vr_rooms/${roomCode}/rtc/requests/${myUid}`), {
      nonce: activeNonce,
      at: Date.now(),
    });
  };

  let lastLiveStart = 0;
  const liveUnsub = fb.onValue(fb.ref(db, `vr_rooms/${roomCode}/rtc/live`), (snap) => {
    if (disposed) return;
    if (!snap.exists() || !snap.val()?.active) {
      lastLiveStart = 0;
      teardownPeer();
      onStream?.(null);
      onStatusChange?.('offline');
      return;
    }
    const startedAt = snap.val().startedAt || 1;
    if (startedAt !== lastLiveStart) {
      lastLiveStart = startedAt;
      startHandshake().catch(() => {});
    }
  });

  return {
    reconnect() {
      startHandshake().catch(() => {});
    },
    dispose() {
      disposed = true;
      try {
        liveUnsub();
      } catch {
        // ignore
      }
      teardownPeer();
      fb.remove(fb.ref(db, `vr_rooms/${roomCode}/rtc/requests/${myUid}`)).catch(() => {});
    },
  };
}
