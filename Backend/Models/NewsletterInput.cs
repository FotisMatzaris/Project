namespace Backend.Models;

/// <summary>
/// Δεδομένα που στέλνει η φόρμα του newsletter στο landing.
/// Όλα nullable: ο έλεγχος γίνεται στο NewsletterEndpoints.
/// </summary>
public record NewsletterInput(
    string? Email,     // Email (υποχρεωτικό)
    string? Name,      // Όνομα (προαιρετικό)
    string? Crop,      // Καλλιέργεια (προαιρετικό, ελεύθερο κείμενο)
    bool Consent,      // Τσέκαρε ότι θέλει να λαμβάνει το newsletter;
    string? Website);  // Παγίδα για bots: ένας άνθρωπος το αφήνει πάντα κενό