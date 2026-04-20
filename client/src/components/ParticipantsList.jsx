import { useBoardStore } from '../store/boardStore';
import { useUserStore } from '../store/userStore';

export default function ParticipantsList() {
  const users = useBoardStore((state) => state.users);
  const myName = useUserStore((state) => state.name);
  const myColor = useUserStore((state) => state.color);

  const activeUsers = Object.values(users);

  return (
    <div 
      className="clay-card"
      style={{
        position: 'absolute',
        top: '24px',
        right: '24px',
        padding: '12px',
        zIndex: 10,
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        minWidth: '200px'
      }}
    >
      <h3 className="heading" style={{ fontSize: '14px', marginBottom: '4px' }}>Active Participants</h3>
      
      {/* Self */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: myColor }} />
        <span style={{ fontSize: '14px', fontWeight: 500 }}>{myName} (You)</span>
      </div>

      {/* Others */}
      {activeUsers.map((u, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: u.color }} />
          <span style={{ fontSize: '14px' }}>{u.name}</span>
        </div>
      ))}
    </div>
  );
}
