package cat.moercat.market;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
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
import android.widget.TextView;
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
                if (Build.VERSION.SDK_INT >= 30) {android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());view.setPadding(bars.left,bars.top,bars.right,bars.bottom);}
                else view.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
                return insets;
            });
            if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
            LinearLayout bar = new LinearLayout(this); bar.setGravity(Gravity.CENTER_VERTICAL);
            TextView leave = label("‹ 喵仓");leave.setContentDescription("退出小游戏返回喵仓");leave.setOnClickListener(view -> showMenu());bar.addView(leave);
            TextView title = label(game.getString("name"));title.setSingleLine(true);title.setEllipsize(android.text.TextUtils.TruncateAt.END);bar.addView(title,new LinearLayout.LayoutParams(0,dp(44),1));
            TextView menu = label("暂停");menu.setOnClickListener(view -> showMenu());bar.addView(menu);
            root.addView(bar,new LinearLayout.LayoutParams(-1,dp(44)));setContentView(root);
            web = new WebView(this);root.addView(web,new LinearLayout.LayoutParams(-1,0,1));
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
                @Override public void onPageFinished(WebView view,String url) {applyPause();}
                @Override public void onReceivedError(WebView view,WebResourceRequest request,WebResourceError error) {if(request.isForMainFrame())showError("游戏加载失败，请返回后重试。");}
                @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail) {root.removeView(view);view.destroy();web=null;showError("游戏运行已中断，重新打开可载入游戏自身保存的进度。");return true;}
            });
            web.loadUrl("https://" + host + "/index.html");
        } catch (Exception error) {new AlertDialog.Builder(this).setTitle("无法打开小游戏").setMessage(error.getMessage()).setPositiveButton("返回喵仓",(dialog,which)->finish()).setOnCancelListener(dialog->finish()).show();}
    }

    private TextView label(String text) {TextView view=new TextView(this);view.setText(text);view.setTextSize(14);view.setTextColor(Color.rgb(36,59,49));view.setGravity(Gravity.CENTER_VERTICAL);view.setPadding(dp(14),0,dp(14),0);view.setMinHeight(dp(44));return view;}
    private int dp(int value) {return Math.round(value*getResources().getDisplayMetrics().density);}
    private WebResourceResponse response(String type,byte[] bytes) {Map<String,String> headers=new HashMap<>();headers.put("Cache-Control","no-store");headers.put("X-Content-Type-Options","nosniff");return new WebResourceResponse(type,"UTF-8",200,"OK",headers,new ByteArrayInputStream(bytes));}
    private WebResourceResponse blocked() {return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",new HashMap<>(),new ByteArrayInputStream(new byte[0]));}
    private void applyPause() {if(web!=null)web.evaluateJavascript("window.MoeGameHost&&window.MoeGameHost.setPaused("+(background||menuOpen)+")",null);}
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
