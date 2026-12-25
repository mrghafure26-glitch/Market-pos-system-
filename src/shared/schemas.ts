import { z } from 'zod';

export const LoginSchema = z.object({
  username: z.string().min(1, 'تکایە ناوی بەکارهێنەر و وشەی نهێنی پڕ بکەرەوە!'),
  password: z.string().min(1, 'تکایە ناوی بەکارهێنەر و وشەی نهێنی پڕ بکەرەوە!'),
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const ProductInputSchema = z.object({
  name: z.string().trim().min(1, 'هەڵە: تکایە ناوی بەرهەم بنووسە'),
  barcode: z
    .string()
    .trim()
    .regex(/^\d{6,20}$/, 'هەڵە: بارکۆد دەبێت تەنها ژمارە بێت (٦ بۆ ٢٠ ژمارە)'),
  price: z.number().positive('هەڵە: تکایە نرخێکی دروست بنووسە'),
  cost_price: z
    .number()
    .min(0, 'هەڵە: نرخی جوملە نابێت کەمتر بێت لە ٠')
    .default(0),
  quantity: z
    .number()
    .int('هەڵە: بڕ دەبێت ژمارەیەکی پۆزەتیڤ بێت')
    .min(0, 'هەڵە: بڕ دەبێت ژمارەیەکی پۆزەتیڤ بێت'),
  category: z.enum(
    ['خواردن', 'خواردنەوە', 'پاککەرەوە', 'تەندروستی', 'هیتر'],
    {
      errorMap: () => ({ message: 'هەڵە: تکایە جۆرەکە هەڵبژێرە' }),
    }
  ),
});
export type ProductInput = z.infer<typeof ProductInputSchema>;

export const RestockProductSchema = z.object({
  id: z.number().int().positive('هەڵە: بەرهەم دیاری نەکراوە'),
  addedQty: z.number().int('هەڵە: بڕ دەبێت ژمارەیەکی تەواو بێت').positive('هەڵە: بڕی زیادکراو دەبێت لە ٠ زیاتر بێت'),
  newCostPrice: z.number().min(0, 'هەڵە: نرخی جوملە نابێت کەمتر بێت لە ٠').optional(),
});
export type RestockProductInput = z.infer<typeof RestockProductSchema>;

export const CartItemSchema = z.object({
  product_id: z.number().int().positive(),
  name: z.string(),
  barcode: z.string(),
  price: z.number().positive(),
  quantity: z.number().int().positive(),
  total: z.number().positive(),
});
export type CartItem = z.infer<typeof CartItemSchema>;

export const ProcessSaleSchema = z.object({
  cart_items: z.array(CartItemSchema).min(1, 'سەبەتە بەتاڵە'),
  user_id: z.number().int().positive(),
  payment_method: z.enum(['cash', 'card'], {
    errorMap: () => ({ message: 'شێوازی پارەدان هەڵبژێرە' }),
  }),
});
export type ProcessSaleInput = z.infer<typeof ProcessSaleSchema>;

export const RefundSaleSchema = z.object({
  sale_id: z.number().int().positive(),
  reason: z.string().default(''),
  user_id: z.number().int().positive(),
});
export type RefundSaleInput = z.infer<typeof RefundSaleSchema>;

export const ReturnItemInputSchema = z.object({
  sale_item_id: z.number().int().positive(),
  product_id: z.number().int().positive(),
  product_name: z.string(),
  quantity: z.number().int().positive(),
  unit_price: z.number().positive(),
});

export const ProcessReturnSchema = z.object({
  sale_id: z.number().int().positive('کۆدی وەسڵ داخل بکە'),
  items: z.array(ReturnItemInputSchema).min(1, 'دانەیەک هەڵبژێرە بۆ گەڕاندنەوە'),
  reason: z.string().min(1, 'هۆکار هەڵبژێرە'),
  note: z.string().default(''),
  user_id: z.number().int().positive(),
});
export type ProcessReturnInput = z.infer<typeof ProcessReturnSchema>;

export const CustomerInputSchema = z.object({
  name: z.string().trim().min(1, 'هەڵە: ناوی کڕیار داخل بکە'),
  phone: z.string().trim().default(''),
  address: z.string().trim().default(''),
});
export type CustomerInput = z.infer<typeof CustomerInputSchema>;

export const DebtTransactionSchema = z.object({
  customer_id: z.number().int().positive('کڕیار نەدۆزرایەوە'),
  amount: z.number().refine((val) => val !== 0, 'بڕێکی دروست داخل بکە (>0)'),
  note: z.string().trim().min(1, 'تێبینی داخل بکە'),
  user_id: z.number().int().positive(),
});
export type DebtTransactionInput = z.infer<typeof DebtTransactionSchema>;

export const SupplierInputSchema = z.object({
  name: z.string().trim().min(1, 'هەڵە: ناوی دابینکەر داخل بکە'),
  phone: z.string().trim().default(''),
  address: z.string().trim().default(''),
  note: z.string().trim().default(''),
});
export type SupplierInput = z.infer<typeof SupplierInputSchema>;

export const ChangePasswordSchema = z.object({
  user_id: z.number().int().positive(),
  old_password: z.string().min(1, 'هەڵە: هەموو خانەکان پڕ بکەوە'),
  new_password: z.string().min(6, 'هەڵە: وشەی نهێنی دەبێت لانیکەم 6 پیت بێت'),
});
export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;
