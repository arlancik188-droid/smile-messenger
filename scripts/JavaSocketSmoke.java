import io.socket.client.Ack;
import io.socket.client.IO;
import io.socket.client.Socket;
import org.json.JSONObject;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Collections;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/** JVM smoke test for the exact io.socket:socket.io-client:2.1.1 used by ChatService. */
public final class JavaSocketSmoke {
    private static final HttpClient HTTP = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).connectTimeout(Duration.ofSeconds(5)).build();
    private static String base;

    public static void main(String[] args) throws Exception {
        base = args.length > 0 ? args[0] : "http://127.0.0.1:3000";
        checkUnauthorizedError();
        String suffix = String.valueOf(System.currentTimeMillis()).substring(7);
        String nickA = "JavaA_" + suffix;
        String nickB = "JavaB_" + suffix;
        String tokenA = register(nickA);
        String tokenB = register(nickB);

        CountDownLatch connectedA = new CountDownLatch(1);
        CountDownLatch connectedB = new CountDownLatch(1);
        CountDownLatch chatAtB = new CountDownLatch(1);
        CountDownLatch messageAtB = new CountDownLatch(1);
        CountDownLatch callAtB = new CountDownLatch(1);
        CountDownLatch mediaAtB = new CountDownLatch(1);
        AtomicReference<Throwable> failure = new AtomicReference<>();

        Socket a = connect(tokenA, connectedA, failure);
        Socket b = connect(tokenB, connectedB, failure);
        try {
            b.on("chat:new", event -> chatAtB.countDown());
            b.on("msg:new", event -> {
                JSONObject data = (JSONObject) event[0];
                if ("Java native delivery".equals(data.getJSONObject("message").optString("text"))) messageAtB.countDown();
            });
            b.on("call:invite", event -> {
                JSONObject data = (JSONObject) event[0];
                if (nickA.equals(data.optString("from"))) callAtB.countDown();
            });
            b.on("call:media", event -> {
                JSONObject data = (JSONObject) event[0];
                if (nickA.equals(data.optString("from")) && !data.optBoolean("videoEnabled", true)) mediaAtB.countDown();
            });
            a.connect();
            b.connect();
            require(connectedA.await(5, TimeUnit.SECONDS) && connectedB.await(5, TimeUnit.SECONDS), "Java sockets did not authenticate");

            JSONObject add = post("/api/add-friend", tokenA, new JSONObject().put("nick", nickB));
            String chatId = add.getJSONObject("chat").getString("id");
            require(chatAtB.await(1, TimeUnit.SECONDS), "chat:new did not reach Java client B");

            JSONObject message = new JSONObject().put("chatId", chatId).put("type", "text").put("text", "Java native delivery");
            CountDownLatch ack = new CountDownLatch(1);
            long started = System.nanoTime();
            a.emit("msg:send", new Object[]{message}, new Ack() {
                @Override public void call(Object... values) {
                    JSONObject response = (JSONObject) values[0];
                    if (!response.optBoolean("ok")) failure.set(new AssertionError("msg:send rejected"));
                    ack.countDown();
                }
            });
            require(ack.await(2, TimeUnit.SECONDS) && messageAtB.await(1, TimeUnit.SECONDS), "message was not delivered");
            long millis = (System.nanoTime() - started) / 1_000_000;
            require(millis < 1000, "delivery exceeded 1 second: " + millis);

            a.emit("call:invite", new JSONObject().put("to", nickB).put("video", false).put("callId", "12345678-java-4444-aaaa-1234567890ab"));
            require(callAtB.await(1, TimeUnit.SECONDS), "call:invite did not reach Java client");
            a.emit("call:media", new JSONObject().put("callId", "12345678-java-4444-aaaa-1234567890ab").put("videoEnabled", false));
            require(mediaAtB.await(1, TimeUnit.SECONDS), "call:media did not reach Java client");
            if (failure.get() != null) throw new AssertionError(failure.get());
            System.out.println("JAVA SOCKET.IO 2.1.1 OK — auth, unauthorized error, chat:new, msg:new, call:invite, call:media; " + millis + " ms");
            System.out.flush();
        } finally {
            a.off(); a.disconnect();
            b.off(); b.disconnect();
        }
        System.exit(0); // stop OkHttp's idle JVM threads in this standalone smoke test
    }

    private static void checkUnauthorizedError() throws Exception {
        CountDownLatch rejected = new CountDownLatch(1);
        AtomicReference<String> detail = new AtomicReference<>("");
        IO.Options options = new IO.Options();
        options.forceNew = true;
        options.multiplex = false;
        options.reconnection = false;
        options.timeout = 4000;
        options.auth = Collections.singletonMap("token", "definitely-invalid-token");
        Socket socket = IO.socket(base, options);
        socket.on(Socket.EVENT_CONNECT_ERROR, event -> {
            detail.set(event.length > 0 ? String.valueOf(event[0]) : "empty");
            rejected.countDown();
        });
        socket.connect();
        require(rejected.await(5, TimeUnit.SECONDS), "invalid Java token was not rejected");
        socket.off(); socket.disconnect();
        require(detail.get().toLowerCase().contains("unauthorized"), "ChatService cannot recognize auth error: " + detail.get());
    }

    private static Socket connect(String token, CountDownLatch connected, AtomicReference<Throwable> failure) throws Exception {
        IO.Options options = new IO.Options();
        options.forceNew = true;
        options.multiplex = false;
        options.reconnection = false;
        options.timeout = 5000;
        options.auth = Collections.singletonMap("token", token);
        options.query = "token=" + URLEncoder.encode(token, StandardCharsets.UTF_8.name());
        Socket socket = IO.socket(base, options);
        socket.on(Socket.EVENT_CONNECT, event -> connected.countDown());
        socket.on(Socket.EVENT_CONNECT_ERROR, event -> { failure.set(new RuntimeException(String.valueOf(event[0]))); connected.countDown(); });
        return socket;
    }

    private static String register(String nick) throws Exception {
        return post("/api/register", null, new JSONObject().put("nick", nick).put("pass", "1234")).getString("token");
    }

    private static JSONObject post(String path, String token, JSONObject body) throws Exception {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create(base + path))
                .timeout(Duration.ofSeconds(8))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body.toString()));
        if (token != null) builder.header("Authorization", "Bearer " + token);
        HttpResponse<String> response = HTTP.send(builder.build(), HttpResponse.BodyHandlers.ofString());
        JSONObject json = new JSONObject(response.body());
        if (response.statusCode() >= 300) throw new IllegalStateException(path + " -> " + response.statusCode() + " " + json);
        return json;
    }

    private static void require(boolean value, String message) {
        if (!value) throw new AssertionError(message);
    }
}
