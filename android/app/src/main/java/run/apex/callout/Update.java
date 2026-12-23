package run.apex.callout;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Newer game files, fetched from the game's own site when the player asks for them. The APK's own copy is never touched:
 * a fetched version is used on top of it, and dropped when it does not start three times in a row or when a newer APK is installed.
 * One folder per version under root; the file "state" holds the version in use and how many starts it has not finished.
 */
final class Update {
    interface News { void tell(String type, int id, String data); }
    interface Own { boolean has(String name); }

    private static final int TRIES = 3;
    private final File root;
    private final int apk;
    private final Own own;
    private final News news;
    private final AtomicBoolean busy = new AtomicBoolean();
    private int tries;
    private volatile int now;                                  // the fetched version in use, 0: the APK's own

    Update(File root, int apk, Own own, News news) {
        this.root = root; this.apk = apk; this.own = own; this.news = news;
        try { String[] s = new String(read(new File(root, "state")), StandardCharsets.UTF_8).trim().split(" "); now = Integer.parseInt(s[0]); tries = Integer.parseInt(s[1]); } catch (IOException | RuntimeException e) { now = 0; }
        if (now <= apk || !new File(dir(now), "index.html").isFile()) now = 0;
    }
    private File dir(int n) { return new File(root, String.valueOf(n)); }
    int now() { return now; }

    /** The page is about to be opened. */
    synchronized void began() {
        if (now > 0 && ++tries > TRIES) now = 0;
        if (now > 0) keep();
        if (busy.get()) return;
        File[] l = root.listFiles(); if (l != null) for (File f : l) if (now == 0 || !(f.getName().equals("state") || f.getName().equals(String.valueOf(now)))) wipe(f);
    }
    /** The game has started: this version is good. */
    synchronized void fine() { if (now > 0 && tries > 0) { tries = 0; keep(); } }
    private void keep() {
        File t = new File(root, "state.new");
        try (FileOutputStream o = new FileOutputStream(t)) { o.write((now + " " + tries).getBytes(StandardCharsets.UTF_8)); o.getFD().sync(); } catch (IOException e) { return; }
        if (!t.renameTo(new File(root, "state"))) t.delete();
    }
    /** A file of the version in use, or null when it is one of the APK's. */
    InputStream open(String path) { if (now == 0 || path.contains("..")) return null; try { return new FileInputStream(new File(dir(now), path)); } catch (IOException e) { return null; } }

    /** Is there something newer? Answers "update" with the site's list, or "update-none" with nothing in it when it cannot be reached. */
    void look(String site) { new Thread(() -> { try { news.tell("update", apk, new String(get(site + "/app.json", 1 << 20, null), StandardCharsets.UTF_8)); } catch (IOException e) { news.tell("update-none", 0, ""); } }, "look").start(); }

    void fetch(String site) { if (busy.compareAndSet(false, true)) new Thread(() -> { try { news.tell("updated", bring(site), ""); } catch (IOException | JSONException | RuntimeException e) { news.tell("update-failed", 0, String.valueOf(e.getMessage())); } finally { busy.set(false); } }, "update").start(); }

    private int bring(String site) throws IOException, JSONException {
        JSONObject o = new JSONObject(new String(get(site + "/app.json", 1 << 20, null), StandardCharsets.UTF_8)); int n = o.getInt("n"); JSONArray l = o.getJSONArray("files");
        if (n <= Math.max(now, apk) || o.getInt("native") > apk) throw new IOException("not for this app");
        File to = dir(n); long all = 1, done = 0; boolean page = false;
        for (int i = 0; i < l.length(); i++) { JSONArray f = l.getJSONArray(i); String name = f.getString(0); if (!name.matches("[A-Za-z0-9_-][A-Za-z0-9_./-]*") || name.contains("..")) throw new IOException("odd name"); page |= name.equals("index.html"); if (!here(name, f, to)) all += f.getLong(2); }
        if (!page) throw new IOException("no page"); int said = -1;
        for (int i = 0; i < l.length(); i++) {
            JSONArray f = l.getJSONArray(i); String name = f.getString(0); if (here(name, f, to)) continue;
            File t = new File(to, name), part = new File(to, name + ".part"); File up = t.getParentFile(); if (up != null && !up.isDirectory() && !up.mkdirs()) throw new IOException("no room");
            final long base = done, whole = all; final int[] last = { said };
            byte[] b = get(site + "/" + f.getString(1), f.getInt(2), got -> { int p = (int) Math.min(99, (base + got) * 100 / whole); if (p != last[0]) { last[0] = p; news.tell("updating", p, ""); } });
            said = last[0]; if (b.length != f.getInt(2) || !sum(b).equals(f.getString(3))) throw new IOException("damaged on the way: " + name);
            try (OutputStream w = new FileOutputStream(part)) { w.write(b); } if (!part.renameTo(t)) throw new IOException("no room"); done += b.length;
        }
        synchronized (this) { now = n; tries = 0; keep(); } return n;
    }
    /** Files under a/ have their content in their name, so one that is in the APK is the same one. */
    private boolean here(String name, JSONArray f, File to) throws IOException, JSONException {
        if (name.startsWith("a/") && own.has(name)) return true;
        File t = new File(to, name); if (t.isFile() && t.length() == f.getLong(2) && sum(read(t)).equals(f.getString(3))) return true;
        File old = now > 0 ? new File(dir(now), name) : null; if (old == null || !name.startsWith("a/") || !old.isFile() || !sum(read(old)).equals(f.getString(3))) return false;
        File up = t.getParentFile(); if (up != null && !up.isDirectory() && !up.mkdirs()) return false; try (OutputStream w = new FileOutputStream(t)) { w.write(read(old)); } return true;
    }

    private interface Got { void bytes(long n); }
    private static byte[] get(String url, int most, Got got) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection(); c.setConnectTimeout(8000); c.setReadTimeout(20000); c.setUseCaches(false);
        try {
            if (c.getResponseCode() != 200) throw new IOException("answer " + c.getResponseCode());
            try (InputStream in = c.getInputStream()) { return all(in, most, got); }
        } finally { c.disconnect(); }
    }
    private static byte[] all(InputStream in, int most, Got got) throws IOException { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[32768]; for (int k; (k = in.read(b)) > 0; ) { o.write(b, 0, k); if (o.size() > most) throw new IOException("too long"); if (got != null) got.bytes(o.size()); } return o.toByteArray(); }
    private static byte[] read(File f) throws IOException { try (InputStream in = new FileInputStream(f)) { return all(in, 1 << 26, null); } }
    static String sum(byte[] b) { try { StringBuilder s = new StringBuilder(); for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) s.append(String.format("%02x", x)); return s.toString(); } catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); } }
    private static void wipe(File f) { File[] l = f.listFiles(); if (l != null) for (File x : l) wipe(x); f.delete(); }
}
