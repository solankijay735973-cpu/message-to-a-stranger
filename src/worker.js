
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const headers = {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    };

    if (url.pathname === "/api/messages" && request.method === "POST") {
      try {
        const body = await request.json();
        const content = typeof body.content === "string"
          ? body.content.trim()
          : "";

        if (!content || content.length > 500) {
          return Response.json(
            { error: "Message must be between 1 and 500 characters." },
            { status: 400, headers }
          );
        }

        await env.DB.prepare(
          "INSERT INTO messages (content) VALUES (?)"
        ).bind(content).run();

        return Response.json(
          { success: true },
          { status: 201, headers }
        );
      } catch {
        return Response.json(
          { error: "Could not submit message." },
          { status: 400, headers }
        );
      }
    }

    if (url.pathname === "/api/messages/random" && request.method === "GET") {
      const message = await env.DB.prepare(
        "SELECT id, content FROM messages WHERE status = 'approved' AND removed_at IS NULL ORDER BY RANDOM() LIMIT 1"
      ).first();

      if (!message) {
        return Response.json(
          { error: "No approved messages are available yet." },
          { status: 404, headers }
        );
      }

      return Response.json(message, { headers });
    }

    if (url.pathname.startsWith("/api/")) {
      return Response.json(
        { error: "Not found." },
        { status: 404, headers }
      );
    }

    return env.ASSETS.fetch(request);
  }
};
