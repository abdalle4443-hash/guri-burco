package com.guri.burco;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import android.content.SharedPreferences;
import java.io.File;
import java.io.FileOutputStream;
import java.io.RandomAccessFile;

/**
 * GURI main activity.
 *
 * Photo picking is NATIVE (GuriNative.pickPhotos): Android opens the picker,
 * decodes each photo sampled to ~1600px and compresses to JPEG. Decoding a
 * full-resolution photo inside the WebView white-screened low-RAM phones
 * (Galaxy F04), even with createImageBitmap resize options — so the WebView
 * never sees originals.
 *
 * v8: JPEGs return as small base64 CHUNKS (48K chars) via
 * window.__guriPhotoChunk. v7 sent each whole photo as one ~660KB data-URL
 * in a single evaluateJavascript; on the user's Galaxy that failed with a
 * masked "Script error." and no photo arrived. Every script is now tiny,
 * and the wrapper forwards the real JS error to window.__guriPhotoError.
 */
public class MainActivity extends BridgeActivity {

    private static final int PICK_PHOTOS_REQUEST = 4711;
    private static final int MAX_SIDE = 1600;
    private static final int MAX_BYTES = 500_000;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (savedInstanceState == null && !prefs().getString("state", "idle").startsWith("ready")) setState("idle");
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            WebSettings settings = webView.getSettings();
            // Geolocation (v5): manifest permissions + this setting.
            settings.setGeolocationEnabled(true);
            settings.setGeolocationDatabasePath(getFilesDir().getPath());
            webView.addJavascriptInterface(new PhotoBridge(), "GuriNative");
        }
    }

    // v9: results are stored on disk and PULLED by JS, so they survive Android
    // recreating the app while the gallery is open. No evaluateJavascript.
    private static volatile boolean busy = false;

    private SharedPreferences prefs() { return getSharedPreferences("guri_photos", MODE_PRIVATE); }
    private void setState(String s) { prefs().edit().putString("state", s).commit(); }
    private File photoFile(int i) { return new File(getCacheDir(), "guri-pick-" + i + ".jpg"); }

    public class PhotoBridge {
        @JavascriptInterface
        public void pickPhotos(int maxCount) {
            prefs().edit().putInt("max", Math.max(1, maxCount)).putString("state", "picking").commit();
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("image/*");
                    if (maxCount > 1) intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    startActivityForResult(intent, PICK_PHOTOS_REQUEST);
                } catch (Exception e) {
                    setState("error");
                }
            });
        }

        @JavascriptInterface
        public String photoState() {
            String s = prefs().getString("state", "idle");
            return s.equals("working") && !busy ? "error" : s;
        }

        /** Base64 of one 36000-byte slice; "" past the end. */
        @JavascriptInterface
        public String photoChunk(int index, int seq) {
            try (RandomAccessFile f = new RandomAccessFile(photoFile(index), "r")) {
                long from = 36000L * seq;
                if (from >= f.length()) return "";
                byte[] buf = new byte[(int) Math.min(36000L, f.length() - from)];
                f.seek(from);
                f.readFully(buf);
                return Base64.encodeToString(buf, Base64.NO_WRAP);
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void clearPhotos() {
            for (int i = 0; i < 12; i++) photoFile(i).delete();
            setState("idle");
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode != PICK_PHOTOS_REQUEST) {
            super.onActivityResult(requestCode, resultCode, data);
            return;
        }
        int max = Math.min(12, prefs().getInt("max", 1));
        List<Uri> uris = new ArrayList<>();
        if (resultCode == Activity.RESULT_OK && data != null) {
            ClipData clip = data.getClipData();
            if (clip != null) {
                for (int i = 0; i < clip.getItemCount() && uris.size() < max; i++) uris.add(clip.getItemAt(i).getUri());
            } else if (data.getData() != null) {
                uris.add(data.getData());
            }
        }
        if (uris.isEmpty()) {
            setState("idle");
            return;
        }
        busy = true;
        setState("working");
        new Thread(() -> {
            int saved = 0;
            for (Uri uri : uris) {
                try (FileOutputStream out = new FileOutputStream(photoFile(saved))) {
                    out.write(processPhoto(uri));
                    saved++;
                } catch (Exception | OutOfMemoryError e) {
                    // skip this photo, keep the others
                }
            }
            setState(saved > 0 ? "ready:" + saved : "error");
            busy = false;
        }).start();
    }

    /** Sampled decode to ~1600px, EXIF rotation, JPEG bytes <= ~500KB. */
    private byte[] processPhoto(Uri uri) throws Exception {
        BitmapFactory.Options bounds = new BitmapFactory.Options();
        bounds.inJustDecodeBounds = true;
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            if (in == null) throw new Exception("no stream");
            BitmapFactory.decodeStream(in, null, bounds);
        }
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) throw new Exception("not an image");

        int sample = 1;
        while (bounds.outWidth / (sample * 2) >= MAX_SIDE || bounds.outHeight / (sample * 2) >= MAX_SIDE) {
            sample *= 2;
        }
        BitmapFactory.Options opts = new BitmapFactory.Options();
        opts.inSampleSize = sample;
        Bitmap bitmap;
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            if (in == null) throw new Exception("no stream");
            bitmap = BitmapFactory.decodeStream(in, null, opts);
        }
        if (bitmap == null) throw new Exception("decode failed");

        bitmap = applyExifRotation(uri, bitmap);
        bitmap = scaleToMaxSide(bitmap, MAX_SIDE);

        int quality = 80;
        byte[] jpeg = compress(bitmap, quality);
        while (jpeg.length > MAX_BYTES && quality > 45) {
            quality -= 12;
            jpeg = compress(bitmap, quality);
        }
        if (jpeg.length > MAX_BYTES) {
            Bitmap smaller = scaleToMaxSide(bitmap, 1100);
            if (smaller != bitmap) bitmap.recycle();
            bitmap = smaller;
            jpeg = compress(bitmap, 70);
        }
        bitmap.recycle();
        return jpeg;
    }

    private byte[] compress(Bitmap bitmap, int quality) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        bitmap.compress(Bitmap.CompressFormat.JPEG, quality, out);
        return out.toByteArray();
    }

    private Bitmap scaleToMaxSide(Bitmap bitmap, int maxSide) {
        int w = bitmap.getWidth();
        int h = bitmap.getHeight();
        int longest = Math.max(w, h);
        if (longest <= maxSide) return bitmap;
        float scale = (float) maxSide / longest;
        Bitmap scaled = Bitmap.createScaledBitmap(
            bitmap, Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)), true);
        if (scaled != bitmap) bitmap.recycle();
        return scaled;
    }

    private Bitmap applyExifRotation(Uri uri, Bitmap bitmap) {
        if (Build.VERSION.SDK_INT < 24) return bitmap;
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            if (in == null) return bitmap;
            ExifInterface exif = new ExifInterface(in);
            int orientation = exif.getAttributeInt(
                ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
            int degrees = 0;
            if (orientation == ExifInterface.ORIENTATION_ROTATE_90) degrees = 90;
            else if (orientation == ExifInterface.ORIENTATION_ROTATE_180) degrees = 180;
            else if (orientation == ExifInterface.ORIENTATION_ROTATE_270) degrees = 270;
            if (degrees == 0) return bitmap;
            Matrix matrix = new Matrix();
            matrix.postRotate(degrees);
            Bitmap rotated = Bitmap.createBitmap(bitmap, 0, 0, bitmap.getWidth(), bitmap.getHeight(), matrix, true);
            if (rotated != bitmap) bitmap.recycle();
            return rotated;
        } catch (Exception e) {
            return bitmap;
        }
    }
}
