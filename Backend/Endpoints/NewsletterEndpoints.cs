using System.Text.RegularExpressions;
using Backend.Models;
using Backend.Services;

namespace Backend.Endpoints;

public static class NewsletterEndpoints
{
    private const int MaxEmailLength = 256;
    private const int MaxTextLength = 60;

    public static IEndpointRouteBuilder MapNewsletterEndpoints(this IEndpointRouteBuilder app)
    {
        // Εγγραφή στο newsletter με double opt-in μέσω Brevo.
        app.MapPost("/api/newsletter", async (
            NewsletterInput input, BrevoContactsClient contacts, CancellationToken ct) =>
        {
            // Παγίδα για bots: «ΟΚ» χωρίς να κάνουμε τίποτα.
            if (!string.IsNullOrEmpty(input.Website)) return Results.Ok();

            var errors = Validate(input);
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            var started = await contacts.StartDoubleOptInAsync(
                input.Email!.Trim(), input.Name, input.Crop, ct);

            return started
                ? Results.Ok()
                : Results.Problem(
                    statusCode: StatusCodes.Status503ServiceUnavailable,
                    title: "Η εγγραφή δεν ολοκληρώθηκε.",
                    detail: "Δοκίμασε ξανά σε λίγο.");
        })
        .WithTags("Newsletter")
        .RequireRateLimiting("newsletter");

        return app;
    }

    private static Dictionary<string, string[]> Validate(NewsletterInput input)
    {
        var errors = new Dictionary<string, string[]>();

        var email = input.Email?.Trim() ?? "";
        if (email.Length > MaxEmailLength || !Regex.IsMatch(email, @"^[^@\s]+@[^@\s]+\.[^@\s]+$"))
            errors["email"] = new[] { "Γράψε ένα έγκυρο email." };

        if (!IsOptionalText(input.Name))
            errors["name"] = new[] { $"Το όνομα μπορεί να έχει έως {MaxTextLength} χαρακτήρες." };

        if (!IsOptionalText(input.Crop))
            errors["crop"] = new[] { $"Η καλλιέργεια μπορεί να έχει έως {MaxTextLength} χαρακτήρες." };

        if (!input.Consent)
            errors["consent"] = new[] { "Τσέκαρε το κουτάκι για να σε γράψουμε στο newsletter." };

        return errors;
    }

    // Κενό, ή έως MaxTextLength χαρακτήρες χωρίς χαρακτήρες ελέγχου (π.χ. αλλαγή γραμμής).
    private static bool IsOptionalText(string? value)
    {
        var text = value?.Trim() ?? "";
        return text.Length <= MaxTextLength && !text.Any(char.IsControl);
    }
}