# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Kivity App - Optimized ProGuard Rules for Production

# ========================================
# General Android Optimizations
# ========================================

# Keep line numbers for debugging stack traces
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# Keep annotations
-keepattributes *Annotation*

# Keep generic signature for reflection
-keepattributes Signature

# Keep exceptions
-keepattributes Exceptions

# ========================================
# Capacitor Framework Rules
# ========================================

# Keep Capacitor core classes
-keep class com.getcapacitor.** { *; }
-keepclassmembers class com.getcapacitor.** { *; }
-dontwarn com.getcapacitor.**

# Keep Capacitor plugins
-keep class com.capacitorjs.plugins.** { *; }
-keepclassmembers class com.capacitorjs.plugins.** { *; }

# Keep JavaScript Interface for WebView
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep WebView related classes
-keep class android.webkit.JavascriptInterface { *; }
-keepclassmembers class * extends android.webkit.WebViewClient {
    public void *(android.webkit.WebView, java.lang.String, android.graphics.Bitmap);
    public boolean *(android.webkit.WebView, java.lang.String);
}
-keepclassmembers class * extends android.webkit.WebChromeClient {
    public void *(android.webkit.WebView, java.lang.String);
}

# ========================================
# Firebase Rules
# ========================================

# Keep Firebase classes
-keep class com.google.firebase.** { *; }
-keepclassmembers class com.google.firebase.** { *; }
-dontwarn com.google.firebase.**

# Firebase Firestore
-keep class com.google.firestore.** { *; }
-keepnames class com.google.firestore.** { *; }

# Firebase Auth
-keep class com.google.android.gms.auth.** { *; }

# Firebase Analytics
-keep class com.google.android.gms.measurement.** { *; }

# ========================================
# AndroidX Rules
# ========================================

# Keep AndroidX classes
-keep class androidx.** { *; }
-keepclassmembers class androidx.** { *; }
-dontwarn androidx.**

# Keep Support Library classes
-keep class android.support.** { *; }
-dontwarn android.support.**

# ========================================
# React & JavaScript Optimizations
# ========================================

# Keep JavaScript interface methods
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep JSON parsing classes
-keep class org.json.** { *; }
-keepclassmembers class org.json.** { *; }

# ========================================
# Gson & JSON Rules (if used)
# ========================================

-keepattributes Signature
-keepattributes *Annotation*
-dontwarn sun.misc.**

-keep class com.google.gson.** { *; }
-keep class * implements com.google.gson.TypeAdapterFactory
-keep class * implements com.google.gson.JsonSerializer
-keep class * implements com.google.gson.JsonDeserializer

# ========================================
# Networking & OkHttp Rules
# ========================================

# OkHttp
-dontwarn okhttp3.**
-dontwarn okio.**
-keep class okhttp3.** { *; }
-keep interface okhttp3.** { *; }

# ========================================
# Performance Optimizations
# ========================================

# Optimize and inline methods
-optimizations !code/simplification/arithmetic,!code/simplification/cast,!field/*,!class/merging/*
-optimizationpasses 5
-allowaccessmodification
-dontpreverify

# Remove logging in production
-assumenosideeffects class android.util.Log {
    public static *** d(...);
    public static *** v(...);
    public static *** i(...);
}

# ========================================
# Keep Application Entry Points
# ========================================

# Keep main activity
-keep public class app.kivity.mobile.MainActivity { *; }

# Keep all activities, services, and receivers
-keep public class * extends android.app.Activity
-keep public class * extends android.app.Service
-keep public class * extends android.content.BroadcastReceiver
-keep public class * extends android.content.ContentProvider

# ========================================
# Debugging Support
# ========================================

# Print mapping to build/outputs/mapping/release/mapping.txt
-printmapping build/outputs/mapping/release/mapping.txt
-verbose

# ========================================
# Native Methods
# ========================================

# Keep native methods
-keepclasseswithmembernames class * {
    native <methods>;
}

# ========================================
# Parcelable & Serializable
# ========================================

# Keep Parcelable implementations
-keep class * implements android.os.Parcelable {
    public static final android.os.Parcelable$Creator *;
}

# Keep Serializable classes
-keepnames class * implements java.io.Serializable
-keepclassmembers class * implements java.io.Serializable {
    static final long serialVersionUID;
    private static final java.io.ObjectStreamField[] serialPersistentFields;
    !static !transient <fields>;
    private void writeObject(java.io.ObjectOutputStream);
    private void readObject(java.io.ObjectInputStream);
    java.lang.Object writeReplace();
    java.lang.Object readResolve();
}
