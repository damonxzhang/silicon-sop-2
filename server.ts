import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json({ limit: "10mb" }));

const PORT = 3000;

// Lazy-initialized Gemini client
let aiClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Check active API variables
app.get("/api/config", (req, res) => {
  res.json({
    hasGeminiKey: !!process.env.GEMINI_API_KEY,
  });
});

// API endpoint for AI assistant chat
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { question, context } = req.body;
    const ai = getGenAI();

    if (!ai) {
      // Nice offline fallback response with guided instructions
      const fallbackText = `**[本地专家系统离线应答]** ⚠️ 未配置 \`GEMINI_API_KEY\` 环境变量。

您可以通过 AI Studio UI 中的 **Settings > Secrets** 面板配置您的 API 密钥以启动完整的 Gemini 3.5 智能诊断。

**【基于当前工单的离线紧急排查建议】**：
1. **安全第一**：对 QMA-10 设备（Marking 机型）关机并执行 **LOTO (上锁挂牌)**，确认气缸及运动轴完全静止！
2. **VISION异常排查**：检查 LED 光源面板是否松动、反射面是否有颗粒污损，并调取当前 ROI。
3. **轨道阻挡排查**：清洁 LOAD 轨道的阻尼片，排除是否存在 L/F 材料边缘翘曲、卷边。
4. **气压检查**：检查盖印下压汽缸的空气主管道气气阀是否稳定在 0.5 Mpa 以上，气缸限位电感指示灯是否正常切换。`;
      return res.json({ text: fallbackText });
    }

    const systemInstruction = 
      "你是半导体设备维修 AI 智能助手。请基于用户提供的工单、报警、步骤执行记录和现场问题，" +
      "给出中文、可执行、按优先级排序的排查建议。回答必须强调安全：先停机/上锁挂牌/确认运动部件安全，" +
      "不要建议绕过安全互锁，不要要求人员冒险操作。若信息不足，请列出需要补充的现场信息。";

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `${context}\n\n【工单关联的具体提问/情况描述】\n${question}`,
      config: {
        systemInstruction,
        temperature: 0.2,
      },
    });

    res.json({ text: response.text });
  } catch (err: any) {
    console.error("Gemini API calling error:", err);
    res.status(500).json({ error: err.message || "Invoking Gemini model failed." });
  }
});

// Implement Vite middleware or static serving
async function buildApp() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express custom server running on http://0.0.0.0:${PORT}`);
  });
}

buildApp();
