using Backend.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Backend.Data;

public class AppDbContext : IdentityUserContext<AppUser>
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<Field> Fields { get; set; }
    public DbSet<Entry> Entries { get; set; }
    public DbSet<FarmTask> Tasks { get; set; }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        // Απαραίτητο: εδώ το Identity ορίζει τους δικούς του πίνακες.
        base.OnModelCreating(builder);

        builder.Entity<AppUser>().Property(u => u.FullName).HasMaxLength(100);

        // Κάθε χωράφι ανήκει υποχρεωτικά σε έναν χρήστη.
        builder.Entity<Field>()
            .HasOne<AppUser>()
            .WithMany()
            .HasForeignKey(f => f.UserId)
            .IsRequired()
            .OnDelete(DeleteBehavior.Cascade);

        builder.Entity<Entry>(entry =>
        {
            entry.Property(e => e.Kind).HasConversion<string>().HasMaxLength(10);
            entry.Property(e => e.Amount).HasPrecision(12, 2);
            entry.Property(e => e.Category).HasMaxLength(30);
            entry.Property(e => e.Note).HasMaxLength(200);

            // Κάθε καταχώρηση ανήκει υποχρεωτικά σε έναν χρήστη.
            entry.HasOne<AppUser>()
                .WithMany()
                .HasForeignKey(e => e.UserId)
                .IsRequired()
                .OnDelete(DeleteBehavior.Cascade);

            // Η βάση δεν αφήνει να σβηστεί χωράφι που έχει καταχωρήσεις (αρχειοθετείται αντί γι' αυτό).
            // NoAction αντί για Restrict: ο έλεγχος γίνεται στο τέλος της εντολής, οπότε αν σβηστεί
            // ολόκληρος ο λογαριασμός, σβήνονται μαζί χωράφια και καταχωρήσεις χωρίς σφάλμα.
            entry.HasOne<Field>()
                .WithMany()
                .HasForeignKey(e => e.FieldId)
                .OnDelete(DeleteBehavior.NoAction);

            // Οι καταχωρήσεις διαβάζονται πάντα ανά χρήστη και ταξινομημένες κατά ημερομηνία.
            entry.HasIndex(e => new { e.UserId, e.Date });
        });

        builder.Entity<FarmTask>(task =>
        {
            task.Property(t => t.Title).HasMaxLength(100);

            // Κάθε εργασία ανήκει υποχρεωτικά σε έναν χρήστη.
            task.HasOne<AppUser>()
                .WithMany()
                .HasForeignKey(t => t.UserId)
                .IsRequired()
                .OnDelete(DeleteBehavior.Cascade);

            // Αν διαγραφεί το χωράφι, η εργασία μένει και γίνεται γενική (FieldId = κενό).
            task.HasOne<Field>()
                .WithMany()
                .HasForeignKey(t => t.FieldId)
                .OnDelete(DeleteBehavior.SetNull);
        });
    }
}