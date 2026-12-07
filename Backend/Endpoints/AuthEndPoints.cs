using System.Security.Claims;
using System.Text.RegularExpressions;
using Backend.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Google;

namespace Backend.Endpoints;

public static class AuthEndpoints
{
    private const int MaxNameLength = 100;
    private const int MaxEmailLength = 256;
    private const int MinPasswordLength = 8;
    private const int MaxPasswordLength = 128;
    private const string SharedComputerKey = "sharedComputer";

    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auth").WithTags("Auth");

        // Υπάρχει λογαριασμός με αυτό το email;
        group.MapPost("/check", async (CheckEmailInput input, UserManager<AppUser> users) =>
        {
            var email = input.Email?.Trim() ?? "";
            if (!IsValidEmail(email)) return Error("email", "Γράψε ένα έγκυρο email.");

            var user = await users.FindByEmailAsync(email);
            if (user is null) return Results.Ok(new { exists = false, google = false });

            // Λογαριασμός χωρίς κωδικό = φτιάχτηκε με Google, άρα συνδέεται μόνο με Google.
            var google = !await users.HasPasswordAsync(user);
            return Results.Ok(new { exists = true, google });
        }).RequireRateLimiting("auth");

        // Εγγραφή
        group.MapPost("/register", async (
            RegisterInput input, UserManager<AppUser> users, SignInManager<AppUser> signIn) =>
        {
            var errors = Validate(input);
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            var email = input.Email!.Trim();
            var user = new AppUser
            {
                UserName = email,
                Email = email,
                FullName = input.FullName!.Trim()
            };

            // Το Identity αποθηκεύει hash, ποτέ τον ίδιο τον κωδικό.
            var result = await users.CreateAsync(user, input.Password!);
            if (!result.Succeeded)
            {
                var duplicate = result.Errors.Any(e => e.Code.StartsWith("Duplicate"));
                return duplicate
                    ? Error("email", "Υπάρχει ήδη λογαριασμός με αυτό το email.")
                    : Error("account", "Ο λογαριασμός δεν δημιουργήθηκε. Έλεγξε τα στοιχεία σου.");
            }

            await signIn.SignInAsync(user, isPersistent: !input.SharedComputer);
            return Results.Ok(ToResponse(user));
        }).RequireRateLimiting("auth");

        // Σύνδεση
        group.MapPost("/login", async (
            LoginInput input, UserManager<AppUser> users, SignInManager<AppUser> signIn) =>
        {
            var email = input.Email?.Trim() ?? "";
            var password = input.Password ?? "";
            if (password.Length > MaxPasswordLength) return WrongCredentials();

            var user = await users.FindByEmailAsync(email);
            if (user is null) return WrongCredentials();

            var result = await signIn.PasswordSignInAsync(
                user, password, isPersistent: !input.SharedComputer, lockoutOnFailure: true);

            if (result.IsLockedOut)
                return Error("account", "Πολλές λάθος προσπάθειες. Δοκίμασε ξανά σε 5 λεπτά.");

            return result.Succeeded ? Results.Ok(ToResponse(user)) : WrongCredentials();
        }).RequireRateLimiting("auth");

        // Αποσύνδεση
        group.MapPost("/logout", async (SignInManager<AppUser> signIn) =>
        {
            await signIn.SignOutAsync();
            return Results.NoContent();
        });

        // Σύνδεση με Google, βήμα 1: στέλνει τον χρήστη στη σελίδα της Google.
        group.MapGet("/google", async (
            bool? shared, IAuthenticationSchemeProvider schemes, SignInManager<AppUser> signIn) =>
        {
            // Αν δεν έχουν ρυθμιστεί τα κλειδιά της Google, δεν υπάρχει αυτός ο τρόπος σύνδεσης.
            if (await schemes.GetSchemeAsync(GoogleDefaults.AuthenticationScheme) is null)
                return Results.Redirect("/app/?google=unavailable");

            // Μόλις τελειώσει η Google, ο χρήστης θα καταλήξει στο /api/auth/google/done.
            var properties = signIn.ConfigureExternalAuthenticationProperties(
                GoogleDefaults.AuthenticationScheme, "/api/auth/google/done");
            // Θυμόμαστε το «κοινόχρηστος υπολογιστής» μέχρι να γυρίσει ο χρήστης.
            properties.Items[SharedComputerKey] = shared == true ? "true" : "false";

            return Results.Challenge(properties, new[] { GoogleDefaults.AuthenticationScheme });
        }).RequireRateLimiting("auth");

        // Σύνδεση με Google, βήμα 2: ο χρήστης γύρισε από τη Google.
        group.MapGet("/google/done", async (
            HttpContext http, UserManager<AppUser> users, SignInManager<AppUser> signIn) =>
        {
            // Τι μας είπε η Google (διαβάζεται από το προσωρινό cookie "external").
            var info = await signIn.GetExternalLoginInfoAsync();
            // Το προσωρινό cookie δεν χρειάζεται πια, σε καμία περίπτωση.
            await http.SignOutAsync(IdentityConstants.ExternalScheme);
            if (info is null) return Results.Redirect("/app/?google=failed");

            var sharedComputer = info.AuthenticationProperties?.Items.TryGetValue(SharedComputerKey, out var shared) == true
                                 && shared == "true";

            // α) Έχει ξανασυνδεθεί με αυτόν τον λογαριασμό Google; Τον συνδέουμε.
            var result = await signIn.ExternalLoginSignInAsync(
                info.LoginProvider, info.ProviderKey, isPersistent: !sharedComputer, bypassTwoFactor: true);
            if (result.Succeeded) return Results.Redirect("/app/");
            if (result.IsLockedOut) return Results.Redirect("/app/?google=locked");

            // β) Πρώτη φορά: χρειαζόμαστε email που η Google έχει επιβεβαιώσει.
            var email = info.Principal.FindFirstValue(ClaimTypes.Email)?.Trim() ?? "";
            var verified = string.Equals(
                info.Principal.FindFirstValue("email_verified"), "true", StringComparison.OrdinalIgnoreCase);
            if (!verified || !IsValidEmail(email)) return Results.Redirect("/app/?google=failed");

            // γ) Υπάρχει ήδη λογαριασμός με κωδικό και ίδιο email: ΔΕΝ τους ενώνουμε αυτόματα.
            // (Κάποιος θα μπορούσε να έχει φτιάξει λογαριασμό με το email σου χωρίς να είναι δικό του.)
            if (await users.FindByEmailAsync(email) is not null)
                return Results.Redirect("/app/?google=exists");

            // δ) Νέος χρήστης: τον φτιάχνουμε χωρίς κωδικό και τον «δένουμε» με τον λογαριασμό Google.
            var name = info.Principal.FindFirstValue(ClaimTypes.Name)?.Trim();
            if (string.IsNullOrEmpty(name)) name = email.Split('@')[0];
            if (name.Length > MaxNameLength) name = name[..MaxNameLength];

            var user = new AppUser
            {
                UserName = email,
                Email = email,
                EmailConfirmed = true, // το επιβεβαίωσε η Google
                FullName = name
            };

            var created = await users.CreateAsync(user);
            if (!created.Succeeded) return Results.Redirect("/app/?google=failed");

            var linked = await users.AddLoginAsync(user, info);
            if (!linked.Succeeded)
            {
                await users.DeleteAsync(user);
                return Results.Redirect("/app/?google=failed");
            }

            await signIn.SignInAsync(user, isPersistent: !sharedComputer, info.LoginProvider);
            return Results.Redirect("/app/");
        }).RequireRateLimiting("auth");

        // Ποιος είναι συνδεδεμένος
        group.MapGet("/me", async (ClaimsPrincipal principal, UserManager<AppUser> users) =>
        {
            var user = await users.GetUserAsync(principal);
            return user is null ? Results.Unauthorized() : Results.Ok(ToResponse(user));
        }).RequireAuthorization();

        return app;
    }

    // Μόνο όσα χρειάζεται το frontend, ποτέ ολόκληρος ο AppUser (περιέχει το hash).
    private static object ToResponse(AppUser user) => new { fullName = user.FullName, email = user.Email };

    private static IResult Error(string key, string message) =>
        Results.ValidationProblem(new Dictionary<string, string[]> { [key] = new[] { message } });

    private static IResult WrongCredentials() => Error("password", "Λάθος email ή κωδικός.");

    private static bool IsValidEmail(string email) =>
        email.Length <= MaxEmailLength && Regex.IsMatch(email, @"^[^@\s]+@[^@\s]+\.[^@\s]+$");

    private static Dictionary<string, string[]> Validate(RegisterInput input)
    {
        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(input.FullName))
            errors["fullName"] = new[] { "Το όνομα είναι υποχρεωτικό." };
        else if (input.FullName.Trim().Length > MaxNameLength)
            errors["fullName"] = new[] { $"Το όνομα δεν μπορεί να ξεπερνά τους {MaxNameLength} χαρακτήρες." };

        if (!IsValidEmail(input.Email?.Trim() ?? ""))
            errors["email"] = new[] { "Γράψε ένα έγκυρο email." };

        var length = input.Password?.Length ?? 0;
        if (length < MinPasswordLength)
            errors["password"] = new[] { $"Ο κωδικός θέλει τουλάχιστον {MinPasswordLength} χαρακτήρες." };
        else if (length > MaxPasswordLength)
            errors["password"] = new[] { $"Ο κωδικός δεν μπορεί να ξεπερνά τους {MaxPasswordLength} χαρακτήρες." };

        return errors;
    }
}