import { createServer } from "http";
import { randomBytes } from "crypto";

const PORT = 3000;


const tokens: Record<string, string> = {};
const tokenUsage: Record<string, number> = {}; // compteur de mots par token

const server = createServer((req, res) => {
  


  if (req.method === "POST" && req.url === "/api/token") {
    let body = "";
    req.on("data", chunk => (body += chunk));
    req.on("end", () => {
      try {
        const { email } = JSON.parse(body);
        if (!email) {
          res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
          res.end(JSON.stringify({ error: "Email manquant" }));
          return;
        }

        const token = randomBytes(16).toString("hex");
        tokens[email] = token;
        tokenUsage[token] = 0;

        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ token }));
        console.log(` Token généré pour ${email}: ${token}`);
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: "JSON invalide" }));
      }
    });
    return;
  }

  
  // POST /api/justify
  
  if (req.method === "POST" && req.url === "/api/justify") {
    let body = "";
    req.on("data", chunk => (body += chunk));
    req.on("end", () => {
      const token = req.headers["authorization"]?.toString().replace("Bearer ", "");
      if (!token || !Object.values(tokens).includes(token)) {
        res.writeHead(401, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: "Token invalide ou manquant" }));
        return;
      }

      const text = body.toString().trim();
      if (!text) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: "Texte manquant" }));
        return;
      }

      // Limite 80 000 mots
      const wordCount = text.split(/\s+/).length;
      if ((tokenUsage[token] + wordCount) > 80000) {
        res.writeHead(402, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: "Limite de mots dépassée" }));
        return;
      }
      tokenUsage[token] += wordCount;

      // Justification
      const justifiedText = justifyText(text, 80);

      
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(justifiedText);
    });
    return;
  }

 

 
  res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify({ error: "Route non trouvée" }));
});

server.listen(PORT, () => {
  console.log(`✅ Serveur démarré sur http://localhost:${PORT}`);
});


// Justification

function justifyText(text: string, lineWidth: number): string {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let lineWords: string[] = [];
  let lineLen = 0;

  for (const word of words) {
    if (lineLen + word.length + lineWords.length > lineWidth) {
      const spacesToAdd = lineWidth - lineLen;
      const gaps = lineWords.length - 1 || 1;
      const spaces = Array(gaps).fill(Math.floor(spacesToAdd / gaps));
      let extraSpaces = spacesToAdd % gaps;

      let line = "";
      for (let i = 0; i < lineWords.length; i++) {
        line += lineWords[i];
        if (i < spaces.length) {
          line += " ".repeat(spaces[i] + (extraSpaces > 0 ? 1 : 0));
          if (extraSpaces > 0) extraSpaces--;
        }
      }

      lines.push(line);
      lineWords = [];
      lineLen = 0;
    }

    lineWords.push(word);
    lineLen += word.length;
  }

  if (lineWords.length > 0) {
    lines.push(lineWords.join(" "));
  }

  return lines.join("\n");
}
