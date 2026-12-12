const ALLOWED_ORIGINS = new Set([
  "https://hsc-class01.github.io",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin) ? origin : "https://hsc-class01.github.io",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "POST") {
      return Response.json({ error: "POST 요청만 지원합니다." }, { status: 405, headers });
    }
    if (!env.GEMINI_API_KEY) {
      return Response.json({ error: "Worker Secret GEMINI_API_KEY가 설정되지 않았습니다." }, { status: 500, headers });
    }

    try {
      const body = await request.json();
      const question = String(body.question || "").trim().slice(0, 1200);
      const sources = Array.isArray(body.sources) ? body.sources.slice(0, 8).map((s) => ({
        title: String(s.title || "").slice(0, 300),
        publisher: String(s.publisher || "").slice(0, 200),
        year: String(s.year || "").slice(0, 20),
        summary: String(s.summary || "").slice(0, 1200),
        finding: String(s.finding || "").slice(0, 2500),
        sample: String(s.sample || "").slice(0, 500),
        url: String(s.url || "").slice(0, 600),
      })) : [];

      if (!question) {
        return Response.json({ error: "분석 질문을 입력해 주세요." }, { status: 400, headers });
      }
      if (!sources.length) {
        return Response.json({ error: "질문과 관련된 공개 자료를 찾지 못했습니다. 질문을 바꾸어 주세요." }, { status: 400, headers });
      }

      const prompt = `당신은 AI 활용 표시 여부에 따른 음악 선호도 연구를 돕는 한국어 연구 분석 에이전트입니다.
사용자 질문: ${question}

아래 공개 자료만 근거로 답하세요. 자료에 없는 사실, 표본 수, 통계, 인용을 만들어내지 마세요.
선호도, 청취 의향, 표시 정책 지지, 수용 의도는 별개 변수임을 유지하세요.
연구별 표본·국가·장르·척도가 다르면 직접 통합 평균하지 마세요.
응답은 한국어로, 사용자에게 보여줄 분석 결과만 작성하세요.
- 첫 문단에서 질문에 직접 답하세요.
- 공개 자료에서 확인되는 결과를 서로 비교하고, 선호도와 청취 의향·표시 정책 지지는 구분하세요.
- 자료에 없는 숫자나 인과관계를 만들지 마세요.
- 출처 URL, 링크, 참고자료 목록, 자료별 링크 나열은 출력하지 마세요.
- 제목은 최대 2개, 문장은 간결하게, 전체 약 250~450자 내외로 작성하세요.

공개 자료:
${JSON.stringify(sources)}`;

      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY,
          },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 1800 },
          }),
        }
      );

      if (!response.ok) {
        let apiDetail = "";
        try {
          const errorBody = await response.json();
          apiDetail = String(errorBody.error?.message || errorBody.error?.status || "").slice(0, 700);
        } catch {}
        const status = response.status;
        const message = status === 429
          ? "Gemini API 사용량 한도(429): " + (apiDetail || "잠시 후 다시 시도해 주세요.")
          : status === 401 || status === 403
          ? "Gemini API 키 또는 권한 오류(" + status + "): " + (apiDetail || "키와 API 권한을 확인해 주세요.")
          : "Gemini API 오류(" + status + "): " + (apiDetail || "오류 상세를 제공하지 않았습니다.");
        return Response.json({ error: message }, { status: 502, headers });
      }

      const data = await response.json();
      const result = (data.candidates?.[0]?.content?.parts || [])
        .map((part) => part.text || "")
        .join("")
        .trim();
      if (!result) {
        return Response.json({ error: "Gemini가 분석 결과를 반환하지 않았습니다." }, { status: 502, headers });
      }
      return Response.json({ result }, { headers });
    } catch {
      return Response.json({ error: "요청을 처리하지 못했습니다. 입력 자료를 확인해 주세요." }, { status: 400, headers });
    }
  },
};

// Ensure the Git-connected Cloudflare Worker deployment is triggered from main.
