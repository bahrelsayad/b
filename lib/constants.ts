export const paymentLabels: Record<string, string> = {
  cash: '💵 نقدي', vodafone: '📱 فودافون كاش', transfer: '🏦 تحويل',
  card: '💳 بطاقة', mixed: '🔀 مختلط', store_use: '🏪 استخدام محل',
};

export const paymentLabelsShort: Record<string, string> = {
  cash: 'نقدي', vodafone: 'فودافون كاش', transfer: 'تحويل بنكي',
  card: 'بطاقة', mixed: 'مختلط', store_use: 'استخدام محل',
};

export const paymentIcons: Record<string, string> = {
  cash: '💵', vodafone: '📱', transfer: '🏦', card: '💳', mixed: '🔀', store_use: '🏪',
};

export const returnStatusLabels: Record<string, { label: string; color: string }> = {
  none: { label: '', color: '' },
  partial: { label: 'مرتجع جزئي', color: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20' },
  full: { label: 'مرتجع كلي', color: 'bg-red-500/10 text-red-600 border-red-500/20' },
};
