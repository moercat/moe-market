package cat.moercat.market;

import android.content.Context;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/** Only bundled, explicitly imported offline games can run inside the app. */
final class MiniGames {
    static JSONArray list(Context context) throws Exception {
        JSONObject manifest = new JSONObject(new String(read(context, "web/games/manifest.json", 65536), StandardCharsets.UTF_8));
        if (manifest.getInt("schemaVersion") != 1) throw new Exception("不支持的小游戏目录。");
        return manifest.getJSONArray("games");
    }

    static JSONObject find(Context context, String id) throws Exception {
        if (id == null || !id.matches("[a-z][a-z0-9-]{0,39}")) throw new Exception("小游戏标识无效。");
        JSONArray games = list(context);
        for (int i = 0; i < games.length(); i++) {
            JSONObject game = games.getJSONObject(i);
            if (id.equals(game.getString("id")) && ("games/" + id + "/index.html").equals(game.getString("entry"))) return game;
        }
        throw new Exception("这款小游戏尚未内置，请更新喵仓后重试。");
    }

    static byte[] verifiedHTML(Context context, JSONObject game) throws Exception {
        byte[] bytes = read(context, "web/" + game.getString("entry"), 8 * 1024 * 1024);
        if (bytes.length != game.getInt("size")) throw new Exception("小游戏文件不完整。");
        StringBuilder digest = new StringBuilder();
        for (byte value : MessageDigest.getInstance("SHA-256").digest(bytes)) digest.append(String.format("%02x", value & 255));
        if (!digest.toString().equals(game.getString("sha256"))) throw new Exception("小游戏文件校验未通过。");
        return bytes;
    }

    static byte[] read(Context context, String path, int limit) throws Exception {
        try (InputStream input = context.getAssets().open(path); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192]; int count;
            while ((count = input.read(buffer)) != -1) {if (output.size() + count > limit) throw new Exception("小游戏文件过大。");output.write(buffer, 0, count);}
            return output.toByteArray();
        }
    }
}
