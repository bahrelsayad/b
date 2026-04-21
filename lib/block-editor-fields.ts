import type { PageBlock } from '@/types/page-builder';

// ==================== تعريف حقول التعديل حسب نوع البلوك ====================

export interface EditField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'switch' | 'textarea' | 'color';
  value: any;
}

export function getEditFields(block: PageBlock): EditField[] {
  const { props } = block;
  const fields: EditField[] = [];

  switch (block.block_type) {
    case 'announcement_bar':
      fields.push({ key: 'text', label: 'نص الإعلان', type: 'text', value: props.text || '' });
      fields.push({ key: 'bgColor', label: 'لون الخلفية', type: 'color', value: props.bgColor || 'primary' });
      fields.push({ key: 'textColor', label: 'لون النص', type: 'color', value: props.textColor || 'white' });
      break;

    case 'hero_banner':
      fields.push({ key: 'autoplay', label: 'تشغيل تلقائي', type: 'switch', value: props.autoplay ?? true });
      fields.push({ key: 'interval', label: 'الفاصل (ms)', type: 'number', value: props.interval || 5000 });
      break;

    case 'features_strip':
      fields.push({ key: 'bgColor', label: 'لون الخلفية', type: 'color', value: props.bgColor || 'slate' });
      if (Array.isArray(props.features)) {
        props.features.forEach((f: { icon?: string; text?: string }, i: number) => {
          fields.push({
            key: `features.${i}.text`,
            label: `ميزة ${i + 1}: النص`,
            type: 'text',
            value: f.text || '',
          });
        });
      }
      break;

    case 'categories_grid':
      fields.push({ key: 'layout', label: 'التخطيط (grid/list)', type: 'text', value: props.layout || 'grid' });
      fields.push({ key: 'columns', label: 'عدد الأعمدة', type: 'number', value: props.columns || 4 });
      fields.push({ key: 'showCount', label: 'عرض العدد', type: 'switch', value: props.showCount ?? true });
      break;

    case 'flash_deals':
    case 'product_section':
      fields.push({ key: 'title', label: 'العنوان', type: 'text', value: props.title || '' });
      fields.push({ key: 'subtitle', label: 'العنوان الفرعي', type: 'text', value: props.subtitle || '' });
      fields.push({ key: 'limit', label: 'عدد المنتجات', type: 'number', value: props.limit || 8 });
      fields.push({ key: 'columns', label: 'عدد الأعمدة', type: 'number', value: props.columns || 2 });
      break;

    case 'newsletter':
      fields.push({ key: 'title', label: 'العنوان', type: 'text', value: props.title || '' });
      fields.push({ key: 'subtitle', label: 'العنوان الفرعي', type: 'text', value: props.subtitle || '' });
      fields.push({ key: 'btnText', label: 'نص الزر', type: 'text', value: props.btnText || '' });
      break;

    case 'custom_html':
      fields.push({ key: 'htmlContent', label: 'محتوى HTML', type: 'textarea', value: props.htmlContent || '' });
      break;
  }
  return fields;
}

// تحويل المفتاح المتداخل (مثل features.0.text) إلى تحديث props
export function applyNestedProp(props: Record<string, any>, key: string, value: any): Record<string, any> {
  if (!key.includes('.')) return { ...props, [key]: value };
  const [root, ...rest] = key.split('.');
  const current = Array.isArray(props[root]) ? [...props[root]] : { ...props[root] };
  if (typeof current === 'object' && current !== null) {
    const idx = parseInt(rest[0], 10);
    if (!isNaN(idx) && Array.isArray(current)) {
      current[idx] = { ...current[idx], [rest[1]]: value };
      return { ...props, [root]: current };
    }
  }
  return { ...props, [key]: value };
}
