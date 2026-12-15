using System.Security.Claims;
using Backend.Data;
using Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace Backend.Endpoints;

public static class FieldEndpoints
{
    private const int MaxTextLength = 100;

    public static IEndpointRouteBuilder MapFieldEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/fields").WithTags("Fields").RequireAuthorization();

        // Λίστα των χωραφιών του συνδεδεμένου χρήστη.
        // Κανονικά μόνο τα ενεργά. Με ?includeArchived=true και τα αρχειοθετημένα (για τις αναφορές).
        group.MapGet("/", async (bool? includeArchived, ClaimsPrincipal user, AppDbContext db) =>
        {
            var userId = GetUserId(user);
            var query = db.Fields.AsNoTracking().Where(f => f.UserId == userId);
            if (includeArchived != true) query = query.Where(f => f.ArchivedAt == null);

            return Results.Ok(await query.OrderBy(f => f.Id).ToListAsync());
        });

        // Ένα χωράφι
        group.MapGet("/{id:int}", async (int id, ClaimsPrincipal user, AppDbContext db) =>
        {
            var userId = GetUserId(user);
            var field = await db.Fields.AsNoTracking()
                .FirstOrDefaultAsync(f => f.Id == id && f.UserId == userId);
            return field is null ? Results.NotFound() : Results.Ok(field);
        });

        // Δημιουργία
        group.MapPost("/", async (FieldInput input, ClaimsPrincipal user, AppDbContext db) =>
        {
            var errors = Validate(input);
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            var field = new Field
            {
                Name = input.Name!.Trim(),
                CropType = input.CropType!.Trim(),
                SizeInStremmata = input.SizeInStremmata,
                UserId = GetUserId(user)
            };

            db.Fields.Add(field);
            await db.SaveChangesAsync();
            return Results.Created($"/api/fields/{field.Id}", field);
        });

        // Ενημέρωση
        group.MapPut("/{id:int}", async (int id, FieldInput input, ClaimsPrincipal user, AppDbContext db) =>
        {
            var errors = Validate(input);
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            var userId = GetUserId(user);
            var field = await db.Fields.FirstOrDefaultAsync(f => f.Id == id && f.UserId == userId);
            if (field is null) return Results.NotFound();

            field.Name = input.Name!.Trim();
            field.CropType = input.CropType!.Trim();
            field.SizeInStremmata = input.SizeInStremmata;

            await db.SaveChangesAsync();
            return Results.Ok(field);
        });

        // Αρχειοθέτηση (π.χ. το χωράφι πουλήθηκε). Οι καταχωρήσεις του μένουν για τις αναφορές.
        group.MapPost("/{id:int}/archive", async (int id, ClaimsPrincipal user, AppDbContext db) =>
        {
            var userId = GetUserId(user);
            var field = await db.Fields.FirstOrDefaultAsync(f => f.Id == id && f.UserId == userId);
            if (field is null) return Results.NotFound();

            field.ArchivedAt ??= DateTime.UtcNow;
            await db.SaveChangesAsync();
            return Results.Ok(field);
        });

        // Επαναφορά από το αρχείο
        group.MapPost("/{id:int}/restore", async (int id, ClaimsPrincipal user, AppDbContext db) =>
        {
            var userId = GetUserId(user);
            var field = await db.Fields.FirstOrDefaultAsync(f => f.Id == id && f.UserId == userId);
            if (field is null) return Results.NotFound();

            field.ArchivedAt = null;
            await db.SaveChangesAsync();
            return Results.Ok(field);
        });

        // Οριστική διαγραφή: μόνο αν το χωράφι δεν έχει καταχωρήσεις (π.χ. γράφτηκε κατά λάθος).
        group.MapDelete("/{id:int}", async (int id, ClaimsPrincipal user, AppDbContext db) =>
        {
            var userId = GetUserId(user);
            var field = await db.Fields.FirstOrDefaultAsync(f => f.Id == id && f.UserId == userId);
            if (field is null) return Results.NotFound();

            if (await db.Entries.AnyAsync(e => e.FieldId == id))
            {
                return Results.ValidationProblem(
                    new Dictionary<string, string[]>
                    {
                        ["field"] = new[] { "Το χωράφι έχει έσοδα/έξοδα. Αρχειοθέτησέ το αντί να το διαγράψεις." }
                    },
                    statusCode: StatusCodes.Status409Conflict);
            }

            db.Fields.Remove(field);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        return app;
    }

    // Το id έρχεται από το cookie σύνδεσης, ποτέ από τα δεδομένα που στέλνει ο client.
    private static string GetUserId(ClaimsPrincipal user) =>
        user.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new InvalidOperationException("Λείπει το id του χρήστη.");

    private static Dictionary<string, string[]> Validate(FieldInput input)
    {
        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(input.Name))
            errors["name"] = new[] { "Το όνομα είναι υποχρεωτικό." };
        else if (input.Name.Trim().Length > MaxTextLength)
            errors["name"] = new[] { $"Το όνομα δεν μπορεί να ξεπερνά τους {MaxTextLength} χαρακτήρες." };

        if (string.IsNullOrWhiteSpace(input.CropType))
            errors["cropType"] = new[] { "Ο τύπος καλλιέργειας είναι υποχρεωτικός." };
        else if (input.CropType.Trim().Length > MaxTextLength)
            errors["cropType"] = new[] { $"Ο τύπος καλλιέργειας δεν μπορεί να ξεπερνά τους {MaxTextLength} χαρακτήρες." };

        if (double.IsNaN(input.SizeInStremmata) || double.IsInfinity(input.SizeInStremmata) || input.SizeInStremmata <= 0)
            errors["sizeInStremmata"] = new[] { "Τα στρέμματα πρέπει να είναι αριθμός μεγαλύτερος από 0." };

        return errors;
    }
}