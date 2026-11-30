# AI Music Preference Dashboard

AI 활용 표시 여부에 따른 음악 선호도 분석 연구를 위한 Next.js 대시보드입니다.

## 실행

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다.

## 대시보드
- 연구 현황 및 진행 단계
- 연구 배경과 핵심 개념
- 국내 KCI 선행연구 목록 및 KCI 링크
- 연구 설계, 조건, 가설 및 측정 변수
- 익명 CSV 업로드와 브라우저 내 기초 통계
- AI 분석 에이전트 화면(외부 AI API 연결은 별도 설정 필요)

## CSV 형식

```csv
condition,preference,satisfaction,immersion,rewatch
AI표시,4,4,3,4
정보미제공,3,3,4,3
```

- `condition`: 연구 조건명
- `preference`, `satisfaction`, `immersion`, `rewatch`: 1~5점 숫자
- 위 예시 행은 형식 설명용이며 실제 연구 결과가 아닙니다.
- 업로드 데이터는 브라우저 안에서만 처리되며 서버로 전송하지 않습니다.

## 연구 데이터 및 윤리
실제 조사 전 학교·지도자 지침, 필요한 동의 절차, 익명성 및 음원 사용 허가를 확인합니다. 공개 저장소에는 식별 가능한 원자료를 올리지 않습니다. 통계적 유의성 및 효과크기는 별도 검정 전까지 표시하지 않습니다.

## 참고 문서
기존 `research/`, `literature/`, `survey/`, `analysis/`, `agent/`, `results/`, `references/` 문서는 유지합니다.
