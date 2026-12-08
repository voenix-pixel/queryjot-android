package com.voenix.flashchat;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "ChatPreferences")
public class ChatPreferencesPlugin extends Plugin {
    private static final String FONT_SIZE = "font-size";

    private SharedPreferences preferences() {
        return getContext().getSharedPreferences("chatbox-display", Context.MODE_PRIVATE);
    }

    @PluginMethod
    public void getFontSize(PluginCall call) {
        JSObject result = new JSObject();
        result.put("value", preferences().getString(FONT_SIZE, null));
        call.resolve(result);
    }

    @PluginMethod
    public void setFontSize(PluginCall call) {
        String value = call.getString("value");
        if (!"small".equals(value) && !"standard".equals(value) && !"large".equals(value)) {
            call.reject("Invalid chat text size");
            return;
        }
        if (preferences().edit().putString(FONT_SIZE, value).commit()) {
            call.resolve();
        } else {
            call.reject("Unable to save the chat text size");
        }
    }
}
