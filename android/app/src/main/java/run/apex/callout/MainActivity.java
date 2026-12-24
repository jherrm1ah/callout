package run.apex.callout;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.AudioManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.DatagramSocket;
import java.net.Socket;
import java.util.Collections;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** The game page in a full-screen web view, plus what a web page cannot do by itself: LAN matches, a voice, sharing. */
public final class MainActivity extends Activity {
    private static final String HOME = "http://localhost/index.html";
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final StringBuilder news = new StringBuilder();
    private WebView web;
    private Lan lan;
    private Update update;
    private TextToSpeech tts;
    private volatile boolean canTalk;
    private WifiManager.WifiLock fast;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        lan = new Lan(this::tell, new ByWifi());
        WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        if (wm != null) { fast = wm.createWifiLock(Build.VERSION.SDK_INT >= 29 ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY : WifiManager.WIFI_MODE_FULL_HIGH_PERF, "apex:race"); fast.setReferenceCounted(false); }
        tts = new TextToSpeech(getApplicationContext(), ok -> { if (ok == TextToSpeech.SUCCESS) ui.post(this::voices); });
        File root = new File(getFilesDir(), "game"); if (!root.isDirectory()) root.mkdirs();
        update = new Update(root, build(), this::own, this::tell);
        open();
    }
    @SuppressWarnings("deprecation") private int build() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (PackageManager.NameNotFoundException e) { return 0; } }
    private boolean own(String name) { try (InputStream in = getAssets().open("www/" + name)) { return in != null; } catch (IOException e) { return false; } }

    private void open() {
        web = new WebView(this); web.setBackgroundColor(0xff05080f); web.setOverScrollMode(View.OVER_SCROLL_NEVER); web.setHapticFeedbackEnabled(false); web.setOnLongClickListener(v -> true); web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setTextZoom(100); s.setSupportZoom(false);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setWebChromeClient(new Mic()); web.setWebViewClient(new Files()); web.addJavascriptInterface(new Api(), "ApexNative");
        setContentView(web); update.began(); web.loadUrl(HOME); immersive();
    }

    /** The page may use the microphone, and nothing else, once the player has said yes to Android's own question. */
    private PermissionRequest asked;
    private final class Mic extends WebChromeClient {
        @Override public void onPermissionRequest(PermissionRequest r) {
            ui.post(() -> {
                boolean mic = java.util.Arrays.equals(r.getResources(), new String[] { PermissionRequest.RESOURCE_AUDIO_CAPTURE });
                if (!mic || !"localhost".equals(r.getOrigin().getHost())) { r.deny(); return; }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { r.grant(r.getResources()); return; }
                if (asked != null) asked.deny(); asked = r; requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, 7);
            });
        }
        @Override public void onPermissionRequestCanceled(PermissionRequest r) { ui.post(() -> { if (asked == r) asked = null; }); }
    }
    @Override public void onRequestPermissionsResult(int code, String[] names, int[] said) {
        super.onRequestPermissionsResult(code, names, said); PermissionRequest r = asked; if (code != 7 || r == null) return; asked = null;
        if (said.length > 0 && said[0] == PackageManager.PERMISSION_GRANTED) r.grant(r.getResources()); else r.deny();
    }

    /** Everything under http://localhost comes from the app's own files, or from a newer version that the player fetched. */
    private final class Files extends WebViewClient {
        private final Map<String, String> types = new HashMap<>();
        Files() { types.put("html", "text/html"); types.put("js", "text/javascript"); types.put("jpg", "image/jpeg"); types.put("png", "image/png"); types.put("webp", "image/webp"); types.put("css", "text/css"); types.put("json", "application/json"); }
        private WebResourceResponse none() { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0])); }

        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl(); if (!"localhost".equals(u.getHost())) return null;
            String p = u.getPath(); if (p == null || p.contains("..")) return none(); if (p.equals("/")) p = "/index.html";
            try {
                InputStream in = update.open(p.substring(1)); if (in == null) in = getAssets().open("www" + p, android.content.res.AssetManager.ACCESS_STREAMING); String type = types.get(p.substring(p.lastIndexOf('.') + 1));
                return new WebResourceResponse(type == null ? "application/octet-stream" : type, type != null && !type.startsWith("image") ? "utf-8" : null, 200, "OK", Collections.singletonMap("Cache-Control", "no-store"), in);
            } catch (IOException e) { return none(); }                                       // the server's own addresses (/api) end here: the game plays on without them
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if ("localhost".equals(r.getUrl().getHost())) return false;
            try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (RuntimeException e) { toast("No app can open this link."); }
            return true;
        }
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {    // out of memory: start the page again instead of closing
            lan.stop(); lan = new Lan(MainActivity.this::tell, new ByWifi()); v.destroy(); open(); voices(); return true;
        }
    }

    /** News for the page, several at a time so a busy race costs few calls. Safe from any thread. */
    private void tell(String type, int id, String data) {
        synchronized (news) {
            boolean first = news.length() == 0;
            news.append("APEXAPP.on(").append(JSONObject.quote(type)).append(',').append(id).append(',').append(JSONObject.quote(data)).append(");");
            if (!first) return;
        }
        ui.post(() -> { String js; synchronized (news) { js = news.toString(); news.setLength(0); } if (web != null) web.evaluateJavascript("if(window.APEXAPP){" + js + "}", null); });
    }

    /** What the page may call. These run on a web view thread and must return at once. */
    private final class Api {
        @JavascriptInterface public void connect(int id, String ip, int port) { hold(true); lan.connect(id, ip, port); }
        @JavascriptInterface public void send(int id, String m) { lan.send(id, m); }
        @JavascriptInterface public void close(int id) { lan.close(id); }
        @JavascriptInterface public void host(String about) { hold(true); lan.host(about); }
        @JavascriptInterface public void unhost() { lan.unhost(); }
        @JavascriptInterface public void sendTo(int id, String m) { lan.sendTo(id, m); }
        @JavascriptInterface public void drop(int id) { lan.drop(id); }
        @JavascriptInterface public void scan() { lan.scan(); }
        @JavascriptInterface public void speak(int id, String text, String voice, float rate, float pitch, float volume) {
            if (!canTalk) { ui.postDelayed(() -> tell("said-it", id, ""), 300); return; }
            try { if (!voice.isEmpty()) for (Voice v : tts.getVoices()) if (v.getName().equals(voice)) { tts.setVoice(v); break; } } catch (RuntimeException e) { /* the usual voice then */ }
            tts.setSpeechRate(rate); tts.setPitch(pitch); Bundle o = new Bundle(); o.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, volume);
            if (tts.speak(text, TextToSpeech.QUEUE_ADD, o, String.valueOf(id)) != TextToSpeech.SUCCESS) tell("said-it", id, "");
        }
        @JavascriptInterface public void look(String site) { update.look(site); }
        @JavascriptInterface public void update(String site) { update.fetch(site); }
        @JavascriptInterface public void fine() { update.fine(); }
        @JavascriptInterface public void restart() { ui.post(() -> { if (web == null) return; lan.stop(); lan = new Lan(MainActivity.this::tell, new ByWifi()); if (canTalk) tts.stop(); update.began(); web.loadUrl(HOME); voices(); }); }
        @JavascriptInterface public void hush() { if (canTalk) tts.stop(); }
        @JavascriptInterface public void copy(String t) { ui.post(() -> { ClipboardManager c = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE); if (c != null) c.setPrimaryClip(ClipData.newPlainText("RIFT3", t)); }); }
        @JavascriptInterface public void share(String t) { send(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t)); }
        @JavascriptInterface public void picture(String data, String text, boolean share) {
            if (Build.VERSION.SDK_INT < 29) { toast("Pictures need Android 10 or newer."); return; }
            ContentValues v = new ContentValues(); v.put(MediaStore.Images.Media.DISPLAY_NAME, "rift3-" + System.currentTimeMillis() + ".jpg"); v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg"); v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/RIFT3");
            try {
                Uri u = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v); if (u == null) throw new IOException("no place");
                try (OutputStream o = getContentResolver().openOutputStream(u)) { if (o == null) throw new IOException("no place"); o.write(Base64.decode(data, Base64.DEFAULT)); }
                if (share) { Intent i = new Intent(Intent.ACTION_SEND).setType("image/jpeg").putExtra(Intent.EXTRA_STREAM, u).putExtra(Intent.EXTRA_TEXT, text).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(ClipData.newRawUri("", u)); send(i); } else toast("Saved in Pictures, RIFT3.");
            } catch (IOException | RuntimeException e) { toast("The picture could not be saved."); }
        }
        private void send(Intent i) { ui.post(() -> startActivity(Intent.createChooser(i, null))); }
    }
    private void toast(String t) { ui.post(() -> Toast.makeText(this, t, Toast.LENGTH_SHORT).show()); }
    /** Keeps the WiFi quick while phones are connected. */
    private void hold(boolean on) { ui.post(() -> { if (fast == null) return; try { if (on && !fast.isHeld()) fast.acquire(); else if (!on && fast.isHeld()) fast.release(); } catch (RuntimeException e) { /* only a help */ } }); }

    private void voices() {
        JSONArray l = new JSONArray();
        try {
            tts.setLanguage(Locale.UK);
            for (Voice v : tts.getVoices()) if ("en".equals(v.getLocale().getLanguage()) && !v.isNetworkConnectionRequired()) l.put(new JSONObject().put("name", v.getName()).put("lang", v.getLocale().toLanguageTag()).put("localService", true));
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                private void end(String id) { tell("said-it", Integer.parseInt(id), ""); }
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { end(id); }
                @Override public void onError(String id) { end(id); }
                @Override public void onStop(String id, boolean cut) { end(id); }
            });
            canTalk = true;
        } catch (RuntimeException | JSONException e) { return; }                             // no speech on this phone: subtitles remain
        final String all = l.toString();
        ui.post(new Runnable() { int tries = 0; public void run() { if (web == null) return; web.evaluateJavascript("!!window.APEXAPP", r -> { if ("true".equals(r)) tell("voices", 0, all); else if (tries++ < 60) ui.postDelayed(this, 500); }); } });
    }

    /** The WiFi as a road of its own: a hotspot without internet is not what the phone would pick by itself. */
    private final class ByWifi implements Lan.Wifi {
        @SuppressWarnings("deprecation") private Network net() {
            ConnectivityManager c = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE); if (c == null) return null;
            for (Network n : c.getAllNetworks()) { NetworkCapabilities k = c.getNetworkCapabilities(n); if (k != null && k.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) && !k.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) return n; }
            return null;
        }
        @Override public boolean tie(Socket s) { Network n = net(); if (n == null) return false; try { n.bindSocket(s); return true; } catch (IOException e) { return false; } }
        @Override public boolean tie(DatagramSocket s) { Network n = net(); if (n == null) return false; try { n.bindSocket(s); return true; } catch (IOException e) { return false; } }
    }

    @SuppressWarnings("deprecation") private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false); WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) immersive(); }
    @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); if (canTalk) tts.stop(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); immersive(); }
    @SuppressWarnings("deprecation") @Override public void onBackPressed() {
        web.evaluateJavascript("!!(window.APEXAPP&&APEXAPP.back())", r -> { if ("true".equals(r) || isFinishing()) return; new AlertDialog.Builder(this).setTitle("Leave RIFT3?").setPositiveButton("Leave", (d, w) -> finish()).setNegativeButton("Stay", null).show(); });
    }
    @Override protected void onDestroy() { hold(false); lan.stop(); if (tts != null) tts.shutdown(); if (web != null) { WebView w = web; web = null; w.destroy(); } super.onDestroy(); }
}
