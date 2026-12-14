using System.Runtime.InteropServices.JavaScript;
using System.Text.Json;
using System.Text.Json.Serialization;
using Tickline;

[assembly: System.Runtime.Versioning.SupportedOSPlatform("browser")]

public static partial class Demo
{
    private static readonly Simulation Market = new();

    public static void Main() { }

    [JSExport]
    public static string Snapshot() =>
        JsonSerializer.Serialize(Market.Snapshot(), DemoJson.Default.History);

    [JSExport]
    public static string Tick() =>
        JsonSerializer.Serialize(Market.Advance(DateTimeOffset.UtcNow.ToUnixTimeSeconds()), DemoJson.Default.Frame);

    [JSExport]
    public static string Steps() =>
        JsonSerializer.Serialize(Replay.Run(), DemoJson.Default.StepArray);

    [JSExport]
    public static string Trial(int sequence, int cents) =>
        JsonSerializer.Serialize(Replay.TryQuote(sequence, cents / 100m), DemoJson.Default.Step);
}

[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(History))]
[JsonSerializable(typeof(Frame))]
[JsonSerializable(typeof(Step[]))]
internal partial class DemoJson : JsonSerializerContext;
