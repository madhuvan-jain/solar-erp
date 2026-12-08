const GOOGLE_SCOPE = 'https://www.googleapis.com/auth/androidpublisher';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_API = 'https://androidpublisher.googleapis.com/androidpublisher/v3';

type ServiceAccount = { client_email?: unknown; private_key?: unknown };
type ProductPurchase = {
  productId?: unknown;
  purchaseToken?: unknown;
  purchaseState?: unknown;
  consumptionState?: unknown;
  quantity?: unknown;
  orderId?: unknown;
  obfuscatedExternalAccountId?: unknown;
};

let cachedToken: { value: string; expiresAt: number } | null = null;

function base64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function encodeJson(value: unknown): string {
  return base64Url(new TextEncoder().encode(JSON.stringify(value)));
}

function decodeServiceAccount(encoded: string): ServiceAccount {
  try {
    const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
    const account = JSON.parse(new TextDecoder().decode(bytes)) as ServiceAccount;
    if (typeof account.client_email !== 'string' || typeof account.private_key !== 'string') throw new Error();
    return account;
  } catch {
    throw new Error('The Google Play service-account secret is not valid.');
  }
}

async function accessToken(serviceAccount: ServiceAccount): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60000) return cachedToken.value;
  const email = serviceAccount.client_email as string;
  const pem = (serviceAccount.private_key as string).replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, '');
  const privateKey = await crypto.subtle.importKey(
    'pkcs8',
    Uint8Array.from(atob(pem), (char) => char.charCodeAt(0)),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const now = Math.floor(Date.now() / 1000);
  const claims = `${encodeJson({ alg: 'RS256', typ: 'JWT' })}.${encodeJson({
    iss: email,
    scope: GOOGLE_SCOPE,
    aud: GOOGLE_TOKEN_URL,
    iat: now,
    exp: now + 300,
  })}`;
  const signature = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, new TextEncoder().encode(claims)));
  const assertion = `${claims}.${base64Url(signature)}`;
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  const result = await response.json().catch(() => ({})) as { access_token?: unknown; expires_in?: unknown };
  if (!response.ok || typeof result.access_token !== 'string') throw new Error('Google Play authentication failed.');
  const lifetime = typeof result.expires_in === 'number' ? result.expires_in : 300;
  cachedToken = { value: result.access_token, expiresAt: Date.now() + lifetime * 1000 };
  return cachedToken.value;
}

function packageName(): string {
  const value = Deno.env.get('GOOGLE_PLAY_PACKAGE_NAME') || 'in.suryasetu.erp';
  if (!/^[A-Za-z0-9_.]+$/.test(value)) throw new Error('The Google Play package name is invalid.');
  return value;
}

function purchaseUrl(packageId: string, productId: string, token: string): string {
  return `${GOOGLE_API}/applications/${encodeURIComponent(packageId)}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(token)}`;
}

async function googleRequest(url: string, method = 'GET'): Promise<Response> {
  const account = decodeServiceAccount(Deno.env.get('GOOGLE_PLAY_SERVICE_ACCOUNT_B64') || '');
  const bearer = await accessToken(account);
  return fetch(url, {
    method,
    headers: { Authorization: `Bearer ${bearer}` },
  });
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function verifyPlayPurchase(
  productId: string,
  purchaseToken: string,
  userId: string,
): Promise<{ paymentId: string; orderId: string; alreadyConsumed: boolean }> {
  if (!/^(1|3|6|12)m$/.test(productId)) throw new Error('Unknown Google Play plan.');
  if (purchaseToken.length < 20 || purchaseToken.length > 2048) throw new Error('The Google Play purchase token is invalid.');

  const packageId = packageName();
  const url = purchaseUrl(packageId, productId, purchaseToken);
  const response = await googleRequest(url);
  const purchase = await response.json().catch(() => ({})) as ProductPurchase;
  if (!response.ok || purchase.productId !== productId || purchase.purchaseToken !== purchaseToken ||
      purchase.purchaseState !== 0 || purchase.quantity !== 1 ||
      purchase.obfuscatedExternalAccountId !== await sha256Hex(userId)) {
    throw new Error('Google Play could not verify this purchase for the signed-in account.');
  }

  const tokenHash = await sha256Hex(purchaseToken);
  const orderId = `play_${tokenHash}`;
  const paymentId = typeof purchase.orderId === 'string' && purchase.orderId
    ? purchase.orderId
    : `play_${tokenHash}`;
  return { orderId, paymentId, alreadyConsumed: purchase.consumptionState === 1 };
}

export async function consumePlayPurchase(productId: string, purchaseToken: string): Promise<void> {
  const url = purchaseUrl(packageName(), productId, purchaseToken);
  const response = await googleRequest(url, 'POST');
  if (response.ok) return;
  const check = await googleRequest(url);
  const current = await check.json().catch(() => ({})) as ProductPurchase;
  if (!check.ok || current.consumptionState !== 1) throw new Error('Google Play could not confirm the purchase for delivery.');
}
