import express from "express";
import fetch from "node-fetch";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// 📂 Load JSON data
const data = JSON.parse(fs.readFileSync("./data.json", "utf-8"));

// 🔍 Simple search function (RAG)
function searchData(query) {
    const q = query.toLowerCase();

    let context = "";

    if (q.includes("project")) {
        context += "Projects:\n";
        data.projects.forEach(p => {
            context += `- ${p.name}: ${p.desc}\n`;
        });
    }

    if (q.includes("skill")) {
        context += "Skills: " + data.skills.join(", ") + "\n";
    }

    if (q.includes("experience")) {
        context += "Experience: " + data.experience + "\n";
    }

    if (q.includes("who") || q.includes("about")) {
        context += `Name: ${data.name}\nRole: ${data.role}\n`;
    }

    return context || JSON.stringify(data);
}

// 💬 Chat API
app.post("/chat", async (req, res) => {
    try {
        const userMsg = req.body.message;

        // 🔍 RAG context
        const context = searchData(userMsg);

        const prompt = `
You are Abhijith's portfolio assistant.

Use the context below to answer:

${context}

User: ${userMsg}

Keep answers short, clear, and professional.
`;

        const response = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": process.env.GEMINI_API_KEY
                },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }]
                })
            }
        );

        const result = await response.json();

        res.json({
            reply:
                result?.candidates?.[0]?.content?.parts?.[0]?.text ||
                "No response"
        });

    } catch (err) {
        console.error(err);
        res.json({ reply: "Server error" });
    }
});

app.listen(5000, () => console.log("🚀 RAG Server running on 5000"));