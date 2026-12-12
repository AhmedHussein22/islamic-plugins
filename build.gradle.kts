import org.jetbrains.intellij.platform.gradle.IntelliJPlatformType
import org.jetbrains.intellij.platform.gradle.extensions.IntelliJPlatformDependenciesExtension
import org.jetbrains.intellij.platform.gradle.extensions.IntelliJPlatformExtension
import org.jetbrains.intellij.platform.gradle.extensions.intellijPlatform
import org.jetbrains.kotlin.gradle.dsl.KotlinJvmProjectExtension

plugins {
    kotlin("jvm") version "2.3.21" apply false
    id("org.jetbrains.intellij.platform") version "2.13.1" apply false
}

configure(listOf(project(":android-studio:dua"), project(":android-studio:adhkar"))) {
    apply(plugin = "org.jetbrains.kotlin.jvm")
    apply(plugin = "org.jetbrains.intellij.platform")

    group = "dev.islamicplugins"
    version = "0.1.0"
    val androidStudioVersion = "2026.2.3.6"
    val studioPath = providers.gradleProperty("studioPath").orNull

    repositories {
        mavenCentral()
        intellijPlatform { defaultRepositories() }
    }

    dependencies {
        (this as ExtensionAware).extensions.configure<IntelliJPlatformDependenciesExtension> {
            if (studioPath != null) local(studioPath) else androidStudio(androidStudioVersion)
            pluginVerifier()
        }
        add("testImplementation", "junit:junit:4.13.2")
    }

    extensions.configure<KotlinJvmProjectExtension> {
        jvmToolchain(25)
        sourceSets.named("main") { kotlin.srcDir(rootProject.file("android-studio/shared/main")) }
        sourceSets.named("test") { kotlin.srcDir(rootProject.file("android-studio/shared/test")) }
    }

    tasks.named<ProcessResources>("processResources") {
        from(rootProject.file("content/${project.name}.tsv")) { rename { "reminders.tsv" } }
        if (project.name == "dua") from(rootProject.file("content/TANZIL-NOTICE.txt"))
    }

    extensions.configure<IntelliJPlatformExtension> {
        buildSearchableOptions = false
        pluginConfiguration {
            ideaVersion {
                sinceBuild = "262"
                untilBuild = "262.*"
            }
        }
        pluginVerification {
            ides {
                if (studioPath != null) local(studioPath)
                else create(IntelliJPlatformType.AndroidStudio, androidStudioVersion)
            }
        }
    }
}
