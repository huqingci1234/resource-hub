package com.youhuyan.interfacemanager;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.content.Intent;
import android.net.Uri;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;

public class MainActivity extends Activity {
    private WebView webView;
    private ProgressBar progress;
    private Button homeButton, adminButton;
    private static final String HOME_URL = "https://huqingci1234.github.io/resource-hub/";
    private static final String ADMIN_URL = "https://huqingci1234.github.io/resource-hub/interface-library/admin.html";

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(10, 18, 34));
        getWindow().setNavigationBarColor(Color.rgb(10, 18, 34));

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.rgb(10, 18, 34));

        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.VERTICAL);
        header.setPadding(dp(16), dp(10), dp(16), dp(10));
        header.setBackgroundColor(Color.rgb(15, 27, 49));

        TextView title = new TextView(this);
        title.setText("尤湖沿科技");
        title.setTextColor(Color.WHITE);
        title.setTextSize(20);
        title.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        header.addView(title);

        TextView subtitle = new TextView(this);
        subtitle.setText("资源分享 · 联合更新与维护");
        subtitle.setTextColor(Color.rgb(159, 184, 220));
        subtitle.setTextSize(11);
        header.addView(subtitle);

        LinearLayout tabs = new LinearLayout(this);
        tabs.setOrientation(LinearLayout.HORIZONTAL);
        tabs.setPadding(0, dp(9), 0, 0);
        homeButton = makeButton("资源首页", true);
        adminButton = makeButton("管理审核", false);
        tabs.addView(homeButton, new LinearLayout.LayoutParams(0, dp(38), 1));
        LinearLayout.LayoutParams second = new LinearLayout.LayoutParams(0, dp(38), 1);
        second.leftMargin = dp(8);
        tabs.addView(adminButton, second);
        header.addView(tabs);
        root.addView(header);

        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        root.addView(progress, new LinearLayout.LayoutParams(-1, dp(3)));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.WHITE);
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setAllowFileAccess(false);
        webView.getSettings().setAllowContentAccess(false);
        webView.getSettings().setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView view, int value) {
                progress.setProgress(value);
                progress.setVisibility(value >= 100 ? View.GONE : View.VISIBLE);
            }
        });
        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String host = uri.getHost() == null ? "" : uri.getHost();
                if ("huqingci1234.github.io".equals(host)) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) {}
                return true;
            }
        });
        root.addView(webView, new LinearLayout.LayoutParams(-1, 0, 1));
        setContentView(root);

        homeButton.setOnClickListener(v -> loadPage(HOME_URL, true));
        adminButton.setOnClickListener(v -> loadPage(ADMIN_URL, false));
        loadPage(HOME_URL, true);
    }

    private Button makeButton(String text, boolean selected) {
        Button b = new Button(this);
        b.setText(text);
        b.setTextSize(13);
        b.setAllCaps(false);
        b.setTextColor(Color.WHITE);
        GradientDrawable bg = new GradientDrawable();
        bg.setCornerRadius(dp(10));
        bg.setColor(selected ? Color.rgb(48, 104, 210) : Color.rgb(36, 52, 78));
        b.setBackground(bg);
        return b;
    }

    private void loadPage(String url, boolean home) {
        homeButton.setBackgroundTintList(android.content.res.ColorStateList.valueOf(
            home ? Color.rgb(48,104,210) : Color.rgb(36,52,78)));
        adminButton.setBackgroundTintList(android.content.res.ColorStateList.valueOf(
            home ? Color.rgb(36,52,78) : Color.rgb(48,104,210)));
        webView.loadUrl(url);
    }

    private int dp(int value) {
        return (int)(value * getResources().getDisplayMetrics().density + 0.5f);
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (webView != null) { webView.destroy(); webView = null; }
        super.onDestroy();
    }
}