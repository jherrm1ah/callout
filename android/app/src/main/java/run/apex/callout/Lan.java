package run.apex.callout;

import java.io.BufferedInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Phones talking to each other on one WiFi network or hotspot. It carries lines of text and knows nothing about the
 * game: who plays and what they say is decided in the page (android/web/app.js). Plain Java, so it can be tested
 * without a phone (android/test).
 *
 * Finding a match: the looking phone asks every address of the network in small UDP packets, and the host answers with
 * a line about its match. Some hotspots drop broadcasts, which is why each address is asked by itself too.
 */
final class Lan {
    interface Events { void on(String type, int id, String data); }
    /** Ties a socket to the WiFi, for phones that would rather send everything over mobile data. */
    interface Wifi { boolean tie(Socket s); boolean tie(DatagramSocket s); }

    static final int PORT = 47777, MAX_LINE = 65536, MAX_GUESTS = 6, QUIET_MS = 10000, BEAT_MS = 3000;
    private static final String ASK = "APEXRUN1?", TELL = "APEXRUN1!";

    private final Events ev;
    private final Wifi wifi;
    private final Map<Integer, Line> lines = new ConcurrentHashMap<>(), guests = new ConcurrentHashMap<>();
    private final AtomicInteger guestIds = new AtomicInteger(1000000);
    private ServerSocket door;
    private DatagramSocket ear, look, lookWifi;
    private volatile String info;
    private long sweptAt;

    Lan(Events ev, Wifi wifi) { this.ev = ev; this.wifi = wifi; }

    private static void go(String name, Runnable r) { Thread t = new Thread(r, "lan-" + name); t.setDaemon(true); t.start(); }
    private static void shut(java.io.Closeable c) { if (c != null) try { c.close(); } catch (IOException e) { /* closed is closed */ } }

    /** One connection to another phone. Writing happens on its own thread, so the game never waits for the network. */
    private final class Line {
        final int id; final boolean guest; final LinkedBlockingQueue<String> out = new LinkedBlockingQueue<>(600);
        volatile Socket s; volatile boolean over;
        Line(int id, boolean guest) { this.id = id; this.guest = guest; }

        void run(Socket sock) {
            s = sock; if (over) { shut(sock); return; }
            try { sock.setTcpNoDelay(true); sock.setSoTimeout(QUIET_MS); } catch (IOException e) { end(); return; }
            go("write", () -> {
                try {
                    OutputStream o = sock.getOutputStream();
                    while (true) {
                        String m = out.poll(BEAT_MS, TimeUnit.MILLISECONDS);
                        if (m == null) { if (over) break; m = ""; }                              // an empty line: still here
                        StringBuilder b = new StringBuilder(m).append('\n');
                        while ((m = out.poll()) != null) b.append(m).append('\n');
                        o.write(b.toString().getBytes(StandardCharsets.UTF_8)); o.flush();
                        if (over && out.isEmpty()) break;
                    }
                } catch (IOException | InterruptedException e) { /* the reader reports it */ }
                shut(sock);
            });
            try {
                InputStream in = new BufferedInputStream(sock.getInputStream(), 16384);
                byte[] buf = new byte[MAX_LINE]; int n = 0, c;
                while ((c = in.read()) >= 0) {
                    if (c != '\n') { if (n == MAX_LINE) break; buf[n++] = (byte) c; continue; }
                    if (n > 0 && !over) ev.on(guest ? "said" : "msg", id, new String(buf, 0, n, StandardCharsets.UTF_8));
                    n = 0;
                }
            } catch (IOException e) { /* lost: silence for QUIET_MS counts too */ }
            end();
        }
        void send(String m) { if (!over && !out.offer(m)) end(); }
        /** Closed from this side: what is waiting still goes out, and nobody needs to be told. */
        void close() { over = true; (guest ? guests : lines).remove(id); if (s != null) out.offer(""); }
        void end() { boolean told = over; over = true; shut(s); if ((guest ? guests : lines).remove(id) != null && !told) ev.on(guest ? "left" : "close", id, ""); }
    }

    // ---- the phone that joins --------------------------------------------------------------------------
    void connect(int id, String ip, int port) {
        Line l = new Line(id, false); lines.put(id, l);
        go("join", () -> {
            for (int pass = 0; pass < 2; pass++) {
                Socket s = new Socket();
                if (pass == 0 && !wifi.tie(s)) { shut(s); continue; }                       // over the WiFi first, then however the phone likes
                try { s.connect(new InetSocketAddress(ip, port), 2500); } catch (IOException | IllegalArgumentException e) { shut(s); continue; }
                ev.on("open", id, ""); l.run(s); return;
            }
            l.end();
        });
    }
    void send(int id, String m) { Line l = lines.get(id); if (l != null) l.send(m); }
    void close(int id) { Line l = lines.get(id); if (l != null) l.close(); }

    // ---- the phone that hosts --------------------------------------------------------------------------
    synchronized void host(String about) {
        info = about.replace('\n', ' '); if (door != null) return;
        try {
            ServerSocket d = new ServerSocket(); d.setReuseAddress(true);
            try { d.bind(new InetSocketAddress(PORT)); } catch (IOException e) { shut(d); d = new ServerSocket(0); }
            door = d; final ServerSocket dd = d;
            go("door", () -> {
                while (!dd.isClosed()) try {
                    Socket s = dd.accept(); if (guests.size() >= MAX_GUESTS) { shut(s); continue; }
                    int id = guestIds.incrementAndGet(); Line l = new Line(id, true); guests.put(id, l);
                    go("guest", () -> { ev.on("join", id, ""); l.run(s); });
                } catch (IOException e) { if (dd.isClosed()) return; }
            });
            DatagramSocket e = new DatagramSocket(null); e.setReuseAddress(true); e.bind(new InetSocketAddress(PORT)); ear = e;
            DatagramSocket mouth = new DatagramSocket(); boolean tied = wifi.tie(mouth); final int port = d.getLocalPort();
            go("ear", () -> {
                byte[] b = new byte[256];
                while (!e.isClosed()) try {
                    DatagramPacket p = new DatagramPacket(b, b.length); e.receive(p);
                    if (!ASK.equals(new String(b, 0, p.getLength(), StandardCharsets.UTF_8))) continue;
                    String now = info; if (now == null) continue;
                    byte[] a = (TELL + port + "\n" + now).getBytes(StandardCharsets.UTF_8);
                    DatagramPacket r = new DatagramPacket(a, a.length, p.getSocketAddress());
                    try { e.send(r); } catch (IOException x) { /* the other way may work */ }
                    if (tied) try { mouth.send(r); } catch (IOException x) { /* same */ }
                } catch (IOException x) { if (e.isClosed()) break; }
                mouth.close();
            });
        } catch (IOException e) { ev.on("nohost", 0, String.valueOf(e.getMessage())); unhost(); }
    }
    /** Stop answering phones that look. Friends already here stay. */
    synchronized void unhost() { info = null; if (!guests.isEmpty()) return; shut(door); door = null; if (ear != null) ear.close(); ear = null; }
    void sendTo(int id, String m) { Line l = guests.get(id); if (l != null) l.send(m); }
    void drop(int id) { Line l = guests.get(id); if (l != null) l.close(); }

    // ---- looking for a match ---------------------------------------------------------------------------
    synchronized void scan() {
        long now = System.nanoTime() / 1000000; if (sweptAt != 0 && now - sweptAt < 1500) return; sweptAt = now;
        try { if (look == null || look.isClosed()) look = listen(new DatagramSocket()); } catch (IOException e) { return; }
        if (lookWifi != null) lookWifi.close(); lookWifi = null;                            // the WiFi may be another one by now
        try { DatagramSocket w = new DatagramSocket(); if (wifi.tie(w)) lookWifi = listen(w); else w.close(); } catch (IOException e) { /* one socket is enough */ }
        final DatagramSocket a = look, b = lookWifi;
        go("sweep", () -> {
            byte[] q = ASK.getBytes(StandardCharsets.UTF_8); int n = 0;
            for (InetAddress to : around()) {
                DatagramPacket p = new DatagramPacket(q, q.length, to, PORT);
                try { a.send(p); } catch (IOException e) { /* not reachable this way */ }
                if (b != null) try { b.send(p); } catch (IOException e) { /* same */ }
                if (++n % 32 == 0) try { Thread.sleep(8); } catch (InterruptedException e) { return; }
            }
        });
    }
    private DatagramSocket listen(DatagramSocket s) throws IOException {
        s.setBroadcast(true);
        go("answers", () -> {
            byte[] b = new byte[2048];
            while (!s.isClosed()) try {
                DatagramPacket p = new DatagramPacket(b, b.length); s.receive(p);
                String t = new String(b, 0, p.getLength(), StandardCharsets.UTF_8); int nl = t.indexOf('\n');
                if (!t.startsWith(TELL) || nl < 0) continue;
                String about = t.substring(nl + 1).trim(); int port = Integer.parseInt(t.substring(TELL.length(), nl));
                if (about.startsWith("{") && about.length() > 2) ev.on("found", 0, "{\"ip\":\"" + p.getAddress().getHostAddress() + "\",\"port\":" + port + "," + about.substring(1));
            } catch (IOException | NumberFormatException e) { if (s.isClosed()) return; }
        });
        return s;
    }
    /** Broadcast addresses first, then every neighbour (the 254 around us on a larger network). */
    static List<InetAddress> around() {
        List<InetAddress> cast = new ArrayList<>(), each = new ArrayList<>();
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback() || ni.isPointToPoint()) continue;
                for (InterfaceAddress ia : ni.getInterfaceAddresses()) {
                    if (!(ia.getAddress() instanceof Inet4Address) || !ia.getAddress().isSiteLocalAddress()) continue;
                    if (ia.getBroadcast() != null) cast.add(ia.getBroadcast());
                    byte[] me = ia.getAddress().getAddress(); int own = me[3] & 255;
                    for (int k = 1; k < 255; k++) if (k != own) each.add(InetAddress.getByAddress(new byte[] { me[0], me[1], me[2], (byte) k }));
                }
            }
        } catch (IOException e) { /* no network: nobody to ask */ }
        cast.addAll(each); return cast;
    }
    synchronized void stop() { info = null; for (Line l : lines.values()) l.close(); for (Line l : guests.values()) l.close(); shut(door); door = null; if (ear != null) ear.close(); if (look != null) look.close(); if (lookWifi != null) lookWifi.close(); }
}
