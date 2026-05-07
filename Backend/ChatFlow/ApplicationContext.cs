using ChatFlow.Configuration;
using ChatFlow.Models.DB;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace ChatFlow;

public class ApplicationContext: DbContext
{
    // Таблицы
    public DbSet<Persons> Persons { get; set; }
    public DbSet<DataPersons> DataPersons { get; set; }
    public DbSet<Sessions> Sessions { get; set; }
    public DbSet<Images> Images { get; set; }
    public DbSet<Invite> Invites { get; set; }
    public DbSet<UserPresence> UserPresences { get; set; }
    public DbSet<AdminUser> AdminUsers { get; set; }
    public DbSet<AdminAuditLog> AdminAuditLogs { get; set; }
    
    public ApplicationContext(DbContextOptions<ApplicationContext> options) : base(options) { }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Persons>()
            .HasKey(p => p.Id);

        modelBuilder.Entity<Persons>()
            .HasAlternateKey(p => p.PersonId);

        // Один к одному: Persons ↔ DataPersons (по строковому PersonId)
        modelBuilder.Entity<Persons>()
            .HasOne(p => p.DataPersons)
            .WithOne(dp => dp.Persons)
            .HasForeignKey<DataPersons>(dp => dp.PersonId)
            .HasPrincipalKey<Persons>(p => p.PersonId);

        modelBuilder.Entity<UserPresence>()
            .HasKey(p => p.Id);

        modelBuilder.Entity<UserPresence>()
            .HasIndex(p => p.PersonId)
            .IsUnique();

        modelBuilder.Entity<UserPresence>()
            .HasOne(p => p.Person)
            .WithOne()
            .HasForeignKey<UserPresence>(p => p.PersonId)
            .HasPrincipalKey<Persons>(p => p.PersonId);

        // Один ко многим: DataPersons ↔ Images (по строковому PersonId)
        modelBuilder.Entity<DataPersons>()
            .HasMany(dp => dp.Images)
            .WithOne(img => img.DataPersons)
            .HasForeignKey(img => img.PersonId)
            .HasPrincipalKey(dp => dp.PersonId);
        
        modelBuilder.Entity<Persons>()
            .HasIndex(p => p.PersonId)
            .IsUnique();

        modelBuilder.Entity<AdminUser>()
            .HasKey(a => a.Id);

        modelBuilder.Entity<AdminUser>()
            .HasIndex(a => a.Email)
            .IsUnique();

        modelBuilder.Entity<AdminAuditLog>()
            .HasKey(a => a.Id);

        modelBuilder.Entity<AdminAuditLog>()
            .Property(a => a.Id)
            .ValueGeneratedOnAdd();

        modelBuilder.Entity<AdminAuditLog>()
            .HasOne(a => a.AdminUser)
            .WithMany()
            .HasForeignKey(a => a.AdminUserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<ApplicationContext>
{
    public ApplicationContext CreateDbContext(string[] args)
    {
        var environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") ?? "Development";
        
        var optionsBuilder = new DbContextOptionsBuilder<ApplicationContext>();
        var builder = new ConfigurationBuilder()
            .SetBasePath(Directory.GetCurrentDirectory())
            .AddEnvironmentVariables(); // на всякий случай
        
        builder.AddJsonFile("appsettings.json", optional: true, reloadOnChange: true)
            .AddJsonFile($"appsettings.{environment}.json", optional: true, reloadOnChange: true);


        var configuration = builder.Build();
        var connectionString = configuration["MySql-Migration"];
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new InvalidOperationException("MySql-Migration connection string is missing.");

        optionsBuilder.UseMySql(
            connectionString,
            ServerVersion.AutoDetect(connectionString),
            mySqlOptions => mySqlOptions.EnableRetryOnFailure(
                maxRetryCount: 5,
                maxRetryDelay: TimeSpan.FromSeconds(10),
                errorNumbersToAdd: null));

        return new ApplicationContext(optionsBuilder.Options);
    }
}