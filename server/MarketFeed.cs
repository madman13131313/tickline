using Microsoft.AspNetCore.SignalR;

namespace Tickline;

public sealed class MarketHub(MarketFeed feed) : Hub
{
    public History GetHistory() => feed.Snapshot();
}

public sealed class MarketFeed(IHubContext<MarketHub> hub) : BackgroundService
{
    private readonly Simulation simulation = new();
    public History Snapshot() => simulation.Snapshot();

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(1));
        long timestamp = Snapshot().Frames[^1].Time;
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            long now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            if (now <= timestamp) continue;
            timestamp = now;
            var frame = simulation.Advance(now);
            await hub.Clients.All.SendAsync("Tick", frame, stoppingToken);
        }
    }
}
