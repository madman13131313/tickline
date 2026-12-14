using Microsoft.AspNetCore.SignalR;

namespace Tickline;

public record Asset(string Symbol, string Name, decimal Reference);
public record Frame(long Time, Quote[] Quotes, decimal Basket);
public record History(Asset[] Assets, Frame[] Frames);

public sealed class MarketHub(MarketFeed feed) : Hub
{
    public History GetHistory() => feed.Snapshot();
}

public sealed class MarketFeed : BackgroundService
{
    private static readonly Asset[] Assets = [
        new("AXN", "Axion Labs", 184.20m),
        new("VLT", "Volt Systems", 76.85m),
        new("ORB", "Orbit Health", 212.40m),
        new("LUM", "Lumen Grid", 48.63m),
        new("NVA", "Nova Works", 127.50m),
        new("CRN", "Cairn Energy", 95.32m)
    ];

    private readonly IHubContext<MarketHub> hub;
    private readonly QuoteBook book = new();
    private readonly Queue<Frame> frames = new();
    private readonly Random random = new(71);
    private const int Window = 901;

    public MarketFeed(IHubContext<MarketHub> hub)
    {
        this.hub = hub;
        long now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        // Seed 15 minutes of synthetic prices so a new session has a chart immediately.
        for (int i = Window - 1; i >= 0; i--) Advance(now - i);
    }

    public History Snapshot()
    {
        lock (frames) return new History(Assets, frames.ToArray());
    }

    private Frame Advance(long time)
    {
        var quotes = new Quote[Assets.Length];
        for (int i = 0; i < Assets.Length; i++)
        {
            var asset = Assets[i];
            var last = book.Find(asset.Symbol) ?? new Quote(asset.Symbol, 0, asset.Reference);
            decimal drift = (asset.Reference - last.Price) * 0.003m;
            decimal noise = asset.Reference * random.Next(-10, 11) / 10000m;
            decimal price = decimal.Round(last.Price + drift + noise, 2);
            var quote = new Quote(asset.Symbol, last.Sequence + 1, price);
            book.Apply(quote);
            quotes[i] = quote;
        }
        var frame = new Frame(time, quotes, book.BasketValue()!.Value);
        // Hub requests may read the window while this single producer advances it.
        lock (frames)
        {
            frames.Enqueue(frame);
            if (frames.Count > Window) frames.Dequeue();
        }
        return frame;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(1));
        long timestamp = Snapshot().Frames[^1].Time;
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            long now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            if (now <= timestamp) continue;
            timestamp = now;
            var frame = Advance(now);
            await hub.Clients.All.SendAsync("Tick", frame, stoppingToken);
        }
    }
}
