package com.voenix.flashchat;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Enumeration;
import java.util.UUID;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

/** Stores only encrypted API-key bytes in app-private preferences. */
@CapacitorPlugin(name = "FlashKeyStore")
public class FlashKeyStorePlugin extends Plugin {
    private static final String STORE = "AndroidKeyStore";
    private static final String ALIAS_PREFIX = "flash-chat-api-key-";
    private static final String PREFERENCES = "flash-chat-credentials-v1";

    @PluginMethod
    public void getKey(PluginCall call) {
        try {
            String value = readKey();
            JSObject result = new JSObject();
            result.put("value", value == null ? JSONObject.NULL : value);
            call.resolve(result);
        } catch (Exception error) {
            // Do not forward key material, ciphertext or cryptographic errors to JS/logs.
            call.reject("Unable to read the API key from device storage");
        }
    }

    @PluginMethod
    public void setKey(PluginCall call) {
        if (!call.getData().has("value")) {
            call.reject("Missing API key value");
            return;
        }
        try {
            writeKey(call.getString("value"));
            call.resolve();
        } catch (Exception error) {
            call.reject("Unable to save the API key on this device");
        }
    }

    private SharedPreferences preferences() {
        return getContext().getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE);
    }

    private KeyStore keyStore() throws Exception {
        KeyStore store = KeyStore.getInstance(STORE);
        store.load(null);
        return store;
    }

    private synchronized String readKey() throws Exception {
        SharedPreferences prefs = preferences();
        String alias = prefs.getString("alias", null);
        String encrypted = prefs.getString("encrypted", null);
        String iv = prefs.getString("iv", null);
        if (alias == null && encrypted == null && iv == null) return null;
        if (alias == null || encrypted == null || iv == null) throw new IOException("Incomplete credential record");
        SecretKey key = (SecretKey) keyStore().getKey(alias, null);
        if (key == null) throw new IOException("Device key unavailable");
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)));
        return new String(cipher.doFinal(Base64.decode(encrypted, Base64.NO_WRAP)), StandardCharsets.UTF_8);
    }

    private synchronized void writeKey(String value) throws Exception {
        SharedPreferences prefs = preferences();
        if (value == null || value.isEmpty()) {
            if (!prefs.edit().clear().commit()) throw new IOException("Credential removal failed");
            cleanupAliases(null);
            return;
        }

        // A new alias lets users recover from an invalidated old key. Keep the old
        // record usable until the encrypted replacement has committed successfully.
        String alias = ALIAS_PREFIX + UUID.randomUUID();
        try {
            KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, STORE);
            generator.init(new KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setKeySize(256)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setRandomizedEncryptionRequired(true)
                .build());
            SecretKey key = generator.generateKey();
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key);
            String encrypted = Base64.encodeToString(cipher.doFinal(value.getBytes(StandardCharsets.UTF_8)), Base64.NO_WRAP);
            String iv = Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP);
            if (!prefs.edit().putString("alias", alias).putString("encrypted", encrypted).putString("iv", iv).commit()) {
                throw new IOException("Credential write failed");
            }
        } catch (Exception error) {
            try { keyStore().deleteEntry(alias); } catch (Exception ignored) { }
            throw error;
        }
        cleanupAliases(alias);
    }

    private void cleanupAliases(String keep) {
        try {
            KeyStore store = keyStore();
            Enumeration<String> aliases = store.aliases();
            while (aliases.hasMoreElements()) {
                String alias = aliases.nextElement();
                if (alias.startsWith(ALIAS_PREFIX) && !alias.equals(keep)) store.deleteEntry(alias);
            }
        } catch (Exception ignored) {
            // Cleanup failure must not turn an already persisted save into a failure.
        }
    }
}
