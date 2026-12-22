package run.apex.callout;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.DatagramSocket;
import java.net.Socket;

/** Runs Lan on a computer for tests. In: tab-separated calls, one a line. Out: type, id and data, tab-separated. */
public final class Bridge {
    public static void main(String[] a) throws Exception {
        Lan l = new Lan((t, id, d) -> { synchronized (System.out) { System.out.println(t + "\t" + id + "\t" + d); System.out.flush(); } }, new Lan.Wifi() { public boolean tie(Socket s) { return false; } public boolean tie(DatagramSocket s) { return false; } });
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in, "UTF-8")); String s;
        while ((s = in.readLine()) != null) {
            String[] p = s.split("\t", 4);
            switch (p[0]) {
                case "connect": l.connect(Integer.parseInt(p[1]), p[2], Integer.parseInt(p[3])); break;
                case "send": l.send(Integer.parseInt(p[1]), p[2]); break;
                case "close": l.close(Integer.parseInt(p[1])); break;
                case "host": l.host(p[1]); break;
                case "unhost": l.unhost(); break;
                case "sendTo": l.sendTo(Integer.parseInt(p[1]), p[2]); break;
                case "drop": l.drop(Integer.parseInt(p[1])); break;
                case "scan": l.scan(); break;
                default: break;
            }
        }
        l.stop();
    }
}
