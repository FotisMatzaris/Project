namespace Backend.Models
{
    /// <summary>
    /// Δεδομένα που στέλνει ο client για δημιουργία/ενημέρωση εργασίας.
    /// Το αν ολοκληρώθηκε δεν είναι εδώ: αλλάζει μόνο με τα /complete και /reopen.
    /// </summary>
    public record FarmTaskInput(string? Title, DateOnly? DueDate, int? FieldId);
}
