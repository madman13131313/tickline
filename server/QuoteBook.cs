namespace Tickline;

// Each update is a full price. A sequence number belongs to one symbol in one session.
public readonly record struct Quote(string Symbol, long Sequence, decimal Price);

// One writer owns this book. Only immutable copies of quotes leave it.
public sealed class QuoteBook
{
    private readonly Dictionary<string, Quote> latest = new();

    public bool Apply(Quote incoming)
    {
        if (latest.TryGetValue(incoming.Symbol, out var current)
            && incoming.Sequence <= current.Sequence)
            return false;

        latest[incoming.Symbol] = incoming;
        return true;
    }

    public Quote? Find(string symbol) =>
        latest.TryGetValue(symbol, out var quote) ? quote : null;

    public decimal? BasketValue()
    {
        if (Find("AXN") is not Quote a || Find("VLT") is not Quote b)
            return null;

        return 2 * a.Price + 3 * b.Price;
    }
}
