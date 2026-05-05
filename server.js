import express from "express";
import cors from "cors";
import multer from "multer";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";
import pdf from "pdf-parse";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));

const upload = multer({ storage: multer.memoryStorage() });

const API_KEY = process.env.API_KEY;
const genAI = new GoogleGenerativeAI(API_KEY);

app.get("/", (req, res) => {
  res.send("CACA AI SERVER AKTIF 🚀");
});

app.post("/chat", upload.single("file"), async (req, res) => {
  try {
    const text = req.body.text || "";
    let prompt = text;

    if (req.file) {
      const file = req.file;

      if (file.mimetype === "application/pdf") {
        const data = await pdf(file.buffer);
        prompt += "\n\nIsi PDF:\n" + data.text.slice(0, 8000);
      } else if (file.mimetype.startsWith("text/")) {
        const fileText = file.buffer.toString("utf-8");
        prompt += "\n\nIsi File:\n" + fileText.slice(0, 8000);
      } else {
        prompt += `\n\nUser mengirim file: ${file.originalname}`;
      }
    }

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash"
    });

    const result = await model.generateContent(prompt);
    const reply = result.response.text();

    res.json({ reply });
  } catch (e) {
    console.error(e);
    res.status(500).json({ reply: "Error AI" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Server jalan di port " + PORT);
});
