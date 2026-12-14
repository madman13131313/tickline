using Tickline;

static void Check(bool ok, string name)
{
    if (!ok) throw new Exception(name);
    Console.WriteLine($"PASS  {name}");
}

var book = new QuoteBook();
Check(book.BasketValue() == null, "Empty basket has no valuation");
Check(book.Apply(new("AXN", 10, 100m)) && book.BasketValue() == null, "Missing price is not zero");
Check(book.Apply(new("VLT", 1, 20m)) && book.BasketValue() == 260m, "Sequences are local to each symbol");
Check(book.Apply(new("AXN", 12, 101.25m)), "A full quote can cross a gap");
Check(!book.Apply(new("AXN", 11, 98m)), "Late update rejected");
Check(!book.Apply(new("AXN", 12, 50m)), "Same sequence cannot rewrite the price");
Check(book.BasketValue() == 262.50m, "Rejected prices cannot change the basket");
book.Apply(new("ORB", 500, 12m));
Check(book.BasketValue() == 262.50m, "Unrelated quotes have no effect");
var replay = Replay.Run();
Check(replay.Select(s => s.Accepted).SequenceEqual([true, true, true, false, false, true]), "Replay decisions");
Check(replay.Select(s => s.Basket).SequenceEqual(new decimal?[] { null, 260m, 262.5m, 262.5m, 262.5m, 262.53m }), "Replay totals");

var lower = Replay.TryQuote(13, 98m);
Check(lower.Accepted && lower.After == new Quote("AXN", 13, 98m) && lower.Basket == 256m,
    "A newer quote can lower the price and the basket");
Check(Replay.TryQuote(11, 98m) == replay[3], "The original fourth quote reproduces the replay");
var conflict = Replay.TryQuote(12, 98m);
Check(!conflict.Accepted && conflict.After == lower.Before && conflict.Basket == 262.50m,
    "Each trial starts from step three, even after a price change");
var samePrice = Replay.TryQuote(13, 101.25m);
Check(samePrice.Accepted && samePrice.After.Sequence == 13 && samePrice.Basket == 262.50m,
    "The sequence can advance without changing the basket");
Check(Replay.Run().SequenceEqual(replay), "Trials leave the fixed replay unchanged");

var simulation = new Simulation();
var start = simulation.Snapshot();
var last = start.Frames[^1];
var next = simulation.Advance(last.Time + 1);
var updated = simulation.Snapshot();
Check(start.Frames.Length == 901 && updated.Frames.Length == 901 && updated.Frames[0] == start.Frames[1],
    "The simulation maintains a bounded history");
Check(updated.Frames[^1] == next && start.Frames[^1] == last && next.Quotes.Length == 6
    && next.Quotes.Zip(last.Quotes).All(pair => pair.First.Symbol == pair.Second.Symbol
        && pair.First.Sequence == pair.Second.Sequence + 1),
    "Each tick advances all six symbols without changing an earlier snapshot");
Check(next.Basket == 2 * next.Quotes[0].Price + 3 * next.Quotes[1].Price,
    "The simulated basket uses current AXN and VLT prices");
