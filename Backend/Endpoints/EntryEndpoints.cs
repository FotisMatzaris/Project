using System.Security.Claims;
using Backend.Data;
using Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace Backend.Endpoints;

public static class EntryEndpoints
{
    private const int MaxNoteLength = 200;
    private const decimal MaxAmount = 10_000_000m;

    public static IEndpointRouteBuilder MapEntryEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/entries").WithTags("Entries").RequireAuthorization();

        // Λίστα καταχωρήσεων του χρήστη, οι πιο πρόσφατες πρώτα.
        // Προαιρετικά φίλτρα: ?from=2026-01-01&to=2026-12-31&fieldId=3
        group.MapGet("/", async (DateOnly? from, DateOnly? to, int? fieldId,
            ClaimsPrincipal user, AppDbContext db) =>
        {
            var userId = GetUserId(user);
            var query = db.Entries.AsNoTracking().Where(e => e.UserId == userId);

            if (from is not null) query = query.Where(e => e.Date >= from);
            if (to is not null) query = query.Where(e => e.Date <= to);
            if (fieldId is not null) query = query.Where(e => e.FieldId == fieldId);

            return Results.Ok(await query
                .OrderByDescending(e => e.Date)
                .ThenByDescending(e => e.Id)
                .ToListAsync());
        });

        // Μία καταχώρηση
        group.MapGet("/{id:int}", async (int id, ClaimsPrincipal user, AppDbContext db) =>
        {
            var userId = GetUserId(user);
            var entry = await db.Entries.AsNoTracking()
                .FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId);
            return entry is null ? Results.NotFound() : Results.Ok(entry);
        });

        // Δημιουργία
        group.MapPost("/", async (EntryInput input, ClaimsPrincipal user, AppDbContext db) =>
        {
            var userId = GetUserId(user);
            var errors = await ValidateAsync(input, userId, db);
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            var entry = new Entry { UserId = userId };
            Apply(entry, input);

            db.Entries.Add(entry);
            await db.SaveChangesAsync();
            return Results.Created($"/api/entries/{entry.Id}", entry);
        });

        // Ενημέρωση
        group.MapPut("/{id:int}", async (int id, EntryInput input, ClaimsPrincipal user, AppDbContext db) =>
        {
            var userId = GetUserId(user);
            var entry = await db.Entries.FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId);
            if (entry is null) return Results.NotFound();

            var errors = await ValidateAsync(input, userId, db);
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            Apply(entry, input);
            await db.SaveChangesAsync();
            return Results.Ok(entry);
        });

        // Διαγραφή
        group.MapDelete("/{id:int}", async (int id, ClaimsPrincipal user, AppDbContext db) =>
        {
            var userId = GetUserId(user);
            var entry = await db.Entries.FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId);
            if (entry is null) return Results.NotFound();

            db.Entries.Remove(entry);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        return app;
    }

    // Αντιγράφει τα (ήδη ελεγμένα) δεδομένα του client στην καταχώρηση.
    private static void Apply(Entry entry, EntryInput input)
    {
        entry.Kind = Enum.Parse<EntryKind>(input.Kind!, ignoreCase: true);
        entry.Amount = input.Amount;
        entry.Date = input.Date!.Value;
        entry.Category = input.Category!.Trim();
        entry.FieldId = input.FieldId;
        entry.Note = string.IsNullOrWhiteSpace(input.Note) ? null : input.Note.Trim();
    }

    // Το id έρχεται από το cookie σύνδεσης, ποτέ από τα δεδομένα που στέλνει ο client.
    private static string GetUserId(ClaimsPrincipal user) =>
        user.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new InvalidOperationException("Λείπει το id του χρήστη.");

    private static async Task<Dictionary<string, string[]>> ValidateAsync(
        EntryInput input, string userId, AppDbContext db)
    {
        var errors = new Dictionary<string, string[]>();

        var kindOk = Enum.TryParse<EntryKind>(input.Kind, ignoreCase: true, out var kind)
                     && Enum.IsDefined(kind);
        if (!kindOk)
            errors["kind"] = new[] { "Διάλεξε αν είναι έσοδο ή έξοδο." };

        if (input.Amount <= 0 || input.Amount > MaxAmount)
            errors["amount"] = new[] { "Το ποσό πρέπει να είναι μεγαλύτερο από 0." };
        else if (decimal.Round(input.Amount, 2) != input.Amount)
            errors["amount"] = new[] { "Το ποσό μπορεί να έχει το πολύ 2 δεκαδικά." };

        // Μία μέρα περιθώριο, για διαφορά ζώνης ώρας ανάμεσα σε browser και server.
        var tomorrow = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(1);
        if (input.Date is null)
            errors["date"] = new[] { "Η ημερομηνία είναι υποχρεωτική." };
        else if (input.Date > tomorrow)
            errors["date"] = new[] { "Η ημερομηνία δεν μπορεί να είναι στο μέλλον." };
        else if (input.Date < new DateOnly(2000, 1, 1))
            errors["date"] = new[] { "Η ημερομηνία είναι πολύ παλιά." };

        if (string.IsNullOrWhiteSpace(input.Category))
            errors["category"] = new[] { "Διάλεξε κατηγορία." };
        else if (kindOk && !EntryCategories.IsValid(kind, input.Category.Trim()))
            errors["category"] = new[] { "Η κατηγορία δεν υπάρχει." };

        if (input.Note is not null && input.Note.Trim().Length > MaxNoteLength)
            errors["note"] = new[] { $"Η σημείωση δεν μπορεί να ξεπερνά τους {MaxNoteLength} χαρακτήρες." };

        // Το χωράφι, αν δοθεί, πρέπει να είναι δικό σου (ενεργό ή αρχειοθετημένο).
        if (input.FieldId is not null)
        {
            var ownsField = await db.Fields.AnyAsync(f => f.Id == input.FieldId && f.UserId == userId);
            if (!ownsField)
                errors["fieldId"] = new[] { "Το χωράφι δεν βρέθηκε." };
        }

        return errors;
    }
}