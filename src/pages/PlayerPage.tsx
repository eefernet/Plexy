import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Hls from 'hls.js';
import { getMetadata, getStreamUrl, getTranscodeUrl, type PlexMediaItem } from '../api/plex';

export default function PlayerPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [item, setItem] = useState<PlexMediaItem | null>(null);

  useEffect(() => {
    if (!id) return;
    getMetadata(id).then(setItem);
  }, [id]);

  useEffect(() => {
    if (!item || !videoRef.current) return;
    const video = videoRef.current;

    // Try direct play first for MP4/MKV with compatible codecs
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
          // Fall back to transcode
          setupTranscode(video, item.ratingKey);
        });
        return;
      }
    }

    // Use transcode/HLS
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
      // Safari native HLS
      video.src = transcodeUrl;
      video.play();
    }
  }

  return (
    <div className="player-page">
      <button className="player-back" onClick={() => navigate(-1)}>
        ← Back
      </button>
      <video ref={videoRef} controls autoPlay />
    </div>
  );
}
