package in.suryasetu.erp;

import com.android.billingclient.api.AccountIdentifiers;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryProductDetailsResult;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.function.Consumer;

@CapacitorPlugin(name = "PlayBilling")
public class PlayBillingPlugin extends Plugin implements PurchasesUpdatedListener {
    private static final List<String> PRODUCT_IDS = Arrays.asList("1m", "3m", "6m", "12m");
    private final List<PendingOperation> pendingOperations = new ArrayList<>();
    private BillingClient billingClient;
    private boolean connecting;
    private PluginCall purchaseCall;
    private String pendingProductId;
    private String pendingAccountId;

    @PluginMethod
    public void purchase(PluginCall call) {
        String productId = call.getString("productId");
        String accountId = call.getString("obfuscatedAccountId");
        if (productId == null || !PRODUCT_IDS.contains(productId) || accountId == null || accountId.length() > 64) {
            call.reject("The Google Play purchase details are invalid.", "INVALID_PURCHASE");
            return;
        }

        if (purchaseCall != null) {
            call.reject("Another Google Play purchase is already in progress.", "PURCHASE_IN_PROGRESS");
            return;
        }
        purchaseCall = call;
        pendingProductId = productId;
        pendingAccountId = accountId;
        call.setKeepAlive(true);

        withBilling(call, client -> queryProductAndLaunch(client, call, productId, accountId));
    }

    @PluginMethod
    public void queryPurchases(PluginCall call) {
        withBilling(call, client -> client.queryPurchasesAsync(
            QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
            (result, purchases) -> {
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    call.reject("Google Play could not check previous purchases: " + result.getDebugMessage(), "QUERY_FAILED");
                    return;
                }
                JSArray items = new JSArray();
                for (Purchase purchase : purchases) {
                    if (PRODUCT_IDS.stream().anyMatch(purchase.getProducts()::contains)) {
                        items.put(toJsPurchase(purchase));
                    }
                }
                JSObject response = new JSObject();
                response.put("purchases", items);
                call.resolve(response);
            }
        ));
    }

    private void queryProductAndLaunch(BillingClient client, PluginCall call, String productId, String accountId) {
        QueryProductDetailsParams.Product product = QueryProductDetailsParams.Product.newBuilder()
            .setProductId(productId)
            .setProductType(BillingClient.ProductType.INAPP)
            .build();
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
            .setProductList(Collections.singletonList(product))
            .build();

        client.queryProductDetailsAsync(params, (result, detailsResult) -> {
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                rejectPurchase(call, "Google Play could not load this plan: " + result.getDebugMessage(), "PRODUCT_QUERY_FAILED");
                return;
            }
            List<ProductDetails> details = detailsResult.getProductDetailsList();
            if (details.isEmpty()) {
                rejectPurchase(call, "This plan is not available in Google Play yet. Please try again later.", "PRODUCT_NOT_FOUND");
                return;
            }

            BillingFlowParams.ProductDetailsParams selected = BillingFlowParams.ProductDetailsParams.newBuilder()
                .setProductDetails(details.get(0))
                .build();
            BillingFlowParams flow = BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(Collections.singletonList(selected))
                .setObfuscatedAccountId(accountId)
                .build();
            BillingResult launch = client.launchBillingFlow(getActivity(), flow);
            if (launch.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                rejectPurchase(call, "Google Play could not start checkout: " + launch.getDebugMessage(), "CHECKOUT_FAILED");
            }
        });
    }

    private void withBilling(PluginCall call, Consumer<BillingClient> operation) {
        BillingClient client = getBillingClient();
        if (client.isReady()) {
            operation.accept(client);
            return;
        }

        synchronized (pendingOperations) {
            pendingOperations.add(new PendingOperation(call, operation));
            if (connecting) return;
            connecting = true;
        }
        client.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult result) {
                List<PendingOperation> waiting;
                synchronized (pendingOperations) {
                    connecting = false;
                    waiting = new ArrayList<>(pendingOperations);
                    pendingOperations.clear();
                }
                for (PendingOperation pending : waiting) {
                    if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                        pending.operation.accept(client);
                    } else {
                        pending.call.reject("Google Play Billing is unavailable: " + result.getDebugMessage(), "BILLING_UNAVAILABLE");
                    }
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                connecting = false;
            }
        });
    }

    private BillingClient getBillingClient() {
        if (billingClient == null) {
            billingClient = BillingClient.newBuilder(getContext())
                .setListener(this)
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection()
                .build();
        }
        return billingClient;
    }

    @Override
    public void onPurchasesUpdated(BillingResult result, List<Purchase> purchases) {
        PluginCall call = purchaseCall;
        if (call == null) return;
        if (result.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED) {
            JSObject response = new JSObject();
            response.put("cancelled", true);
            finishPurchaseCall(call);
            call.resolve(response);
            return;
        }
        if (result.getResponseCode() != BillingClient.BillingResponseCode.OK || purchases == null) {
            rejectPurchase(call, "Google Play could not complete checkout: " + result.getDebugMessage(), "PURCHASE_FAILED");
            return;
        }

        for (Purchase purchase : purchases) {
            if (!purchase.getProducts().contains(pendingProductId)) continue;
            if (purchase.getPurchaseState() == Purchase.PurchaseState.PENDING) {
                JSObject response = new JSObject();
                response.put("pending", true);
                finishPurchaseCall(call);
                call.resolve(response);
                return;
            }
            if (purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                AccountIdentifiers identifiers = purchase.getAccountIdentifiers();
                String accountId = identifiers == null ? null : identifiers.getObfuscatedAccountId();
                if (!pendingAccountId.equals(accountId)) {
                    rejectPurchase(call, "Google Play did not confirm the expected SuryaSetu account.", "ACCOUNT_MISMATCH");
                    return;
                }
                finishPurchaseCall(call);
                call.resolve(toJsPurchase(purchase));
                return;
            }
        }
        rejectPurchase(call, "Google Play did not return a completed purchase.", "PURCHASE_NOT_COMPLETED");
    }

    private JSObject toJsPurchase(Purchase purchase) {
        AccountIdentifiers identifiers = purchase.getAccountIdentifiers();
        JSObject item = new JSObject();
        item.put("productId", purchase.getProducts().get(0));
        item.put("purchaseToken", purchase.getPurchaseToken());
        item.put("obfuscatedAccountId", identifiers == null ? "" : identifiers.getObfuscatedAccountId());
        return item;
    }

    private void rejectPurchase(PluginCall call, String message, String code) {
        finishPurchaseCall(call);
        call.reject(message, code);
    }

    private void finishPurchaseCall(PluginCall call) {
        if (purchaseCall == call) {
            purchaseCall = null;
            pendingProductId = null;
            pendingAccountId = null;
        }
    }

    private static final class PendingOperation {
        final PluginCall call;
        final Consumer<BillingClient> operation;

        PendingOperation(PluginCall call, Consumer<BillingClient> operation) {
            this.call = call;
            this.operation = operation;
        }
    }
}
