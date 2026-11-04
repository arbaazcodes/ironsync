# Error Prone's compile-time annotation references the JDK compiler model.
# AndroidX Test bundles the annotation, but it is never used on-device.
# Keep this suppression confined to the test APK, not the application.
-dontwarn javax.lang.model.element.Modifier

# AndroidJUnitRunner discovers test classes and methods by reflection.
-keep class com.ironsync.app.AndroidReleaseTest { *; }
