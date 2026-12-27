using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Driver;
using SchoolMS.Infrastructure;

namespace SchoolMS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class RagController : ControllerBase
{
    private readonly IMongoCollection<PolicyChunk> _chunks;
    private readonly HttpClient _http;
    private readonly string _apiKey;
    private readonly string _model;

    public RagController(MongoDbContext db, IHttpClientFactory httpFactory, IConfiguration config)
    {
        _chunks = db.Database.GetCollection<PolicyChunk>("PolicyChunks");
        _http = httpFactory.CreateClient();
        _apiKey = config["Gemini:ApiKey"] ?? string.Empty;
        _model = config["Gemini:Model"] ?? "gemini-2.5-flash";
    }

    [HttpPost("upload")]
    [Authorize(Roles = "Admin,Principal")]
    public async Task<IActionResult> UploadPolicy([FromBody] UploadPolicyRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title) || string.IsNullOrWhiteSpace(request.Content))
            return BadRequest(new { message = "Title and policy content are required." });

        await _chunks.DeleteManyAsync(c => c.Title == request.Title.Trim());

        var paragraphs = request.Content
            .Split(new[] { "\r\n\r\n", "\n\n" }, StringSplitOptions.RemoveEmptyEntries);

        var newChunks = new List<PolicyChunk>();
        foreach (var p in paragraphs)
        {
            var text = p.Trim();
            if (text.Length > 0)
            {
                newChunks.Add(new PolicyChunk
                {
                    Title = request.Title.Trim(),
                    Text = text,
                    UploadedAt = DateTime.UtcNow
                });
            }
        }

        if (newChunks.Count > 0)
            await _chunks.InsertManyAsync(newChunks);

        return Ok(new { message = $"Indexed {newChunks.Count} policy sections from '{request.Title}'." });
    }

    [HttpGet("documents")]
    public async Task<IActionResult> GetDocuments()
    {
        var all = await _chunks.Find(_ => true).ToListAsync();
        var docs = all
            .GroupBy(c => c.Title)
            .Select(g => new { title = g.Key, sections = g.Count(), uploadedAt = g.Max(x => x.UploadedAt) })
            .ToList();

        return Ok(docs);
    }

    [HttpPost("ask")]
    public async Task<IActionResult> Ask([FromBody] AskPolicyRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Question))
            return BadRequest(new { message = "Question is required." });

        if (string.IsNullOrWhiteSpace(_apiKey))
            return BadRequest(new { message = "Gemini:ApiKey is empty in appsettings.json. Add your key when ready to test AI answers." });

        var allChunks = await _chunks.Find(_ => true).ToListAsync();
        if (allChunks.Count == 0)
            return Ok(new
            {
                answer = "No school policy documents have been uploaded yet. Please ask an Admin to upload a policy first.",
                sources = Array.Empty<string>()
            });

        var keywords = request.Question.ToLowerInvariant()
            .Split(new[] { ' ', '?', '.', ',', '!', ';', ':' }, StringSplitOptions.RemoveEmptyEntries)
            .Where(w => w.Length > 2)
            .Distinct()
            .ToList();

        var topChunks = allChunks
            .Select(c => new
            {
                Chunk = c,
                Score = keywords.Count(k => c.Text.ToLowerInvariant().Contains(k) || c.Title.ToLowerInvariant().Contains(k))
            })
            .OrderByDescending(x => x.Score)
            .Take(5)
            .Select(x => x.Chunk)
            .ToList();

        var contextText = string.Join("\n\n---\n\n", topChunks.Select(c => $"[Source: {c.Title}]\n{c.Text}"));
        var prompt = $"""
            You are a helpful School Policy Assistant. Answer the user's question using ONLY the school policy excerpts provided below.
            If the answer is not found in the excerpts, say "I could not find that information in the uploaded school policies."

            SCHOOL POLICY EXCERPTS:
            {contextText}

            USER QUESTION:
            {request.Question}
            """;

        var baseUrl = "https://googleapis.com";
        var path = $"/v1beta/models/{_model}:generateContent?key={_apiKey}";
        var url = baseUrl + path;

        var payload = JsonSerializer.Serialize(new
        {
            contents = new[] { new { parts = new[] { new { text = prompt } } } }
        });

        var response = await _http.PostAsync(url, new StringContent(payload, Encoding.UTF8, "application/json"));
        if (!response.IsSuccessStatusCode)
        {
            var err = await response.Content.ReadAsStringAsync();
            return StatusCode(502, new { message = "Gemini API error", details = err });
        }

        var json = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(json);
        var answer = doc.RootElement
            .GetProperty("candidates")[0]
            .GetProperty("content")
            .GetProperty("parts")[0]
            .GetProperty("text")
            .GetString();

        var sources = topChunks.Select(c => c.Title).Distinct().ToList();
        return Ok(new { answer, sources });
    }
}

public class PolicyChunk
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string Id { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Text { get; set; } = string.Empty;
    public DateTime UploadedAt { get; set; }
}

public record UploadPolicyRequest(string Title, string Content);
public record AskPolicyRequest(string Question);
