package cat.moercat.market;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.util.HashMap;
import java.util.Map;

/** A separate origin per game, with no installation or native JavaScript bridge. */
public final class GameActivity extends Activity {
    private WebView web;
    private LinearLayout root;
    private String host;
    private byte[] html, adapter;
    private boolean background, menuOpen;
    private int confirmAction;
    private int safeTop, safeBottom;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        try {
            JSONObject game = MiniGames.find(this, getIntent().getStringExtra("gameId"));
            html = MiniGames.verifiedHTML(this, game);
            adapter = MiniGames.read(this, "web/game-host.js", 65536);
            host = game.getString("id") + ".games.appassets.androidplatform.net";
            setRequestedOrientation("landscape".equals(game.getString("orientation")) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
            root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); root.setBackgroundColor(Color.rgb(247,248,244));
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                // 小游戏像微信/抖音小游戏一样全屏：游戏画面铺到状态栏与手势条下面，
                // 仅横向避开挖孔，再把安全区通过 --safe-top/--safe-bottom 交给游戏自己的 HUD 让位。
                if (Build.VERSION.SDK_INT >= 30) {
                    android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars());
                    android.graphics.Insets cut = insets.getInsets(WindowInsets.Type.displayCutout());
                    view.setPadding(cut.left, 0, cut.right, 0);
                    safeTop = Math.max(bars.top, cut.top);
                    safeBottom = Math.max(bars.bottom, cut.bottom);
                } else {
                    view.setPadding(0, 0, 0, 0);
                    safeTop = insets.getSystemWindowInsetTop();
                    safeBottom = insets.getSystemWindowInsetBottom();
                }
                applySafeArea();
                return insets;
            });
            if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
            setContentView(root);
            web = new WebView(this);root.addView(web,new LinearLayout.LayoutParams(-1,0,1));
            // 游戏自带顶栏/HUD，宿主不再叠一条原生栏占用高度；返回键或返回手势弹出暂停/退出菜单。
            if (!getSharedPreferences("moe-game-hint", MODE_PRIVATE).getBoolean("shown", false)) {
                getSharedPreferences("moe-game-hint", MODE_PRIVATE).edit().putBoolean("shown", true).apply();
                android.widget.Toast.makeText(this, "按系统返回键可暂停或退出小游戏", android.widget.Toast.LENGTH_SHORT).show();
            }
            WebSettings settings = web.getSettings();settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);settings.setSupportMultipleWindows(false);settings.setMediaPlaybackRequiresUserGesture(true);
            WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
            web.setWebViewClient(new WebViewClient() {
                @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                    if (!"https".equals(request.getUrl().getScheme()) || !host.equals(request.getUrl().getHost())) return blocked();
                    String path = request.getUrl().getPath();
                    if ("/index.html".equals(path)) return response("text/html",html);
                    if ("/game-host.js".equals(path)) return response("text/javascript",adapter);
                    return blocked();
                }
                @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {return !host.equals(request.getUrl().getHost()) || !"/index.html".equals(request.getUrl().getPath());}
                @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon) {applySafeArea();}
                @Override public void onPageFinished(WebView view,String url) {applySafeArea();applyPause();}
                @Override public void onReceivedError(WebView view,WebResourceRequest request,WebResourceError error) {if(request.isForMainFrame())showError("游戏加载失败，请返回后重试。");}
                @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail) {root.removeView(view);view.destroy();web=null;showError("游戏运行已中断，重新打开可载入游戏自身保存的进度。");return true;}
            });
            web.loadUrl("https://" + host + "/index.html");
        } catch (Exception error) {new AlertDialog.Builder(this).setTitle("无法打开小游戏").setMessage(error.getMessage()).setPositiveButton("返回喵仓",(dialog,which)->finish()).setOnCancelListener(dialog->finish()).show();}
    }

    private WebResourceResponse response(String type,byte[] bytes) {Map<String,String> headers=new HashMap<>();headers.put("Cache-Control","no-store");headers.put("X-Content-Type-Options","nosniff");return new WebResourceResponse(type,"UTF-8",200,"OK",headers,new ByteArrayInputStream(bytes));}
    private WebResourceResponse blocked() {return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",new HashMap<>(),new ByteArrayInputStream(new byte[0]));}
    private void applyPause() {if(web!=null)web.evaluateJavascript("window.MoeGameHost&&window.MoeGameHost.setPaused("+(background||menuOpen)+")",null);}
    private void applySafeArea() {
        if (web == null) return;
        float density = getResources().getDisplayMetrics().density;
        String top = Math.round(safeTop / density) + "px", bottom = Math.round(safeBottom / density) + "px";
        web.evaluateJavascript("(function(){var s=document.documentElement&&document.documentElement.style;if(!s)return;s.setProperty('--safe-top','"+top+"');s.setProperty('--safe-bottom','"+bottom+"');})()", null);
    }
    private void showError(String message) {if(isFinishing()||isDestroyed())return;runOnUiThread(()->new AlertDialog.Builder(this).setTitle("小游戏暂时不可用").setMessage(message).setPositiveButton("重新打开",(dialog,which)->recreate()).setNegativeButton("返回喵仓",(dialog,which)->finish()).setOnCancelListener(dialog->finish()).show());}
    private void showMenu() {
        if(menuOpen||isFinishing())return;menuOpen=true;applyPause();
        new AlertDialog.Builder(this).setTitle("游戏已暂停").setItems(new String[]{"继续游戏","重新载入","退出小游戏"},(dialog,which)->{
            if(which==1||which==2)confirmAction=which;
        }).setOnDismissListener(dialog->{
            if(confirmAction!=0){final int action=confirmAction;confirmAction=0;new AlertDialog.Builder(this).setTitle(action==1?"重新载入游戏？":"退出小游戏？").setMessage("会保留游戏已保存的数据，未保存的对局可能结束。").setPositiveButton(action==1?"重新载入":"退出",(d,w)->{if(action==2)finish();else if(web!=null)web.reload();}).setNegativeButton("取消",null).setOnDismissListener(d->{menuOpen=false;applyPause();}).show();}
            else {menuOpen=false;applyPause();}
        }).show();
    }
    @Override public void onBackPressed() {showMenu();}
    @Override protected void onPause() {background=true;applyPause();if(web!=null)web.onPause();super.onPause();}
    @Override protected void onResume() {super.onResume();background=false;if(web!=null)web.onResume();applyPause();}
    @Override protected void onDestroy() {if(web!=null){web.destroy();web=null;}super.onDestroy();}
}
