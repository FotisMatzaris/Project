using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.Options;

namespace Backend.Services;

/// <summary>
/// Ρυθμίσεις του newsletter (ενότητα "Newsletter" στο appsettings.json).
/// </summary>
public class NewsletterOptions
{
    public int ListId { get; set; }          // Η λίστα του Brevo όπου μπαίνει ο συνδρομητής
    public int DoiTemplateId { get; set; }   // Το πρότυπο email επιβεβαίωσης (tag "optin")
    public string RedirectUrl { get; set; } = "";  // Πού πάει ο χρήστης αφού πατήσει «Επιβεβαίωση»
}

/// <summary>
/// Μιλάει με τις επαφές (contacts) του Brevo.
/// Το κλειδί είναι το ίδιο Brevo:ApiKey που χρησιμοποιεί και ο BrevoEmailSender.
/// </summary>
public class BrevoContactsClient
{
    private readonly HttpClient _http;
    private readonly BrevoOptions _brevo;
    private readonly NewsletterOptions _newsletter;
    private readonly ILogger<BrevoContactsClient> _logger;

    public BrevoContactsClient(
        HttpClient http,
        IOptions<BrevoOptions> brevo,
        IOptions<NewsletterOptions> newsletter,
        ILogger<BrevoContactsClient> logger)
    {
        _http = http;
        _brevo = brevo.Value;
        _newsletter = newsletter.Value;
        _logger = logger;
    }

    /// <summary>
    /// Ξεκινάει το double opt-in: το Brevo στέλνει email επιβεβαίωσης και ο χρήστης
    /// μπαίνει στη λίστα ΜΟΝΟ αφού πατήσει το κουμπί. Επιστρέφει true αν το Brevo το δέχτηκε.
    /// </summary>
    public async Task<bool> StartDoubleOptInAsync(
        string email, string? firstName, string? crop, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(_brevo.ApiKey) || _newsletter.ListId <= 0
            || _newsletter.DoiTemplateId <= 0 || string.IsNullOrWhiteSpace(_newsletter.RedirectUrl))
        {
            _logger.LogError("Λείπουν ρυθμίσεις: Brevo:ApiKey (user-secrets) ή Newsletter:ListId/DoiTemplateId/RedirectUrl (appsettings.json).");
            return false;
        }

        // Στέλνουμε μόνο τα πεδία που συμπλήρωσε ο χρήστης.
        var attributes = new Dictionary<string, string>();
        if (!string.IsNullOrWhiteSpace(firstName)) attributes["FIRSTNAME"] = firstName.Trim();
        if (!string.IsNullOrWhiteSpace(crop)) attributes["CROP"] = crop.Trim();

        var body = new Dictionary<string, object>
        {
            ["email"] = email,
            ["includeListIds"] = new[] { _newsletter.ListId },
            ["templateId"] = _newsletter.DoiTemplateId,
            ["redirectionUrl"] = _newsletter.RedirectUrl
        };
        if (attributes.Count > 0) body["attributes"] = attributes;

        using var request = new HttpRequestMessage(HttpMethod.Post, "contacts/doubleOptinConfirmation")
        {
            Content = JsonContent.Create(body)
        };
        request.Headers.Add("api-key", _brevo.ApiKey);

        try
        {
            using var response = await _http.SendAsync(request, cancellationToken);
            if (response.IsSuccessStatusCode) return true;

            var detail = await response.Content.ReadAsStringAsync(cancellationToken);

            // Η επαφή υπάρχει ήδη στο Brevo: για τον επισκέπτη το αντιμετωπίζουμε σαν επιτυχία,
            // ώστε η φόρμα να μη μαρτυράει ποια email είναι ήδη γραμμένα.
            if (response.StatusCode == HttpStatusCode.BadRequest && detail.Contains("duplicate_parameter"))
            {
                _logger.LogInformation("Εγγραφή newsletter για email που υπάρχει ήδη στο Brevo.");
                return true;
            }

            _logger.LogError("Το Brevo απέρριψε την εγγραφή στο newsletter ({Status}): {Detail}", (int)response.StatusCode, detail);
            return false;
        }
        catch (HttpRequestException ex)
        {
            _logger.LogError(ex, "Δεν ήταν δυνατή η σύνδεση με το Brevo.");
            return false;
        }
        catch (TaskCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            _logger.LogError("Το Brevo δεν απάντησε εγκαίρως (timeout).");
            return false;
        }
    }
}