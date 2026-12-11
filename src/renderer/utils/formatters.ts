export const TXT_CURRENCY = 'د';

export function formatDinar(value: number | string | undefined | null): string {
  if (value === undefined || value === null || isNaN(Number(value))) {
    return `0 ${TXT_CURRENCY}`;
  }
  const num = Number(value);
  if (num === Math.floor(num)) {
    return `${num.toLocaleString('en-US')} ${TXT_CURRENCY}`;
  }
  return `${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${TXT_CURRENCY}`;
}

export const PAYMENT_LABELS: Record<string, string> = {
  cash: 'نەقد',
  card: 'کارت',
};

export const STATUS_LABELS: Record<string, string> = {
  completed: 'تەواوبوو',
  refunded: 'گەڕاوەتەوە',
};

export function getCategoryBadgeColor(category: string): string {
  switch (category) {
    case 'خواردن':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'خواردنەوە':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'پاککەرەوە':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'تەندروستی':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-gray-50 text-gray-700 border-gray-200';
  }
}
