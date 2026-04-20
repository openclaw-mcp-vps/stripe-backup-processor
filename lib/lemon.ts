export function buildLemonCheckoutUrl() {
  const productId = process.env.NEXT_PUBLIC_LEMON_SQUEEZY_PRODUCT_ID;
  const storeId = process.env.NEXT_PUBLIC_LEMON_SQUEEZY_STORE_ID;

  if (!productId) return null;

  const url = new URL(`https://checkout.lemonsqueezy.com/buy/${productId}`);
  url.searchParams.set("embed", "1");
  url.searchParams.set("logo", "0");
  url.searchParams.set("desc", "0");

  if (storeId) {
    url.searchParams.set("store", storeId);
  }

  return url.toString();
}
