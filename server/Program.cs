using Tickline;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSignalR();
builder.Services.AddSingleton<MarketFeed>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<MarketFeed>());

var app = builder.Build();
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapHub<MarketHub>("/market");
app.MapGet("/api/replay", Replay.Run);
app.MapGet("/api/replay/try", (int sequence, decimal price) =>
{
    if (sequence < 1 || price is <= 0 or > 999999.99m || decimal.Round(price, 2) != price)
        return Results.BadRequest("Use a positive sequence and a price from 0.01 to 999999.99 in whole cents.");

    return Results.Ok(Replay.TryQuote(sequence, price));
});
app.Run();
