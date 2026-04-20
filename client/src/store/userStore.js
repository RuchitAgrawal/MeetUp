import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Swatch Palette specific to Users
const cursorColors = [
  '#078a52', '#3bd3fd', '#fbbd41', '#43089f', '#fc7981', '#01418d'
];

const generateRandomName = () => `Anonymous_${Math.floor(Math.random() * 1000)}`;

export const useUserStore = create(
  persist(
    (set) => ({
      name: generateRandomName(),
      color: cursorColors[Math.floor(Math.random() * cursorColors.length)],
      roomId: '',

      setName: (name) => set({ name: name.trim() ? name : generateRandomName() }),
      setRoomId: (roomId) => set({ roomId })
    }),
    {
      name: 'collabboard-user-profile', // name of item in localStorage
    }
  )
);
