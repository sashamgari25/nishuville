
import { useEffect, useState } from 'react';
import './NowPlayingVinyl.css';

const DISCORD_USER_ID = '859526158701953044';
//const LANYARD_SOCKET = 'wss://api.lanyard.rest/socket';
const LANYARD_SOCKET = 'ws://127.0.0.1:59999';
const RECONNECT_DELAY = 5000;

export default function NowPlayingVinyl() {
  const [playback, setPlayback] = useState({
    status: 'loading',
    track: null
  });

  useEffect(() => {
    let socket = null;
    let heartbeat = null;
    let reconnectTimer = null;
    let disposed = false;

    function updatePlayback(data) {
      if (data?.listening_to_spotify && data?.spotify) {
        setPlayback({
          status: 'playing',
          track: data.spotify
        });
      } else {
        setPlayback({
          status: 'idle',
          track: null
        });
      }
    }

    function connect() {
      if (disposed) return;

      const connection = new WebSocket(LANYARD_SOCKET);
      socket = connection;

      connection.onmessage = (event) => {
        if (disposed) return;

        let message;

        try {
          message = JSON.parse(event.data);
        } catch {
          return;
        }

        if (message.op === 1) {
          connection.send(JSON.stringify({
            op: 2,
            d: {
              subscribe_to_id: DISCORD_USER_ID
            }
          }));

          const interval = message.d?.heartbeat_interval;

          if (Number.isFinite(interval) && interval > 0) {
            clearInterval(heartbeat);

            heartbeat = window.setInterval(() => {
              if (connection.readyState === WebSocket.OPEN) {
                connection.send(JSON.stringify({ op: 3 }));
              }
            }, interval);
          }
        }

        if (
          message.op === 0 &&
          ['INIT_STATE', 'PRESENCE_UPDATE'].includes(message.t)
        ) {
          updatePlayback(message.d);
        }
      };

      connection.onclose = () => {
        clearInterval(heartbeat);
        heartbeat = null;

        if (disposed) return;

        setPlayback({
          status: 'unavailable',
          track: null
        });

        reconnectTimer = window.setTimeout(
          connect,
          RECONNECT_DELAY
        );
      };

      connection.onerror = () => {
        connection.close();
      };
    }

    connect();

    return () => {
      disposed = true;
      clearInterval(heartbeat);
      clearTimeout(reconnectTimer);

      if (socket) {
        socket.onclose = null;
        socket.onmessage = null;
        socket.onerror = null;
        socket.close();
      }
    };
  }, []);

  const isPlaying = playback.status === 'playing';
  const track = playback.track;

  const spotifyUrl = track?.track_id
    ? `https://open.spotify.com/track/${encodeURIComponent(track.track_id)}`
    : null;

  return (
    <div className="now-playing">
      <div className="now-playing-vinyl-wrap">
        <div
          className={`now-playing-vinyl ${
            isPlaying ? 'is-playing' : ''
          }`}
          aria-hidden="true"
        >
          <div className="now-playing-vinyl-label">
            {track?.album_art_url ? (
              <img
                src={track.album_art_url}
                alt=""
              />
            ) : (
              <span>N.</span>
            )}
          </div>

          <div className="now-playing-vinyl-hole" />
        </div>
      </div>

      <div
        className="now-playing-details"
        aria-live="polite"
        aria-atomic="true"
      >
        <p className="now-playing-eyebrow">
          <span
            className={`now-playing-indicator ${
              isPlaying ? 'is-active' : ''
            }`}
            aria-hidden="true"
          />

          {isPlaying
            ? 'NOW PLAYING'
            : playback.status === 'loading'
              ? 'CONNECTING'
              : playback.status === 'unavailable'
                ? 'OFFLINE'
                : 'NOT PLAYING'}
        </p>

        {isPlaying && (
          <>
            <h2>
              {spotifyUrl ? (
                <a
                  href={spotifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="now-playing-track-link sound-nav"
                >
                  {track.song}
                </a>
              ) : (
                track.song
              )}
            </h2>

            <p className="now-playing-artist">
              {track.artist}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

