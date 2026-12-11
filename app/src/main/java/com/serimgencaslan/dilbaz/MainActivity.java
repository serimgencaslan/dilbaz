package com.serimgencaslan.dilbaz;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.widget.FrameLayout;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;

import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.Locale;

public class MainActivity extends Activity {

    private static final int REQ_SPEECH = 41;
    private static final int REQ_NOTIF = 42;
    private static final String NOTIF_PERMISSION = "android.permission.POST_NOTIFICATIONS";

    private WebView webView;
    private FrameLayout root;
    private OnBackInvokedCallback backCallback;
    private TextToSpeech tts;
    private volatile int ttsState = 0;          // 0: hazırlanıyor, 1: hazır, 2: İngilizce ses yok, 3: motor yok
    private volatile String pendingSpeak = null; // motor hazır olmadan gelen ilk ses
    private SharedPreferences prefs;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences(ReminderReceiver.PREFS, Context.MODE_PRIVATE);

        webView = new WebView(this);
        webView.setBackgroundColor(0xFFF4F1FF);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        // Sıralama için: uygulama içindeki sayfanın Firebase'e istek atabilmesi
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);

        webView.setWebViewClient(new WebViewClient());
        webView.addJavascriptInterface(new Bridge(), "Native");

        // Android 15+ uygulamayı ekranın kenarına kadar çizer: içeriği durum ve
        // gezinme çubuklarının altında kalmayacak şekilde içeri al.
        root = new FrameLayout(this);
        root.setBackgroundColor(0xFFF4F1FF);
        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets b = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(b.left, b.top, b.right, b.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);
        applyBars(false);

        // Android 13+ geri hareketi (Android 16'da onBackPressed artık çağrılmıyor)
        if (Build.VERSION.SDK_INT >= 33) {
            backCallback = this::handleBack;
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, backCallback);
        }

        tts = new TextToSpeech(this, status -> {
            if (status != TextToSpeech.SUCCESS) {
                ttsState = 3;
                return;
            }
            // ABD İngilizcesi yoksa İngiliz, o da yoksa genel İngilizce dene
            int r = tts.setLanguage(Locale.US);
            if (r < 0) r = tts.setLanguage(Locale.UK);
            if (r < 0) r = tts.setLanguage(Locale.ENGLISH);
            tts.setSpeechRate(0.9f);
            ttsState = r >= 0 ? 1 : 2;
            String p = pendingSpeak;
            pendingSpeak = null;
            if (ttsState == 1 && p != null) speakNow(p);
        });

        ReminderReceiver.schedule(this);

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl("file:///android_asset/www/index.html");
        }
    }

    private void speakNow(String text) {
        Bundle params = new Bundle();
        params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, 1.0f);
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, params, "word");
    }

    private void js(final String code) {
        runOnUiThread(() -> webView.evaluateJavascript(code, null));
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        webView.saveState(outState);
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        handleBack();
    }

    /** Önce sayfaya sor (pencere/ekran kapatma); sayfa işlemezse uygulamadan çık. */
    private void handleBack() {
        webView.evaluateJavascript("(window.handleBack && window.handleBack()) ? 'yes' : 'no'", value -> {
            if (value == null || !value.contains("yes")) {
                finish();
            }
        });
    }

    @SuppressWarnings("deprecation")
    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQ_SPEECH) return;
        if (resultCode == RESULT_OK && data != null) {
            ArrayList<String> results = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            JSONArray arr = new JSONArray();
            if (results != null) {
                for (String r : results) arr.put(r);
            }
            js("window.__speech && window.__speech(" + arr.toString() + ")");
        } else {
            js("window.__speechErr && window.__speechErr('no-speech')");
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        webView.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        webView.onResume();
    }

    @Override
    protected void onDestroy() {
        if (Build.VERSION.SDK_INT >= 33 && backCallback != null) {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backCallback);
        }
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        webView.destroy();
        super.onDestroy();
    }

    @SuppressWarnings("deprecation")
    private void applyBars(boolean dark) {
        int c = dark ? 0xFF12142F : 0xFFF4F1FF;
        Window w = getWindow();
        if (root != null) root.setBackgroundColor(c);
        if (webView != null) webView.setBackgroundColor(c);
        if (Build.VERSION.SDK_INT < 35) {
            // Android 15 öncesi: çubukların rengi pencere ayarıyla verilir
            w.setStatusBarColor(c);
            w.setNavigationBarColor(c);
        }
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController ic = w.getInsetsController();
            if (ic != null) {
                int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                ic.setSystemBarsAppearance(dark ? 0 : light, light);
            }
        } else {
            View d = w.getDecorView();
            int f = d.getSystemUiVisibility();
            int light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            d.setSystemUiVisibility(dark ? (f & ~light) : (f | light));
        }
    }

    /** JavaScript tarafından çağrılan köprü. */
    private class Bridge {
        /** Durum ve gezinme çubuğunu uygulama temasına uydurur. */
        @JavascriptInterface
        public void setTheme(final boolean dark) {
            runOnUiThread(() -> applyBars(dark));
        }

        /** true: çalındı ya da motor hazır olunca çalınacak; false: İngilizce ses yok. */
        @JavascriptInterface
        public boolean speak(String text) {
            if (tts == null || text == null) return false;
            if (ttsState == 0) {
                pendingSpeak = text;
                return true;
            }
            if (ttsState != 1) return false;
            speakNow(text);
            return true;
        }

        @JavascriptInterface
        public String ttsStatus() {
            return ttsState == 1 ? "ok" : ttsState == 0 ? "loading" : ttsState == 2 ? "no-voice" : "no-engine";
        }

        /** Telefonun ses paketi kurulum ekranını açar. */
        @JavascriptInterface
        public void installVoice() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA));
                } catch (ActivityNotFoundException e) {
                    js("window.A && A.toast('Ayarlar > Metin okuma bölümünden İngilizce ses ekleyin', 'blue')");
                }
            });
        }

        @JavascriptInterface
        public void vibrate(int ms) {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (v != null && v.hasVibrator()) {
                v.vibrate(VibrationEffect.createOneShot(Math.max(1, ms), VibrationEffect.DEFAULT_AMPLITUDE));
            }
        }

        @JavascriptInterface
        public void shareText(final String text) {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(i, "Paylaş"));
            });
        }

        @JavascriptInterface
        public void shareImage(final String base64Png, final String text) {
            runOnUiThread(() -> {
                try {
                    byte[] data = Base64.decode(base64Png, Base64.DEFAULT);
                    File dir = new File(getCacheDir(), ShareProvider.DIR);
                    if (!dir.exists() && !dir.mkdirs()) return;
                    File f = new File(dir, "kelime-avcisi.png");
                    FileOutputStream out = new FileOutputStream(f);
                    out.write(data);
                    out.close();
                    Uri uri = Uri.parse("content://" + ShareProvider.AUTHORITY + "/kelime-avcisi.png");
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("image/png");
                    i.putExtra(Intent.EXTRA_STREAM, uri);
                    if (text != null) i.putExtra(Intent.EXTRA_TEXT, text);
                    i.setClipData(ClipData.newRawUri("Dilbaz", uri));
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(i, "Paylaş"));
                } catch (Exception e) {
                    js("window.A && A.toast('Paylaşılamadı', 'blue')");
                }
            });
        }

        @JavascriptInterface
        public void startListening(final String lang) {
            runOnUiThread(() -> {
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang == null ? "en-US" : lang);
                i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
                i.putExtra(RecognizerIntent.EXTRA_PROMPT, "İngilizcesini söyle");
                try {
                    startActivityForResult(i, REQ_SPEECH);
                } catch (ActivityNotFoundException e) {
                    js("window.__speechErr && window.__speechErr('desteklenmiyor')");
                }
            });
        }

        /** Meydan okuma kodunu yapıştırmak için panodaki metni döndürür. */
        @JavascriptInterface
        public String readClipboard() {
            try {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm == null || !cm.hasPrimaryClip()) return "";
                ClipData clip = cm.getPrimaryClip();
                if (clip == null || clip.getItemCount() == 0) return "";
                CharSequence t = clip.getItemAt(0).coerceToText(MainActivity.this);
                return t == null ? "" : t.toString();
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void setReminder(boolean enabled, int hour, int minute) {
            prefs.edit().putBoolean("remind", enabled).putInt("hour", hour).putInt("minute", minute).apply();
            ReminderReceiver.schedule(MainActivity.this);
        }

        @JavascriptInterface
        public void setDailyState(String lastGoalDay, int streak) {
            prefs.edit().putString("goalDay", lastGoalDay == null ? "" : lastGoalDay).putInt("streak", streak).apply();
        }

        @JavascriptInterface
        public void requestNotifPermission() {
            if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(NOTIF_PERMISSION) != PackageManager.PERMISSION_GRANTED) {
                runOnUiThread(() -> requestPermissions(new String[]{NOTIF_PERMISSION}, REQ_NOTIF));
            }
        }
    }
}
