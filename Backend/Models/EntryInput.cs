namespace Backend.Models
{
    /// <summary>
    /// Δεδομένα που στέλνει ο client για δημιουργία/ενημέρωση καταχώρησης.
    /// Το Kind έρχεται ως κείμενο ("Income"/"Expense") και το ελέγχουμε εμείς,
    /// ώστε σε λάθος τιμή να απαντάμε με καθαρό μήνυμα αντί για γενικό σφάλμα.
    /// </summary>
    public record EntryInput(
        string? Kind,
        decimal Amount,
        DateOnly? Date,
        string? Category,
        int? FieldId,
        string? Note);
}
