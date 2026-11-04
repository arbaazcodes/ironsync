package com.ironsync.app;

import static org.junit.Assert.*;
import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.security.NetworkSecurityPolicy;
import android.webkit.WebSettings;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

/** Device checks run against the built binary, rather than a mock Android context. */
@RunWith(AndroidJUnit4.class)
public class AndroidReleaseTest {
    private Context context() { return InstrumentationRegistry.getInstrumentation().getTargetContext(); }
    private boolean isDebug() { return context().getPackageName().equals("com.ironsync.app.dev"); }

    @Test public void packageAndPermissionsAreCorrect() throws Exception {
        assertTrue(Arrays.asList("com.ironsync.app", "com.ironsync.app.dev").contains(context().getPackageName()));
        PackageInfo info = context().getPackageManager().getPackageInfo(context().getPackageName(), PackageManager.GET_PERMISSIONS);
        assertEquals(36, info.applicationInfo.targetSdkVersion);
        assertEquals(0, info.applicationInfo.flags & ApplicationInfo.FLAG_ALLOW_BACKUP);
        if (!isDebug()) {
            assertEquals("Release must not be debuggable", 0, info.applicationInfo.flags & ApplicationInfo.FLAG_DEBUGGABLE);
        }
        assertEquals(isDebug(), NetworkSecurityPolicy.getInstance().isCleartextTrafficPermitted());
        for (String permission : info.requestedPermissions) {
            assertTrue("Unexpected permission: " + permission, Arrays.asList(
                "android.permission.INTERNET", context().getPackageName() + ".DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION"
            ).contains(permission));
        }
    }

    @Test public void bundledRecoveryAndProductionOriginArePresent() throws Exception {
        JSONObject config = new JSONObject(new String(context().getAssets().open("capacitor.config.json").readAllBytes(), StandardCharsets.UTF_8));
        JSONObject server = config.getJSONObject("server");
        String serverUrl = server.getString("url");
        boolean localPreview = isDebug() && serverUrl.matches("http://(localhost|127\\.0\\.0\\.1):[0-9]+/?");
        if (!localPreview) assertEquals("https://www.ironsync.online/mobile", serverUrl);
        assertEquals(localPreview, server.getBoolean("cleartext"));
        assertEquals("offline.html", config.getJSONObject("server").getString("errorPath"));
        String recovery = new String(context().getAssets().open("public/offline.html").readAllBytes(), StandardCharsets.UTF_8);
        assertTrue(recovery.contains("Try again"));
        assertTrue(recovery.contains("https://www.ironsync.online/mobile"));
        assertFalse(recovery.contains("<script"));
    }

    @Test public void nativeWebViewIsHardenedAndRecreates() {
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            scenario.onActivity(activity -> {
                assertNotNull(activity.getBridge());
                WebSettings settings = activity.getBridge().getWebView().getSettings();
                assertTrue(settings.getJavaScriptEnabled());
                assertTrue(settings.getDomStorageEnabled());
                assertFalse(settings.getAllowFileAccess());
                assertFalse(settings.getAllowContentAccess());
                assertFalse(settings.getJavaScriptCanOpenWindowsAutomatically());
                assertEquals(WebSettings.MIXED_CONTENT_NEVER_ALLOW, settings.getMixedContentMode());
            });
            scenario.recreate();
            scenario.onActivity(activity -> assertNotNull(activity.getBridge().getWebView()));
        }
    }
}
