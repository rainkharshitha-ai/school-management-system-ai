using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace SchoolMS.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Principal,Teacher")]
public class AiController : ControllerBase
{
    private readonly IHttpClientFactory _httpFactory;
    private readonly IConfiguration _config;
    private readonly ILogger<AiController> _logger;

    public AiController(
        IHttpClientFactory httpFactory,
        IConfiguration config,
        ILogger<AiController> logger)
    {
        _httpFactory = httpFactory;
        _config = config;
        _logger = logger;
    }

    [HttpPost("generate")]
    public async Task<IActionResult> Generate([FromBody] AiPromptRequest request)
    {
        var apiKey = _config["Gemini:ApiKey"];
        if (string.IsNullOrWhiteSpace(apiKey))
            return StatusCode(500, new { message = "Gemini API key is not set. See Gemini:ApiKey in the settings." });

        if (string.IsNullOrWhiteSpace(request.Topic))
            return BadRequest(new { message = "Topic is required." });

        var topic = request.Topic.Trim();
        if (topic.Length > 500)
            return BadRequest(new { message = "Topic is too long (maximum 500 characters)." });

        var type = (request.Type ?? "homework").Trim().ToLowerInvariant();
        var grade = string.IsNullOrWhiteSpace(request.Grade) ? "8" : request.Grade.Trim();

        var prompt = type switch
        {
            "quiz" => $"Create a 5-question multiple-choice quiz with the correct answers marked, for Grade {grade} students, on this topic: {topic}.",
            "report" => $"Write a short, kind and encouraging school report card comment based on this: {topic}.",
            _ => $"Create a clear homework assignment with 5 questions for Grade {grade} students, on this topic: {topic}."
        };

        var model = _config["Gemini:Model"];
        if (string.IsNullOrWhiteSpace(model)) model = "gemini-3.5-flash";

        var url = $"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent";

        var payload = JsonSerializer.Serialize(new
        {
            contents = new[]
            {
                new
                {
                    parts = new[] { new { text = prompt } }
                }
            }
        });

        using var message = new HttpRequestMessage(HttpMethod.Post, url)
        {
            Content = new StringContent(payload, Encoding.UTF8, "application/json")
        };
        message.Headers.Add("x-goog-api-key", apiKey);

        HttpResponseMessage response;
        try
        {
            var client = _httpFactory.CreateClient();
            client.Timeout = TimeSpan.FromSeconds(60);
            response = await client.SendAsync(message);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            _logger.LogError(ex, "Could not reach the Gemini service");
            return StatusCode(502, new { message = "Could not reach the Gemini service. Check the internet connection." });
        }

        var body = await response.Content.ReadAsStringAsync();

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogWarning("Gemini returned {Status}: {Body}", (int)response.StatusCode, body);
            return StatusCode(502, new
            {
                message = $"Gemini API error ({(int)response.StatusCode}).",
                details = body
            });
        }

        try
        {
            using var doc = JsonDocument.Parse(body);

            if (doc.RootElement.TryGetProperty("candidates", out var candidates) &&
                candidates.GetArrayLength() > 0 &&
                candidates[0].TryGetProperty("content", out var content) &&
                content.TryGetProperty("parts", out var parts) &&
                parts.GetArrayLength() > 0)
            {
                var text = new StringBuilder();
                foreach (var part in parts.EnumerateArray())
                {
                    if (part.TryGetProperty("text", out var t))
                        text.Append(t.GetString());
                }

                if (text.Length > 0)
                    return Ok(new { result = text.ToString() });
            }

            return StatusCode(502, new
            {
                message = "Gemini returned no text. The answer may have been blocked by a safety filter.",
                details = body
            });
        }
        catch (JsonException)
        {
            return StatusCode(502, new { message = "Gemini sent an answer that could not be read." });
        }
    }
}

public record AiPromptRequest(string? Type, string? Topic, string? Grade);