using System.Threading.RateLimiting;
using Backend.Data;
using Backend.Endpoints;
using Backend.Models;
using Backend.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new InvalidOperationException(
        "Λείπει το ConnectionStrings:DefaultConnection. Δες το README (ενότητα «Ρύθμιση βάσης»).");
}

builder.Services.AddDbContext<AppDbContext>(options => options.UseNpgsql(connectionString));

// Λογαριασμοί χρηστών (ASP.NET Core Identity).
builder.Services
    .AddIdentityCore<AppUser>(options =>
    {
        options.User.RequireUniqueEmail = true;
        // Το UserName είναι το email, οπότε επιτρέπουμε κάθε χαρακτήρα που έχει ένα email.
        options.User.AllowedUserNameCharacters = "";
        options.Password.RequiredLength = 8;
        options.Password.RequireDigit = false;
        options.Password.RequireLowercase = false;
        options.Password.RequireUppercase = false;
        options.Password.RequireNonAlphanumeric = false;
        // Μετά από 5 λάθος κωδικούς, ο λογαριασμός κλειδώνει για 5 λεπτά.
        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
    })
    .AddSignInManager()
    .AddEntityFrameworkStores<AppDbContext>();


// Η σύνδεση κρατιέται σε cookie που δεν το διαβάζει η JavaScript (HttpOnly).
var authentication = builder.Services.AddAuthentication(IdentityConstants.ApplicationScheme);
authentication.AddIdentityCookies();
builder.Services.AddAuthorization();

// Σύνδεση με Google. Ενεργοποιείται μόνο αν υπάρχουν τα κλειδιά στα user-secrets.
var googleClientId = builder.Configuration["Authentication:Google:ClientId"];
var googleClientSecret = builder.Configuration["Authentication:Google:ClientSecret"];
if (!string.IsNullOrWhiteSpace(googleClientId) && !string.IsNullOrWhiteSpace(googleClientSecret))
{
    authentication.AddGoogle(options =>
    {
        options.ClientId = googleClientId;
        options.ClientSecret = googleClientSecret;

        // Η απάντηση της Google μπαίνει πρώτα σε ένα προσωρινό cookie ("external").
        // Το AuthEndpoints το διαβάζει και αποφασίζει ποιον χρήστη θα συνδέσει.
        options.SignInScheme = IdentityConstants.ExternalScheme;

        // Πρέπει να είναι ίδιο με το "Authorized redirect URI" στο Google Cloud.
        options.CallbackPath = "/api/auth/google/callback";

        // Η Google μάς λέει αν έχει επιβεβαιώσει ότι το email ανήκει στον χρήστη.
        options.ClaimActions.MapJsonKey("email_verified", "email_verified");

        // Cookie που προστατεύει από πλαστές απαντήσεις (CSRF). Lax: φτάνει κανονικά
        // όταν η Google μάς στέλνει πίσω τον χρήστη, και δουλεύει και χωρίς https τοπικά.
        options.CorrelationCookie.SameSite = SameSiteMode.Lax;
        options.CorrelationCookie.SecurePolicy = builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;

        // Αν ο χρήστης πατήσει «Ακύρωση» στη Google ή κάτι αποτύχει,
        // γυρνάει στην κάρτα σύνδεσης με μήνυμα, αντί για σελίδα σφάλματος.
        options.Events.OnRemoteFailure = context =>
        {
            context.Response.Redirect("/app/?google=failed");
            context.HandleResponse();
            return Task.CompletedTask;
        };
    });
}

builder.Services.ConfigureExternalCookie(options =>
{
    options.Cookie.Name = "stremma_external";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
        ? CookieSecurePolicy.SameAsRequest
        : CookieSecurePolicy.Always;
    options.ExpireTimeSpan = TimeSpan.FromMinutes(5);
});

builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "stremma_auth";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
        ? CookieSecurePolicy.SameAsRequest
        : CookieSecurePolicy.Always;
    options.ExpireTimeSpan = TimeSpan.FromDays(14);
    options.SlidingExpiration = true;

    // Είμαστε API: απαντάμε 401/403 αντί να στέλνουμε σε σελίδα σύνδεσης.
    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    };
    options.Events.OnRedirectToAccessDenied = context =>
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        return Task.CompletedTask;
    };
});

// Αποστολή email μέσω Brevo. Το ApiKey έρχεται από τα user-secrets, τα υπόλοιπα από το appsettings.json.
builder.Services.Configure<BrevoOptions>(builder.Configuration.GetSection("Brevo"));
builder.Services.AddHttpClient<BrevoEmailSender>(client =>
{
    client.BaseAddress = new Uri("https://api.brevo.com/v3/");
    client.Timeout = TimeSpan.FromSeconds(15);
});


// Newsletter: λίστα και επιβεβαίωση (double opt-in) στο Brevo, με το ίδιο κλειδί.
builder.Services.Configure<NewsletterOptions>(builder.Configuration.GetSection("Newsletter"));
builder.Services.AddHttpClient<BrevoContactsClient>(client =>
{
    client.BaseAddress = new Uri("https://api.brevo.com/v3/");
    client.Timeout = TimeSpan.FromSeconds(15);
});

// Όριο: 20 προσπάθειες το λεπτό ανά διεύθυνση IP στα endpoints των λογαριασμών.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("auth", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 20,
            Window = TimeSpan.FromMinutes(1)
        }));
    // Όριο: 5 αιτήματα παρουσίασης ανά 15 λεπτά ανά διεύθυνση IP (κάθε αίτημα = ένα email σε σένα).
    options.AddPolicy("contact", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 5,
            Window = TimeSpan.FromMinutes(15)
        }));
    // Όριο: 5 εγγραφές στο newsletter ανά 15 λεπτά ανά διεύθυνση IP (κάθε εγγραφή = ένα email επιβεβαίωσης).
    options.AddPolicy("newsletter", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 5,
            Window = TimeSpan.FromMinutes(15)
        }));
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Τα origins επιτρέπονται από τη ρύθμιση "Cors:AllowedOrigins" (προεπιλογή: Vite dev server).
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
                     ?? new[] { "http://localhost:5173" };

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp", policy =>
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod());
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();

    // Δημιουργεί/ενημερώνει αυτόματα τη βάση στην ανάπτυξη (δεν χρειάζεται `dotnet ef database update`).
    using var scope = app.Services.CreateScope();
    scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.Migrate();
}
else
{
    // Στην ανάπτυξη το αφήνουμε εκτός ώστε οι κλήσεις του frontend να μην ανακατευθύνονται σε https.
    app.UseHttpsRedirection();
}

app.UseCors("AllowReactApp");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapAuthEndpoints();
app.MapFieldEndpoints();
app.MapContactEndpoints();
app.MapNewsletterEndpoints();
app.MapEntryEndpoints();
app.MapTaskEndpoints();

app.Run();