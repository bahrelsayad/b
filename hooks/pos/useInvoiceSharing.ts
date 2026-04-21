import { useCallback } from 'react';
import { toast } from 'sonner';
import type { CartItem, LastInvoiceShareData } from '@/types/pos';
import { formatPhoneForWhatsApp } from '@/lib/pos-utils';

// ==================== مشاركة ومشاركة الفاتورة ====================
// يبني رسالة الواتساب ويفتح نافذة الطباعة

export function useInvoiceSharing(
  lastInvoiceData: LastInvoiceShareData | null,
  setShowShareDialog: (b: boolean) => void,
) {
  const buildWhatsAppMessage = useCallback(() => {
    if (!lastInvoiceData) return '';
    const d = lastInvoiceData;
    const now = new Date();
    const dateStr = now.toLocaleDateString('ar-EG', { year: 'numeric', month: '2-digit', day: '2-digit' });
    const timeStr = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    const invDisplay = d.invoiceNumber || d.id?.slice(0, 8).toUpperCase() || '';
    let msg = `┏━━━━━━━━━━━━━━━━━━┓\n┃   🏪 فاتورة بيكو     ┃\n┃  #${invDisplay}  ┃\n┃  ${dateStr} ${timeStr}  ┃\n┗━━━━━━━━━━━━━━━━━━┛\n\n`;
    if (d.customer) { msg += `👤 ${d.customer.name}\n`; if (d.customer.phone) msg += `📞 ${d.customer.phone}\n\n`; }
    msg += `┌─────────────────────┐\n│  📋 تفاصيل المنتجات  │\n├─────────────────────┤\n`;
    d.items.forEach((i: CartItem) => { msg += `│ ${i.product.name}\n│   ${i.quantity} × ${i.unit_price.toFixed(2)} = ${(i.unit_price * i.quantity).toFixed(2)} ج.م\n`; });
    msg += `└─────────────────────┘\n\n`;
    msg += `───────────────────────\n📦 المجموع الفرعي:  ${d.subtotal.toFixed(2)} ج.م\n`;
    if (d.discountAmount > 0) msg += `🏷️ إجمالي الخصم:  -${d.discountAmount.toFixed(2)} ج.م\n`;
    if (d.pointsDiscount > 0) msg += `⭐ خصم النقاط:  -${d.pointsDiscount.toFixed(2)} ج.م\n`;
    if (d.walletDeduction > 0) msg += `💰 من المحفظة:  -${d.walletDeduction.toFixed(2)} ج.م\n`;
    msg += `───────────────────────\n   ✅ الإجمالي النهائي:  ${d.finalTotal.toFixed(2)} ج.م\n`;
    if (d.customer) msg += `\n⭐ نقاط مكتسبة: +${d.pointsEarned} | رصيد: ${d.totalPoints}\n💰 محفظة: ${d.walletBalance.toFixed(2)} ج.م\n`;
    msg += `\nشكراً لزيارتكم 📚 — *بيكو*`;
    return msg;
  }, [lastInvoiceData]);

  const shareOnWhatsApp = useCallback(() => {
    const phone = formatPhoneForWhatsApp(lastInvoiceData?.customer?.phone);
    window.open(`https://wa.me/${phone || ''}?text=${encodeURIComponent(buildWhatsAppMessage())}`, '_blank');
    setShowShareDialog(false);
  }, [lastInvoiceData, buildWhatsAppMessage, setShowShareDialog]);

  const printReceipt = useCallback(() => {
    if (!lastInvoiceData) return;
    const d = lastInvoiceData;
    const now = new Date();
    const dateStr = now.toLocaleDateString('ar-EG', { year: 'numeric', month: '2-digit', day: '2-digit' });
    const timeStr = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    const w = window.open('', '_blank', 'width=400,height=600');
    if (!w) { toast.error('تعذر فتح نافذة الطباعة'); return; }
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="UTF-8"><title>فاتورة</title>
      <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:sans-serif;padding:16px;max-width:300px;margin:0 auto}
      .header{text-align:center;border-bottom:2px dashed #ccc;padding-bottom:10px;margin-bottom:10px}
      .item{display:flex;justify-content:space-between;padding:6px 8px;border-bottom:1px solid #eee;font-size:11px}
      .total-row{display:flex;justify-content:space-between;font-size:12px;padding:2px 0}
      .total-row.final{font-size:15px;font-weight:800;border-top:1px solid #333;padding-top:6px;margin-top:4px}
      .footer{text-align:center;margin-top:12px;font-size:11px;color:#666;border-top:2px dashed #ccc;padding-top:10px}
      @media print{body{padding:8px}}</style></head><body>
      <div class="header"><h1>🏪 فاتورة بيكو</h1>${d.invoiceNumber ? `<div style="font-size:13px;color:#555">#${d.invoiceNumber}</div>` : ''}<div style="font-size:11px;color:#888">${dateStr} — ${timeStr}</div></div>
      ${d.customer ? `<div style="margin-bottom:10px;font-size:12px">👤 <strong>${d.customer.name}</strong></div>` : ''}
      ${d.items.map((i: CartItem) => `<div class="item"><div>${i.product.name}</div><div>${i.quantity} × ${i.unit_price.toFixed(2)} = <strong>${(i.unit_price * i.quantity).toFixed(2)}</strong></div></div>`).join('')}
      <div style="border-top:2px dashed #ccc;padding-top:10px">
        <div class="total-row"><span>المجموع الفرعي</span><span>${d.subtotal.toFixed(2)} ج.م</span></div>
        ${d.discountAmount > 0 ? `<div class="total-row" style="color:#16a34a"><span>الخصم</span><span>-${d.discountAmount.toFixed(2)}</span></div>` : ''}
        <div class="total-row final"><span>الإجمالي</span><span>${d.finalTotal.toFixed(2)} ج.م</span></div>
      </div>
      <div class="footer">شكراً لزيارتكم 📚 — *بيكو*</div>
      <script>window.onload=()=>window.print();<` + `/script></body></html>`);
    w.document.close();
    setShowShareDialog(false);
  }, [lastInvoiceData, setShowShareDialog]);

  return { buildWhatsAppMessage, shareOnWhatsApp, printReceipt };
}
