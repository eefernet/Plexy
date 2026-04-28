import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Hls from 'hls.js';
import { getMetadata, getStreamUrl, getTranscodeUrl, type PlexMediaItem } from '../api/plex';
import { useWatchParty, estimatePosition } from '../watchparty/WatchPartyContext';

const SYNC_DRIFT_TOLERANCE = 2;

export default function PlayerPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [item, setItem] = useState<PlexMediaItem | null>(null);

  const {
    room,
    sendPlay,
    sendPause,
    sendSeek,
    sendAdvance,
    subscribe,
  } = useWatchParty();

  const inSync = !!room && room.queue[room.currentIndex]?.ratingKey === id;
  const isHost = !!room?.isHost;

  const suppressRef = useRef({ play: 0, pause: 0, seek: 0 });

  useEffect(() => {
    if (!id) return;
    getMetadata(id).then(setItem);
  }, [id]);

  useEffect(() => {
    if (!item || !videoRef.current) return;
    const video = videoRef.current;

    const media = item.Media?.[0];
    const part = media?.Part?.[0];

    if (part && media) {
      const directUrl = getStreamUrl(part.key);
      const isDirectPlayable =
        media.container === 'mp4' &&
        media.videoCodec === 'h264' &&
        ['aac', 'mp3'].includes(media.audioCodec);

      if (isDirectPlayable) {
        video.src = directUrl;
        video.play().catch(() => {
          setupTranscode(video, item.ratingKey);
        });
        return;
      }
    }

    setupTranscode(video, item.ratingKey);

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [item]);

  function setupTranscode(video: HTMLVideoElement, ratingKey: string) {
    const transcodeUrl = getTranscodeUrl(ratingKey);

    if (Hls.isSupported()) {
      const hls = new Hls({
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
      });
      hlsRef.current = hls;
      hls.loadSource(transcodeUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play();
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = transcodeUrl;
      video.play();
    }
  }

  useEffect(() => {
    if (!inSync) return;
    const video = videoRef.current;
    if (!video) return;

    function applyPlayback(playback: { playing: boolean; position: number; updatedAt: number }) {
      if (!video) return;
      const target = estimatePosition(playback);
      if (Math.abs(video.currentTime - target) > SYNC_DRIFT_TOLERANCE) {
        suppressRef.current.seek++;
        video.currentTime = target;
      }
      if (playback.playing && video.paused) {
        suppressRef.current.play++;
        video.play().catch(() => {
          // Autoplay blocked — user can hit play manually; remote will reapply on next event.
          suppressRef.current.play = Math.max(0, suppressRef.current.play - 1);
        });
      } else if (!playback.playing && !video.paused) {
        suppressRef.current.pause++;
        video.pause();
      }
    }

    if (room) applyPlayback(room.playback);

    const unsubscribe = subscribe((e) => {
      if (e.type === 'state') applyPlayback(e.playback);
      else if (e.type === 'episode') applyPlayback(e.playback);
    });

    return unsubscribe;
  }, [inSync, room, subscribe, item]);

  useEffect(() => {
    if (!inSync) return;
    const video = videoRef.current;
    if (!video) return;

    function onPlay() {
      if (suppressRef.current.play > 0) {
        suppressRef.current.play--;
        return;
      }
      if (isHost && video) sendPlay(video.currentTime);
    }
    function onPause() {
      if (suppressRef.current.pause > 0) {
        suppressRef.current.pause--;
        return;
      }
      if (isHost && video) sendPause(video.currentTime);
    }
    function onSeeked() {
      if (suppressRef.current.seek > 0) {
        suppressRef.current.seek--;
        return;
      }
      if (isHost && video) sendSeek(video.currentTime);
    }
    function onEnded() {
      if (!isHost || !room) return;
      const nextIndex = room.currentIndex + 1;
      if (nextIndex < room.queue.length) sendAdvance(nextIndex);
    }

    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('seeked', onSeeked);
    video.addEventListener('ended', onEnded);

    return () => {
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('ended', onEnded);
    };
  }, [inSync, isHost, room, sendPlay, sendPause, sendSeek, sendAdvance]);

  return (
    <div className="player-page">
      <button className="player-back" onClick={() => navigate(-1)}>
        ← Back
      </button>
      <video ref={videoRef} controls autoPlay />
    </div>
  );
}
