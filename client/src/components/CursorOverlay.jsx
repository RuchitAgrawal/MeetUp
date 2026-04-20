import { useEffect, useState } from 'react';
import { socket } from '../socket';
import { useBoardStore } from '../store/boardStore';

export default function CursorOverlay() {
  const [cursors, setCursors] = useState({});
  const camera = useBoardStore((state) => state.camera);

  // ... (useEffect remains same) ...
  useEffect(() => {
    socket.on('cursor-move', (data) => {
      setCursors((prev) => ({
        ...prev,
        [data.socketId]: data
      }));
    });

    socket.on('user-left', (socketId) => {
      setCursors((prev) => {
        const newCursors = { ...prev };
        delete newCursors[socketId];
        return newCursors;
      });
    });

    return () => {
      socket.off('cursor-move');
      socket.off('user-left');
    };
  }, []);

  return (
    <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 5, overflow: 'hidden' }}>
      {Object.values(cursors).map((cursor) => {
        // Map World back to Screen exactly
        const screenX = cursor.x * camera.scale + camera.x;
        const screenY = cursor.y * camera.scale + camera.y;

        return (
          <div
            key={cursor.socketId}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              transform: `translate(${screenX}px, ${screenY}px)`,
              transition: 'transform 0.05s linear',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: '4px'
            }}
          >
          {/* Custom SVG Mouse Cursor matching color */}
          <svg width="24" height="36" viewBox="0 0 24 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path 
              d="M5.65376 2.15376L21.0567 17.5567C21.6315 18.1315 21.2248 19.1147 20.4124 19.1147H13.6264C13.2081 19.1147 12.8251 19.3496 12.6171 19.7346L9.61706 25.2846C9.23126 26.0023 8.16376 25.9622 7.83406 25.2155L2.24156 12.5325C2.07186 12.1478 2.08346 11.7138 2.27416 11.3367L5.35336 5.25366C5.69636 4.57606 5.20456 3.77886 4.44436 3.77886H3.34676C2.53426 3.77886 2.12756 2.79566 2.70246 2.22076L5.65376 2.15376Z" 
              fill={cursor.color} 
              stroke="white" 
              strokeWidth="2"
            />
          </svg>
          {/* Name Tag */}
          <div style={{
            background: cursor.color,
            color: 'white',
            padding: '4px 8px',
            borderRadius: '12px',
            fontSize: '12px',
            fontWeight: 600,
            boxShadow: 'rgba(0,0,0,0.1) 0px 2px 4px',
            whiteSpace: 'nowrap'
          }}>
            {cursor.name}
          </div>
        </div>
        );
      })}
    </div>
  );
}
