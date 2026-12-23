import { create } from "zustand";

interface EditorUIState {
  currentPage: number;
  setCurrentPage: (page: number) => void;
}

export const useEditorStore = create<EditorUIState>((set) => ({
  currentPage: 0,
  setCurrentPage: (page) => set({ currentPage: page }),
}));
