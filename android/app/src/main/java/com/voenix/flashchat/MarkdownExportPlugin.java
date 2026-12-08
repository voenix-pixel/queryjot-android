package com.voenix.flashchat;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "MarkdownExport")
public class MarkdownExportPlugin extends Plugin {
    @PluginMethod
    public void save(PluginCall call) {
        String name = call.getString("name");
        String content = call.getString("content");
        if (name == null || !name.endsWith(".md") || content == null) {
            call.reject("Invalid Markdown export");
            return;
        }

        File draft = null;
        try {
            // Keep long conversations out of the Android activity state bundle.
            draft = File.createTempFile("chatbox-markdown-", ".md", getContext().getCacheDir());
            try (FileOutputStream output = new FileOutputStream(draft)) {
                output.write(content.getBytes(StandardCharsets.UTF_8));
            }
            call.getData().remove("content");
            call.getData().put("draft", draft.getName());

            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("text/markdown");
            intent.putExtra(Intent.EXTRA_TITLE, name);
            startActivityForResult(call, intent, "saveResult");
        } catch (IOException | ActivityNotFoundException | SecurityException error) {
            if (draft != null) {
                draft.delete();
            }
            call.reject("Unable to prepare the Markdown file", error);
        }
    }

    @ActivityCallback
    private void saveResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        String draftName = call.getString("draft");
        if (draftName == null) {
            call.reject("Markdown export is missing its temporary file");
            return;
        }
        File draft = new File(getContext().getCacheDir(), draftName);
        Intent data = result.getData();
        Uri destination = data == null ? null : data.getData();
        execute(() -> {
            try {
                if (result.getResultCode() == Activity.RESULT_CANCELED) {
                    call.resolve(new JSObject().put("saved", false));
                    return;
                }
                if (result.getResultCode() != Activity.RESULT_OK || destination == null) {
                    throw new IOException("No Markdown destination was selected");
                }
                try (
                    FileInputStream input = new FileInputStream(draft);
                    OutputStream output = getContext().getContentResolver().openOutputStream(destination)
                ) {
                    if (output == null) {
                        throw new IOException("Unable to open the chosen destination");
                    }
                    byte[] buffer = new byte[8192];
                    for (int count; (count = input.read(buffer)) != -1;) {
                        output.write(buffer, 0, count);
                    }
                }
                call.resolve(new JSObject().put("saved", true));
            } catch (IOException | SecurityException error) {
                call.reject("Unable to save the Markdown file", error);
            } finally {
                draft.delete();
            }
        });
    }
}
