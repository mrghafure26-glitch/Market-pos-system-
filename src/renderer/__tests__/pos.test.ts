import { describe, it, expect, beforeEach } from 'vitest';
import { formatDinar, PAYMENT_LABELS, STATUS_LABELS } from '../utils/formatters';
import { useCartStore } from '../store/cartStore';

describe('Formatters', () => {
  it('formats integer dinar values properly', () => {
    expect(formatDinar(1000)).toBe('1,000 د');
    expect(formatDinar(250000)).toBe('250,000 د');
  });

  it('formats float or 0 values properly', () => {
    expect(formatDinar(0)).toBe('0 د');
    expect(formatDinar(null)).toBe('0 د');
    expect(formatDinar(undefined)).toBe('0 د');
  });

  it('provides correct Kurdish labels for payment and status', () => {
    expect(PAYMENT_LABELS.cash).toBe('نەقد');
    expect(PAYMENT_LABELS.card).toBe('کارت');
    expect(STATUS_LABELS.completed).toBe('تەواوبوو');
    expect(STATUS_LABELS.refunded).toBe('گەڕاوەتەوە');
  });
});

describe('Cart Store (3 Independent Carts)', () => {
  beforeEach(() => {
    useCartStore.getState().clearAllCarts();
    useCartStore.getState().switchCart(0);
  });

  it('keeps the 3 carts strictly independent', () => {
    const p1 = {
      id: 1,
      barcode: '123456',
      name: 'Item 1',
      price: 5000,
      quantity: 10,
      category: 'خواردن' as const,
    };
    const p2 = {
      id: 2,
      barcode: '654321',
      name: 'Item 2',
      price: 2000,
      quantity: 5,
      category: 'خواردنەوە' as const,
    };

    // Add to Cart 0
    useCartStore.getState().addItem(p1, 2);
    expect(useCartStore.getState().carts[0].length).toBe(1);
    expect(useCartStore.getState().carts[0][0].total).toBe(10000);
    expect(useCartStore.getState().carts[1].length).toBe(0);
    expect(useCartStore.getState().carts[2].length).toBe(0);

    // Switch to Cart 1 and add
    useCartStore.getState().switchCart(1);
    useCartStore.getState().addItem(p2, 1);
    expect(useCartStore.getState().carts[1].length).toBe(1);
    expect(useCartStore.getState().carts[1][0].total).toBe(2000);
    expect(useCartStore.getState().carts[0].length).toBe(1);

    // Clear Cart 1 and verify Cart 0 remains intact
    useCartStore.getState().clearActiveCart();
    expect(useCartStore.getState().carts[1].length).toBe(0);
    expect(useCartStore.getState().carts[0].length).toBe(1);
  });
});
