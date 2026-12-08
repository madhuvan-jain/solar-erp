package in.suryasetu.erp;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(RazorpayCheckoutPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
