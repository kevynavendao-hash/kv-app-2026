package cl.ric.calculadoras;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Rect;
import android.util.Base64;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

/**
 * Lee el texto de una foto (facturas de compra) con ML Kit, dentro del teléfono:
 * el modelo va incluido en la app, así que funciona sin internet y sin servicios pagados.
 *
 * JS: Capacitor.nativePromise('LectorTexto', 'leer', { imagen: '<jpeg en base64>' })
 * Devuelve { texto, ancho, alto, lineas: [{ t, x, y, w, h }] } con la posición de cada línea en la foto.
 */
@CapacitorPlugin(name = "LectorTexto")
public class LectorTextoPlugin extends Plugin {
    private TextRecognizer lector;

    @PluginMethod
    public void leer(PluginCall call) {
        String b64 = call.getString("imagen");
        if (b64 == null || b64.isEmpty()) {
            call.reject("Falta la foto");
            return;
        }
        Bitmap foto;
        try {
            byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
            foto = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        } catch (IllegalArgumentException e) {
            call.reject("La foto no se pudo abrir");
            return;
        }
        if (foto == null) {
            call.reject("La foto no se pudo abrir");
            return;
        }
        if (lector == null) lector = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        final int ancho = foto.getWidth();
        final int alto = foto.getHeight();
        lector.process(InputImage.fromBitmap(foto, 0))
            .addOnSuccessListener(texto -> {
                JSArray lineas = new JSArray();
                for (Text.TextBlock bloque : texto.getTextBlocks()) {
                    for (Text.Line linea : bloque.getLines()) {
                        JSObject l = new JSObject();
                        l.put("t", linea.getText());
                        Rect r = linea.getBoundingBox();
                        if (r != null) {
                            l.put("x", r.left);
                            l.put("y", r.top);
                            l.put("w", r.width());
                            l.put("h", r.height());
                        }
                        lineas.put(l);
                    }
                }
                JSObject ret = new JSObject();
                ret.put("texto", texto.getText());
                ret.put("ancho", ancho);
                ret.put("alto", alto);
                ret.put("lineas", lineas);
                call.resolve(ret);
            })
            .addOnFailureListener(e -> call.reject("No se pudo leer el texto de la foto: " + e.getMessage()));
    }

    @Override
    protected void handleOnDestroy() {
        if (lector != null) lector.close();
    }
}
