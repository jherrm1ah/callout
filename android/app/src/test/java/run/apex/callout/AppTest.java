package run.apex.callout;

import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

import android.app.AlertDialog;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowLooper;

import java.nio.charset.StandardCharsets;
import java.util.Map;

/** The app opens, serves the game from its own files, survives being left and reopened, and closes. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = {26, 29, 30, 34, 35})
public class AppTest {
    private static WebResourceRequest ask(String url) {
        return new WebResourceRequest() {
            public Uri getUrl() { return Uri.parse(url); } public boolean isForMainFrame() { return false; } public boolean isRedirect() { return false; }
            public boolean hasGesture() { return false; } public String getMethod() { return "GET"; } public Map<String, String> getRequestHeaders() { return null; }
        };
    }
    @Test public void opensAndServesTheGame() throws Exception {
        ActivityController<MainActivity> c = Robolectric.buildActivity(MainActivity.class).setup(); ShadowLooper.idleMainLooper();
        WebView w = (WebView) ((android.view.ViewGroup) c.get().findViewById(android.R.id.content)).getChildAt(0);
        assertEquals("http://localhost/index.html", shadowOf(w).getLastLoadedUrl());
        assertNotNull(shadowOf(w).getJavascriptInterface("ApexNative"));
        WebViewClient f = shadowOf(w).getWebViewClient();
        WebResourceResponse r = f.shouldInterceptRequest(w, ask("http://localhost/index.html?x=1")); assertEquals(200, r.getStatusCode()); assertEquals("text/html", r.getMimeType());
        String page = new String(r.getData().readAllBytes(), StandardCharsets.UTF_8); assertTrue(page.contains("<script src=\"app.js\">"));
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("src=\"(a/[^\"]+|app\\.js)\"").matcher(page); int n = 0;
        while (m.find()) { WebResourceResponse q = f.shouldInterceptRequest(w, ask("http://localhost/" + m.group(1))); assertEquals(m.group(1), 200, q.getStatusCode()); assertEquals("text/javascript", q.getMimeType()); n++; }
        assertEquals(4, n);
        assertEquals(404, f.shouldInterceptRequest(w, ask("http://localhost/api/config")).getStatusCode());
        assertNull("other sites are not ours to answer", f.shouldInterceptRequest(w, ask("https://example.com/")));
        c.pause().stop().restart().start().resume(); c.windowFocusChanged(true); ShadowLooper.idleMainLooper();
        c.pause().stop().destroy(); ShadowLooper.idleMainLooper();
    }
}
