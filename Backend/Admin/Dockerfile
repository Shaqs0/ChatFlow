FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

COPY ["Admin/Admin.csproj", "Admin/"]
COPY ["ChatFlow/ChatFlow.csproj", "ChatFlow/"]
RUN dotnet restore "Admin/Admin.csproj"

COPY . .
WORKDIR /src/Admin
RUN dotnet publish -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app

ENV ASPNETCORE_ENVIRONMENT=Production

COPY --from=build /app/publish .

EXPOSE 8080
EXPOSE 8081

ENTRYPOINT ["dotnet", "Admin.dll"]
