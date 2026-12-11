import { create } from 'zustand';
import type { CartItem } from '../../shared/schemas';
import type { Product } from '../../models';

interface CartState {
  activeCartIndex: number;
  carts: [CartItem[], CartItem[], CartItem[]];
  switchCart: (index: 0 | 1 | 2) => void;
  addItem: (product: Product, qty?: number) => void;
  updateQuantity: (productId: number, delta: number) => void;
  setItemQuantity: (productId: number, quantity: number) => void;
  removeItem: (productId: number) => void;
  clearActiveCart: () => void;
  clearAllCarts: () => void;
}

export const useCartStore = create<CartState>((set) => ({
  activeCartIndex: 0,
  carts: [[], [], []],

  switchCart: (index) => set({ activeCartIndex: index }),

  addItem: (product, qty = 1) =>
    set((state) => {
      const activeItems = [...state.carts[state.activeCartIndex]];
      const existingIndex = activeItems.findIndex((item) => item.product_id === product.id);

      if (existingIndex > -1) {
        const item = activeItems[existingIndex];
        const newQty = item.quantity + qty;
        activeItems[existingIndex] = {
          ...item,
          quantity: newQty,
          total: newQty * item.price,
        };
      } else {
        activeItems.push({
          product_id: product.id,
          name: product.name,
          barcode: product.barcode,
          price: product.price,
          quantity: qty,
          total: product.price * qty,
        });
      }

      const updatedCarts: [CartItem[], CartItem[], CartItem[]] = [...state.carts] as any;
      updatedCarts[state.activeCartIndex] = activeItems;

      return { carts: updatedCarts };
    }),

  updateQuantity: (productId, delta) =>
    set((state) => {
      const activeItems = [...state.carts[state.activeCartIndex]];
      const index = activeItems.findIndex((item) => item.product_id === productId);

      if (index > -1) {
        const item = activeItems[index];
        const newQty = item.quantity + delta;
        if (newQty <= 0) {
          activeItems.splice(index, 1);
        } else {
          activeItems[index] = {
            ...item,
            quantity: newQty,
            total: newQty * item.price,
          };
        }
      }

      const updatedCarts: [CartItem[], CartItem[], CartItem[]] = [...state.carts] as any;
      updatedCarts[state.activeCartIndex] = activeItems;
      return { carts: updatedCarts };
    }),

  setItemQuantity: (productId, quantity) =>
    set((state) => {
      const activeItems = [...state.carts[state.activeCartIndex]];
      const index = activeItems.findIndex((item) => item.product_id === productId);

      if (index > -1) {
        if (quantity <= 0) {
          activeItems.splice(index, 1);
        } else {
          const item = activeItems[index];
          activeItems[index] = {
            ...item,
            quantity,
            total: quantity * item.price,
          };
        }
      }

      const updatedCarts: [CartItem[], CartItem[], CartItem[]] = [...state.carts] as any;
      updatedCarts[state.activeCartIndex] = activeItems;
      return { carts: updatedCarts };
    }),

  removeItem: (productId) =>
    set((state) => {
      const activeItems = state.carts[state.activeCartIndex].filter((i) => i.product_id !== productId);
      const updatedCarts: [CartItem[], CartItem[], CartItem[]] = [...state.carts] as any;
      updatedCarts[state.activeCartIndex] = activeItems;
      return { carts: updatedCarts };
    }),

  clearActiveCart: () =>
    set((state) => {
      const updatedCarts: [CartItem[], CartItem[], CartItem[]] = [...state.carts] as any;
      updatedCarts[state.activeCartIndex] = [];
      return { carts: updatedCarts };
    }),

  clearAllCarts: () => set({ carts: [[], [], []] }),
}));
