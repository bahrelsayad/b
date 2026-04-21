/* ══════════════════════════════════════════════════════════
   BICO — Document Meta (SEO) Hook
   Wraps react-helmet-async for page-level meta tags.
   ══════════════════════════════════════════════════════════ */
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import { isRTL } from '@/i18n';

interface UseDocumentMetaOptions {
  title: string;
  description?: string;
  type?: 'website' | 'article' | 'product';
  image?: string;
  noIndex?: boolean;
}

export function useDocumentMeta(opts: UseDocumentMetaOptions) {
  const { i18n } = useTranslation();
  const dir = isRTL() ? 'rtl' : 'ltr';
  const lang = i18n.language;

  return (
    <Helmet>
      <html lang={lang} dir={dir} />
      <title>{opts.title}</title>
      {opts.description && (
        <meta name="description" content={opts.description} />
      )}
      <meta property="og:title" content={opts.title} />
      {opts.description && (
        <meta property="og:description" content={opts.description} />
      )}
      <meta property="og:type" content={opts.type ?? 'website'} />
      <meta property="og:locale" content={lang === 'ar' ? 'ar_EG' : 'en_US'} />
      {opts.image && <meta property="og:image" content={opts.image} />}
      {opts.noIndex && <meta name="robots" content="noindex, nofollow" />}
    </Helmet>
  );
}

/* ── Schema.org JSON-LD helper ── */
interface SchemaOrgStore {
  name: string;
  description?: string;
  url?: string;
  phone?: string;
  address?: string;
  image?: string;
}

export function StoreJsonLd(store: SchemaOrgStore) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: store.name,
    description: store.description ?? '',
    url: store.url ?? window.location.href,
    telephone: store.phone ?? '',
    address: store.address
      ? { '@type': 'PostalAddress', streetAddress: store.address, addressCountry: 'EG' }
      : undefined,
    image: store.image ?? '',
    potentialAction: {
      '@type': 'ViewAction',
      target: store.url ?? window.location.href,
    },
  };

  return (
    <Helmet>
      <script type="application/ld+json">{JSON.stringify(schema)}</script>
    </Helmet>
  );
}

export function ProductJsonLd(product: {
  name: string;
  description?: string;
  image?: string;
  price: number;
  currency?: string;
  availability?: string;
}) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description ?? '',
    image: product.image ?? '',
    offers: {
      '@type': 'Offer',
      price: product.price,
      priceCurrency: product.currency ?? 'EGP',
      availability: product.availability
        ? `https://schema.org/${product.availability}`
        : 'https://schema.org/InStock',
    },
  };

  return (
    <Helmet>
      <script type="application/ld+json">{JSON.stringify(schema)}</script>
    </Helmet>
  );
}
