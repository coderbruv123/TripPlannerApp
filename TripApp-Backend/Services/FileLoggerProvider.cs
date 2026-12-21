using System.Collections.Concurrent;
using System.Text.Json;

namespace TripApp_Backend.Services;

/// <summary>Minimal structured JSON file logger (no external package).</summary>
public sealed class FileLoggerProvider : ILoggerProvider
{
    private readonly StreamWriter _writer;
    private readonly object _lock = new();
    private readonly LogLevel _minLevel;

    public FileLoggerProvider(string path, LogLevel minLevel = LogLevel.Information)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(path))!);
        var stream = new FileStream(path, FileMode.Append, FileAccess.Write, FileShare.ReadWrite);
        _writer = new StreamWriter(stream) { AutoFlush = true };
        _minLevel = minLevel;
    }

    public ILogger CreateLogger(string categoryName) => new FileLogger(categoryName, _writer, _lock, _minLevel);
    public void Dispose() { lock (_lock) _writer.Dispose(); }

    private sealed class FileLogger : ILogger
    {
        private readonly string _category;
        private readonly StreamWriter _writer;
        private readonly object _lock;
        private readonly LogLevel _min;
        public FileLogger(string category, StreamWriter writer, object @lock, LogLevel min) { _category = category; _writer = writer; _lock = @lock; _min = min; }
        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;
        public bool IsEnabled(LogLevel logLevel) => logLevel >= _min;
        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
        {
            if (!IsEnabled(logLevel)) return;
            var record = new Dictionary<string, object?>
            {
                ["ts"] = DateTime.UtcNow.ToString("o"),
                ["level"] = logLevel.ToString(),
                ["category"] = _category,
                ["message"] = formatter(state, exception),
                ["exception"] = exception?.ToString()
            };
            var line = JsonSerializer.Serialize(record);
            lock (_lock) { _writer.WriteLine(line); }
        }
    }
}
