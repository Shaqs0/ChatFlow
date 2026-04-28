using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChatFlow.Migrations
{
    /// <inheritdoc />
    public partial class MigrationName7 : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "LastSeenAt",
                table: "UserPresences",
                newName: "LastSeenAT");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "LastSeenAT",
                table: "UserPresences",
                newName: "LastSeenAt");
        }
    }
}
