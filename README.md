# SONAR AI — 음악 선호도 분석 에이전트

[![Open Dashboard](https://img.shields.io/badge/SONAR_AI-대시보드_열기-2ea44f?style=for-the-badge)](https://hsc-class01.github.io/SJH_AI_MUSIC/)

> **[🌐 공개 대시보드 바로가기](https://hsc-class01.github.io/SJH_AI_MUSIC/)**  
> AI 활용 표시 여부에 따른 음악 선호도와 대중 인식의 차이를 **공개 연구논문, 기관 보고서, 공개 산업 조사 및 뉴스 근거**로 탐색하는 Next.js 대시보드입니다.

> 본 프로젝트는 직접 설문을 실시하거나 자체 응답 데이터를 수집하지 않습니다. 등록된 공개 자료를 비교·종합하는 연구 보조 프로토타입입니다.

## 주요 기능
- 공개 선행연구와 기관·산업 조사 자료 탐색
- 자료 유형 필터 및 키워드 검색
- 연구 질문 선택 후 등록 근거를 규칙 기반으로 요약
- 각 자료의 원문 링크와 핵심 내용을 확인
- 연구 범위와 해석상 한계 안내
- 반응형 대시보드 UI

## 프로젝트 구조
- `app/`: Next.js 대시보드 화면
- `literature/`: 국내외 선행연구 정리
- `research/`: 연구 배경과 연구 질문
- `analysis/`: 공개 문헌 종합 분석 기준
- `agent/`: 분석 보조 에이전트 설계
- `references/`: 참고문헌 관리
- `results/`: 공개 근거 종합 결과 및 결과 작성 원칙
- `survey/`: 추후 실험을 고려할 경우 참고하는 선택적 문항 초안(현재 프로젝트에서 사용하지 않음)

## 실행 방법
```bash
npm install
npm run dev
```
브라우저에서 http://localhost:3000 을 엽니다.

## 분석 방법
1. 음악 선호도, AI 활용 표시, 감정 반응, 진정성 및 수용 의도와 관련된 공개 자료를 확인합니다.
2. 자료별 출처 유형, 연구 대상, 연구 방법, 주요 결과 및 제한점을 정리합니다.
3. 연구 간 공통점과 상이한 결과를 구분하여 서술적으로 종합합니다.
4. 결론에는 근거 출처를 연결하고, 자료가 직접 뒷받침하지 않는 인과관계는 주장하지 않습니다.

## 데이터·해석 원칙
- 원문 또는 공식 공개 초록에서 확인 가능한 정보만 기록합니다.
- 출처별 표본, 국가, 장르, 측정 방법이 다르므로 서로 다른 퍼센트를 합산하지 않습니다.
- 공개 산업 설문은 학술 실험과 구분하여 해석합니다.
- 검증되지 않은 서지정보나 통계는 확정적으로 표시하지 않습니다.
- 실시간 뉴스 수집 및 외부 생성형 AI API 호출은 현재 연결되어 있지 않습니다. 대시보드의 분석 답변은 등록 자료를 바탕으로 한 규칙 기반 요약입니다.
- 허구의 데이터나 자체 설문 결과를 실제 결과처럼 제시하지 않습니다.

## 공개 출처 및 자동 갱신

- 대시보드의 핵심 선행연구와 공개 산업 조사 출처는 화면에 원문 링크와 함께 수록됩니다.
- `scripts/fetch_crossref_literature.py`는 Crossref 공개 API에서 AI 음악 관련 논문 서지정보와 공개 초록을 수집합니다. 초록은 연구 결과의 독립 검증으로 취급하지 않으며, 표본 수·통계 수치는 임의로 생성하지 않습니다.
- `.github/workflows/refresh-literature.yml`은 매주 월요일(UTC)과 수동 실행, 수집기/워크플로 변경 시 자료 스냅샷을 갱신합니다.
- 자동 수집된 자료는 `public/data/literature.json`에 저장되고 대시보드 자료 목록에 반영됩니다.

## 공개 출처
국내 KCI 연구는 [literature/kci_papers.md](literature/kci_papers.md), 해외 연구 후보와 확인 상태는 [literature/overseas_papers.md](literature/overseas_papers.md), 참고문헌 목록은 [references/README.md](references/README.md)를 확인하세요.

## Repository
https://github.com/HSC-Class01/SJH_AI_MUSIC
