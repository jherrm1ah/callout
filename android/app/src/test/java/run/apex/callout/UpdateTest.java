package run.apex.callout;

import static org.junit.Assert.*;

import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

import java.io.BufferedReader;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

/** Fetching a newer game, and getting rid of one that does not start. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class UpdateTest {
    @Rule public final TemporaryFolder tmp = new TemporaryFolder();
    private final Map<String, String> site = new ConcurrentHashMap<>();
    private final List<String> asked = Collections.synchronizedList(new ArrayList<>());
    private final BlockingQueue<String> said = new LinkedBlockingQueue<>();
    private ServerSocket srv; private String url;

    @Before public void open() throws IOException {
        srv = new ServerSocket(0, 20, InetAddress.getLoopbackAddress()); url = "http://127.0.0.1:" + srv.getLocalPort();
        Thread t = new Thread(() -> { while (!srv.isClosed()) try (Socket s = srv.accept()) {
            BufferedReader r = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.US_ASCII)); String p = r.readLine().split(" ")[1]; while (!r.readLine().isEmpty()) { } asked.add(p);
            String b = site.get(p); byte[] d = b == null ? new byte[0] : b.getBytes(StandardCharsets.UTF_8); OutputStream o = s.getOutputStream(); o.write(("HTTP/1.1 " + (b == null ? "404 No" : "200 OK") + "\r\nContent-Length: " + d.length + "\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.US_ASCII)); o.write(d); o.flush();
        } catch (IOException e) { return; } }); t.setDaemon(true); t.start();
    }
    @After public void close() throws IOException { srv.close(); }

    private Update app(int apk) { return new Update(tmp.getRoot(), apk, n -> n.equals("a/same.1.js"), (t, id, d) -> { if (!t.equals("updating")) said.add(t + " " + id); }); }
    private String next() throws InterruptedException { return said.poll(10, TimeUnit.SECONDS); }
    private static String file(String name, String at, String body) { return "[\"" + name + "\",\"" + at + "\"," + body.length() + ",\"" + Update.sum(body.getBytes(StandardCharsets.UTF_8)) + "\"]"; }
    private void release(int n, int min, String page, String game) {
        site.put("/app/page.txt", page); site.put("/a/game." + n + ".js", game); site.put("/a/car.bin", "car"); site.put("/a/same.1.js", "same");
        site.put("/app.json", "{\"n\":" + n + ",\"name\":\"x\",\"native\":" + min + ",\"files\":[" + file("index.html", "app/page.txt", page) + "," + file("a/game." + n + ".js", "a/game." + n + ".js", game) + "," + file("a/car.bin", "a/car.bin", "car") + "," + file("a/same.1.js", "a/same.1.js", "same") + "]}");
    }
    private static String text(InputStream in) throws IOException { if (in == null) return null; try (InputStream i = in) { return new String(i.readAllBytes(), StandardCharsets.UTF_8); } }

    @Test public void bringsOnlyWhatIsNew() throws Exception {
        Update u = app(14); u.began(); assertNull(u.open("index.html"));
        release(15, 14, "page15", "game15"); u.look(url); assertEquals("update 14", next()); u.fetch(url); assertEquals("updated 15", next());
        assertFalse("the APK has that one", asked.contains("/a/same.1.js")); u.began(); u.fine();
        assertEquals("page15", text(u.open("index.html"))); assertEquals("game15", text(u.open("a/game.15.js"))); assertNull(u.open("a/same.1.js")); assertNull(u.open("../state"));
        asked.clear(); release(16, 14, "page16", "game16"); u = app(14); u.began(); assertEquals("page15", text(u.open("index.html"))); u.fetch(url); assertEquals("updated 16", next()); assertFalse("kept from 15", asked.contains("/a/car.bin")); u.began();
        assertEquals("page16", text(u.open("index.html"))); assertEquals("car", text(u.open("a/car.bin"))); assertFalse(new File(tmp.getRoot(), "15").exists());
        u = app(16); u.began(); assertNull("a newer APK wins", u.open("index.html")); assertEquals(0, tmp.getRoot().list().length);
    }
    @Test public void dropsOneThatDoesNotStart() throws Exception {
        release(15, 14, "page15", "game15"); Update u = app(14); u.fetch(url); assertEquals("updated 15", next());
        for (int i = 0; i < 3; i++) { u = app(14); u.began(); assertEquals("page15", text(u.open("index.html"))); }
        u = app(14); u.began(); assertNull(u.open("index.html")); u = app(14); assertEquals(0, u.now());
    }
    @Test public void refusesDamagedOldAndForeign() throws Exception {
        Update u = app(14); release(15, 14, "page15", "game15"); site.put("/a/game.15.js", "gameXX"); u.fetch(url); assertEquals("update-failed 0", next()); assertEquals(0, u.now()); assertNull(u.open("index.html"));
        site.put("/a/game.15.js", "game15"); asked.clear(); Thread.sleep(100); u.fetch(url); assertEquals("updated 15", next()); assertFalse("kept from the first try", asked.contains("/app/page.txt"));
        release(17, 16, "p", "g"); Thread.sleep(100); u.fetch(url); assertEquals("needs a newer app", "update-failed 0", next()); assertEquals(15, u.now());
        release(14, 14, "p", "g"); Thread.sleep(100); u.fetch(url); assertEquals("not newer", "update-failed 0", next());
        site.put("/app.json", "{\"n\":18,\"native\":14,\"files\":[" + file("a/../../x", "app/page.txt", "p") + "]}"); Thread.sleep(100); u.fetch(url); assertEquals("update-failed 0", next());
        site.clear(); u.look(url); assertEquals("update-none 0", next());
    }
}
