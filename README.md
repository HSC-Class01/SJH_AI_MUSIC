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


## 공공데이터포털 API 연동

현재 연동 대상으로 선정한 API는 [행정안전부_문화_온라인음악서비스제공업 조회서비스](https://www.data.go.kr/data/15154879/openapi.do)입니다. 온라인 음악서비스 제공업의 인허가 및 영업 현황을 제공하며, 개인별 음악 선호도 데이터는 아닙니다.

### 인증키 설정
1. 공공데이터포털에서 위 API의 활용 신청을 진행합니다.
2. 발급된 일반 인증키(Decoding)를 복사합니다.
3. GitHub 저장소의 **Settings → Secrets and variables → Actions → New repository secret**에서 이름을 `DATA_GO_KR_SERVICE_KEY`로 지정하고 키를 값으로 등록합니다.
4. **Actions → Update public music data → Run workflow**를 실행합니다.

키를 코드, 공개 JSON, 커밋 또는 대화에 붙여넣지 마세요. 로컬 실행 시에는 환경변수 `DATA_GO_KR_SERVICE_KEY`를 설정한 뒤 `python -m pip install requests`와 `python scripts/fetch_public_data.py`를 실행할 수 있습니다.

### 자동 수집
GitHub Actions가 매일 API를 호출하고 변경된 결과를 `public/data/public-data.json`에 저장합니다. 인증키가 없으면 수집을 건너뛰며 대시보드는 '준비 중'으로 표시합니다. API 오류가 발생하면 워크플로가 실패하고 기존 데이터는 보존됩니다.

### 데이터 해석 범위
이 API는 온라인 음악서비스 사업자 인허가 현황을 제공하며, 청취자의 개인별 취향이나 음악 선호도 점수를 제공하지 않습니다. 산업 현황 데이터와 설문 기반 선호도 분석을 별도 영역으로 구분합니다.
