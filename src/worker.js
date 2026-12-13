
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

        // Basic protection against sharing personal contact details.
        const hasEmail = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(content);
        const hasLink = /\b(?:https?:\/\/|www\.)\S+/i.test(content);
        const hasPhone = /(?:\+?\d[\d\s().-]{7,}\d)/.test(content);

        if (hasEmail || hasLink || hasPhone) {
          return Response.json(
            { error: "Please keep personal contact details and links out of messages." },
            { status: 400, headers }
          );
        }

        await env.DB.prepare(
          "INSERT INTO messages (content, status, approved_at) VALUES (?, 'approved', CURRENT_TIMESTAMP)"
        ).bind(content).run();

        return Response.json(
          { success: true },
          { status: 201, headers }
        );
      } catch {
        return Response.json(
          { error: "Could not submit message. Please try again." },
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
          { error: "No messages are available yet. Be the first to send one!" },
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
