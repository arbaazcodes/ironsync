package com.ironsync.app;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.security.NetworkSecurityPolicy;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebSettings;
import android.webkit.WebView;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.concurrent.atomic.AtomicReference;
import org.json.JSONObject;

/** Platform-only runner: verifies the real minified APK without AndroidX Test
 * depending on classes intentionally removed from the production APK by R8. */
public class ReleaseSmokeRunner extends Instrumentation {
    private int current;
    private int failures;
    @Override public void onCreate(Bundle arguments) { super.onCreate(arguments); start(); }
    @Override public void onStart() {
        check("releaseManifest", () -> {
            PackageInfo info = getTargetContext().getPackageManager().getPackageInfo("com.ironsync.app", PackageManager.GET_PERMISSIONS);
            require(info.applicationInfo.targetSdkVersion == 36, "Expected target API 36");
            require((info.applicationInfo.flags & ApplicationInfo.FLAG_DEBUGGABLE) == 0, "Release is debuggable");
            require((info.applicationInfo.flags & ApplicationInfo.FLAG_ALLOW_BACKUP) == 0, "Backup enabled");
            require(!NetworkSecurityPolicy.getInstance().isCleartextTrafficPermitted(), "Cleartext allowed");
            for (String permission : info.requestedPermissions) require(Arrays.asList(
                "android.permission.INTERNET", "com.ironsync.app.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION"
            ).contains(permission), "Unexpected permission: " + permission);
        });
        check("bundledRecovery", () -> {
            JSONObject config = new JSONObject(asset("capacitor.config.json"));
            require("https://www.ironsync.online/mobile".equals(config.getJSONObject("server").getString("url")), "Wrong production origin");
            require(!config.getJSONObject("server").getBoolean("cleartext"), "Cleartext server");
            require("offline.html".equals(config.getJSONObject("server").getString("errorPath")), "Missing fallback");
            String page = asset("public/offline.html");
            require(page.contains("Try again") && page.contains("https://www.ironsync.online/mobile"), "Recovery link missing");
        });
        check("webViewAndActivityRecreation", () -> {
            Activity activity = startActivitySync(new Intent().setClassName("com.ironsync.app", "com.ironsync.app.MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            verifyWebView(activity);
            ActivityMonitor monitor = addMonitor("com.ironsync.app.MainActivity", null, false);
            try {
                runOnMainSync(activity::recreate);
                Activity recreated = monitor.waitForActivityWithTimeout(10000);
                require(recreated != null && recreated != activity, "Activity did not recreate");
                waitForIdleSync();
                verifyWebView(recreated);
            } finally { removeMonitor(monitor); }
        });
        Bundle result = new Bundle();
        result.putString("stream", failures == 0 ? "\nOK (3 tests)\n" : "\nFAILURES!!! Tests run: 3, Failures: " + failures + "\n");
        finish(failures == 0 ? Activity.RESULT_OK : Activity.RESULT_CANCELED, result);
    }
    private String asset(String path) throws Exception {
        try (java.io.InputStream input = getTargetContext().getAssets().open(path)) {
            return new String(input.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
    private void verifyWebView(Activity activity) {
        AtomicReference<Throwable> error = new AtomicReference<>();
        runOnMainSync(() -> {
            try {
                WebView web = findWebView(activity.getWindow().getDecorView());
                require(web != null, "WebView missing");
                WebSettings settings = web.getSettings();
                require(settings.getJavaScriptEnabled() && settings.getDomStorageEnabled(), "App storage or JS disabled");
                require(!settings.getAllowFileAccess() && !settings.getAllowContentAccess(), "File access enabled");
                require(!settings.getJavaScriptCanOpenWindowsAutomatically(), "Automatic windows enabled");
                require(settings.getMixedContentMode() == WebSettings.MIXED_CONTENT_NEVER_ALLOW, "Mixed content allowed");
            } catch (Throwable failure) { error.set(failure); }
        });
        if (error.get() != null) throw new AssertionError(error.get());
    }
    private WebView findWebView(View view) {
        if (view instanceof WebView) return (WebView) view;
        if (view instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) view;
            for (int index = 0; index < group.getChildCount(); index++) {
                WebView found = findWebView(group.getChildAt(index));
                if (found != null) return found;
            }
        }
        return null;
    }
    private void check(String name, Check body) {
        Bundle status = new Bundle();
        status.putString("class", getClass().getName());
        status.putString("test", name);
        status.putInt("numtests", 3);
        status.putInt("current", ++current);
        status.putString("id", "InstrumentationTestRunner");
        sendStatus(1, status);
        try { body.run(); status.putString("stream", "."); sendStatus(0, status); }
        catch (Throwable failure) {
            failures++;
            status.putString("stack", android.util.Log.getStackTraceString(failure));
            status.putString("stream", "\n" + name + ": " + failure + "\n");
            sendStatus(-2, status);
        }
    }
    private static void require(boolean condition, String message) { if (!condition) throw new AssertionError(message); }
    private interface Check { void run() throws Exception; }
}
