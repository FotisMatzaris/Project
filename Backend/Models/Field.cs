using System.Text.Json.Serialization;

namespace Backend.Models
{
    public class Field
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty; // π.χ. Τοποθεσία χωραφιού
        public string CropType { get; set; } = string.Empty; // π.χ. Ακτινίδια, Ροδάκινα, Κεράσια
        public double SizeInStremmata { get; set; } // Μέγεθος σε στρέμματα

        // Πότε αρχειοθετήθηκε (π.χ. πουλήθηκε). Κενό = ενεργό χωράφι.
        // Δεν σβήνουμε χωράφια με κινήσεις, για να μένει το ιστορικό τους στις αναφορές.
        public DateTime? ArchivedAt { get; set; }

        // Σε ποιον χρήστη ανήκει. Δεν στέλνεται ποτέ στον client.
        [JsonIgnore]
        public string UserId { get; set; } = string.Empty;
    }
}