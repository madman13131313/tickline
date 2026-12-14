namespace Tickline;

public record Step(Quote Incoming, Quote? Before, Quote After, bool Accepted, decimal? Basket);

public static class Replay
{
    private static readonly Quote[] Opening = [
        new("AXN", 10, 100m),
        new("VLT", 1, 20m),
        new("AXN", 12, 101.25m)
    ];

    public static Step[] Run() => Play([
        .. Opening,
        new("AXN", 11, 98m),
        new("AXN", 12, 101.25m),
        new("VLT", 2, 20.01m)
    ]);

    // Change only the fourth message. Each request starts with a fresh book.
    public static Step TryQuote(int sequence, decimal price) =>
        Play([.. Opening, new("AXN", sequence, price)])[^1];

    private static Step[] Play(Quote[] stream)
    {
        var book = new QuoteBook();
        var steps = new List<Step>();
        foreach (var quote in stream)
        {
            var before = book.Find(quote.Symbol);
            bool accepted = book.Apply(quote);
            var after = book.Find(quote.Symbol)!.Value;
            steps.Add(new Step(quote, before, after, accepted, book.BasketValue()));
        }
        return steps.ToArray();
    }
}
