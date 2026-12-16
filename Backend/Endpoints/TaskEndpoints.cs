using System.Security.Claims;
using Backend.Data;
using Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace Backend.Endpoints;

public static class TaskEndpoints
{
    private const int MaxTitleLength = 100;

    public static IEndpointRouteBuilder MapTaskEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/tasks").WithTags("Tasks").RequireAuthorization();

        // Όλες οι εργασίες του χρήστη, και οι ολοκληρωμένες. Τη σειρά τη βάζει το frontend.
        group.MapGet("/", async (ClaimsPrincipal user, AppDbContext db) =>
        {
            var userId = GetUserId(user);
            return Results.Ok(await db.Tasks.AsNoTracking()
                .Where(t => t.UserId == userId)
                .OrderBy(t => t.Id)
                .ToListAsync());
        });

        // Δημιουργία
        group.MapPost("/", async (FarmTaskInput input, ClaimsPrincipal user, AppDbContext db) =>
        {
            var userId = GetUserId(user);
            var errors = await ValidateAsync(input, userId, db);
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            var task = new FarmTask { UserId = userId };
            Apply(task, input);

            db.Tasks.Add(task);
            await db.SaveChangesAsync();
            return Results.Created($"/api/tasks/{task.Id}", task);
        });

        // Ενημέρωση
        group.MapPut("/{id:int}", async (int id, FarmTaskInput input, ClaimsPrincipal user, AppDbContext db) =>
        {
            var userId = GetUserId(user);
            var task = await FindAsync(id, userId, db);
            if (task is null) return Results.NotFound();

            var errors = await ValidateAsync(input, userId, db);
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            Apply(task, input);
            await db.SaveChangesAsync();
            return Results.Ok(task);
        });

        // Έγινε (τικ)
        group.MapPost("/{id:int}/complete", async (int id, ClaimsPrincipal user, AppDbContext db) =>
        {
            var task = await FindAsync(id, GetUserId(user), db);
            if (task is null) return Results.NotFound();

            // ??= : αν είναι ήδη ολοκληρωμένη, κρατάμε την πρώτη ημερομηνία.
            task.CompletedAt ??= DateTime.UtcNow;
            await db.SaveChangesAsync();
            return Results.Ok(task);
        });

        // Δεν έγινε τελικά (ξε-τικ)
        group.MapPost("/{id:int}/reopen", async (int id, ClaimsPrincipal user, AppDbContext db) =>
        {
            var task = await FindAsync(id, GetUserId(user), db);
            if (task is null) return Results.NotFound();

            task.CompletedAt = null;
            await db.SaveChangesAsync();
            return Results.Ok(task);
        });

        // Διαγραφή
        group.MapDelete("/{id:int}", async (int id, ClaimsPrincipal user, AppDbContext db) =>
        {
            var task = await FindAsync(id, GetUserId(user), db);
            if (task is null) return Results.NotFound();

            db.Tasks.Remove(task);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        return app;
    }

    // Βρίσκει την εργασία μόνο αν ανήκει στον συνδεδεμένο χρήστη.
    private static Task<FarmTask?> FindAsync(int id, string userId, AppDbContext db) =>
        db.Tasks.FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId);

    // Αντιγράφει τα (ήδη ελεγμένα) δεδομένα του client στην εργασία.
    private static void Apply(FarmTask task, FarmTaskInput input)
    {
        task.Title = input.Title!.Trim();
        task.DueDate = input.DueDate;
        task.FieldId = input.FieldId;
    }

    // Το id έρχεται από το cookie σύνδεσης, ποτέ από τα δεδομένα που στέλνει ο client.
    private static string GetUserId(ClaimsPrincipal user) =>
        user.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new InvalidOperationException("Λείπει το id του χρήστη.");

    private static async Task<Dictionary<string, string[]>> ValidateAsync(
        FarmTaskInput input, string userId, AppDbContext db)
    {
        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(input.Title))
            errors["title"] = new[] { "Γράψε τι πρέπει να γίνει." };
        else if (input.Title.Trim().Length > MaxTitleLength)
            errors["title"] = new[] { $"Η εργασία δεν μπορεί να ξεπερνά τους {MaxTitleLength} χαρακτήρες." };

        // Παλιά προθεσμία επιτρέπεται (η εργασία απλώς έχει αργήσει). Κόβουμε μόνο τα προφανή λάθη.
        if (input.DueDate is not null && (input.DueDate.Value.Year < 2000 || input.DueDate.Value.Year > 2100))
            errors["dueDate"] = new[] { "Έλεγξε τη χρονιά της ημερομηνίας." };

        // Το χωράφι, αν δοθεί, πρέπει να είναι δικό σου.
        if (input.FieldId is not null)
        {
            var ownsField = await db.Fields.AnyAsync(f => f.Id == input.FieldId && f.UserId == userId);
            if (!ownsField)
                errors["fieldId"] = new[] { "Το χωράφι δεν βρέθηκε." };
        }

        return errors;
    }
}
