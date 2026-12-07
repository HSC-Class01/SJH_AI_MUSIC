# SONAR AI — 음악 선호도 분석 에이전트

AI 활용 음악에 대한 대중의 선호도와 인식을 **뉴스, 공개 연구논문, 기관·산업 설문** 자료를 통해 탐색하는 Next.js 웹 앱입니다. 직접 사람을 대상으로 설문하거나 자체 응답 데이터를 수집하지 않습니다.

## 주요 기능
- 공개 출처 기반 현황 요약
- AI 음악 선호도·AI 제작 표시·감정 반응·진정성·대중 인식 자료 탐색
- 출처 유형 필터와 검색
- 질문을 선택해 등록 자료의 결과를 종합하는 연구 보조 모듈
- 각 자료의 원문 링크와 핵심 근거 표시
- 반응형 화면

## 실행
```bash
npm install
npm run dev
```
브라우저에서 http://localhost:3000 을 엽니다.

## 데이터 및 해석 유의사항
- 표시된 수치와 결론은 각 출처에 공개된 조사·연구 결과를 요약한 것입니다.
- 연구마다 표본, 국가, 장르, 조사 방식이 다르므로 퍼센트를 합산하거나 모든 사람에게 일반화하지 않습니다.
- 산업 설문은 조사 기관이 공개한 결과로 구분해 해석합니다.
- 현재 버전은 공개 자료를 사전 정리한 프로토타입입니다. 실시간 뉴스 수집과 외부 생성형 AI API 호출은 아직 연결되어 있지 않습니다. 분석 답변은 등록된 근거를 기반으로 규칙에 따라 종합합니다.
- 임의의 사용자 응답 데이터나 허구의 통계는 사용하지 않습니다.

## 공개 출처
- [Wiley — Liking Without Endorsing (2026)](https://onlinelibrary.wiley.com/doi/10.1002/mar.70170)
- [CESifo — When Music is Made by AI (2026)](https://www.ifo.de/en/cesifo/publications/2026/working-paper/when-music-made-ai-effects-preferences-and-willingness-pay)
- [Deezer–Ipsos AI Music Survey (2026)](https://newsroom-deezer.com/2026/11/ai-music-labeling-deezer-ipsos-survey/)
- [Computers in Human Behavior: Artificial Humans (2025)](https://doi.org/10.1016/j.chbah.2025.100217)
- [MIT Media Lab — AI and human-composed music perceptions (2025)](https://www.media.mit.edu/publications/exploring-listeners-perceptions-of-ai-generated-and-human-composed-music-for-functional-emotional-applications/)
- [Issues in Information Systems — AI and co-created music perceptions (2025)](https://doi.org/10.48009/4_iis_2025_110)

## Repository
https://github.com/HSC-Class01/SJH_AI_MUSIC
