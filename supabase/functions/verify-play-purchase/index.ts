import { admin, caller, HttpError, serve } from '../_shared/server.ts';
import { consumePlayPurchase, verifyPlayPurchase } from '../_shared/play.ts';

serve(async (req) => {
  const userId = await caller(req);
  if (!userId) throw new HttpError(401, 'Please sign in again.');

  const body = await req.json().catch(() => null) as { productId?: unknown; purchaseToken?: unknown } | null;
  if (!body || typeof body.productId !== 'string' || typeof body.purchaseToken !== 'string') {
    throw new HttpError(400, 'The Google Play purchase details are incomplete.');
  }

  const db = admin();
  const { data: quote, error: quoteError } = await db.rpc('billing_quote', { p_user: userId, p_plan: body.productId });
  if (quoteError) throw quoteError;
  const amount = Number(quote?.amount);
  if (!Number.isSafeInteger(amount) || amount < 100) throw new Error('The selected plan has an invalid price.');
  const businessId = String(quote?.business || '');

  const verified = await verifyPlayPurchase(body.productId, body.purchaseToken, userId);
  let { data: existing, error: existingError } = await db
    .from('subscription_payments')
    .select('order_id, business_id, plan, amount_paise, status, created_by')
    .eq('order_id', verified.orderId)
    .maybeSingle();
  if (existingError) throw existingError;

  const wasRecordedBefore = !!existing;
  if (verified.alreadyConsumed && !wasRecordedBefore) {
    throw new HttpError(409, 'This Google Play purchase was consumed before it could be applied. Contact support with your Google Play order number.');
  }

  let orderStatus = existing?.status || null;
  if (existing) {
    if (existing.created_by !== userId || existing.business_id !== businessId ||
        existing.plan !== body.productId || existing.amount_paise !== amount) {
      throw new HttpError(409, 'This Google Play purchase is already associated with another account or plan.');
    }
  } else {
    const { error: recordError } = await db.rpc('billing_record_order', {
      p_user: userId,
      p_plan: body.productId,
      p_order: verified.orderId,
      p_amount: amount,
    });
    if (recordError) {
      const retry = await db
        .from('subscription_payments')
        .select('order_id, business_id, plan, amount_paise, status, created_by')
        .eq('order_id', verified.orderId)
        .maybeSingle();
      if (retry.error) throw retry.error;
      existing = retry.data;
      if (!existing || existing.created_by !== userId || existing.business_id !== businessId ||
          existing.plan !== body.productId || existing.amount_paise !== amount) {
        throw recordError;
      }
      orderStatus = existing.status;
    } else {
      orderStatus = 'created';
    }
  }

  if (orderStatus !== 'paid' && !verified.alreadyConsumed) {
    await consumePlayPurchase(body.productId, body.purchaseToken);
  }

  const { data, error } = await db.rpc('apply_subscription_payment', {
    p_order: verified.orderId,
    p_payment: verified.paymentId,
    p_amount: amount,
  });
  if (error) throw error;
  return { paidUntil: data?.paidUntil, already: !!data?.already };
});
