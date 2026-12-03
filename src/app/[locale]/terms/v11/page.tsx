// The Customer Terms as they read in version v11 (19 October 2026), kept readable after v12 replaced them on
// 3 December 2026 (v12 changed the contact details only). Customers who accepted v11 can still read exactly what
// they accepted, and their acceptance record (version v11, SHA-256 of this exact text) still points here.
import { setRequestLocale } from 'next-intl/server';
import { LegalDoc, metaFor } from '@/components/LegalDoc';
export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  return metaFor('terms-v11', locale);
}
export default async function Page(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  return <LegalDoc slug="terms-v11" locale={locale} />;
}
