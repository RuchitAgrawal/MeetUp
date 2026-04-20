import { useState } from 'react';
import { Keyboard, X } from 'lucide-react';

const shortcuts = [
  { keys: ['Ctrl', 'Z'], label: 'Undo your last stroke' },
  { keys: ['Scroll'], label: 'Pan canvas (trackpad 2-finger)' },
  { keys: ['Ctrl', 'Scroll'], label: 'Zoom in / out' },
  { keys: ['Alt', 'Drag'], label: 'Pan canvas (mouse)' },
  { keys: ['Middle Click', 'Drag'], label: 'Pan canvas' },
  { keys: ['Hand Tool', 'Drag'], label: 'Pan canvas (toolbar)' },
  { keys: ['Ghost Tool'], label: 'Strokes vanish after 3 s' },
  { keys: ['Eye Button'], label: "Sync your view to everyone's screen" },
  { keys: ['Download'], label: 'Export board as PNG' },
];

export default function ShortcutHints() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Trigger button — bottom right */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="clay-button"
        style={{
          position: 'absolute',
          bottom: '40px',
          right: '28px',
          zIndex: 20,
          width: '38px',
          height: '38px',
          borderRadius: '50%',
          padding: '0',
          background: 'var(--clay-white)',
          border: '1px solid var(--clay-border-oat)',
          boxShadow: 'var(--clay-shadow)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        title="Keyboard & tool shortcuts"
      >
        <Keyboard size={17} color="var(--clay-charcoal-dark)" />
      </button>

      {/* Hints panel */}
      {open && (
        <div
          className="clay-card"
          style={{
            position: 'absolute',
            bottom: '90px',
            right: '28px',
            zIndex: 20,
            padding: '20px 24px',
            minWidth: '300px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            animation: 'fadeSlideUp 0.2s cubic-bezier(0.34,1.56,0.64,1)',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 className="heading" style={{ fontSize: '14px', color: 'var(--clay-black)' }}>
              ⌨ Shortcuts &amp; Tools
            </h3>
            <button
              onClick={() => setOpen(false)}
              className="clay-button"
              style={{ padding: '4px', background: 'transparent' }}
            >
              <X size={15} color="var(--clay-silver)" />
            </button>
          </div>

          {/* Shortcut rows */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {shortcuts.map((s, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                {/* Key chips */}
                <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                  {s.keys.map((k) => (
                    <kbd
                      key={k}
                      style={{
                        background: 'var(--clay-cream)',
                        border: '1px solid var(--clay-border-oat)',
                        borderBottom: '2px solid var(--clay-border-oat)',
                        borderRadius: '6px',
                        padding: '2px 7px',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11px',
                        color: 'var(--clay-charcoal-dark)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {k}
                    </kbd>
                  ))}
                </div>
                <span style={{ fontSize: '13px', color: 'var(--clay-silver)', textAlign: 'right' }}>
                  {s.label}
                </span>
              </div>
            ))}
          </div>

          {/* Footer tip */}
          <p style={{
            fontSize: '11px',
            color: 'var(--clay-border-oat)',
            borderTop: '1px solid var(--clay-border-oat-light)',
            paddingTop: '10px',
            color: 'var(--clay-silver)',
          }}>
            ✦ Your strokes are auto-saved every 30 s and persist on refresh.
          </p>
        </div>
      )}

      <style>{`
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </>
  );
}
