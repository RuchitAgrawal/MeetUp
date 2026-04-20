import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserStore } from '../store/userStore';

const adjectives = ['Swift', 'Bold', 'Calm', 'Deft', 'Keen', 'Wise', 'Zany', 'Bright', 'Chill', 'Vivid'];
const nouns = ['Panda', 'Falcon', 'Otter', 'Gecko', 'Lynx', 'Raven', 'Koala', 'Bison', 'Crane', 'Viper'];
const generateGuestName = () =>
  `${adjectives[Math.floor(Math.random() * adjectives.length)]}${nouns[Math.floor(Math.random() * nouns.length)]}`;

export default function Home() {
  const [nameInput, setNameInput] = useState('');
  const [roomInput, setRoomInput] = useState('');
  const [roomError, setRoomError] = useState(false);
  const setName = useUserStore((state) => state.setName);
  const storedName = useUserStore((state) => state.name);
  const navigate = useNavigate();

  const resolvedName = nameInput.trim() || storedName || generateGuestName();

  const handleCreateRoom = (e) => {
    e.preventDefault();
    setName(resolvedName);
    const newRoomId = crypto.randomUUID().slice(0, 8);
    navigate(`/board/${newRoomId}`);
  };

  const handleJoinRoom = (e) => {
    e.preventDefault();
    if (!roomInput.trim()) {
      setRoomError(true);
      setTimeout(() => setRoomError(false), 800);
      return;
    }
    setName(resolvedName);
    navigate(`/board/${roomInput.trim()}`);
  };

  return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div
        className="clay-card"
        style={{ padding: '40px', maxWidth: '420px', width: '100%', display: 'flex', flexDirection: 'column', gap: '32px' }}
      >
        <div style={{ textAlign: 'center' }}>
          <h1 className="heading" style={{ fontSize: '32px', color: 'var(--clay-black)', marginBottom: '8px' }}>
            CollabBoard
          </h1>
          <p style={{ color: 'var(--clay-silver)', fontSize: '14px' }}>
            Jump in — a random name is set for you if you leave the field empty.
          </p>
        </div>

        {/* Name input */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <input
            type="text"
            placeholder={`Display Name (e.g. ${generateGuestName()})`}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            style={{
              padding: '12px 16px',
              borderRadius: '12px',
              border: '1.5px solid var(--clay-border-oat)',
              fontSize: '15px',
              fontFamily: 'var(--font-primary)',
              outline: 'none',
              width: '100%',
              background: 'var(--clay-cream)',
              transition: 'border-color 0.2s',
            }}
            onFocus={(e) => (e.target.style.borderColor = 'var(--clay-focus-ring)')}
            onBlur={(e) => (e.target.style.borderColor = 'var(--clay-border-oat)')}
          />
          {!nameInput.trim() && (
            <span style={{ fontSize: '12px', color: 'var(--clay-silver)', paddingLeft: '4px' }}>
              ✦ Will join as <strong>{resolvedName}</strong>
            </span>
          )}
        </div>

        {/* Create Room */}
        <button
          onClick={handleCreateRoom}
          className="clay-button"
          style={{
            background: 'var(--swatch-lemon-500)',
            color: 'var(--clay-black)',
            width: '100%',
            padding: '14px',
            fontSize: '15px',
            fontWeight: 600,
          }}
        >
          ✦ Create New Room
        </button>

        {/* Divider */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ height: '1px', background: 'var(--clay-border-oat)', flex: 1 }} />
          <span style={{ color: 'var(--clay-silver)', fontSize: '13px' }}>OR JOIN EXISTING</span>
          <div style={{ height: '1px', background: 'var(--clay-border-oat)', flex: 1 }} />
        </div>

        {/* Join Room */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            placeholder="Room ID (8 characters)"
            value={roomInput}
            onChange={(e) => { setRoomInput(e.target.value); setRoomError(false); }}
            style={{
              padding: '12px 16px',
              borderRadius: '12px',
              border: `1.5px solid ${roomError ? '#fc7981' : 'var(--clay-border-oat)'}`,
              fontSize: '15px',
              fontFamily: 'var(--font-mono)',
              outline: 'none',
              flex: 1,
              background: 'var(--clay-cream)',
              letterSpacing: '0.05em',
              transition: 'border-color 0.2s',
            }}
          />
          <button
            onClick={handleJoinRoom}
            className="clay-button"
            style={{
              background: 'var(--clay-white)',
              border: '1.5px solid var(--clay-border-oat)',
              padding: '12px 20px',
              fontWeight: 600,
            }}
          >
            Join →
          </button>
        </div>
      </div>
    </div>
  );
}
