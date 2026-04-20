import { create } from 'zustand';

export const useBoardStore = create((set, get) => ({
  strokes: [],       // Array of completed stroke objects
  currentStroke: null,
  activeColor: '#078a52',
  activeWidth: 8,
  // 'pen' | 'highlighter' | 'hand' | 'ephemeral'
  toolType: 'pen',

  camera: { x: 0, y: 0, scale: 1 },
  setCamera: (cameraUpdater) => set((state) => ({
    camera: typeof cameraUpdater === 'function' ? cameraUpdater(state.camera) : cameraUpdater
  })),

  startStroke: (point) => set({
    currentStroke: {
      id: crypto.randomUUID(),
      points: [point],
      color: get().activeColor,
      width: get().activeWidth,
      toolType: get().toolType,
      isEphemeral: get().toolType === 'ephemeral',
    }
  }),

  updateStroke: (point) => set((state) => {
    if (!state.currentStroke) return state;
    return {
      currentStroke: {
        ...state.currentStroke,
        points: [...state.currentStroke.points, point]
      }
    };
  }),

  endStroke: () => set((state) => {
    if (!state.currentStroke) return state;
    const completedStroke = state.currentStroke;

    // Schedule ephemeral strokes: fade over 700 ms starting at 3 s
    if (completedStroke.isEphemeral) {
      setTimeout(() => {
        // Phase 1 – mark stroke as fading (triggers RAF animation in CanvasArea)
        useBoardStore.setState((s) => ({
          strokes: s.strokes.map((sk) =>
            sk.id === completedStroke.id
              ? { ...sk, isFading: true, fadeStartTime: Date.now(), fadeDuration: 700 }
              : sk
          )
        }));
        // Phase 2 – remove stroke after fade completes (small buffer)
        setTimeout(() => {
          useBoardStore.setState((s) => ({
            strokes: s.strokes.filter((sk) => sk.id !== completedStroke.id)
          }));
        }, 750);
      }, 3000);
    }

    return {
      strokes: [...state.strokes, completedStroke],
      currentStroke: null
    };
  }),

  // Remove an ephemeral stroke from state (called by timeout)
  removeEphemeralStroke: (strokeId) => set((state) => ({
    strokes: state.strokes.filter((s) => s.id !== strokeId)
  })),

  // Socket sync
  setInitialStrokes: (strokes) => set({ strokes, currentStroke: null }),
  addRemoteStroke: (stroke) => set((state) => ({ strokes: [...state.strokes, stroke] })),

  users: {},
  setUsers: (users) => set({ users }),
  addUser: (socketId, user) => set((state) => ({ users: { ...state.users, [socketId]: user } })),
  removeUser: (socketId) => set((state) => {
    const newUsers = { ...state.users };
    delete newUsers[socketId];
    return { users: newUsers };
  }),

  setColor: (color) => set({ activeColor: color }),
  setToolType: (type) => set({ toolType: type }),
  setWidth: (width) => set({ activeWidth: width }),
  clearBoard: () => set({ strokes: [], currentStroke: null }),

  // Export helper – returns canvas ref to be used externally
  exportRef: null,
  setExportRef: (ref) => set({ exportRef: ref }),
}));
