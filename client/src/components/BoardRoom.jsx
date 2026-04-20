import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { socket } from '../socket';
import { useBoardStore } from '../store/boardStore';
import { useUserStore } from '../store/userStore';
import CanvasArea from './CanvasArea';
import FloatingToolbar from './FloatingToolbar';
import ParticipantsList from './ParticipantsList';
import CursorOverlay from './CursorOverlay';
import ShortcutHints from './ShortcutHints';
import { Copy, CheckCircle2, LogOut } from 'lucide-react';

export default function BoardRoom() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const userName = useUserStore((state) => state.name);
  const userColor = useUserStore((state) => state.color);
  const setStoreRoomId = useUserStore((state) => state.setRoomId);

  const setInitialStrokes = useBoardStore((state) => state.setInitialStrokes);
  const addRemoteStroke = useBoardStore((state) => state.addRemoteStroke);
  const clearLocalBoard = useBoardStore((state) => state.clearBoard);
  const setUsers = useBoardStore((state) => state.setUsers);
  const addUser = useBoardStore((state) => state.addUser);
  const removeUser = useBoardStore((state) => state.removeUser);

  useEffect(() => {
    setStoreRoomId(roomId);

    socket.emit('join-room', {
      roomId,
      user: { name: userName, color: userColor }
    });

    socket.on('initial-state', ({ strokes, users }) => {
      setInitialStrokes(strokes);
      const otherUsers = { ...users };
      delete otherUsers[socket.id];
      setUsers(otherUsers);
    });

    socket.on('user-joined', ({ socketId, user }) => addUser(socketId, user));
    socket.on('user-left', (socketId) => removeUser(socketId));
    socket.on('new-stroke', (stroke) => addRemoteStroke(stroke));
    socket.on('board-sync', (strokes) => setInitialStrokes(strokes));
    socket.on('viewport-synced', (camera) => useBoardStore.getState().setCamera(camera));
    socket.on('board-cleared', () => clearLocalBoard());

    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        socket.emit('undo-stroke', roomId);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      socket.emit('leave-room', roomId);
      socket.off('initial-state');
      socket.off('user-joined');
      socket.off('user-left');
      socket.off('new-stroke');
      socket.off('board-sync');
      socket.off('viewport-synced');
      socket.off('board-cleared');
    };
  }, [roomId, userName, setStoreRoomId, setInitialStrokes, addRemoteStroke, clearLocalBoard, userColor, setUsers, addUser, removeUser]);

  // Fix 4: Copy just the room ID (not the full URL)
  const handleCopyId = () => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Fix 2: Leave room
  const handleLeave = () => {
    socket.emit('leave-room', roomId);
    navigate('/');
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      {/* Top Left: Room ID chip + Copy ID + Leave */}
      <div
        className="clay-card"
        style={{
          position: 'absolute',
          top: '24px',
          left: '24px',
          padding: '8px 12px',
          zIndex: 10,
          display: 'flex',
          gap: '8px',
          alignItems: 'center'
        }}
      >
        {/* Live indicator + Room ID */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{
            width: '8px', height: '8px', borderRadius: '50%',
            background: 'var(--swatch-matcha-600)',
            display: 'inline-block',
            boxShadow: '0 0 0 2px #d1fae5',
            animation: 'pulse 2s infinite'
          }} />
          <span style={{
            fontSize: '13px',
            fontWeight: 600,
            color: 'var(--clay-charcoal-dark)',
            fontFamily: 'var(--font-mono)',
            letterSpacing: '0.05em'
          }}>
            {roomId}
          </span>
        </div>

        <div style={{ width: '1px', height: '16px', backgroundColor: 'var(--clay-border-oat)' }} />

        {/* Copy ID button */}
        <button
          onClick={handleCopyId}
          className="clay-button"
          style={{ padding: '4px 8px', gap: '4px', background: 'transparent' }}
          title="Copy Room ID"
        >
          {copied
            ? <CheckCircle2 size={15} color="var(--swatch-matcha-600)" />
            : <Copy size={15} color="var(--clay-silver)" />}
          <span style={{ fontSize: '12px', color: copied ? 'var(--swatch-matcha-600)' : 'var(--clay-silver)' }}>
            {copied ? 'Copied!' : 'Copy ID'}
          </span>
        </button>

        <div style={{ width: '1px', height: '16px', backgroundColor: 'var(--clay-border-oat)' }} />

        {/* Leave Room button */}
        <button
          onClick={handleLeave}
          className="clay-button hover-pomegranate"
          style={{ padding: '4px 8px', gap: '4px', background: 'transparent' }}
          title="Leave Room"
        >
          <LogOut size={15} />
          <span style={{ fontSize: '12px' }}>Leave</span>
        </button>
      </div>

      <ParticipantsList />
      <CursorOverlay />
      <CanvasArea roomId={roomId} />
      <FloatingToolbar roomId={roomId} />
      <ShortcutHints />

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}
