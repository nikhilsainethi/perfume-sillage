import { ProductBanner } from '@/features/banner/ProductBanner';

/** The banner on its own, filling whatever frame it is embedded in. */
export function BannerPage() {
  return (
    <main className="h-screen">
      <ProductBanner standalone />
    </main>
  );
}
