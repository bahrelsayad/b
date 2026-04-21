/* ══════════════════════════════════════════════════════════
   BICO — Cart Store (Zustand)
   Client-side cart with localStorage persistence.
   DB sync for logged-in users will be added in future stages.
   ══════════════════════════════════════════════════════════ */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Product, CartItem } from '@/types/store';

interface CartState {
  items: CartItem[];
  isOpen: boolean;

  // Actions
  addItem: (product: Product) => void;
  removeItem: (productId: string) => void;
  updateQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  setOpen: (open: boolean) => void;
  toggleOpen: () => void;

  // Derived (computed as getters)
  getTotal: () => number;
  getItemCount: () => number;
  getProductQty: (productId: string) => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,

      addItem: (product) =>
        set((state) => {
          const existing = state.items.find((i) => i.product.id === product.id);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.product.id === product.id
                  ? { ...i, qty: i.qty + 1 }
                  : i,
              ),
            };
          }
          return { items: [...state.items, { product, qty: 1 }] };
        }),

      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((i) => i.product.id !== productId),
        })),

      updateQty: (productId, qty) =>
        set((state) => {
          if (qty <= 0) {
            return { items: state.items.filter((i) => i.product.id !== productId) };
          }
          return {
            items: state.items.map((i) =>
              i.product.id === productId ? { ...i, qty } : i,
            ),
          };
        }),

      clearCart: () => set({ items: [] }),
      setOpen: (open) => set({ isOpen: open }),
      toggleOpen: () => set((s) => ({ isOpen: !s.isOpen })),

      getTotal: () =>
        get().items.reduce((sum, i) => {
          const price = i.product.discount_price || i.product.sell_price;
          return sum + price * i.qty;
        }, 0),

      getItemCount: () =>
        get().items.reduce((sum, i) => sum + i.qty, 0),

      getProductQty: (productId) =>
        get().items.find((i) => i.product.id === productId)?.qty ?? 0,
    }),
    {
      name: 'bico-cart',
      partialize: (state) => ({ items: state.items }),
    },
  ),
);
