namespace Backend.Models;

/// <summary>
/// Δεδομένα που στέλνει η φόρμα «Ζήτησε μια δωρεάν παρουσίαση» του landing.
/// Όλα τα πεδία είναι nullable (?), γιατί ο client μπορεί να στείλει οτιδήποτε
/// (ή και τίποτα). Ο έλεγχος γίνεται στο ContactEndpoints, όχι εδώ.
/// </summary>
public record ContactInput(
    string? FirstName,      // Όνομα (υποχρεωτικό)
    string? LastName,       // Επίθετο (υποχρεωτικό)
    string? Email,          // Email (υποχρεωτικό)
    string? Phone,          // Τηλέφωνο (προαιρετικό)
    string? PreferredTime,  // "any", "morning", "noon" ή "evening"
    string[]? Crops,        // π.χ. ["olives", "vines"]
    string? Area,           // Περιοχή (προαιρετικό)
    string? Stremmata,      // Περίπου στρέμματα (προαιρετικό, ελεύθερο κείμενο)
    string? Message,        // Μήνυμα (προαιρετικό)
    bool Consent,           // Τσέκαρε τη συγκατάθεση;
    string? Website);       // Παγίδα για bots: ένας άνθρωπος το αφήνει πάντα κενό