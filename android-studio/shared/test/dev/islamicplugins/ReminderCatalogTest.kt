package dev.islamicplugins

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Test

class ReminderCatalogTest {
    private val rows = sequenceOf(
        "one\tنص أول\tالسياق\tالمصدر\thttps://example.org/1",
        "two\tنص ثان\tالسياق\tالمصدر\thttps://example.org/2"
    )

    @Test
    fun nextEntryDoesNotImmediatelyRepeat() {
        val catalog = ReminderCatalog.parse(rows)
        assertEquals("two", catalog.next("one").id)
        assertEquals("one", catalog.next("two").id)
    }

    @Test(expected = IllegalArgumentException::class)
    fun duplicateIdsAreRejected() {
        ReminderCatalog.parse(rows + rows)
    }

    @Test
    fun bundledCatalogParsesAndProvidesStandaloneEntries() {
        val stream = checkNotNull(javaClass.getResourceAsStream("/reminders.tsv"))
        val catalog = stream.bufferedReader(Charsets.UTF_8).useLines { ReminderCatalog.parse(it) }
        val first = catalog.next(null)
        assertNotEquals(first.id, catalog.next(first.id).id)
    }
}
