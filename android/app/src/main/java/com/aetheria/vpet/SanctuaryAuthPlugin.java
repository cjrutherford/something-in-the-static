package com.aetheria.vpet;

import android.content.Intent;
import android.net.Uri;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.AtomicFile;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

@CapacitorPlugin(name = "SanctuaryAuth")
public class SanctuaryAuthPlugin extends Plugin {
    private static final String ALIAS = "sanctuary.oauth.v1";

    @Override public void load() { handleOnNewIntent(getActivity().getIntent()); }

    @Override protected void handleOnNewIntent(Intent intent) {
        if (intent == null || !Intent.ACTION_VIEW.equals(intent.getAction())) return;
        String url = intent.getDataString();
        if (url == null || !url.startsWith("com.aetheria.vpet://auth/callback?")) return;
        intent.setData(null);
        JSObject event = new JSObject();
        event.put("url", url);
        notifyListeners("callback", event, true);
    }

    @PluginMethod public void open(PluginCall call) {
        String url = call.getString("url", "");
        if (!url.startsWith("https://optimistic-tanuki.com/api/oauth/authorize?")) {
            call.reject("Unknown issuer");
            return;
        }
        try {
            getActivity().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE));
            call.resolve();
        } catch (Exception e) { call.reject("Browser unavailable"); }
    }

    private AtomicFile vault() {
        return new AtomicFile(new File(getContext().getNoBackupFilesDir(), ALIAS));
    }

    private SecretKey key() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if (store.containsAlias(ALIAS)) return (SecretKey) store.getKey(ALIAS, null);
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(ALIAS,
            KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return generator.generateKey();
    }

    @PluginMethod public void write(PluginCall call) {
        AtomicFile file = vault();
        FileOutputStream stream = null;
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key());
            byte[] bytes = cipher.doFinal(call.getString("value", "{}").getBytes(StandardCharsets.UTF_8));
            stream = file.startWrite();
            stream.write(cipher.getIV());
            stream.write(bytes);
            file.finishWrite(stream);
            call.resolve();
        } catch (Exception e) {
            if (stream != null) file.failWrite(stream);
            call.reject("Cannot save sign-in");
        }
    }

    @PluginMethod public void read(PluginCall call) {
        JSObject result = new JSObject();
        try {
            byte[] bytes = vault().readFully();
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, bytes, 0, 12));
            result.put("value", new String(cipher.doFinal(bytes, 12, bytes.length - 12), StandardCharsets.UTF_8));
        } catch (Exception ignored) { /* No readable session. Local play is still available. */ }
        call.resolve(result);
    }
}
