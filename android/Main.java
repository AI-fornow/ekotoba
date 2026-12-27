package app.ekotoba.shiomi;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.Locale;
import java.nio.charset.StandardCharsets;

public class Main extends Activity {
 private WebView web;
 private TextToSpeech speech;
 private volatile boolean ja;
 private ValueCallback<Uri[]> pending;
 private String outgoing;
 private static final String HOME="https://shiomi.invalid/index.html";
 private void note(String msg){Toast.makeText(this,msg,Toast.LENGTH_SHORT).show();}
 private FrameLayout box;
 private boolean isNight(){
  return (getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK)==android.content.res.Configuration.UI_MODE_NIGHT_YES;
 }
 private void setBars(boolean night){
  int color=night?0xff121f31:0xffffffff;
  box.setBackgroundColor(color);web.setBackgroundColor(night?0xff0b1423:0xfff6f7f2);
  getWindow().setStatusBarColor(color);getWindow().setNavigationBarColor(color);
  View decor=getWindow().getDecorView();
  int flags=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
  decor.setSystemUiVisibility((decor.getSystemUiVisibility() & ~flags)|(night?0:flags));
 }
 @Override public void onConfigurationChanged(android.content.res.Configuration c){
  super.onConfigurationChanged(c);
  if(web!=null)web.evaluateJavascript("window.EkoTheme && EkoTheme.apply()",null);
 }
 public class Local {
  @JavascriptInterface public boolean night(){return isNight();}
  @JavascriptInterface public void bars(boolean night){runOnUiThread(()->{
   getPreferences(MODE_PRIVATE).edit().putBoolean("dark",night).apply();
   setBars(night);
  });}
  @JavascriptInterface public boolean ready(){return ja;}
  @JavascriptInterface public void say(String s){runOnUiThread(()->{
    if(ja&&speech!=null)speech.speak(s,TextToSpeech.QUEUE_FLUSH,null,"jp");
    else note("请在系统文字转语音设置中安装日语语音包");
  });}
  @JavascriptInterface public void save(String name,String data){runOnUiThread(()->{
    if(outgoing!=null)return;
    outgoing=data;
    try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(name.endsWith(".json")?"application/json":"text/plain").putExtra(Intent.EXTRA_TITLE,name),2);}
    catch(Exception ex){outgoing=null;note("无法打开文件管理器");}
  });}
 }
 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  box=new FrameLayout(this);web=new WebView(this);box.addView(web);setContentView(box);setBars(getPreferences(MODE_PRIVATE).getBoolean("dark",isNight()));
  if(android.os.Build.VERSION.SDK_INT>=35)box.setOnApplyWindowInsetsListener((v,w)->{
    android.graphics.Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    v.setPadding(i.left,i.top,i.right,i.bottom);return WindowInsets.CONSUMED;
  });
  speech=new TextToSpeech(this,status->runOnUiThread(()->{if(status==TextToSpeech.SUCCESS&&speech!=null){ja=speech.setLanguage(Locale.JAPAN)>=0;speech.setSpeechRate(0.92f);}}));
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setBlockNetworkLoads(true);
  web.addJavascriptInterface(new Local(),"IslandApp");
  web.setWebViewClient(new WebViewClient(){
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
    if(req.isForMainFrame()&&HOME.equals(req.getUrl().toString()))try{return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html"));}catch(IOException ignored){}
    return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
   }
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
    Uri uri=req.getUrl();
    if(req.hasGesture()&&"https".equals(uri.getScheme())&&!HOME.equals(uri.toString()))try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(Exception ignored){}
    return true;
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(pending!=null)pending.onReceiveValue(null);pending=cb;
    Intent in=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
    try{startActivityForResult(in,1);}catch(Exception ex){pending=null;cb.onReceiveValue(null);}
    return true;
   }
  });
  try(InputStream in=getAssets().open("index.html");ByteArrayOutputStream out=new ByteArrayOutputStream()){
   byte[] buf=new byte[16384];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);
   web.loadDataWithBaseURL(HOME,out.toString("UTF-8"),"text/html","UTF-8",HOME);
  }catch(IOException ex){note("资源读取失败");}
 }
 @Override protected void onActivityResult(int code,int status,Intent data){
  super.onActivityResult(code,status,data);
  Uri f=status==RESULT_OK&&data!=null?data.getData():null;
  if(code==1&&pending!=null){pending.onReceiveValue(f==null?null:new Uri[]{f});pending=null;}
  if(code==2){String txt=outgoing;outgoing=null;if(f!=null&&txt!=null)try(OutputStream out=getContentResolver().openOutputStream(f,"wt")){
   out.write(txt.getBytes(StandardCharsets.UTF_8));note("已保存");
  }catch(Exception ex){note("保存失败，请重新选择位置");}}
 }
 @Override public void onBackPressed(){web.evaluateJavascript("(function(){if(document.querySelector('.modal')){APP.closeModal();return true}if(!document.querySelector('.is-home')){APP.go('trip');return true}return false})()",v->{if(!"true".equals(v))moveTaskToBack(true);});}
 @Override protected void onPause(){if(speech!=null)speech.stop();super.onPause();}
 @Override protected void onDestroy(){if(speech!=null)speech.shutdown();web.destroy();super.onDestroy();}
}
