export default async function handler(req, res) {
  const allowedOrigin = "https://hsc-class01.github.io";
  const origin = req.headers.origin;
  if (origin && origin !== allowedOrigin) {
    return res.status(403).json({ error: "허용되지 않은 출처입니다." });
  }
  res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST 요청만 허용됩니다." });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "Vercel 환경 변수 GEMINI_API_KEY가 설정되지 않았습니다." });

  const question = typeof req.body?.question === "string" ? req.body.question.trim() : "";
  const sources = Array.isArray(req.body?.sources) ? req.body.sources.slice(0, 8) : [];
  if (!question || question.length > 500) return res.status(400).json({ error: "질문은 1~500자여야 합니다." });

  const sourceText = sources.map((s, i) => {
    const title = String(s?.title || "").slice(0, 300);
    const publisher = String(s?.publisher || "").slice(0, 200);
    const summary = String(s?.summary || "").slice(0, 1200);
    const finding = String(s?.finding || "").slice(0, 1600);
    const url = String(s?.url || "").slice(0, 500);
    return `[자료 ${i + 1}] ${title}\n기관: ${publisher}\n요약: ${summary}\n결과: ${finding}\n출처: ${url}`;
  }).join("\n\n");

  const prompt = `너는 AI 활용 표시 여부에 따른 음악 선호도 연구를 돕는 분석 에이전트다.
한국어로 응답한다. 아래 전달된 공개 자료만 근거로 질문에 답한다.
자료가 질문을 충분히 뒷받침하지 않으면 "제공된 자료만으로는 확인하기 어렵습니다"라고 명시한다.
서로 다른 표본·국가·장르의 결과를 합산하거나 일반화하지 않는다.
수치나 인용을 새로 만들지 않는다. 응답은 핵심 분석, 근거 요약, 한계 순으로 작성하고 4~7문장으로 간결하게 쓴다.
사용자 질문: ${question}

자료:
${sourceText || "자료가 제공되지 않았습니다."}`;

  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });
    const payload = await response.json();
    if (!response.ok) {
      const message = payload?.error?.message || "Gemini API 호출에 실패했습니다.";
      return res.status(response.status >= 500 ? 502 : response.status).json({ error: message });
    }
    const answer = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("").trim();
    if (!answer) return res.status(502).json({ error: "Gemini가 분석 결과를 반환하지 않았습니다." });
    return res.status(200).json({ answer, model: "gemini-3.8-flash" });
  } catch {
    return res.status(502).json({ error: "Gemini API 연결 중 오류가 발생했습니다." });
  }
}
