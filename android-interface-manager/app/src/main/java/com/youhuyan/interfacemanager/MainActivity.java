package com.youhuyan.interfacemanager;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.text.Editable;
import android.text.TextWatcher;
import android.text.util.Linkify;
import android.text.method.LinkMovementMethod;
import android.view.Gravity;
import android.view.View;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    private static final String HOME_DATA_URL = "https://huqingci1234.github.io/resource-hub/interface-library/data.json";
    private static final String APPROVED_URL = "https://br-late-resonance-bexbdj4j-tgcollector.compute.c-9.us-east-2.aws.neon.tech/resources";
    private static final String ADMIN_URL = "https://huqingci1234.github.io/resource-hub/telegram-review.html";

    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private LinearLayout root;
    private LinearLayout header;
    private LinearLayout searchRow;
    private FrameLayout contentFrame;
    private EditText searchBox;
    private TextView statusText;
    private Button homeButton;
    private Button adminButton;
    private WebView adminWebView;
    private JSONArray approvedResources = new JSONArray();
    private JSONObject interfaceData = new JSONObject();
    private boolean loading = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(12, 27, 48));
        getWindow().setNavigationBarColor(Color.rgb(12, 27, 48));
        buildShell();
        showHome();
        loadData();
    }

    private void buildShell() {
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.rgb(244, 246, 249));

        header = new LinearLayout(this);
        header.setOrientation(LinearLayout.VERTICAL);
        header.setPadding(dp(16), dp(12), dp(16), dp(12));
        header.setBackgroundColor(Color.rgb(12, 27, 48));

        TextView title = new TextView(this);
        title.setText("尤湖沿科技");
        title.setTextColor(Color.WHITE);
        title.setTextSize(21);
        title.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        header.addView(title);

        TextView subtitle = new TextView(this);
        subtitle.setText("资源分享 · 联合更新与维护");
        subtitle.setTextColor(Color.rgb(177, 197, 222));
        subtitle.setTextSize(12);
        LinearLayout.LayoutParams subtitleParams = new LinearLayout.LayoutParams(-1, -2);
        subtitleParams.topMargin = dp(2);
        header.addView(subtitle, subtitleParams);

        LinearLayout tabs = new LinearLayout(this);
        tabs.setOrientation(LinearLayout.HORIZONTAL);
        tabs.setPadding(0, dp(10), 0, 0);
        homeButton = makeButton("资源首页", true);
        adminButton = makeButton("管理审核", false);
        tabs.addView(homeButton, new LinearLayout.LayoutParams(0, dp(42), 1));
        LinearLayout.LayoutParams adminParams = new LinearLayout.LayoutParams(0, dp(42), 1);
        adminParams.leftMargin = dp(8);
        tabs.addView(adminButton, adminParams);
        header.addView(tabs);
        root.addView(header);

        searchRow = new LinearLayout(this);
        searchRow.setOrientation(LinearLayout.HORIZONTAL);
        searchRow.setGravity(Gravity.CENTER_VERTICAL);
        searchRow.setPadding(dp(12), dp(10), dp(12), dp(8));
        searchBox = new EditText(this);
        searchBox.setSingleLine(true);
        searchBox.setTextSize(15);
        searchBox.setHint("搜索资源名称、分类或介绍");
        searchBox.setPadding(dp(12), 0, dp(12), 0);
        searchBox.setBackground(roundRect(Color.WHITE, Color.rgb(220, 226, 234), dp(10)));
        searchRow.addView(searchBox, new LinearLayout.LayoutParams(0, dp(44), 1));
        Button refresh = makeButton("刷新", false);
        LinearLayout.LayoutParams refreshParams = new LinearLayout.LayoutParams(dp(68), dp(44));
        refreshParams.leftMargin = dp(8);
        searchRow.addView(refresh, refreshParams);
        root.addView(searchRow);

        contentFrame = new FrameLayout(this);
        root.addView(contentFrame, new LinearLayout.LayoutParams(-1, 0, 1));

        statusText = new TextView(this);
        statusText.setText("正在准备资源…");
        statusText.setTextColor(Color.rgb(102, 112, 133));
        statusText.setTextSize(11);
        statusText.setPadding(dp(14), dp(6), dp(14), dp(8));
        root.addView(statusText);

        homeButton.setOnClickListener(v -> showHome());
        adminButton.setOnClickListener(v -> showAdmin());
        refresh.setOnClickListener(v -> loadData());
        searchBox.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
            @Override public void onTextChanged(CharSequence s, int start, int before, int count) {
                if (adminWebView == null || adminWebView.getVisibility() != View.VISIBLE) renderHome();
            }
            @Override public void afterTextChanged(Editable s) {}
        });
        setContentView(root);
    }

    private Button makeButton(String text, boolean selected) {
        Button button = new Button(this);
        button.setText(text);
        button.setTextSize(13);
        button.setAllCaps(false);
        button.setTextColor(Color.WHITE);
        button.setPadding(dp(8), 0, dp(8), 0);
        button.setBackground(roundRect(
            selected ? Color.rgb(44, 104, 202) : Color.rgb(37, 54, 79),
            Color.TRANSPARENT, dp(10)));
        return button;
    }

    private GradientDrawable roundRect(int fill, int stroke, int radius) {
        GradientDrawable drawable = new GradientDrawable();
        drawable.setColor(fill);
        drawable.setCornerRadius(radius);
        if (stroke != Color.TRANSPARENT) drawable.setStroke(dp(1), stroke);
        return drawable;
    }

    private void updateTabs(boolean home) {
        homeButton.setBackground(roundRect(home ? Color.rgb(44,104,202) : Color.rgb(37,54,79), Color.TRANSPARENT, dp(10)));
        adminButton.setBackground(roundRect(home ? Color.rgb(37,54,79) : Color.rgb(44,104,202), Color.TRANSPARENT, dp(10)));
    }

    private void showHome() {
        updateTabs(true);
        searchRow.setVisibility(View.VISIBLE);
        if (adminWebView != null) adminWebView.setVisibility(View.GONE);
        renderHome();
    }

    private void showAdmin() {
        updateTabs(false);
        searchRow.setVisibility(View.GONE);
        if (adminWebView == null) {
            adminWebView = new WebView(this);
            WebSettings settings = adminWebView.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(false);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            adminWebView.setWebChromeClient(new WebChromeClient());
            adminWebView.setWebViewClient(new WebViewClient() {
                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    Uri uri = request.getUrl();
                    String host = uri.getHost() == null ? "" : uri.getHost();
                    if ("huqingci1234.github.io".equals(host)) return false;
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) {}
                    return true;
                }
            });
            adminWebView.loadUrl(ADMIN_URL);
        }
        contentFrame.removeAllViews();
        adminWebView.setVisibility(View.VISIBLE);
        contentFrame.addView(adminWebView, new FrameLayout.LayoutParams(-1, -1));
    }

    private void loadData() {
        if (loading) return;
        loading = true;
        statusText.setText("正在从尤湖沿资源库同步…");
        io.execute(() -> {
            // Load the GitHub-hosted resource catalogue and the reviewed Neon feed
            // independently. A temporary failure of the optional feed must never
            // prevent the main catalogue from appearing.
            JSONObject newInterface = null;
            JSONArray newApproved = null;
            String homeError = null;
            String approvedError = null;
            try {
                newInterface = fetchJson(HOME_DATA_URL);
            } catch (Exception error) {
                homeError = error.getClass().getSimpleName() + ": " + error.getMessage();
            }
            try {
                newApproved = fetchArray(APPROVED_URL);
            } catch (Exception error) {
                approvedError = error.getClass().getSimpleName() + ": " + error.getMessage();
            }
            final JSONObject loadedInterface = newInterface;
            final JSONArray loadedApproved = newApproved;
            final String catalogueError = homeError;
            final String feedError = approvedError;
            runOnUiThread(() -> {
                if (loadedInterface != null) interfaceData = loadedInterface;
                if (loadedApproved != null) approvedResources = loadedApproved;
                loading = false;
                if (loadedInterface != null && loadedApproved != null) {
                    statusText.setText("资源已更新 · " + approvedResources.length() + " 条审核资源");
                } else if (interfaceData.length() > 0) {
                    statusText.setText("基础资源已加载；审核资源暂不可用，点击刷新可重试。");
                } else {
                    statusText.setText("资源连接失败，点击刷新重试。");
                }
                if (adminWebView == null || adminWebView.getVisibility() != View.VISIBLE) {
                    if (interfaceData.length() == 0) {
                        String detail = "资源目录：" + (catalogueError == null ? "未返回数据" : catalogueError)
                            + "\\n审核资源：" + (feedError == null ? "未返回数据" : feedError);
                        showLoadError(detail);
                    } else {
                        renderHome();
                    }
                }
            });
        });
    }

    private JSONObject fetchJson(String address) throws Exception {
        String body = download(address);
        return new JSONObject(body);
    }

    private JSONArray fetchArray(String address) throws Exception {
        String body = download(address);
        return new JSONArray(body);
    }

    private String download(String address) throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(address).openConnection();
        connection.setRequestMethod("GET");
        connection.setConnectTimeout(12000);
        connection.setReadTimeout(18000);
        connection.setRequestProperty("Accept", "application/json");
        connection.setRequestProperty("User-Agent", "YouhuyanResourceHub/1.0");
        try {
            int code = connection.getResponseCode();
            if (code < 200 || code >= 300) throw new IllegalStateException("HTTP " + code);
            try (InputStream input = connection.getInputStream();
                 ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[8192];
                int count;
                while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
                return output.toString(StandardCharsets.UTF_8.name());
            }
        } finally {
            connection.disconnect();
        }
    }

    private void renderHome() {
        if (contentFrame == null || (adminWebView != null && adminWebView.getVisibility() == View.VISIBLE)) return;
        contentFrame.removeAllViews();
        ScrollView scroll = new ScrollView(this);
        LinearLayout list = new LinearLayout(this);
        list.setOrientation(LinearLayout.VERTICAL);
        list.setPadding(dp(12), dp(4), dp(12), dp(18));
        scroll.addView(list);

        String query = searchBox == null ? "" : searchBox.getText().toString().trim().toLowerCase();
        ArrayList<JSONObject> approved = new ArrayList<>();
        for (int i = 0; i < approvedResources.length(); i++) {
            JSONObject item = approvedResources.optJSONObject(i);
            if (item == null) continue;
            String searchable = (item.optString("title") + " " + item.optString("category") + " " + item.optString("description")).toLowerCase();
            if (query.isEmpty() || searchable.contains(query)) approved.add(item);
        }
        Collections.sort(approved, (a, b) -> b.optString("date").compareTo(a.optString("date")));

        if (!approved.isEmpty()) {
            addSectionTitle(list, "最新审核资源");
            for (JSONObject item : approved) addApprovedCard(list, item);
        }

        JSONArray categories = interfaceData.optJSONArray("categories");
        boolean hasCategoryResults = false;
        if (categories != null) {
            for (int i = 0; i < categories.length(); i++) {
                JSONObject category = categories.optJSONObject(i);
                if (category == null) continue;
                String name = category.optString("title", "资源分类");
                String content = category.optString("content", "");
                if (!query.isEmpty() && !(name + " " + content).toLowerCase().contains(query)) continue;
                hasCategoryResults = true;
                addCategoryCard(list, name, content);
            }
        }

        if (approved.isEmpty() && !hasCategoryResults) {
            TextView empty = makeText(query.isEmpty() ? "暂时没有可显示的资源，请点击刷新。" : "没有找到匹配的资源。", 14, Color.rgb(102,112,133));
            empty.setPadding(dp(12), dp(22), dp(12), dp(22));
            list.addView(empty);
        }
        contentFrame.addView(scroll, new FrameLayout.LayoutParams(-1, -1));
    }

    private void addSectionTitle(LinearLayout parent, String value) {
        TextView title = makeText(value, 18, Color.rgb(31, 41, 55));
        title.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        title.setPadding(dp(3), dp(12), dp(3), dp(8));
        parent.addView(title);
    }

    private void addApprovedCard(LinearLayout parent, JSONObject item) {
        LinearLayout card = makeCard(parent);
        TextView date = makeText(item.optString("release_date", item.optString("date")), 11, Color.rgb(102,112,133));
        card.addView(date);
        TextView title = makeText(item.optString("title", "未命名资源"), 17, Color.rgb(218, 75, 30));
        title.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        LinearLayout.LayoutParams titleParams = new LinearLayout.LayoutParams(-1, -2);
        titleParams.topMargin = dp(4);
        card.addView(title, titleParams);
        TextView category = makeText(item.optString("category", "待分类"), 12, Color.rgb(40, 112, 80));
        category.setPadding(0, dp(3), 0, dp(5));
        card.addView(category);
        TextView description = makeText(stripTelegramLinks(item.optString("summary", item.optString("content", item.optString("description")))), 14, Color.rgb(52,64,84));
        description.setAutoLinkMask(Linkify.WEB_URLS);
        description.setLinkTextColor(Color.rgb(40,103,199));
        description.setMovementMethod(LinkMovementMethod.getInstance());
        card.addView(description);
        String url = item.optString("resource_url", item.optString("url", ""));
        if (url.startsWith("https://") || url.startsWith("http://")) {
            Button open = makeButton("打开资源地址", true);
            LinearLayout.LayoutParams buttonParams = new LinearLayout.LayoutParams(-1, dp(40));
            buttonParams.topMargin = dp(10);
            card.addView(open, buttonParams);
            open.setOnClickListener(v -> openExternal(url));
        }
        String noteText = item.optString("changelog", item.optString("code"));
        if (!noteText.isEmpty()) {
            TextView note = makeText("备注：" + noteText, 12, Color.rgb(102,112,133));
            card.addView(note);
        }
    }

    private void addCategoryCard(LinearLayout parent, String name, String raw) {
        LinearLayout card = makeCard(parent);
        TextView title = makeText(name, 17, Color.rgb(31,41,55));
        title.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        card.addView(title);
        String text = raw.replace("**", "").replaceAll("\\[\\[平台:(.*?)\\]\\]", "支持平台：$1");
        TextView body = makeText(stripTelegramLinks(text), 13, Color.rgb(52,64,84));
        body.setAutoLinkMask(Linkify.WEB_URLS);
        body.setLinkTextColor(Color.rgb(40,103,199));
        body.setMovementMethod(LinkMovementMethod.getInstance());
        LinearLayout.LayoutParams bodyParams = new LinearLayout.LayoutParams(-1, -2);
        bodyParams.topMargin = dp(7);
        card.addView(body, bodyParams);
    }

    private LinearLayout makeCard(LinearLayout parent) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(15), dp(13), dp(15), dp(14));
        card.setBackground(roundRect(Color.WHITE, Color.rgb(226,231,239), dp(14)));
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
        params.bottomMargin = dp(10);
        parent.addView(card, params);
        return card;
    }

    private TextView makeText(String value, int size, int color) {
        TextView text = new TextView(this);
        text.setText(value == null ? "" : value);
        text.setTextSize(size);
        text.setTextColor(color);
        text.setLineSpacing(dp(2), 1.0f);
        text.setTextIsSelectable(true);
        return text;
    }

    private String stripTelegramLinks(String value) {
        if (value == null) return "";
        return value.replaceAll("https?://t\\.me/\\S+", "[Telegram链接已隐藏]");
    }

    private void showLoadError(String detail) {
        contentFrame.removeAllViews();
        TextView error = makeText("资源加载失败，请检查网络后点击刷新。\n" + (detail == null ? "" : detail), 14, Color.rgb(153,53,41));
        error.setPadding(dp(18), dp(20), dp(18), dp(20));
        contentFrame.addView(error);
    }

    private void openExternal(String address) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(address))); }
        catch (Exception error) { Toast.makeText(this, "无法打开该地址", Toast.LENGTH_SHORT).show(); }
    }

    private int dp(int value) {
        return (int) (value * getResources().getDisplayMetrics().density + 0.5f);
    }

    @Override
    public void onBackPressed() {
        if (adminWebView != null && adminWebView.getVisibility() == View.VISIBLE) {
            if (adminWebView.canGoBack()) adminWebView.goBack();
            else showHome();
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (adminWebView != null) {
            adminWebView.stopLoading();
            adminWebView.destroy();
            adminWebView = null;
        }
        io.shutdownNow();
        super.onDestroy();
    }
}
