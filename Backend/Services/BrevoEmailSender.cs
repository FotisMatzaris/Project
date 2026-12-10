using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Options;

namespace Backend.Services;

/// <summary>
/// Ρυθμίσεις του Brevo. Διαβάζονται από την ενότητα "Brevo" των ρυθμίσεων:
/// το ApiKey ΜΟΝΟ από τα user-secrets, τα υπόλοιπα από το appsettings.json.
/// </summary>
public class BrevoOptions
{
    public string ApiKey { get; set; } = "";
    public string SenderEmail { get; set; } = "";
    public string SenderName { get; set; } = "Stremma";
}

/// <summary>Μια διεύθυνση email με προαιρετικό όνομα.</summary>
public record EmailAddress(string Email, string? Name = null);

/// <summary>
/// Στέλνει email μέσω του API του Brevo (https://api.brevo.com/v3/smtp/email).
/// Επιστρέφει true αν το Brevo δέχτηκε το email, αλλιώς false (και γράφει το λάθος στο log).
/// </summary>
public class BrevoEmailSender
{
    // Τα πεδία που είναι null (π.χ. όνομα που δεν δόθηκε) δεν στέλνονται καθόλου.
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    private readonly HttpClient _http;
    private readonly BrevoOptions _options;
    private readonly ILogger<BrevoEmailSender> _logger;

    public BrevoEmailSender(HttpClient http, IOptions<BrevoOptions> options, ILogger<BrevoEmailSender> logger)
    {
        _http = http;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<bool> SendAsync(
        EmailAddress to,
        string subject,
        string htmlContent,
        string textContent,
        EmailAddress? replyTo = null,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(_options.ApiKey) || string.IsNullOrWhiteSpace(_options.SenderEmail))
        {
            _logger.LogError("Λείπει το Brevo:ApiKey (user-secrets) ή το Brevo:SenderEmail (appsettings.json).");
            return false;
        }

        // Το σώμα του αιτήματος, όπως το περιμένει το Brevo.
        var body = new
        {
            sender = new { email = _options.SenderEmail, name = _options.SenderName },
            to = new[] { new { email = to.Email, name = to.Name } },
            replyTo = replyTo is null ? null : new { email = replyTo.Email, name = replyTo.Name },
            subject,
            htmlContent,
            textContent
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, "smtp/email")
        {
            Content = JsonContent.Create(body, options: JsonOptions)
        };
        // Το κλειδί πάει σε header, ποτέ στη διεύθυνση (URL), για να μη γράφεται σε logs.
        request.Headers.Add("api-key", _options.ApiKey);

        try
        {
            using var response = await _http.SendAsync(request, cancellationToken);
            if (response.IsSuccessStatusCode) return true;

            var detail = await response.Content.ReadAsStringAsync(cancellationToken);
            _logger.LogError("Το Brevo απέρριψε το email ({Status}): {Detail}", (int)response.StatusCode, detail);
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