// The Supplier Agreement as it read in version v18 (15 November 2026), kept readable after v19 replaced it on
// 3 December 2026 (v19 changed the contact details only). Suppliers who accepted v18 can still read exactly what
// they accepted, and their acceptance record (version v18, SHA-256 of this exact text) still points here.
import { setRequestLocale } from 'next-intl/server';
import { LegalDoc, metaFor } from '@/components/LegalDoc';
export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  return metaFor('supplier-agreement-v18', locale);
}
export default async function Page(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  return <LegalDoc slug="supplier-agreement-v18" locale={locale} />;
}
