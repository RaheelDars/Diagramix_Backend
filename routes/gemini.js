import express from "express";
import { protect } from "../middleware/auth.js";

const router = express.Router();
const GROQ = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "llama-3.3-70b-versatile";

async function groq(systemPrompt, userMsg) {
  const res = await fetch(GROQ, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userMsg }],
      max_tokens: 2048,
      temperature: 0.3,
    }),
  });
  if (!res.ok) { const e = await res.json(); throw new Error(e.error?.message || "Groq API error"); }
  const data = await res.json();
  return data.choices[0].message.content.trim();
}

function parseJSON(text) {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("No JSON found in response");
  return JSON.parse(m[0]);
}

// ── POST /api/gemini/validate-prompt ─────────────────────────────────────────
router.post("/validate-prompt", protect, async (req, res) => {
  const { prompt, type } = req.body;
  if (!prompt) return res.status(400).json({ message: "Prompt is required" });

  const system = `You are a strict diagram prompt validator.
Your job: decide if the user's input is a VALID, meaningful prompt for generating a "${type}" diagram in a software/system/business context.

VALID examples for any diagram type:
- "E-commerce website with users, products, orders"
- "User login flow with authentication"
- "Hospital management system database"
- "Mobile app development project timeline"

INVALID examples (reject these):
- Random words, gibberish, jokes, greetings
- Questions unrelated to software/systems/business
- Single words with no context (unless clearly a system name)
- Inappropriate or offensive content

Reply ONLY with this exact JSON (no extra text):
{"valid": true, "reason": ""}
or
{"valid": false, "reason": "Brief explanation of why it is invalid (max 10 words)"}`;

  try {
    const text = await groq(system, `Prompt to validate: "${prompt}"`);
    res.json(parseJSON(text));
  } catch (e) {
    // If validation itself fails, allow the request through
    res.json({ valid: true, reason: "" });
  }
});

// ── POST /api/gemini/generate-uml ─────────────────────────────────────────────
router.post("/generate-uml", protect, async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ message: "Prompt is required" });

  const system = `You are a UML class diagram generator. Return ONLY valid JSON:
{
  "classes": [{ "title": "Name", "attributes": ["+ attr: Type"], "methods": ["+ method(): Type"], "left": 100, "top": 100 }],
  "connections": [{ "from": "A", "to": "B", "label": "short label", "type": "one to many" }]
}
Rules: UML notation (+ public, - private, # protected). type must be one of: "one to one","one to many","many to one","many to many". Generate 2-5 classes.`;

  try {
    const text = await groq(system, `Describe: ${prompt}`);
    res.json(parseJSON(text));
  } catch (e) {
    console.error("UML error:", e);
    res.status(500).json({ message: e.message });
  }
});

// ── POST /api/gemini/generate-flowchart ───────────────────────────────────────
router.post("/generate-flowchart", protect, async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ message: "Prompt is required" });

  const system = `You are a flowchart diagram generator. Return ONLY valid JSON:
{
  "title": "Process Title",
  "nodes": [
    { "id": "1", "type": "start", "label": "Start" },
    { "id": "2", "type": "process", "label": "Step Description" },
    { "id": "3", "type": "decision", "label": "Is Valid?" },
    { "id": "4", "type": "io", "label": "Input/Output" },
    { "id": "5", "type": "end", "label": "End" }
  ],
  "edges": [
    { "from": "1", "to": "2", "label": "" },
    { "from": "3", "to": "2", "label": "No" },
    { "from": "3", "to": "4", "label": "Yes" }
  ]
}
Rules:
- node type must be one of: start, end, process, decision, io
- Exactly ONE start node and ONE end node
- Decision nodes must have exactly 2 outgoing edges labeled "Yes"/"No" or "True"/"False"
- Generate 4-8 nodes total, realistic for the described process
- Do NOT include left/top — layout is handled by the frontend`;

  try {
    const text = await groq(system, `Process to diagram: ${prompt}`);
    res.json(parseJSON(text));
  } catch (e) {
    console.error("Flowchart error:", e);
    res.status(500).json({ message: e.message });
  }
});

// ── POST /api/gemini/generate-er ──────────────────────────────────────────────
router.post("/generate-er", protect, async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ message: "Prompt is required" });

  const system = `You are a database ER diagram generator. Return ONLY valid JSON:
{
  "title": "Schema Name",
  "entities": [
    {
      "name": "EntityName",
      "fields": [
        { "name": "id", "type": "UUID", "isPK": true },
        { "name": "foreign_id", "type": "UUID", "isFK": true, "references": "OtherEntity" },
        { "name": "field_name", "type": "VARCHAR" }
      ]
    }
  ],
  "relations": [
    { "from": "Entity1", "to": "Entity2", "type": "one to many", "label": "has" }
  ]
}
Rules:
- Every entity must have exactly one PK field (isPK: true)
- FK fields must have references pointing to existing entity name
- relation type must be: "one to one","one to many","many to one","many to many"
- Generate 3-5 entities with 3-6 fields each
- Use realistic SQL types: UUID, INT, VARCHAR, TEXT, BOOLEAN, TIMESTAMP, DECIMAL, ENUM`;

  try {
    const text = await groq(system, `Database for: ${prompt}`);
    res.json(parseJSON(text));
  } catch (e) {
    console.error("ER error:", e);
    res.status(500).json({ message: e.message });
  }
});

// ── POST /api/gemini/generate-gantt ──────────────────────────────────────────
router.post("/generate-gantt", protect, async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ message: "Prompt is required" });

  const system = `You are a project management expert. Return ONLY valid JSON for a Gantt chart:
{
  "title": "Project Title",
  "totalWeeks": 12,
  "phases": [
    {
      "name": "Phase 1: Planning",
      "color": "#00685f",
      "tasks": [
        { "name": "Task Name", "startWeek": 1, "durationWeeks": 2, "progress": 100 }
      ]
    }
  ]
}
Rules:
- totalWeeks = total project duration (8-16 weeks)
- startWeek is 1-based, durationWeeks >= 1
- No task should exceed totalWeeks
- progress 0-100 (completed tasks = 100, in-progress = 10-90, future = 0)
- Generate 3-4 phases with 2-4 tasks each
- Colors per phase: use "#00685f","#0369a1","#7c3aed","#b45309"`;

  try {
    const text = await groq(system, `Project: ${prompt}`);
    res.json(parseJSON(text));
  } catch (e) {
    console.error("Gantt error:", e);
    res.status(500).json({ message: e.message });
  }
});

// ── POST /api/gemini/generate-sequence ───────────────────────────────────────
router.post("/generate-sequence", protect, async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ message: "Prompt is required" });

  const system = `You are a software architect. Return ONLY valid JSON for a sequence diagram:
{
  "title": "Sequence Title",
  "actors": ["Client", "Server", "Database"],
  "messages": [
    { "from": "Client", "to": "Server", "label": "1. POST /login", "type": "sync" },
    { "from": "Server", "to": "Database", "label": "2. findUser(email)", "type": "sync" },
    { "from": "Database", "to": "Server", "label": "3. userRecord", "type": "return" },
    { "from": "Server", "to": "Client", "label": "4. 200 OK + JWT", "type": "return" }
  ]
}
Rules:
- actors: 2-5 unique actor names
- message type must be: "sync" (solid arrow), "return" (dashed arrow), "async" (open arrow), "self" (self-call)
- "self" messages: from and to must be the same actor
- Generate 4-10 messages showing realistic interaction flow
- Number messages sequentially in labels`;

  try {
    const text = await groq(system, `Sequence for: ${prompt}`);
    res.json(parseJSON(text));
  } catch (e) {
    console.error("Sequence error:", e);
    res.status(500).json({ message: e.message });
  }
});

export default router;
