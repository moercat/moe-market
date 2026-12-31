package cat.moercat.market;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.Settings;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.URI;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.RejectedExecutionException;

/** A local-origin UI with native, persistent Android downloads and installation. */
public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String SELF_APP_ID = "moe-market";
    private static final String GITHUB_SOURCE = "https://moercat.github.io/moe-market";
    private static final String TENCENT_SOURCE = "https://124.220.71.133/moe-market";
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final ExecutorService sourceWorker = Executors.newFixedThreadPool(2);
    private final ExecutorService verificationWorker = Executors.newSingleThreadExecutor();
    private final Set<Long> verifying = new HashSet<>();
    private WebView web;
    private SharedPreferences preferences;
    private DownloadManager manager;
    private JSONObject catalog;
    private JSONObject bundledCatalog;
    private JSONObject market;
    private String source;
    private JSONArray downloads;
    private JSONArray miniGames;
    private boolean pageLoaded;
    private boolean receiverRegistered;
    private long sourceGeneration;

    private final BroadcastReceiver completion = new BroadcastReceiver() {
        @Override public void onReceive(Context context, Intent intent) {
            worker.execute(() -> {
                try { updateDownloads(); event(); } catch (Exception ignored) { }
            });
        }
    };

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        preferences = getSharedPreferences("moe-market", MODE_PRIVATE);
        try { miniGames = MiniGames.list(this); } catch (Exception error) { miniGames = new JSONArray(); }
        manager = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
        String savedSource = preferences.getString("source", "");
        String previousDefault = preferences.getString("defaultSource", GITHUB_SOURCE);
        source = savedSource.isEmpty() || savedSource.equals(previousDefault) || savedSource.contains("192.168.1.8:8787") ? BuildConfig.DEFAULT_SOURCE : savedSource;
        preferences.edit().putString("defaultSource", BuildConfig.DEFAULT_SOURCE).apply();
        try {
            String initial;
            try (InputStream input = getAssets().open("bootstrap/catalog.json")) { initial = read(input, 4 * 1024 * 1024); }
            catch (Exception ignored) { try (InputStream input = getAssets().open("bootstrap/catalog.seed.json")) { initial = read(input, 4 * 1024 * 1024); } }
            bundledCatalog = new JSONObject(initial);
            try { catalog = new JSONObject(preferences.getString("catalog", initial)); }
            catch (Exception ignored) { catalog = bundledCatalog; }
            // An APK upgrade can carry a newer official catalog even while the phone is offline.
            if (isBundledSource(source)) catalog = newestCatalog(catalog, bundledCatalog);
            try { downloads = new JSONArray(preferences.getString("downloads", "[]")); }
            catch (Exception ignored) { downloads = new JSONArray(); }
            try {
                String savedMarket = preferences.getString("market", "");
                market = savedMarket.isEmpty() ? null : new JSONObject(savedMarket);
            } catch (Exception ignored) { market = null; }
        } catch (Exception error) { throw new IllegalStateException("Unable to load bundled catalog", error); }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(247, 248, 244));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(247, 248, 244));
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                android.graphics.Insets keyboard = insets.getInsets(WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, keyboard.bottom));
                return insets;
            });
        } else {
            root.setFitsSystemWindows(true);
        }
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setSupportMultipleWindows(false);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        web.addJavascriptInterface(new Bridge(), "MoeNative");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!"https".equals(uri.getScheme()) || !"appassets.androidplatform.net".equals(uri.getHost())) return blocked();
                String path = uri.getPath();
                if (path == null || path.contains("..") || path.contains("\\")) return blocked();
                if (path.equals("/")) path = "/index.html";
                String mime = path.endsWith(".html") ? "text/html" : path.endsWith(".css") ? "text/css" : path.endsWith(".js") ? "text/javascript" : path.endsWith(".svg") ? "image/svg+xml" : path.endsWith(".png") ? "image/png" : "application/octet-stream";
                try { return new WebResourceResponse(mime, "UTF-8", getAssets().open("web" + path)); }
                catch (Exception error) { return blocked(); }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("https".equals(uri.getScheme()) && "appassets.androidplatform.net".equals(uri.getHost())) return false;
                if (request.isForMainFrame() && ("https".equals(uri.getScheme()) || "http".equals(uri.getScheme()))) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) { }
                }
                return true;
            }
            @Override public void onPageFinished(WebView view, String url) { pageLoaded = true; }
        });
        IntentFilter filter = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(completion, filter, Context.RECEIVER_EXPORTED);
        else registerReceiver(completion, filter);
        receiverRegistered = true;
        web.loadUrl(ORIGIN + "/index.html");
    }

    private static WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
    }

    private final class Bridge {
        @JavascriptInterface public void request(String value) {
            if (value == null || value.length() > 8192) return;
            worker.execute(() -> {
                long id = 0;
                try {
                    JSONObject request = new JSONObject(value);
                    id = request.getLong("id");
                    String method = request.getString("method");
                    JSONObject args = request.optJSONObject("args");
                    if (args == null) args = new JSONObject();
                    Object result;
                    switch (method) {
                        case "getState": result = state(); break;
                        case "sync": sync(id, source); return;
                        case "setSource": sync(id, args.getString("url")); return;
                        case "download": result = enqueue(args.getString("appId"), args.getString("releaseId")); break;
                        case "updateSelf": result = enqueueSelf(); break;
                        case "retry": result = retry(args.getLong("downloadId"), false); break;
                        case "switchDownloadSource": result = retry(args.getLong("downloadId"), true); break;
                        case "delete": remove(args.getLong("downloadId")); result = true; break;
                        case "install": install(args.getLong("downloadId")); result = true; break;
                        case "open": open(args.getString("packageName")); result = true; break;
                        case "uninstall": uninstall(args.getString("packageName")); result = true; break;
                        case "playMiniGame": {
                            JSONObject game = MiniGames.find(MainActivity.this, args.getString("gameId"));
                            MiniGames.verifiedHTML(MainActivity.this, game);
                            String gameId = game.getString("id");
                            runOnUiThread(() -> startActivity(new Intent(MainActivity.this, GameActivity.class).putExtra("gameId", gameId)));
                            result = true; break;
                        }
                        case "setDownloadPreferences": preferences.edit().putBoolean("wifiOnly", args.getBoolean("wifiOnly")).apply(); result = true; break;
                        case "clearCompletedDownloads": {
                            JSONArray previous = new JSONArray(downloads.toString());
                            int cleared = 0;
                            for (int i = 0; i < previous.length(); i++) {
                                JSONObject record = previous.getJSONObject(i);
                                if (record.optString("status").matches("ready|failed|missing")) {remove(record.getLong("downloadId"));cleared++;}
                            }
                            result = cleared; break;
                        }
                        case "external": external(args.getString("url")); result = true; break;
                        case "exit": runOnUiThread(() -> finish()); result = true; break;
                        default: throw new Exception("不支持的操作。");
                    }
                    reply(id, result, null);
                } catch (Exception error) {
                    String message = error.getMessage();
                    reply(id, null, message == null ? "操作失败，请稍后重试。" : message);
                }
            });
        }
    }

    private void reply(long id, Object result, String error) {
        try {
            JSONObject response = new JSONObject().put("id", id);
            if (error == null) response.put("result", result); else response.put("error", error);
            String json = response.toString();
            runOnUiThread(() -> { if (!isFinishing() && !isDestroyed()) web.evaluateJavascript("window.Moe&&window.Moe.receive(" + json + ")", null); });
        } catch (Exception ignored) { }
    }

    private void event() {
        runOnUiThread(() -> { if (pageLoaded && !isFinishing() && !isDestroyed()) web.evaluateJavascript("window.Moe&&window.Moe.event()", null); });
    }

    private JSONObject state() throws Exception {
        updateDownloads();
        JSONObject installed = new JSONObject();
        JSONArray apps = catalog.getJSONArray("apps");
        for (int i = 0; i < apps.length(); i++) {
            JSONArray names = apps.getJSONObject(i).optJSONArray("packageNames");
            if (names == null) continue;
            for (int j = 0; j < names.length(); j++) {
                String name = names.getString(j);
                try {
                    PackageInfo info = getPackageManager().getPackageInfo(name, 0);
                    installed.put(name, new JSONObject().put("versionCode", versionCode(info)).put("version", info.versionName));
                } catch (PackageManager.NameNotFoundException ignored) { }
            }
        }
        PackageInfo selfInfo = getPackageManager().getPackageInfo(getPackageName(), 0);
        JSONObject self = new JSONObject().put("packageName", getPackageName()).put("versionCode", versionCode(selfInfo)).put("version", selfInfo.versionName == null ? "" : selfInfo.versionName);
        installed.put(getPackageName(), new JSONObject().put("versionCode", versionCode(selfInfo)).put("version", selfInfo.versionName == null ? "" : selfInfo.versionName));
        return new JSONObject().put("catalog", catalog).put("source", source).put("downloads", downloads).put("installed", installed).put("market", market == null ? JSONObject.NULL : market).put("self", self)
                .put("miniGames", miniGames).put("preferences", new JSONObject().put("wifiOnly",preferences.getBoolean("wifiOnly",false)))
                .put("availableBytes",getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS).getUsableSpace());
    }

    private void sync(long requestId, String candidate) throws Exception {
        if (candidate == null || candidate.isEmpty()) throw new Exception("请先在应用源设置中填写下载站地址。");
        final String base = normalizeSource(candidate);
        final long generation = ++sourceGeneration;
        // Network waits must not hold up download actions or progress polling.
        sourceWorker.execute(() -> {
            try {
                String selected = base;
                JSONObject response;
                try {
                    response = readSource(base);
                } catch (Exception error) {
                    if (GITHUB_SOURCE.equals(base)) selected = TENCENT_SOURCE;
                    else if (TENCENT_SOURCE.equals(base)) selected = GITHUB_SOURCE;
                    else throw error;
                    response = readSource(selected);
                }
                final String selectedBase = selected;
                final JSONObject incoming = response.getJSONObject("catalog");
                final JSONObject incomingMarket = response.optJSONObject("market");
                onWorker(() -> {
                    if (generation != sourceGeneration) { reply(requestId, null, "已改用新的应用源请求。"); return; }
                    JSONObject nextCatalog = incoming;
                    if (isBundledSource(selectedBase)) {
                        nextCatalog = newestCatalog(nextCatalog, bundledCatalog);
                        if (isBundledSource(source)) nextCatalog = newestCatalog(nextCatalog, catalog);
                    }
                    catalog = nextCatalog;
                    source = selectedBase;
                    market = incomingMarket;
                    preferences.edit().putString("source", source).putString("catalog", catalog.toString()).putString("market", market == null ? "" : market.toString()).apply();
                    try { reply(requestId, state(), null); event(); }
                    catch (Exception error) { reply(requestId, null, error.getMessage()); }
                });
            } catch (Exception error) {
                reply(requestId, null, "应用源同步失败：" + (error.getMessage() == null ? "请稍后重试" : error.getMessage()));
            }
        });
    }

    private void onWorker(Runnable task) {
        try { worker.execute(task); } catch (RejectedExecutionException ignored) { }
    }

    private JSONObject readSource(String base) throws Exception {
        String refresh = isBundledSource(base) ? "?_moe_sync=" + System.currentTimeMillis() : "";
        JSONObject incoming = new JSONObject(httpText(base + "/catalog.json" + refresh));
        validateCatalog(incoming, base);
        JSONObject selfUpdate = null;
        try {
            selfUpdate = new JSONObject(httpText(base + "/market.json" + refresh));
            validateMarket(selfUpdate, base);
        } catch (Exception ignored) { }
        return new JSONObject().put("catalog", incoming).put("market", selfUpdate == null ? JSONObject.NULL : selfUpdate);
    }

    private boolean isBundledSource(String value) {
        if (value == null || value.isEmpty()) return false;
        String normalized = value.replaceAll("/+$", "");
        return normalized.equals(GITHUB_SOURCE) || normalized.equals(TENCENT_SOURCE) || normalized.equals(BuildConfig.DEFAULT_SOURCE.replaceAll("/+$", ""));
    }

    private static Instant catalogDate(JSONObject value) {
        try { return OffsetDateTime.parse(value.getString("updatedAt")).toInstant(); }
        catch (Exception ignored) { return Instant.MIN; }
    }

    private static JSONObject newestCatalog(JSONObject candidate, JSONObject previous) {
        return catalogDate(candidate).isBefore(catalogDate(previous)) ? previous : candidate;
    }

    private void validateMarket(JSONObject incoming, String base) throws Exception {
        if (incoming == null) throw new Exception("缺少喵仓更新信息。");
        if (!getPackageName().equals(incoming.getString("packageName"))) throw new Exception("喵仓更新包名不符。");
        incoming.getString("version");
        if (incoming.getLong("versionCode") <= 0 || incoming.getLong("size") <= 0 || incoming.getLong("size") > 4L * 1024 * 1024 * 1024) throw new Exception("喵仓安装包信息不完整。");
        if (!incoming.getString("sha256").matches("[a-f0-9]{64}") || !incoming.getString("signerSha256").matches("[a-f0-9]{64}")) throw new Exception("喵仓安装包缺少有效的校验值或签名信息。");
        if (incoming.getInt("minSdk") < 1) throw new Exception("喵仓系统版本信息无效。");
        resolve(base, incoming.getString("downloadUrl"));
    }

    private String normalizeSource(String value) throws Exception {
        String candidate = value.trim().replaceAll("/+$", "");
        if (candidate.endsWith("/catalog.json")) candidate = candidate.substring(0, candidate.length() - 13);
        URI uri = new URI(candidate);
        if (uri.getRawUserInfo() != null || uri.getRawQuery() != null || uri.getRawFragment() != null || !uri.normalize().equals(uri)) throw new Exception("请填写完整下载站地址，不要包含账号、参数或跳转路径。");
        validateURL(candidate);
        return candidate;
    }

    private static void validateURL(String value) throws Exception {
        URL url = new URL(value);
        if (url.getUserInfo() != null || url.getHost().isEmpty()) throw new Exception("下载地址不正确。");
        if ("https".equals(url.getProtocol())) return;
        if ("http".equals(url.getProtocol())) {
            InetAddress[] addresses = InetAddress.getAllByName(url.getHost());
            boolean local = addresses.length > 0;
            for (InetAddress address : addresses) local &= address.isLoopbackAddress() || address.isSiteLocalAddress() || address.isLinkLocalAddress();
            if (local) return;
        }
        throw new Exception("公网地址需要 HTTPS；HTTP 仅用于同一局域网内的下载站。");
    }

    private static String resolve(String base, String value) throws Exception {
        String resolved = new URI(base + "/").resolve(value).toString();
        validateURL(resolved);
        return resolved;
    }

    private void validateCatalog(JSONObject incoming, String base) throws Exception {
        if (incoming.optInt("schemaVersion") != 1) throw new Exception("不支持的应用源格式。");
        JSONArray apps = incoming.getJSONArray("apps");
        if (apps.length() > 1000) throw new Exception("应用源过大。");
        Set<String> ids = new HashSet<>();
        Set<String> releaseIds = new HashSet<>();
        for (int i = 0; i < apps.length(); i++) {
            JSONObject app = apps.getJSONObject(i);
            if (!app.getString("id").matches("[a-zA-Z0-9_-]{1,80}") || !ids.add(app.getString("id"))) throw new Exception("应用 ID 无效或重复。");
            if (!app.getString("repo").matches("moercat/[A-Za-z0-9_.-]+")) throw new Exception("应用仓库必须属于 moercat。");
            if (!app.optString("icon").matches("assets/[A-Za-z0-9_.-]+")) throw new Exception("应用图标路径无效。");
            app.getString("name"); app.getString("category"); app.getString("description"); app.getJSONArray("features");
            JSONArray names = app.getJSONArray("packageNames");
            Set<String> packages = new HashSet<>();
            for (int j = 0; j < names.length(); j++) {
                String name = names.getString(j);
                if (!name.matches("[a-zA-Z][A-Za-z0-9_]*(\\.[A-Za-z0-9_]+)+")) throw new Exception("包名格式无效。");
                packages.add(name);
            }
            JSONArray releases = app.getJSONArray("releases");
            if (releases.length() > 500) throw new Exception("版本数量过多。");
            for (int j = 0; j < releases.length(); j++) {
                JSONObject release = releases.getJSONObject(j);
                String id = release.getString("id");
                if (!id.matches("[a-zA-Z0-9_.-]{1,160}") || !releaseIds.add(id)) throw new Exception("版本 ID 无效或重复。");
                if (!packages.contains(release.getString("packageName"))) throw new Exception("应用包名与版本包名不符。");
                if (release.getLong("versionCode") <= 0 || release.getLong("size") <= 0 || release.getLong("size") > 4L * 1024 * 1024 * 1024) throw new Exception("安装包信息不完整。");
                if (!release.getString("sha256").matches("[a-f0-9]{64}") || !release.getString("signerSha256").matches("[a-f0-9]{64}")) throw new Exception("安装包缺少有效的校验值或签名信息。");
                if (release.getInt("minSdk") < 1) throw new Exception("系统版本信息无效。");
                resolve(base, release.getString("downloadUrl"));
            }
        }
    }

    private static String httpText(String address) throws Exception {
        for (int redirects = 0; redirects < 6; redirects++) {
            validateURL(address);
            HttpURLConnection connection = (HttpURLConnection) new URL(address).openConnection();
            connection.setUseCaches(false);
            connection.setRequestProperty("Cache-Control", "no-cache, no-store");
            connection.setRequestProperty("Pragma", "no-cache");
            connection.setConnectTimeout(12000);
            connection.setReadTimeout(20000);
            connection.setInstanceFollowRedirects(false);
            connection.setRequestProperty("User-Agent", "MoeMarket/1.0 Android");
            try {
                int status = connection.getResponseCode();
                if (status >= 300 && status < 400) {
                    String location = connection.getHeaderField("Location");
                    if (location == null) throw new Exception("应用源重定向无效。");
                    address = new URL(new URL(address), location).toString();
                    continue;
                }
                if (status != 200) throw new Exception("应用源返回 " + status + "，请检查下载站地址。");
                if (connection.getContentLengthLong() > 4 * 1024 * 1024) throw new Exception("应用源文件超过大小限制。");
                try (InputStream input = connection.getInputStream()) { return read(input, 4 * 1024 * 1024); }
            } finally { connection.disconnect(); }
        }
        throw new Exception("应用源重定向过多。");
    }

    private static String read(InputStream input, int limit) throws Exception {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        byte[] buffer = new byte[8192];
        int count;
        while ((count = input.read(buffer)) != -1) {
            if (output.size() + count > limit) throw new Exception("应用源文件超过大小限制。");
            output.write(buffer, 0, count);
        }
        return output.toString(StandardCharsets.UTF_8.name());
    }

    private JSONObject findApp(String id) throws Exception {
        JSONArray apps = catalog.getJSONArray("apps");
        for (int i = 0; i < apps.length(); i++) if (apps.getJSONObject(i).getString("id").equals(id)) return apps.getJSONObject(i);
        throw new Exception("找不到应用，请刷新应用源。");
    }

    private JSONObject findRelease(JSONObject app, String id) throws Exception {
        JSONArray releases = app.getJSONArray("releases");
        for (int i = 0; i < releases.length(); i++) if (releases.getJSONObject(i).getString("id").equals(id)) return releases.getJSONObject(i);
        throw new Exception("找不到版本，请刷新应用源。");
    }

    private JSONObject findDownload(long id) throws Exception {
        for (int i = 0; i < downloads.length(); i++) if (downloads.getJSONObject(i).getLong("downloadId") == id) return downloads.getJSONObject(i);
        throw new Exception("找不到下载记录。");
    }

    private JSONObject enqueue(String appId, String releaseId) throws Exception {
        JSONObject app = findApp(appId);
        JSONObject release = findRelease(app, releaseId);
        String address = resolve(source, release.getString("downloadUrl"));
        return enqueueRelease(appId, app.getString("name"), release, address);
    }

    private JSONObject enqueueSelf() throws Exception {
        if (market == null) throw new Exception("当前应用源没有提供喵仓更新信息。");
        PackageInfo selfInfo = getPackageManager().getPackageInfo(getPackageName(), 0);
        if (market.getLong("versionCode") <= versionCode(selfInfo)) throw new Exception("喵仓已是最新版本。");
        JSONObject release = new JSONObject(market.toString());
        release.put("id", SELF_APP_ID + "-" + release.getLong("versionCode"));
        release.put("packageName", getPackageName());
        if (!release.has("channel")) release.put("channel", "stable");
        return enqueueRelease(SELF_APP_ID, "喵仓", release, resolve(source, release.getString("downloadUrl")));
    }

    private JSONObject enqueueRelease(String appId, String name, JSONObject release, String address) throws Exception {
        if (Build.VERSION.SDK_INT < release.getInt("minSdk")) throw new Exception("这个版本需要更高版本的 Android 系统。");
        JSONArray abis = release.optJSONArray("abis");
        if (abis != null && abis.length() > 0) {
            boolean supported = false;
            for (int i = 0; i < abis.length(); i++) for (String device : Build.SUPPORTED_ABIS) if (device.equals(abis.getString(i))) supported = true;
            if (!supported) throw new Exception("这个安装包的 CPU 架构与手机不兼容。");
        }
        for (int i = 0; i < downloads.length(); i++) {
            JSONObject existing = downloads.getJSONObject(i);
            if (existing.getString("sha256").equals(release.getString("sha256"))) {
                if (!existing.optString("status").matches("failed|missing")) return existing;
                throw new Exception("已有失败记录，请在下载管理中点击重新下载。");
            }
        }
        validateURL(address);
        File target = fileFor(release);
        if (target.getParentFile().getUsableSpace() < release.getLong("size") + 4L * 1024 * 1024) throw new Exception("存储空间不足，请先清理安装包或手机空间后重试。");
        if (target.exists() && !target.delete()) throw new Exception("无法清理旧安装包。");
        DownloadManager.Request request = new DownloadManager.Request(Uri.parse(address));
        request.setTitle(name + " v" + release.getString("version"));
        request.setDescription("喵仓 · 下载完成后请返回 App 安装");
        request.setMimeType("application/vnd.android.package-archive");
        request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
        request.setAllowedOverMetered(true);
        if (preferences.getBoolean("wifiOnly",false)) request.setAllowedNetworkTypes(DownloadManager.Request.NETWORK_WIFI);
        request.setAllowedOverRoaming(false);
        request.setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, target.getName());
        long id = manager.enqueue(request);
        JSONObject record = new JSONObject(release.toString());
        record.put("downloadId", id).put("releaseId", release.getString("id")).put("appId", appId).put("name", name).put("url", address)
                .put("status", "pending").put("bytes", 0).put("total", release.getLong("size")).put("error", "");
        downloads.put(record);
        persistDownloads();
        return record;
    }

    private JSONObject retry(long id, boolean switchSource) throws Exception {
        JSONObject old = new JSONObject(findDownload(id).toString());
        if (!old.optString("status").matches(switchSource ? "pending|running|paused|failed|missing" : "failed|missing")) throw new Exception("当前下载无需重试。");
        JSONObject release = SELF_APP_ID.equals(old.getString("appId")) ? market : findRelease(findApp(old.getString("appId")), old.getString("releaseId"));
        if (release == null || !old.getString("sha256").equals(release.optString("sha256")) || !old.getString("signerSha256").equals(release.optString("signerSha256"))) throw new Exception("当前应用源没有这个安装包，请返回应用详情选择版本。");
        String address = resolve(source, release.getString("downloadUrl"));
        if (switchSource && address.equals(old.getString("url"))) throw new Exception("这个任务已经使用当前下载源。");
        remove(id);
        return enqueueRelease(old.getString("appId"), old.getString("name"), old, address);
    }

    private void remove(long id) throws Exception {
        JSONObject record = findDownload(id);
        manager.remove(id);
        File target = fileFor(record);
        if (target.exists() && !target.delete()) throw new Exception("文件暂时无法删除，请稍后重试。");
        JSONArray kept = new JSONArray();
        for (int i = 0; i < downloads.length(); i++) if (downloads.getJSONObject(i).getLong("downloadId") != id) kept.put(downloads.getJSONObject(i));
        downloads = kept;
        if (preferences.getLong("pendingInstall", -1) == id) preferences.edit().remove("pendingInstall").apply();
        persistDownloads();
    }

    private void persistDownloads() { preferences.edit().putString("downloads", downloads.toString()).commit(); }

    private void updateDownloads() throws Exception {
        boolean changed = false;
        for (int i = 0; i < downloads.length(); i++) {
            JSONObject record = downloads.getJSONObject(i);
            String status = record.optString("status");
            if ("ready".equals(status)) {
                if (!fileFor(record).isFile()) { record.put("status", "missing"); changed = true; }
                continue;
            }
            if ("failed".equals(status) || "missing".equals(status)) continue;
            long id = record.getLong("downloadId");
            if (verifying.contains(id)) continue;
            try (Cursor cursor = manager.query(new DownloadManager.Query().setFilterById(id))) {
                if (cursor == null || !cursor.moveToFirst()) { record.put("status", "missing"); changed = true; continue; }
                int dmStatus = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                long downloaded = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                long total = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                record.put("bytes", Math.max(0, downloaded)).put("total", total > 0 ? total : record.getLong("size"));
                if (dmStatus == DownloadManager.STATUS_SUCCESSFUL) {
                    verifyInBackground(record, false);
                } else if (dmStatus == DownloadManager.STATUS_FAILED) {
                    int reason = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON));
                    String explanation = reason == DownloadManager.ERROR_INSUFFICIENT_SPACE ? "手机存储空间不足，请清理后重试。"
                            : reason == DownloadManager.ERROR_DEVICE_NOT_FOUND ? "下载存储暂时不可用，请检查手机存储。"
                            : reason == DownloadManager.ERROR_FILE_ALREADY_EXISTS ? "下载文件已存在，请删除记录后重试。"
                            : reason == 404 ? "安装包已被移除，请刷新目录或切换下载源。"
                            : reason == 403 ? "下载源拒绝访问，请切换下载源后重试。"
                            : "下载失败（" + reason + "），可切换下载源后重试。";
                    record.put("status", "failed").put("error", explanation);
                } else record.put("status", dmStatus == DownloadManager.STATUS_RUNNING ? "running" : dmStatus == DownloadManager.STATUS_PAUSED ? "paused" : "pending");
                changed = true;
            }
        }
        if (changed) persistDownloads();
    }

    private File fileFor(JSONObject release) {
        String digest = release.optString("sha256");
        if (!digest.matches("[a-f0-9]{64}")) throw new IllegalArgumentException("Invalid download hash");
        return new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), digest + ".apk");
    }

    private void verify(JSONObject record) throws Exception {
        File file = fileFor(record);
        if (!file.isFile() || file.length() != record.getLong("size")) throw new Exception("文件大小不符。");
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (InputStream input = new FileInputStream(file)) {
            byte[] buffer = new byte[65536];
            int count;
            while ((count = input.read(buffer)) != -1) digest.update(buffer, 0, count);
        }
        if (!hex(digest.digest()).equals(record.getString("sha256"))) throw new Exception("SHA-256 不符，请重新下载。");
        int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
        PackageInfo archive = getPackageManager().getPackageArchiveInfo(file.getAbsolutePath(), flags);
        if (archive == null) throw new Exception("无法识别 Android 安装包。");
        if (!archive.packageName.equals(record.getString("packageName")) || versionCode(archive) != record.getLong("versionCode")) throw new Exception("包名或版本代码与应用源不符。");
        Signature[] signatures = Build.VERSION.SDK_INT >= 28 ? archive.signingInfo.getApkContentsSigners() : archive.signatures;
        boolean signed = false;
        for (Signature signature : signatures) if (hex(MessageDigest.getInstance("SHA-256").digest(signature.toByteArray())).equals(record.getString("signerSha256"))) signed = true;
        if (!signed) throw new Exception("安装包签名与应用源不符。");
    }

    private void install(long id) throws Exception {
        JSONObject record = findDownload(id);
        if (!"ready".equals(record.optString("status"))) throw new Exception("请等待安装包下载并校验完成。");
        verifyInBackground(record, true);
    }

    private void verifyInBackground(JSONObject record, boolean installAfter) throws Exception {
        long id = record.getLong("downloadId");
        if (!verifying.add(id)) return;
        JSONObject snapshot = new JSONObject(record.toString());
        record.put("status", "verifying").put("error", "");
        persistDownloads();
        event();
        verificationWorker.execute(() -> {
            String errorMessage = null;
            try { verify(snapshot); }
            catch (Exception error) { errorMessage = error.getMessage() == null ? "无法校验安装包" : error.getMessage(); }
            final String failure = errorMessage;
            onWorker(() -> {
                verifying.remove(id);
                // A deleted/retried download must not be changed by an old verification job.
                try { if (findDownload(id) != record) return; } catch (Exception ignored) { return; }
                try {
                    if (failure != null) {
                        record.put("status", "failed").put("error", "校验未通过：" + failure);
                        fileFor(record).delete();
                    } else {
                        record.put("status", "ready").put("error", "");
                        if (installAfter) launchInstaller(record);
                    }
                } catch (Exception error) {
                    runOnUiThread(() -> Toast.makeText(this, error.getMessage(), Toast.LENGTH_LONG).show());
                } finally { persistDownloads(); event(); }
            });
        });
    }

    private void launchInstaller(JSONObject record) throws Exception {
        String packageName = record.getString("packageName");
        try {
            int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
            PackageInfo existing = getPackageManager().getPackageInfo(packageName, flags);
            if (versionCode(existing) > record.getLong("versionCode")) throw new Exception("手机已安装更高版本，无法直接降级。");
            boolean compatible;
            if (Build.VERSION.SDK_INT >= 28) compatible = getPackageManager().hasSigningCertificate(packageName, unhex(record.getString("signerSha256")), PackageManager.CERT_INPUT_SHA256);
            else {
                compatible = false;
                for (Signature signature : existing.signatures) if (hex(MessageDigest.getInstance("SHA-256").digest(signature.toByteArray())).equals(record.getString("signerSha256"))) compatible = true;
            }
            if (!compatible) throw new Exception("与已安装版本的签名不一致，不能覆盖安装。请先备份应用数据，再决定是否卸载旧版。");
        } catch (PackageManager.NameNotFoundException ignored) { }
        if (!getPackageManager().canRequestPackageInstalls()) {
            preferences.edit().putLong("pendingInstall", record.getLong("downloadId")).commit();
            runOnUiThread(() -> {
                Toast.makeText(this, "请允许喵仓安装应用，然后返回继续", Toast.LENGTH_LONG).show();
                try { startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); }
                catch (Exception error) { Toast.makeText(this, "请在系统设置中允许喵仓安装未知应用", Toast.LENGTH_LONG).show(); }
            });
            return;
        }
        preferences.edit().remove("pendingInstall").apply();
        Uri uri = Uri.parse("content://" + getPackageName() + ".apk/apk/" + fileFor(record).getName());
        Intent intent = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION).putExtra(Intent.EXTRA_NOT_UNKNOWN_SOURCE, true);
        runOnUiThread(() -> {
            try { startActivity(intent); }
            catch (Exception error) { Toast.makeText(this, "无法打开系统安装器，请检查系统设置", Toast.LENGTH_LONG).show(); }
        });
    }

    private void open(String packageName) throws Exception {
        boolean known = false;
        JSONArray apps = catalog.getJSONArray("apps");
        for (int i = 0; i < apps.length(); i++) {
            JSONArray names = apps.getJSONObject(i).getJSONArray("packageNames");
            for (int j = 0; j < names.length(); j++) if (names.getString(j).equals(packageName)) known = true;
        }
        if (!known && !packageName.equals(getPackageName())) throw new Exception("不在当前应用仓库中。");
        Intent launch = getPackageManager().getLaunchIntentForPackage(packageName);
        if (launch == null && packageName.equals(getPackageName())) launch = new Intent(this, MainActivity.class);
        if (launch == null) throw new Exception("应用尚未安装或没有启动入口。");
        final Intent intent = launch;
        runOnUiThread(() -> startActivity(intent));
    }

    private void uninstall(String packageName) throws Exception {
        boolean known = packageName != null && packageName.equals(getPackageName());
        if (!known) {
            JSONArray apps = catalog.getJSONArray("apps");
            for (int i = 0; i < apps.length(); i++) {
                JSONArray names = apps.getJSONObject(i).getJSONArray("packageNames");
                for (int j = 0; j < names.length(); j++) if (names.getString(j).equals(packageName)) known = true;
            }
        }
        if (!known) throw new Exception("不在当前应用仓库中。");
        Uri uri = Uri.fromParts("package", packageName, null);
        runOnUiThread(() -> {
            try { startActivity(new Intent(Intent.ACTION_DELETE, uri)); }
            catch (Exception error) { Toast.makeText(this, "无法打开系统卸载确认", Toast.LENGTH_LONG).show(); }
        });
    }

    private void external(String address) throws Exception {
        validateURL(address);
        runOnUiThread(() -> {
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(address))); }
            catch (Exception error) { Toast.makeText(this, "没有可打开链接的浏览器", Toast.LENGTH_SHORT).show(); }
        });
    }

    private static long versionCode(PackageInfo info) { return Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode; }
    private static String hex(byte[] bytes) {
        StringBuilder out = new StringBuilder();
        for (byte value : bytes) out.append(String.format("%02x", value & 255));
        return out.toString();
    }
    private static byte[] unhex(String value) {
        byte[] result = new byte[value.length() / 2];
        for (int i = 0; i < result.length; i++) result[i] = (byte) Integer.parseInt(value.substring(i * 2, i * 2 + 2), 16);
        return result;
    }

    @Override protected void onResume() {
        super.onResume();
        if (worker.isShutdown()) return;
        worker.execute(() -> {
            try {
                long pending = preferences.getLong("pendingInstall", -1);
                if (pending != -1 && getPackageManager().canRequestPackageInstalls()) install(pending);
                event();
            } catch (Exception error) {
                preferences.edit().remove("pendingInstall").apply();
                runOnUiThread(() -> Toast.makeText(this, error.getMessage(), Toast.LENGTH_LONG).show());
            }
        });
    }

    @Override public void onBackPressed() { web.evaluateJavascript("window.Moe&&window.Moe.back()", null); }

    @Override protected void onDestroy() {
        if (receiverRegistered) unregisterReceiver(completion);
        sourceWorker.shutdownNow();
        verificationWorker.shutdownNow();
        worker.shutdown();
        web.removeJavascriptInterface("MoeNative");
        web.destroy();
        super.onDestroy();
    }
}
