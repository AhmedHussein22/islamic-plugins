package dev.islamicplugins

import kotlin.random.Random

internal data class Reminder(
    val id: String,
    val text: String,
    val hint: String,
    val source: String,
    val sourceUrl: String
)

internal class ReminderCatalog(private val entries: List<Reminder>) {
    init {
        require(entries.size >= 2) { "A catalog needs at least two entries" }
        require(entries.distinctBy { it.id }.size == entries.size) { "Duplicate reminder ID" }
    }

    fun next(previousId: String?, random: Random = Random.Default): Reminder =
        entries.filterNot { it.id == previousId }.random(random)

    companion object {
        fun parse(lines: Sequence<String>): ReminderCatalog = ReminderCatalog(
            lines.filter { it.isNotBlank() && !it.startsWith("#") }.map { line ->
                val fields = line.split('\t')
                require(fields.size == 5 && fields.none(String::isBlank)) { "Invalid reminder row" }
                val (id, text, hint, source, url) = fields
                require(url.startsWith("https://")) { "Expected an HTTPS source for $id" }
                Reminder(id, text, hint, source, url)
            }.toList()
        )
    }
}
