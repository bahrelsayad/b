import { useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface UseImageUploadOptions {
  folder: string;
  maxSize?: number; // bytes, default 5MB
  compress?: boolean;
  maxWidth?: number;
  quality?: number;
}

export function useImageUpload(options: UseImageUploadOptions) {
  const { folder, maxSize = 5 * 1024 * 1024, compress = false, maxWidth = 1200, quality = 0.8 } = options;
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let w = img.width; let h = img.height;
          if (w > maxWidth) { h = (h * maxWidth) / w; w = maxWidth; }
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) { reject(new Error('Canvas not supported')); return; }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = reject;
        img.src = e.target?.result as string;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const upload = async (file: File): Promise<string | null> => {
    if (!file.type.startsWith('image/')) { toast.error('يجب اختيار ملف صورة'); return null; }
    if (file.size > maxSize) { toast.error('حجم الصورة يجب أن يكون أقل من 5 ميجابايت'); return null; }

    setUploading(true);
    try {
      let fileToUpload: File | Blob = file;
      if (compress) {
        const dataUrl = await compressImage(file);
        const blob = await fetch(dataUrl).then(r => r.blob());
        fileToUpload = blob;
      }

      const fileExt = file.name.split('.').pop() || 'jpg';
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;
      const filePath = `${folder}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('store-images').upload(filePath, fileToUpload, { contentType: 'image/jpeg', upsert: true });

      if (uploadError) {
        // Fallback to base64
        const reader = new FileReader();
        return new Promise<string>((resolve) => {
          reader.onloadend = () => {
            const base64Url = reader.result as string;
            setPreview(base64Url);
            toast.success('تم حفظ الصورة محلياً');
            resolve(base64Url);
          };
          reader.readAsDataURL(file);
        });
      }

      const { data: urlData } = supabase.storage.from('store-images').getPublicUrl(filePath);
      const imageUrl = `${urlData.publicUrl}?t=${Date.now()}`;
      setPreview(imageUrl);
      toast.success('تم رفع الصورة بنجاح');
      return imageUrl;
    } catch (err) {
      toast.error('حدث خطأ أثناء رفع الصورة');
      return null;
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const remove = () => {
    setPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return { uploading, preview, setPreview, fileInputRef, upload, remove };
}
