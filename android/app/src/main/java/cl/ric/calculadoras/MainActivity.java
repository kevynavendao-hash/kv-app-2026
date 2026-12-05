package cl.ric.calculadoras;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Plugin propio de la app (no viene de npm): cobro de la suscripción con Google Play
        registerPlugin(SuscripcionPlugin.class);
        // Lector de texto de fotos (facturas de compra) con ML Kit, sin internet
        registerPlugin(LectorTextoPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
