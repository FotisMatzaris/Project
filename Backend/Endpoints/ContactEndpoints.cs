using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using Backend.Models;
using Backend.Services;

namespace Backend.Endpoints;

public static class ContactEndpoints
{
    private const int MinNameLength = 2;
    private const int MaxNameLength = 60;
    private const int MaxEmailLength = 256;
    private const int MaxShortTextLength = 100;
    private const int MaxMessageLength = 2000;

    // Οι τιμές που στέλνει η φόρμα και πώς θα φαίνονται στο email.
    private static readonly Dictionary<string, string> TimeLabels = new()
    {
        ["any"] = "Οποτεδήποτε",
        ["morning"] = "Πρωί",
        ["noon"] = "Μεσημέρι",
        ["evening"] = "Απόγευμα"
    };

    private static readonly Dictionary<string, string> CropLabels = new()
    {
        ["olives"] = "Ελιές",
        ["vines"] = "Αμπέλι",
        ["trees"] = "Δέντρα",
        ["kiwi"] = "Ακτινίδια",
        ["cereals"] = "Σιτηρά",
        ["vegetables"] = "Λαχανικά",
        ["other"] = "Άλλο"
    };

    public static IEndpointRouteBuilder MapContactEndpoints(this IEndpointRouteBuilder app)
    {
        // Αίτημα για δωρεάν παρουσίαση: δεν αποθηκεύεται, στέλνεται email στον διαχειριστή.
        app.MapPost("/api/contact", async (
            ContactInput input, BrevoEmailSender emailSender, IConfiguration config, CancellationToken ct) =>
        {
            // Παγίδα για bots: απαντάμε «ΟΚ» για να μην καταλάβει τίποτα, αλλά δεν στέλνουμε email.
            if (!string.IsNullOrEmpty(input.Website)) return Results.Ok();

            var errors = Validate(input);
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            var notifyEmail = config["Contact:NotifyEmail"];
            if (string.IsNullOrWhiteSpace(notifyEmail)) return NotSent();

            var fullName = $"{input.FirstName!.Trim()} {input.LastName!.Trim()}";
            var visitorEmail = input.Email!.Trim();
            var (html, text) = BuildEmail(input, fullName);

            var sent = await emailSender.SendAsync(
                to: new EmailAddress(notifyEmail),
                subject: $"Ο χρήστης {fullName} θέλει να γνωριστούμε",
                htmlContent: html,
                textContent: text,
                // Πατώντας «Απάντηση» στο email, απαντάς κατευθείαν στον επισκέπτη.
                replyTo: new EmailAddress(visitorEmail, fullName),
                cancellationToken: ct);

            return sent ? Results.Ok() : NotSent();
        })
        .WithTags("Contact")
        .RequireRateLimiting("contact");

        return app;
    }

    private static IResult NotSent() => Results.Problem(
        statusCode: StatusCodes.Status503ServiceUnavailable,
        title: "Το αίτημα δεν στάλθηκε.",
        detail: "Δοκίμασε ξανά σε λίγο ή γράψε μας στο stremma.app@gmail.com.");

    private static Dictionary<string, string[]> Validate(ContactInput input)
    {
        var errors = new Dictionary<string, string[]>();

        ValidateName(input.FirstName, "firstName", "Γράψε το όνομά σου.", errors);
        ValidateName(input.LastName, "lastName", "Γράψε το επίθετό σου.", errors);

        var email = input.Email?.Trim() ?? "";
        if (email.Length > MaxEmailLength || !Regex.IsMatch(email, @"^[^@\s]+@[^@\s]+\.[^@\s]+$"))
            errors["email"] = new[] { "Γράψε ένα έγκυρο email." };

        // Το τηλέφωνο είναι προαιρετικό. Αν δοθεί: ελληνικό κινητό ή σταθερό, 10 ψηφία.
        if (!string.IsNullOrWhiteSpace(input.Phone))
        {
            var digits = Regex.Replace(input.Phone, @"[\s\-().]", "");
            if (!Regex.IsMatch(digits, @"^(?:\+30|0030)?[26]\d{9}$"))
                errors["phone"] = new[] { "Γράψε τηλέφωνο με 10 ψηφία (π.χ. 69xx xxx xxx) ή άφησέ το κενό." };
        }

        if (input.PreferredTime is not null && !TimeLabels.ContainsKey(input.PreferredTime))
            errors["preferredTime"] = new[] { "Διάλεξε πότε σε βολεύει να σε καλέσουμε." };

        if (input.Crops is { } crops && (crops.Length > CropLabels.Count || crops.Any(c => !CropLabels.ContainsKey(c))))
            errors["crops"] = new[] { "Διάλεξε καλλιέργειες από τη λίστα." };

        if ((input.Area?.Trim().Length ?? 0) > MaxShortTextLength)
            errors["area"] = new[] { $"Η περιοχή δεν μπορεί να ξεπερνά τους {MaxShortTextLength} χαρακτήρες." };

        if ((input.Stremmata?.Trim().Length ?? 0) > MaxShortTextLength)
            errors["stremmata"] = new[] { $"Τα στρέμματα δεν μπορούν να ξεπερνούν τους {MaxShortTextLength} χαρακτήρες." };

        if ((input.Message?.Trim().Length ?? 0) > MaxMessageLength)
            errors["message"] = new[] { $"Το μήνυμα δεν μπορεί να ξεπερνά τους {MaxMessageLength} χαρακτήρες." };

        if (!input.Consent)
            errors["consent"] = new[] { "Χρειαζόμαστε τη συγκατάθεσή σου για να επικοινωνήσουμε μαζί σου." };

        return errors;
    }

    private static void ValidateName(string? value, string key, string message, Dictionary<string, string[]> errors)
    {
        var name = value?.Trim() ?? "";
        // Χωρίς χαρακτήρες ελέγχου (π.χ. αλλαγή γραμμής), γιατί το όνομα μπαίνει στο θέμα του email.
        if (name.Length < MinNameLength || name.Length > MaxNameLength || name.Any(char.IsControl))
            errors[key] = new[] { message };
    }

    /// <summary>
    /// Φτιάχνει το email σε HTML και σε απλό κείμενο.
    /// Ό,τι έγραψε ο επισκέπτης περνάει από HtmlEncode, ώστε να εμφανίζεται ως απλό κείμενο
    /// και να μην μπορεί να «φυτέψει» HTML ή ψεύτικους συνδέσμους στο email.
    /// </summary>
    private static (string Html, string Text) BuildEmail(ContactInput input, string fullName)
    {
        static string Or(string? value) => string.IsNullOrWhiteSpace(value) ? "—" : value.Trim();

        var time = TimeLabels.GetValueOrDefault(input.PreferredTime ?? "any", "Οποτεδήποτε");
        var crops = input.Crops is { Length: > 0 }
            ? string.Join(", ", input.Crops.Select(c => CropLabels[c]))
            : null;

        var rows = new (string Label, string Value)[]
        {
            ("Όνομα", fullName),
            ("Email", input.Email!.Trim()),
            ("Τηλέφωνο", Or(input.Phone)),
            ("Πότε τον βολεύει", time),
            ("Καλλιέργειες", Or(crops)),
            ("Περιοχή", Or(input.Area)),
            ("Στρέμματα", Or(input.Stremmata)),
            ("Μήνυμα", Or(input.Message))
        };

        var html = new StringBuilder();
        html.Append("<div style=\"font-family:Arial,sans-serif;font-size:15px;color:#1f2933\">");
        html.Append($"<p style=\"font-size:17px\">Ο χρήστης <strong>{Enc(fullName)}</strong> θέλει να γνωριστούμε.</p>");
        html.Append("<table cellpadding=\"8\" style=\"border-collapse:collapse\">");
        foreach (var (label, value) in rows)
        {
            html.Append("<tr style=\"border-bottom:1px solid #e5e7eb\">");
            html.Append($"<td style=\"color:#52606d;vertical-align:top\">{Enc(label)}</td>");
            // white-space:pre-wrap: κρατάει τις αλλαγές γραμμής του μηνύματος.
            html.Append($"<td style=\"white-space:pre-wrap\">{Enc(value)}</td>");
            html.Append("</tr>");
        }
        html.Append("</table>");
        html.Append("<p style=\"color:#52606d\">Πάτα «Απάντηση» για να του γράψεις απευθείας.</p>");
        html.Append("</div>");

        var text = new StringBuilder();
        text.AppendLine($"Ο χρήστης {fullName} θέλει να γνωριστούμε.");
        text.AppendLine();
        foreach (var (label, value) in rows) text.AppendLine($"{label}: {value}");
        text.AppendLine();
        text.AppendLine("Πάτα «Απάντηση» για να του γράψεις απευθείας.");

        return (html.ToString(), text.ToString());
    }

    private static string Enc(string value) => WebUtility.HtmlEncode(value);
}