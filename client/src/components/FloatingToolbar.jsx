import { Eraser, Trash2, Pen, Highlighter, Circle, Eye, Hand, Ghost, Download } from 'lucide-react';
import { useBoardStore } from '../store/boardStore';

export default function FloatingToolbar({ roomId }) {
  const activeColor = useBoardStore((state) => state.activeColor);
  const setColor = useBoardStore((state) => state.setColor);
  const toolType = useBoardStore((state) => state.toolType);
  const setToolType = useBoardStore((state) => state.setToolType);
  const activeWidth = useBoardStore((state) => state.activeWidth);
  const setWidth = useBoardStore((state) => state.setWidth);
  const clearBoard = useBoardStore((state) => state.clearBoard);
  const exportRef = useBoardStore((state) => state.exportRef);

  const colors = [
    { id: 'matcha', hex: '#078a52' },
    { id: 'slushie', hex: '#3bd3fd' },
    { id: 'lemon', hex: '#fbbd41' },
    { id: 'ube', hex: '#43089f' },
    { id: 'pomegranate', hex: '#fc7981' },
    { id: 'black', hex: '#000000' }
  ];

  const isEraser = activeColor === '#faf9f7';

  const handleToolSelect = (type) => {
    setToolType(type);
    if (isEraser) setColor('#078a52');
  };

  const handleEraserSelect = () => {
    setToolType('pen');
    setColor('#faf9f7');
  };

  // PNG Export
  const handleExport = () => {
    if (!exportRef?.current) return;
    const sourceCanvas = exportRef.current;
    const offscreen = document.createElement('canvas');
    offscreen.width = sourceCanvas.width;
    offscreen.height = sourceCanvas.height;
    const ctx = offscreen.getContext('2d');

    // Fill with clay cream background
    ctx.fillStyle = '#faf9f7';
    ctx.fillRect(0, 0, offscreen.width, offscreen.height);

    // Paint the main canvas on top
    ctx.drawImage(sourceCanvas, 0, 0);

    offscreen.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `collabboard-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  return (
    <div
      className="clay-card"
      style={{
        position: 'absolute',
        bottom: '40px',
        left: '50%',
        transform: 'translateX(-50%)',
        padding: '12px 20px',
        display: 'flex',
        gap: '20px',
        alignItems: 'center',
        zIndex: 10
      }}
    >
      {/* Drawing Tools */}
      <div style={{ display: 'flex', gap: '4px' }}>
        {/* Pen */}
        <button
          onClick={() => handleToolSelect('pen')}
          className="clay-button"
          style={{ padding: '8px', background: toolType === 'pen' && !isEraser ? 'var(--clay-border-oat-light)' : 'transparent' }}
          title="Pen"
        >
          <Pen size={19} />
        </button>

        {/* Highlighter */}
        <button
          onClick={() => handleToolSelect('highlighter')}
          className="clay-button"
          style={{ padding: '8px', background: toolType === 'highlighter' && !isEraser ? 'var(--swatch-lemon-400)' : 'transparent' }}
          title="Highlighter"
        >
          <Highlighter size={19} />
        </button>

        {/* Ghost / Ephemeral */}
        <button
          onClick={() => handleToolSelect('ephemeral')}
          className="clay-button"
          style={{ padding: '8px', background: toolType === 'ephemeral' && !isEraser ? 'var(--swatch-ube-300)' : 'transparent' }}
          title="Vanish Pen — strokes disappear after 3 s"
        >
          <Ghost size={19} />
        </button>

        {/* Eraser */}
        <button
          onClick={handleEraserSelect}
          className="clay-button"
          style={{ padding: '8px', background: isEraser ? 'var(--clay-charcoal-dark)' : 'transparent', color: isEraser ? 'white' : 'inherit' }}
          title="Eraser"
        >
          <Eraser size={19} />
        </button>

        {/* Hand / Pan */}
        <button
          onClick={() => handleToolSelect('hand')}
          className="clay-button"
          style={{ padding: '8px', background: toolType === 'hand' ? 'var(--swatch-slushie-500)' : 'transparent' }}
          title="Hand — drag to pan canvas"
        >
          <Hand size={19} />
        </button>
      </div>

      <div style={{ width: '1px', height: '36px', backgroundColor: 'var(--clay-border-oat-light)' }} />

      {/* Sizes */}
      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
        {[4, 8, 16].map((w) => (
          <button
            key={w}
            onClick={() => setWidth(w)}
            className="clay-button"
            style={{
              padding: '6px',
              background: activeWidth === w ? 'var(--clay-border-oat-light)' : 'transparent'
            }}
          >
            <Circle
              size={w + 4}
              fill={activeWidth === w ? activeColor : 'var(--clay-border-oat)'}
              color="var(--clay-charcoal-dark)"
              strokeWidth={2}
            />
          </button>
        ))}
      </div>

      <div style={{ width: '1px', height: '36px', backgroundColor: 'var(--clay-border-oat-light)' }} />

      {/* Colors */}
      <div style={{ display: 'flex', gap: '10px' }}>
        {colors.map((c) => {
          const isActive = activeColor === c.hex && !isEraser;
          return (
            <button
              key={c.id}
              onClick={() => { setColor(c.hex); if (isEraser) setToolType('pen'); }}
              className="clay-button"
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                backgroundColor: c.hex,
                outline: isActive ? '3px solid var(--clay-focus-ring)' : 'none',
                outlineOffset: '2px',
                padding: '0',
                flexShrink: 0,
              }}
              title={c.id}
            />
          );
        })}
      </div>

      <div style={{ width: '1px', height: '36px', backgroundColor: 'var(--clay-border-oat-light)' }} />

      {/* Actions */}
      <div style={{ display: 'flex', gap: '6px' }}>
        {/* Presenter: sync viewport */}
        <button
          onClick={() => {
            import('../socket').then(({ socket }) => {
              const camera = useBoardStore.getState().camera;
              socket.emit('sync-viewport', { roomId, camera });
            });
          }}
          className="clay-button hover-slushie"
          style={{ padding: '8px', border: '1px solid var(--swatch-slushie-500)', background: 'var(--swatch-slushie-100)' }}
          title="Sync my view to everyone"
        >
          <Eye size={17} />
        </button>

        {/* Export PNG */}
        <button
          onClick={handleExport}
          className="clay-button hover-lemon"
          style={{ padding: '8px', border: '1px solid var(--clay-border-oat)' }}
          title="Export to PNG"
        >
          <Download size={17} />
        </button>

        {/* Clear board */}
        <button
          onClick={() => {
            import('../socket').then(({ socket }) => socket.emit('clear-board', roomId));
            clearBoard();
          }}
          className="clay-button hover-pomegranate"
          style={{ padding: '8px', border: '1px solid var(--clay-border-oat)' }}
          title="Clear Board"
        >
          <Trash2 size={17} />
        </button>
      </div>
    </div>
  );
}
