import { registerPlugin } from '@capacitor/core';

interface RazorpayNativeResponse {
  response: string | Record<string, unknown>;
}

interface RazorpayNativePlugin {
  open(options: Record<string, unknown>): Promise<RazorpayNativeResponse>;
}

export interface PlayPurchase {
  productId: string;
  purchaseToken: string;
  obfuscatedAccountId: string;
  pending?: boolean;
  cancelled?: boolean;
}

interface PlayBillingPlugin {
  purchase(options: { productId: string; obfuscatedAccountId: string }): Promise<PlayPurchase>;
  queryPurchases(): Promise<{ purchases: PlayPurchase[] }>;
}

const RazorpayCheckout = registerPlugin<RazorpayNativePlugin>('RazorpayCheckout');
const PlayBilling = registerPlugin<PlayBillingPlugin>('PlayBilling');

export async function openNativeRazorpay(
  order: { orderId: string; amount: number; keyId: string; label: string },
  who: { name: string; email: string; phone?: string },
  brand: { name: string; color?: string },
): Promise<{ razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }> {
  const result = await RazorpayCheckout.open({
    key: order.keyId,
    order_id: order.orderId,
    amount: String(order.amount),
    currency: 'INR',
    name: brand.name,
    description: `Subscription: ${order.label}`,
    prefill: { name: who.name, email: who.email, ...(who.phone ? { contact: who.phone } : {}) },
    theme: { color: brand.color || '#0f6b5c' },
  });
  let response: Record<string, unknown>;
  try {
    response = typeof result.response === 'string' ? JSON.parse(result.response) as Record<string, unknown> : result.response;
  } catch {
    throw new Error('Razorpay returned an unreadable payment response. Contact support before trying again.');
  }
  const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = response;
  if (typeof razorpay_payment_id !== 'string' || typeof razorpay_order_id !== 'string' || typeof razorpay_signature !== 'string') {
    throw new Error('Razorpay did not return the payment details needed to verify this payment.');
  }
  return { razorpay_payment_id, razorpay_order_id, razorpay_signature };
}

export async function obfuscatedPlayAccountId(userId: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(userId));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function buyPlayProduct(productId: string, obfuscatedAccountId: string): Promise<PlayPurchase> {
  return PlayBilling.purchase({ productId, obfuscatedAccountId });
}

export async function queryPlayPurchases(): Promise<PlayPurchase[]> {
  const result = await PlayBilling.queryPurchases();
  return result.purchases;
}
