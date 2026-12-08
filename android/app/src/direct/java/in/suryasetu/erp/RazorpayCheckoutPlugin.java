package in.suryasetu.erp;

import android.content.Intent;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.razorpay.Checkout;
import com.razorpay.CheckoutActivity;
import com.razorpay.ExternalWalletListener;
import com.razorpay.PaymentData;
import com.razorpay.PaymentResultWithDataListener;

@CapacitorPlugin(name = "RazorpayCheckout")
public class RazorpayCheckoutPlugin extends Plugin {
    @PluginMethod
    public void open(PluginCall call) {
        String key = call.getString("key");
        String orderId = call.getString("order_id");
        if (key == null || orderId == null || call.getString("amount") == null) {
            call.reject("The payment order is incomplete.", "INVALID_ORDER");
            return;
        }

        Intent intent = new Intent(getActivity(), CheckoutActivity.class);
        intent.putExtra("OPTIONS", call.getData().toString());
        intent.putExtra("FRAMEWORK", "capacitor");
        startActivityForResult(call, intent, "handleCheckoutResult");
    }

    @ActivityCallback
    private void handleCheckoutResult(PluginCall call, ActivityResult result) {
        Checkout.handleActivityResult(
            getActivity(),
            Checkout.RZP_REQUEST_CODE,
            result.getResultCode(),
            result.getData(),
            new PaymentResultWithDataListener() {
                @Override
                public void onPaymentSuccess(String paymentId, PaymentData paymentData) {
                    if (paymentData == null || paymentData.getData() == null) {
                        call.reject("Razorpay did not return verifiable payment details.", "INVALID_RESPONSE");
                        return;
                    }
                    JSObject response = new JSObject();
                    response.put("response", paymentData.getData().toString());
                    call.resolve(response);
                }

                @Override
                public void onPaymentError(int code, String message, PaymentData paymentData) {
                    String description = message == null || message.isEmpty() ? "The Razorpay payment was not completed." : message;
                    call.reject(description, "PAYMENT_FAILED");
                }
            },
            new ExternalWalletListener() {
                @Override
                public void onExternalWalletSelected(String walletName, PaymentData paymentData) {
                    call.reject("The selected external wallet did not return a verifiable payment.", "PAYMENT_FAILED");
                }
            }
        );
    }
}
