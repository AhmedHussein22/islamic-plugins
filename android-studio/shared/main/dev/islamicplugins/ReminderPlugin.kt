package dev.islamicplugins

import com.intellij.ide.util.PropertiesComponent
import com.intellij.notification.Notification
import com.intellij.notification.NotificationType
import com.intellij.notification.impl.NotificationFullContent
import com.intellij.openapi.actionSystem.AnActionEvent
import com.intellij.openapi.actionSystem.ActionUpdateThread
import com.intellij.openapi.application.EDT
import com.intellij.openapi.components.Service
import com.intellij.openapi.components.service
import com.intellij.openapi.options.Configurable
import com.intellij.openapi.project.DumbAwareAction
import com.intellij.openapi.project.Project
import com.intellij.openapi.project.ProjectManager
import com.intellij.openapi.startup.ProjectActivity
import com.intellij.openapi.util.text.StringUtil
import com.intellij.openapi.wm.WindowManager
import java.awt.ComponentOrientation
import java.util.Properties
import javax.swing.JComboBox
import javax.swing.JComponent
import javax.swing.JLabel
import javax.swing.JPanel
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

private object Definition {
    private val properties = Properties().apply {
        val stream = checkNotNull(javaClass.getResourceAsStream("/reminder.properties"))
        stream.bufferedReader(Charsets.UTF_8).use { load(it) }
    }

    val title = checkNotNull(properties.getProperty("title"))
    private val key = checkNotNull(properties.getProperty("key"))
    val intervalKey = "$key.interval"
    val previousKey = "$key.previousId"
}

private val intervals = listOf(30, 60, 120, 0)
private const val defaultInterval = 60

@Service(Service.Level.APP)
internal class ReminderService(private val scope: CoroutineScope) {
    private val preferences get() = PropertiesComponent.getInstance()
    private val catalog by lazy {
        val stream = checkNotNull(javaClass.getResourceAsStream("/reminders.tsv"))
        stream.bufferedReader(Charsets.UTF_8).useLines { ReminderCatalog.parse(it) }
    }
    private var started = false
    private var timer: Job? = null

    fun start() {
        if (started) return
        started = true
        restartTimer()
    }

    fun interval(): Int = preferences.getInt(Definition.intervalKey, defaultInterval)
        .takeIf { it in intervals } ?: defaultInterval

    fun setInterval(minutes: Int) {
        preferences.setValue(Definition.intervalKey, minutes, defaultInterval)
        if (started) restartTimer()
    }

    private fun restartTimer() {
        timer?.cancel()
        timer = null
        val minutes = interval()
        if (minutes == 0) return

        timer = scope.launch(Dispatchers.EDT) {
            while (isActive) {
                delay(minutes * 60_000L)
                val windows = WindowManager.getInstance()
                val project = ProjectManager.getInstance().openProjects.firstOrNull {
                    !it.isDisposed && windows.getFrame(it)?.isActive == true
                }
                if (project != null) show(project)
            }
        }
    }

    fun show(project: Project) {
        if (project.isDisposed) return
        val reminder = catalog.next(preferences.getValue(Definition.previousKey))
        val (text, hint, source) = listOf(reminder.text, reminder.hint, reminder.source)
            .map(StringUtil::escapeXmlEntities)
        val content = "<div dir='rtl' align='right'>$text<br><b>$hint</b><br>$source</div>"
        ReminderNotification(content).notify(project)
        preferences.setValue(Definition.previousKey, reminder.id)
    }
}

private class ReminderNotification(content: String) :
    Notification(Definition.title, Definition.title, content, NotificationType.INFORMATION),
    NotificationFullContent

internal class StartReminders : ProjectActivity {
    override suspend fun execute(project: Project) {
        withContext(Dispatchers.EDT) { service<ReminderService>().start() }
    }
}

internal class ShowReminder : DumbAwareAction() {
    override fun getActionUpdateThread() = ActionUpdateThread.BGT

    override fun update(event: AnActionEvent) {
        event.presentation.isEnabled = event.project != null
    }

    override fun actionPerformed(event: AnActionEvent) {
        event.project?.let { service<ReminderService>().show(it) }
    }
}

internal class ReminderSettings : Configurable {
    private var intervalBox: JComboBox<String>? = null
    private val reminders get() = service<ReminderService>()

    override fun getDisplayName() = Definition.title

    override fun createComponent(): JComponent {
        val box = JComboBox(arrayOf("كل ٣٠ دقيقة", "كل ٦٠ دقيقة", "كل ١٢٠ دقيقة", "إيقاف التذكير"))
        intervalBox = box
        reset()
        return JPanel().apply {
            add(JLabel("التذكير التلقائي"))
            add(box)
            applyComponentOrientation(ComponentOrientation.RIGHT_TO_LEFT)
        }
    }

    override fun isModified(): Boolean =
        intervalBox?.selectedIndex?.let { intervals[it] != reminders.interval() } ?: false

    override fun apply() {
        intervalBox?.let { reminders.setInterval(intervals[it.selectedIndex]) }
    }

    override fun reset() {
        intervalBox?.selectedIndex = intervals.indexOf(reminders.interval())
    }

    override fun disposeUIResources() {
        intervalBox = null
    }
}
