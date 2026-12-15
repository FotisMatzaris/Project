using System.Text.Json.Serialization;

namespace Backend.Models
{
    // Έσοδο ή έξοδο. Στο JSON και στη βάση γράφεται ως κείμενο ("Income"/"Expense"), όχι ως αριθμός.
    [JsonConverter(typeof(JsonStringEnumConverter))]
    public enum EntryKind
    {
        Income,
        Expense
    }

    /// <summary>
    /// Μια καταχώρηση στο βιβλίο της εκμετάλλευσης: ένα έσοδο ή ένα έξοδο.
    /// </summary>
    public class Entry
    {
        public int Id { get; set; }
        public EntryKind Kind { get; set; }

        // Πάντα θετικό. Το αν προστίθεται ή αφαιρείται το λέει το Kind.
        // decimal και όχι double: τα χρήματα θέλουν ακρίβεια χωρίς λάθη στρογγυλοποίησης.
        public decimal Amount { get; set; }

        // Μόνο ημερομηνία, χωρίς ώρα (άρα και χωρίς προβλήματα ζώνης ώρας).
        public DateOnly Date { get; set; }

        // Κωδικός από τη σταθερή λίστα EntryCategories (π.χ. "fertilizer"). Το ελληνικό όνομα το δείχνει το frontend.
        public string Category { get; set; } = string.Empty;

        // Σε ποιο χωράφι αφορά. Κενό = γενικό έξοδο/έσοδο της εκμετάλλευσης.
        public int? FieldId { get; set; }

        public string? Note { get; set; }

        // Σε ποιον χρήστη ανήκει. Δεν στέλνεται ποτέ στον client.
        [JsonIgnore]
        public string UserId { get; set; } = string.Empty;
    }

    /// <summary>
    /// Οι επιτρεπτές κατηγορίες. Αποθηκεύουμε κωδικούς (όχι ελληνικά), ώστε αν αλλάξει
    /// ένα όνομα στην οθόνη να μη χρειάζεται αλλαγή στη βάση.
    /// </summary>
    public static class EntryCategories
    {
        public static readonly string[] Income = { "sale", "subsidy", "other" };

        public static readonly string[] Expense =
        {
            "fertilizer", // Λιπάσματα
            "pesticide",  // Φυτοφάρμακα
            "fuel",       // Καύσιμα
            "labor",      // Εργατικά
            "utilities",  // Νερό / Ρεύμα
            "machinery",  // Μηχανήματα / Επισκευές
            "seeds",      // Σπόροι / Φυτά
            "other"       // Άλλο
        };

        public static bool IsValid(EntryKind kind, string category) =>
            (kind == EntryKind.Income ? Income : Expense).Contains(category);
    }
}