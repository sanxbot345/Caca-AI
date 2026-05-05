import express from "express";
import multer from "multer";
import cors from "cors";
import fs from "fs";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ dest: "uploads/" });

const API_KEY = "AIzaSyAcbCkOMc186PYdZBXYrS2YN3nUM8Q0ybk";

app.post("/chat", upload.single("file"), async (req, res) => {
  try {
    const contents = [];

    if (req.body.text) {
      contents.push({
        role: "user",
        parts: [{ text: req.body.text }]
      });
    }

    if (req.body.image) {
      const base64 = req.body.image.split(",")[1];
      contents.push({
        role: "user",
        parts: [{
          inline_data: {
            mime_type: "image/png",
            data: base64
          }
        }]
      });
    }

    if (req.file) {
      const buffer = fs.readFileSync(req.file.path);

      if (req.file.mimetype === "application/pdf") {
        const data = await pdfParse(buffer);
        contents.push({
          role: "user",
          parts: [{ text: data.text.slice(0, 4000) }]
        });
      } else {
        contents.push({
          role: "user",
          parts: [{ text: "File: " + req.file.originalname }]
        });
      }

      fs.unlinkSync(req.file.path);
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents })
      }
    );

    const data = await response.json();

    const reply =
      data.candidates?.[0]?.content?.parts?.[0]?.text || "Error AI";

    res.json({ reply });

  } catch (err) {
    res.json({ reply: "Error AI" });
  }
});

app.listen(3000, "0.0.0.0", () => {
  console.log("Server jalan di http://localhost:3000");
});
