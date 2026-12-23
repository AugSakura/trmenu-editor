import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CustomMaterial } from "@/lib/custom-materials";

interface CustomMaterialStore {
  materials: CustomMaterial[];
  save: (material: CustomMaterial) => void;
  remove: (id: string) => void;
}

export const useCustomMaterialStore = create<CustomMaterialStore>()(
  persist(
    (set) => ({
      materials: [],
      save: (material) =>
        set(({ materials }) => ({
          materials: materials.some(({ id }) => id === material.id)
            ? materials.map((entry) =>
                entry.id === material.id ? material : entry
              )
            : [...materials, material],
        })),
      remove: (id) =>
        set(({ materials }) => ({
          materials: materials.filter((material) => material.id !== id),
        })),
    }),
    { name: "trmenu-custom-materials" }
  )
);
