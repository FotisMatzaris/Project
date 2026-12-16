using System.Text.Json.Serialization;

namespace Backend.Models
{
    /// <summary>
    /// Μια εργασία που δεν πρέπει να ξεχαστεί (π.χ. «Δεύτερος ψεκασμός δάκου»).
    /// Λέγεται FarmTask και όχι Task, γιατί το Task υπάρχει ήδη στη C# (async/await).
    /// </summary>
    public class FarmTask
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;

        // Μέχρι πότε πρέπει να γίνει. Κενό = χωρίς προθεσμία.
        public DateOnly? DueDate { get; set; }

        // Σε ποιο χωράφι αφορά. Κενό = γενική εργασία.
        public int? FieldId { get; set; }

        // Πότε ολοκληρώθηκε. Κενό = εκκρεμεί. Ίδια ιδέα με το ArchivedAt των χωραφιών.
        public DateTime? CompletedAt { get; set; }

        // Σε ποιον χρήστη ανήκει. Δεν στέλνεται ποτέ στον client.
        [JsonIgnore]
        public string UserId { get; set; } = string.Empty;
    }
}
