package ph.suga.editor;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Shows the Suga web app from the APK's own files and lends it the gallery. */
public class MainActivity extends Activity {
    /** A host name Google reserves for files inside apps; nothing is fetched from it. */
    static final String HOST = "appassets.androidplatform.net";
    private static final int PICK = 1, STORAGE = 2;

    WebView web;
    ValueCallback<Uri[]> waiting;
    private final List<Uri> incoming = new ArrayList<Uri>();
    private int fresh = 0;
    private final Map<String, Saving> open = new HashMap<String, Saving>();
    private int next = 0;

    private static class Saving {
        OutputStream out;
        Uri uri;
        File file;
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xff1e1e1e);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        web.setWebViewClient(new Files());
        web.setWebChromeClient(new Picker());
        web.addJavascriptInterface(new Bridge(), "SugaApp");
        setContentView(web);
        if (state == null) receive(getIntent());
        web.loadUrl("https://" + HOST + "/index.html");
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (receive(i)) web.evaluateJavascript("window.sugaShared&&sugaShared()", null);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("!!(window.sugaBack&&sugaBack())", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String done) {
                if (!"true".equals(done)) moveTaskToBack(true);
            }
        });
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    /** Photos sent here with the gallery's Share button. */
    private boolean receive(Intent i) {
        if (i == null || i.getAction() == null) return false;
        List<Uri> got = new ArrayList<Uri>();
        if (Intent.ACTION_SEND.equals(i.getAction())) {
            Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM);
            if (u != null) got.add(u);
        } else if (Intent.ACTION_SEND_MULTIPLE.equals(i.getAction())) {
            List<Uri> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (l != null) got.addAll(l);
        }
        synchronized (incoming) {
            for (Uri u : got) if (u != null && "content".equals(u.getScheme())) incoming.add(u);
            return fresh < incoming.size();
        }
    }

    private String nameOf(Uri u) {
        try {
            Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null);
            if (c != null) try {
                if (c.moveToFirst() && c.getString(0) != null) return c.getString(0);
            } finally {
                c.close();
            }
        } catch (RuntimeException e) { /* the name is only a label */ }
        return "photo.jpg";
    }

    private class Files extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if ("blob".equals(u.getScheme()) || "data".equals(u.getScheme())) return null;
            String p = u.getPath();
            if (HOST.equals(u.getHost()) && p != null && !p.contains("..")) try {
                if (p.startsWith("/shared/")) {
                    Uri photo;
                    synchronized (incoming) {
                        photo = incoming.get(Integer.parseInt(p.substring(8)));
                    }
                    String type = getContentResolver().getType(photo);
                    return new WebResourceResponse(type == null ? "image/jpeg" : type, null, getContentResolver().openInputStream(photo));
                }
                return new WebResourceResponse(mime(p), mime(p).startsWith("text/") ? "utf-8" : null, getAssets().open("www" + p));
            } catch (IOException e) { /* answered below */
            } catch (RuntimeException e) { /* answered below */
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, String url) {
            return !HOST.equals(Uri.parse(url).getHost());
        }
    }

    static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".js") || p.endsWith(".mjs")) return "text/javascript";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".wasm")) return "application/wasm";
        return "application/octet-stream";
    }

    private class Picker extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams params) {
            if (waiting != null) waiting.onReceiveValue(null);
            waiting = done;
            Intent i = new Intent(Intent.ACTION_GET_CONTENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("image/*");
            i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
            try {
                startActivityForResult(Intent.createChooser(i, "Add photos"), PICK);
            } catch (RuntimeException e) {
                waiting = null;
                return false;
            }
            return true;
        }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != PICK || waiting == null) return;
        List<Uri> l = new ArrayList<Uri>();
        if (result == RESULT_OK && data != null) {
            ClipData c = data.getClipData();
            if (c != null) for (int i = 0; i < c.getItemCount(); i++) {
                if (c.getItemAt(i).getUri() != null) l.add(c.getItemAt(i).getUri());
            }
            else if (data.getData() != null) l.add(data.getData());
        }
        waiting.onReceiveValue(l.isEmpty() ? null : l.toArray(new Uri[l.size()]));
        waiting = null;
    }

    /** What the page can call. A file is opened, filled in pieces, then closed. */
    public class Bridge {
        @JavascriptInterface
        public String shared() {
            JSONArray a = new JSONArray();
            synchronized (incoming) {
                for (; fresh < incoming.size(); fresh++) try {
                    a.put(new JSONObject().put("u", "/shared/" + fresh).put("n", nameOf(incoming.get(fresh))));
                } catch (JSONException e) { /* skip this one */ }
            }
            return a.toString();
        }

        @JavascriptInterface
        public synchronized String open(String name, String mime) {
            name = name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_");
            Saving s = new Saving();
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    v.put("relative_path", Environment.DIRECTORY_PICTURES + "/Shann Photo Studio");
                    v.put("is_pending", 1);
                    s.uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                    if (s.uri == null) return "";
                    s.out = getContentResolver().openOutputStream(s.uri);
                } else {
                    if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                        requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, STORAGE);
                        return "ask";
                    }
                    File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES), "Shann Photo Studio");
                    dir.mkdirs();
                    int dot = name.lastIndexOf('.');
                    s.file = new File(dir, name);
                    for (int n = 1; s.file.exists(); n++) s.file = new File(dir, name.substring(0, dot) + " (" + n + ")" + name.substring(dot));
                    s.out = new FileOutputStream(s.file);
                }
            } catch (IOException e) {
                return "";
            } catch (RuntimeException e) {
                return "";
            }
            if (s.out == null) return "";
            String id = "f" + next++;
            open.put(id, s);
            return id;
        }

        @JavascriptInterface
        public synchronized boolean append(String id, String base64) {
            Saving s = open.get(id);
            if (s == null) return false;
            try {
                s.out.write(Base64.decode(base64, Base64.DEFAULT));
                return true;
            } catch (IOException e) {
                return false;
            }
        }

        @JavascriptInterface
        public synchronized boolean close(String id, boolean keep) {
            Saving s = open.remove(id);
            if (s == null) return false;
            try {
                s.out.close();
            } catch (IOException e) {
                keep = false;
            }
            if (s.uri != null) {
                if (keep) {
                    ContentValues v = new ContentValues();
                    v.put("is_pending", 0);
                    getContentResolver().update(s.uri, v, null, null);
                } else getContentResolver().delete(s.uri, null, null);
            } else if (keep) MediaScannerConnection.scanFile(MainActivity.this, new String[]{s.file.getPath()}, null, null);
            else s.file.delete();
            return keep;
        }
    }
}
