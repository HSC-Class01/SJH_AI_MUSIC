"use client";

import { ChangeEvent, useEffect, useMemo, useState } from "react";

type Tab = "overview" | "research" | "literature" | "design" | "analysis" | "publicdata" | "agent";
type Row = { condition: string; preference: number; satisfaction: number; immersion: number; rewatch: number };
type Stats = { n: number; preference: number; satisfaction: number; immersion: number; rewatch: number };

const nav: { id: Tab; label: string; icon: string }[] = [
  { id: "overview", label: "연구 현황", icon: "◫" },
  { id: "research", label: "연구 배경", icon: "⌕" },
  { id: "literature", label: "선행연구", icon: "▤" },
  { id: "design", label: "연구 설계", icon: "⌘" },
  { id: "analysis", label: "데이터 분석", icon: "▥" },
  { id: "publicdata", label: "공공데이터", icon: "▦" },
  { id: "agent", label: "AI 분석 에이전트", icon: "✳" },
];

const papers = [
  { year: "2024", authors: "최재서 · 민영", title: "생성형 AI 콘텐츠 수용 및 거부 의도에 영향을 미치는 요인 연구: AI 커버 음악을 중심으로", journal: "방송통신연구 · 통권 127호 · 153–186쪽", doi: "10.22876/kjbtr.2024..127.005", url: "https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART003101311", note: "AI 커버 음악 수용·거부 요인과 만족도, 불편감 등을 다룬 설문 연구(공개 초록 기준)." },
  { year: "2024", authors: "이정표", title: "AI 음악에 대한 지각된 위험이 일반 대중의 음악 청취 행동 의도에 미치는 영향: EMGB 사용", journal: "아시아태평양융합연구교류논문지 · 10권 9호 · 505–514쪽", doi: "10.47116/apjcri.2024.09.40", url: "https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART003121862", note: "AI 음악에 대한 위험 인식, 태도, 감정 및 청취 행동 의도를 분석(공개 초록 기준)." },
  { year: "2025", authors: "김영삼 · 이혜원", title: "AI 기반 감성적 사운드 디자인 연구", journal: "Design Research · 10권 1호 · 30–39쪽", doi: "10.46248/kidrs.2025.1.30", url: "https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART003186255", note: "AI 음악과 인간 작곡 음악의 감성적 몰입 및 선호도 비교(공개 초록 기준)." },
];

const measures = [
  { key: "preference" as const, label: "음악 선호도", hint: "호감도 문항 평균" },
  { key: "satisfaction" as const, label: "만족도", hint: "전반적 만족 평가" },
  { key: "immersion" as const, label: "감정적 몰입", hint: "청취 중 몰입 정도" },
  { key: "rewatch" as const, label: "재청취 의향", hint: "다시 듣고 싶은 정도" },
];

function parseCsv(text: string): Row[] {
  const lines = text.replace(/^\uFEFF/, "").trim().split(/\r?\n/);
  if (lines.length < 2) throw new Error("헤더와 한 개 이상의 응답 행이 필요합니다.");
  const headers = lines[0].split(",").map((v) => v.trim().toLowerCase());
  const required = ["condition", "preference", "satisfaction", "immersion", "rewatch"];
  const indexes = required.map((h) => headers.indexOf(h));
  if (indexes.some((i) => i < 0)) throw new Error("필수 열 이름을 확인해 주세요: condition, preference, satisfaction, immersion, rewatch");
  return lines.slice(1).filter(Boolean).map((line, index) => {
    const cols = line.split(",").map((v) => v.trim());
    const condition = cols[indexes[0]];
    const values = indexes.slice(1).map((i) => Number(cols[i]));
    if (!condition || values.some((v) => !Number.isFinite(v) || v < 1 || v > 5)) {
      throw new Error(`${index + 2}행의 조건 또는 점수 값이 올바르지 않습니다. 점수는 1~5 사이여야 합니다.`);
    }
    return { condition, preference: values[0], satisfaction: values[1], immersion: values[2], rewatch: values[3] };
  });
}

function summarize(rows: Row[]): Record<string, Stats> {
  const grouped: Record<string, Row[]> = {};
  rows.forEach((row) => { (grouped[row.condition] ??= []).push(row); });
  return Object.fromEntries(Object.entries(grouped).map(([condition, group]) => [
    condition,
    {
      n: group.length,
      preference: group.reduce((s, r) => s + r.preference, 0) / group.length,
      satisfaction: group.reduce((s, r) => s + r.satisfaction, 0) / group.length,
      immersion: group.reduce((s, r) => s + r.immersion, 0) / group.length,
      rewatch: group.reduce((s, r) => s + r.rewatch, 0) / group.length,
    },
  ]));
}

export default function Dashboard() {
  const [active, setActive] = useState<Tab>("overview");
  const [rows, setRows] = useState<Row[]>([]);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("AI 활용 표시 조건과 제작 정보 미제공 조건의 음악 선호도를 비교해줘.");
  const stats = useMemo(() => summarize(rows), [rows]);
  const conditions = Object.keys(stats);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      const parsed = parseCsv(await file.text());
      setRows(parsed);
      setFileName(file.name);
    } catch (e) {
      setRows([]);
      setFileName("");
      setError(e instanceof Error ? e.message : "파일을 읽을 수 없습니다.");
    }
    event.target.value = "";
  }

  function downloadTemplate() {
    const csv = "condition,preference,satisfaction,immersion,rewatch\nAI표시,4,4,3,4\n정보미제공,3,3,4,3";
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "survey_template_example.csv"; a.click(); URL.revokeObjectURL(url);
  }

  const answer = useMemo(() => {
    if (!rows.length) return "익명 설문 CSV를 업로드하면 조건별 응답 수와 각 지표의 평균을 계산해 요약할 수 있습니다. 현재는 실제 응답 데이터가 없어 분석 결과를 표시하지 않습니다.";
    const lines = conditions.map((c) => `${c}: 응답 ${stats[c].n}명, 선호도 평균 ${stats[c].preference.toFixed(2)}/5, 만족도 ${stats[c].satisfaction.toFixed(2)}/5, 몰입도 ${stats[c].immersion.toFixed(2)}/5, 재청취 의향 ${stats[c].rewatch.toFixed(2)}/5`);
    return `업로드된 ${rows.length}개 응답을 조건별로 요약했습니다.\n\n${lines.join("\n")}\n\n이 요약은 기술통계이며, 통계적 유의성이나 인과관계를 의미하지 않습니다. 연구 설계와 데이터 품질을 확인한 뒤 적절한 검정을 별도로 수행해야 합니다.`;
  }, [rows, conditions, stats]);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">♫</div><div><strong>SONORA</strong><span>RESEARCH STUDIO</span></div></div>
        <div className="workspace-label">WORKSPACE</div>
        <div className="project-chip"><span className="project-dot" />AI Music Preference<span className="chevron">⌄</span></div>
        <div className="nav-label">RESEARCH</div>
        <nav>{nav.map((item) => <button key={item.id} onClick={() => setActive(item.id)} className={active === item.id ? "nav-item active" : "nav-item"}><span className="nav-icon">{item.icon}</span>{item.label}{active === item.id && <span className="nav-active-dot" />}</button>)}</nav>
        <div className="sidebar-bottom"><div className="status-line"><span className="status-dot" />연구 기획 단계</div><a href="https://github.com/HSC-Class01/SJH_AI_MUSIC" target="_blank" rel="noreferrer">GitHub 저장소 ↗</a><small>v1.0 · Research Dashboard</small></div>
      </aside>

      <section className="main-area">
        <header className="topbar"><div className="breadcrumb">Projects <span>/</span> AI Music Preference <span>/</span> <b>{nav.find((n) => n.id === active)?.label}</b></div><div className="top-actions"><span className="top-status"><i /> 데이터 연결 대기</span><div className="avatar">R</div></div></header>
        <div className="content">
          {active === "overview" && <Overview setActive={setActive} rows={rows.length} />}
          {active === "research" && <Research />}
          {active === "literature" && <Literature />}
          {active === "design" && <Design />}
          {active === "analysis" && <Analysis rows={rows} stats={stats} conditions={conditions} fileName={fileName} error={error} onFile={handleFile} onTemplate={downloadTemplate} />}
          {active === "publicdata" && <PublicData />}
          {active === "agent" && <Agent question={question} setQuestion={setQuestion} answer={answer} rows={rows.length} />}
          <footer className="footer"><span>SONORA RESEARCH STUDIO</span><span>실제 조사 데이터가 확인된 경우에만 연구 결과를 표시합니다.</span></footer>
        </div>
      </section>
    </main>
  );
}

function PageHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="page-heading"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>;
}

function Overview({ setActive, rows }: { setActive: (tab: Tab) => void; rows: number }) {
  return <>
    <PageHeading eyebrow="RESEARCH OVERVIEW / 01" title="AI 음악 선호도 연구" description="AI 활용 사실을 알리는 정보가 청취자의 음악 평가에 어떤 차이를 만드는지 살펴봅니다." />
    <div className="hero-panel"><div className="hero-copy"><div className="hero-kicker"><span className="pulse" /> ACTIVE RESEARCH PROJECT</div><h2>Does knowing it’s AI<br /><em>change how we listen?</em></h2><p>동일한 음악이라도 AI 활용 사실을 표시하면 청취자의 선호도와 감정적 반응은 달라질까요?</p><button className="primary-button" onClick={() => setActive("design")}>연구 설계 살펴보기 <span>↗</span></button></div><div className="sound-art" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" /><div className="sound-core">♫</div><div className="sound-label label-a">HUMAN</div><div className="sound-label label-b">AI</div></div></div>
    <div className="section-title-row"><div><div className="eyebrow">PROJECT SNAPSHOT</div><h2>연구 진행 현황</h2></div><span className="muted-small">실시간 프로젝트 상태</span></div>
    <div className="metric-grid">
      <Metric label="국내 선행연구" value="03" unit="편" detail="KCI 논문 정리" icon="▤" />
      <Metric label="연구 설계" value="초안" unit="" detail="가설 및 변수 정의" icon="⌘" />
      <Metric label="설문 응답" value={String(rows)} unit="건" detail={rows ? "업로드된 응답" : "데이터 수집 전"} icon="◉" />
      <Metric label="분석 상태" value={rows ? "업로드됨" : "대기 중"} unit="" detail={rows ? "기초 통계 계산 가능" : "실제 데이터 필요"} icon="▥" />
    </div>
    <div className="two-column">
      <div className="panel"><div className="panel-heading"><div><div className="eyebrow">RESEARCH FLOW</div><h3>연구 진행 단계</h3></div><span className="tag tag-violet">PLANNING</span></div><div className="flow-list">{["선행연구 검토","연구 질문 및 가설 확정","설문·실험 절차 설계","사전 점검 및 본 조사","통계 분석과 결과 보고"].map((v,i)=><div className="flow-row" key={v}><span className={i===0?"flow-number done":"flow-number"}>{i===0?"✓":String(i+1).padStart(2,"0")}</span><span>{v}</span><span className={i===0?"flow-state complete":"flow-state"}>{i===0?"정리됨":"준비 중"}</span></div>)}</div></div>
      <div className="panel question-panel"><div className="eyebrow">CORE QUESTION</div><div className="quote-mark">“</div><h3>동일한 음악을 들려주더라도 AI 활용 여부를 표시하면 청취자의 음악 선호도는 달라지는가?</h3><div className="question-tags"><span>AI Disclosure</span><span>Music Preference</span><span>Listener Response</span></div></div>
    </div>
    <div className="callout"><span className="callout-icon">✦</span><div><strong>데이터 무결성 원칙</strong><p>현재 실제 설문 응답은 등록되지 않았습니다. 통계 화면은 실제 익명 CSV가 업로드된 경우에만 계산 결과를 표시합니다.</p></div><button className="text-button" onClick={() => setActive("analysis")}>데이터 분석으로 이동 →</button></div>
  </>;
}

function Metric({ label, value, unit, detail, icon }: { label:string; value:string; unit:string; detail:string; icon:string }) {
  return <div className="metric-card"><div className="metric-top"><span>{label}</span><span className="metric-icon">{icon}</span></div><div className="metric-value">{value}<small>{unit}</small></div><div className="metric-detail"><span className="tiny-dot" />{detail}</div></div>;
}

function Research() {
  return <><PageHeading eyebrow="RESEARCH CONTEXT / 02" title="연구 배경과 목적" description="음악 자체의 특성과 제작 정보의 효과를 구분해 살펴보는 연구입니다." />
    <div className="research-highlight"><div className="eyebrow">WHY THIS MATTERS</div><h2>음악을 듣는 경험은<br /><em>소리만으로 결정될까?</em></h2><p>생성형 AI는 작곡·편곡·보컬·음향 디자인 등 음악 제작 과정에 활용되고 있습니다. 청취자는 음악뿐 아니라 누가, 어떤 방식으로 만들었는지에 관한 정보도 접합니다. 이 제작 정보가 감상 경험에 영향을 주는지 살펴볼 필요가 있습니다.</p></div>
    <div className="section-title-row"><div><div className="eyebrow">RESEARCH OBJECTIVES</div><h2>연구 목표</h2></div></div>
    <div className="objective-grid">{[{n:"01",t:"선행연구 검토",d:"AI 음악 수용, 위험 인식, 감정적 몰입과 선호도에 관한 기존 연구를 정리합니다."},{n:"02",t:"표시 효과 탐색",d:"동일 음원에 대한 AI 활용 표시 여부와 청취자 평가의 관계를 살펴봅니다."},{n:"03",t:"반응 측정",d:"호감도, 만족도, 감정적 몰입, 재청취 의향 등을 측정합니다."},{n:"04",t:"분석 도구 구현",d:"익명 응답을 검증하고 기술통계와 비교 결과를 시각화합니다."}].map(x=><div className="objective-card" key={x.n}><span>{x.n}</span><h3>{x.t}</h3><p>{x.d}</p></div>)}</div>
    <div className="panel"><div className="eyebrow">SCOPE & DEFINITIONS</div><h3>핵심 개념</h3><div className="definition-list"><div><b>AI 활용 음악</b><p>작곡·작사·편곡·연주·보컬·믹싱 등 제작 단계 중 하나 이상에 AI 도구가 사용된 음악</p></div><div><b>AI 활용 표시</b><p>음악 제작 과정에서 AI가 활용되었다는 정보를 청취자에게 제공하는 것</p></div><div><b>음악 선호도</b><p>음악에 대한 호감, 만족, 다시 듣고 싶은 정도 등</p></div><div><b>감정적 몰입</b><p>음악을 들으며 정서적으로 집중하거나 몰입했다고 느끼는 정도</p></div></div></div>
  </>;
}

function Literature() {
  return <><PageHeading eyebrow="LITERATURE REVIEW / 03" title="선행연구 라이브러리" description="국내 KCI 연구를 주제별로 정리했습니다. 논문별 상세 내용은 공개 초록 확인 수준으로 표시합니다." />
    <div className="literature-summary"><div><span className="eyebrow">VERIFIED DOMESTIC RECORDS</span><strong>03 <small>papers</small></strong><p>국내 KCI 서지정보 정리</p></div><div className="summary-divider" /><div><span className="eyebrow">OVERSEAS LITERATURE</span><strong>검증 중</strong><p>공식 서지정보 확인 후 추가</p></div></div>
    <div className="paper-list">{papers.map((p,i)=><article className="paper-card" key={p.doi}><div className="paper-index">0{i+1}<span>{p.year}</span></div><div className="paper-body"><div className="paper-authors">{p.authors}</div><h3>{p.title}</h3><p className="paper-journal">{p.journal}</p><p className="paper-note">{p.note}</p><div className="paper-doi">DOI <span>{p.doi}</span></div></div><a className="paper-link" href={p.url} target="_blank" rel="noreferrer">KCI 원문 페이지 ↗</a></article>)}</div>
    <div className="notice-box"><span>ⓘ</span><p>논문 요약은 저장소에 정리된 KCI 서지정보와 공개 초록을 기반으로 합니다. 원문 전체의 표본·측정도구·통계표를 확인한 내용과 구분해 인용해야 합니다.</p></div>
    <div className="panel overseas-panel"><div className="panel-heading"><div><div className="eyebrow">INTERNATIONAL STUDIES</div><h3>해외 선행연구</h3></div><span className="tag tag-amber">VERIFICATION NEEDED</span></div><p>AI 제작 표시와 인간 제작 표시가 음악 평가에 미치는 영향, AI 표시가 감정적 몰입과 의미 해석에 미치는 영향 등을 중심으로 공식 출판 정보와 DOI를 확인하고 있습니다.</p></div>
  </>;
}

function Design() {
  return <><PageHeading eyebrow="RESEARCH DESIGN / 04" title="연구 설계" description="핵심 독립변수는 AI 활용 표시 여부이며, 두 조건의 차이를 비교하는 설계 초안입니다." />
    <div className="design-flow"><div className="design-node"><span>STEP 01</span><b>참여자 안내</b><small>연구 목적·절차·자발적 참여</small></div><div className="design-arrow">→</div><div className="design-node"><span>STEP 02</span><b>무작위 배정</b><small>동일한 음원·재생 환경</small></div><div className="design-arrow">→</div><div className="design-node"><span>STEP 03</span><b>조건별 정보 제공</b><small>AI 표시 / 제작 정보 미제공</small></div><div className="design-arrow">→</div><div className="design-node"><span>STEP 04</span><b>응답 및 설명</b><small>평가 응답·사후 안내</small></div></div>
    <div className="two-column design-columns"><div className="panel"><div className="eyebrow">INDEPENDENT VARIABLE</div><h3>표시 조건</h3><div className="condition-card"><span className="condition-pill violet">GROUP A</span><b>AI 활용 표시</b><p>실제 제작 과정에서 AI가 활용되었다는 정확한 정보를 제시합니다.</p></div><div className="condition-card"><span className="condition-pill neutral">GROUP B</span><b>제작 정보 미제공</b><p>음악 제작 주체에 대한 정보를 별도로 제공하지 않습니다.</p></div><div className="small-warning">※ 인간 제작이라고 허위 안내하는 조건은 사용하지 않습니다.</div></div>
      <div className="panel"><div className="eyebrow">DEPENDENT VARIABLES</div><h3>측정 항목</h3>{measures.map((m,i)=><div className="measure-row" key={m.key}><span className="measure-number">0{i+1}</span><div><b>{m.label}</b><small>{m.hint}</small></div><span className="scale-tag">5점 척도 초안</span></div>)}</div></div>
    <div className="panel"><div className="eyebrow">RESEARCH HYPOTHESES</div><h3>가설 초안</h3><div className="hypothesis-list">{["AI 활용 표시 조건과 제작 정보 미제공 조건의 평균 음악 선호도는 차이가 있을 것이다.","AI 활용 표시 여부에 따라 감정적 몰입도에 차이가 있을 것이다.","AI 활용 표시 여부에 따라 재청취 의향에 차이가 있을 것이다.","평소 AI 음악 친숙도는 표시 여부와 선호도 사이의 관계와 관련될 수 있다."].map((h,i)=><div key={h}><span>H{i+1}</span><p>{h}</p><em>검증 전</em></div>)}</div></div>
    <div className="notice-box"><span>ⓘ</span><p>실제 조사 전 연구 지도자 및 학교 지침을 확인하세요. 미성년 참여자가 포함되면 필요한 보호자·기관 동의 절차를 확인하고, 익명성과 음원 이용 허락을 확보해야 합니다.</p></div>
  </>;
}

function Analysis({ rows, stats, conditions, fileName, error, onFile, onTemplate }: { rows:Row[]; stats:Record<string,Stats>; conditions:string[]; fileName:string; error:string; onFile:(e:ChangeEvent<HTMLInputElement>)=>void; onTemplate:()=>void }) {
  return <><PageHeading eyebrow="DATA ANALYSIS / 05" title="데이터 분석 센터" description="익명 CSV를 업로드하면 조건별 기초 통계를 계산합니다. 실제 응답이 없으면 결과를 생성하지 않습니다." />
    <div className="upload-panel"><div className="upload-icon">⇧</div><div className="upload-copy"><h3>설문 데이터 업로드</h3><p>CSV 파일을 선택하면 브라우저에서 기본 형식과 점수 범위를 확인합니다. 파일은 서버로 전송되지 않습니다.</p><div className="upload-actions"><label className="primary-button file-button">CSV 파일 선택<input type="file" accept=".csv,text/csv" onChange={onFile} /></label><button className="secondary-button" onClick={onTemplate}>CSV 형식 예시 받기 ↓</button></div>{fileName && <div className="file-success">✓ {fileName} · 업로드 완료</div>}{error && <div className="error-message">{error}</div>}</div><div className="upload-format"><span>REQUIRED COLUMNS</span><code>condition</code><code>preference</code><code>satisfaction</code><code>immersion</code><code>rewatch</code></div></div>
    {rows.length===0 ? <div className="empty-analysis"><div className="empty-visual"><span>▥</span><i /><i /><i /><i /><i /></div><h3>분석할 데이터가 아직 없습니다</h3><p>익명화된 설문 CSV를 업로드하면 이 영역에 조건별 응답 수, 평균 점수 및 비교 그래프가 표시됩니다.</p><span className="tag tag-amber">WAITING FOR REAL DATA</span></div> :
    <><div className="analysis-ready"><span className="status-dot" />{rows.length}개 응답 데이터 분석 가능</div><div className="metric-grid">{measures.map((m)=><Metric key={m.key} label={m.label} value={conditions.length?Math.max(...conditions.map(c=>stats[c][m.key])).toFixed(2):"—"} unit="/ 5" detail="조건별 평균 중 최댓값" icon="▥" />)}</div><div className="panel"><div className="panel-heading"><div><div className="eyebrow">GROUP COMPARISON</div><h3>조건별 평균 점수</h3></div><span className="tag tag-green">DESCRIPTIVE STATS</span></div><div className="chart-legend">{conditions.map((c,i)=><span key={c}><i className={i===0?"legend-violet":"legend-teal"} />{c}</span>)}</div>{measures.map(m=><div className="bar-group" key={m.key}><div className="bar-title"><b>{m.label}</b><span>{conditions.map(c=>`${c} ${stats[c][m.key].toFixed(2)}`).join(" · ")}</span></div>{conditions.map((c,i)=><div className="bar-track" key={c}><div className={i===0?"bar-fill violet-fill":"bar-fill teal-fill"} style={{width:`${stats[c][m.key]/5*100}%`}} /></div>)}</div>)}<p className="chart-footnote">기술통계 평균만 표시합니다. 통계적 유의성·효과크기는 별도 검정 전까지 제시하지 않습니다.</p></div><div className="panel"><div className="eyebrow">GROUP SUMMARY</div><h3>조건별 요약</h3><div className="table-wrap"><table><thead><tr><th>조건</th><th>응답 수</th><th>선호도</th><th>만족도</th><th>몰입도</th><th>재청취</th></tr></thead><tbody>{conditions.map(c=><tr key={c}><td>{c}</td><td>{stats[c].n}</td><td>{stats[c].preference.toFixed(2)}</td><td>{stats[c].satisfaction.toFixed(2)}</td><td>{stats[c].immersion.toFixed(2)}</td><td>{stats[c].rewatch.toFixed(2)}</td></tr>)}</tbody></table></div></div></>}
  </>;
}



type PublicRecord = Record<string, unknown>;
type PublicSnapshot = {
  status?: string;
  source?: string;
  sourceUrl?: string;
  datasetName?: string;
  fetchedAt?: string | null;
  totalCount?: number;
  records?: PublicRecord[];
  message?: string;
};

function PublicData() {
  const [snapshot, setSnapshot] = useState<PublicSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  async function loadSnapshot() {
    setLoading(true);
    setLoadError("");
    try {
      const response = await fetch("/data/public-data.json", { cache: "no-store" });
      if (!response.ok) throw new Error("저장된 공공데이터 파일을 불러오지 못했습니다.");
      setSnapshot(await response.json() as PublicSnapshot);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "데이터를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadSnapshot(); }, []);

  const records = snapshot?.records ?? [];
  const displayFields = useMemo(() => {
    const blocked = /주소|소재지|전화|연락처|대표자|성명|주민|상세주소/i;
    const keys = Array.from(new Set(records.flatMap((record) => Object.keys(record))));
    return keys.filter((key) => !blocked.test(key)).slice(0, 6);
  }, [records]);

  return <>
    <PageHeading eyebrow="PUBLIC DATA API / 07" title="공공데이터 연동 센터" description="공공데이터포털 Open API에서 수집한 음악산업 데이터를 확인합니다. API 원자료는 청취자 개인의 음악 선호도와 구분해 표시합니다." />
    <div className="public-api-hero">
      <div>
        <div className="eyebrow">DATA.GO.KR · OPEN API</div>
        <h2>온라인 음악서비스 산업 현황</h2>
        <p>행정안전부의 온라인음악서비스제공업 인허가 데이터를 GitHub Actions로 수집해 저장소의 JSON 스냅샷으로 제공합니다.</p>
        <a href="https://www.data.go.kr/data/15154879/openapi.do" target="_blank" rel="noreferrer">API 상세정보 및 활용 신청 ↗</a>
      </div>
      <span className="tag tag-violet">REST · JSON</span>
    </div>
    <div className="public-data-metrics">
      <Metric label="수집 레코드" value={snapshot?.status === "ready" ? String(snapshot.totalCount ?? records.length) : "—"} unit="건" detail={snapshot?.status === "ready" ? "API 응답 기준" : "API 인증키 설정 대기"} icon="▦" />
      <Metric label="데이터 상태" value={snapshot?.status === "ready" ? "연결됨" : "준비 중"} unit="" detail={snapshot?.status === "ready" ? "최근 수집 스냅샷 있음" : "인증키 등록 후 수집"} icon="◉" />
      <Metric label="수집 방식" value="자동" unit="" detail="GitHub Actions" icon="↻" />
      <Metric label="선호도 데이터" value="별도" unit="" detail="설문 응답으로만 분석" icon="◎" />
    </div>
    <div className="panel public-data-panel">
      <div className="panel-heading">
        <div><div className="eyebrow">LATEST SNAPSHOT</div><h3>공공 API 수집 데이터</h3></div>
        <button className="secondary-button" onClick={() => void loadSnapshot()} disabled={loading}>새로고침</button>
      </div>
      {loading ? <p className="public-empty">저장된 데이터 확인 중...</p> :
        loadError ? <p className="error-message">{loadError}</p> :
        snapshot?.status !== "ready" || records.length === 0 ?
          <div className="public-empty">
            <span className="tag tag-amber">API KEY NOT CONFIGURED</span>
            <h3>공공데이터 수집을 준비하고 있습니다.</h3>
            <p>{snapshot?.message ?? "GitHub 저장소의 Settings → Secrets and variables → Actions에서 DATA_GO_KR_SERVICE_KEY를 등록한 뒤 Update public data 워크플로를 실행하세요."}</p>
            <a href="https://github.com/HSC-Class01/SJH_AI_MUSIC/actions/workflows/update-public-data.yml" target="_blank" rel="noreferrer">GitHub Actions 열기 ↗</a>
          </div> :
          <>
            <div className="public-meta"><span>총 {snapshot.totalCount ?? records.length}건</span><span>마지막 수집: {snapshot.fetchedAt ? new Date(snapshot.fetchedAt).toLocaleString("ko-KR") : "정보 없음"}</span></div>
            <div className="table-wrap"><table><thead><tr>{displayFields.map((field) => <th key={field}>{field}</th>)}</tr></thead><tbody>{records.slice(0, 30).map((record, index) => <tr key={index}>{displayFields.map((field) => <td key={field}>{String(record[field] ?? "—")}</td>)}</tr>)}</tbody></table></div>
            <p className="chart-footnote">화면에는 최대 30개 행을 표시합니다. 주소·연락처 등은 화면 표시에서 제외합니다. 전체 원본은 저장소의 public/data/public-data.json에서 확인할 수 있습니다.</p>
          </>
      }
    </div>
    <div className="notice-box"><span>ⓘ</span><p>이 데이터는 온라인 음악서비스 사업자 인허가 현황입니다. 개인별 청취 이력, 취향, 선호도 점수를 포함하지 않으므로 연구의 종속변수로 사용하지 않습니다. 데이터 기준일과 API 갱신 주기를 확인해 해석해야 합니다.</p></div>
  </>;
}

function Agent({ question, setQuestion, answer, rows }: { question:string; setQuestion:(v:string)=>void; answer:string; rows:number }) {
  return <><PageHeading eyebrow="AI RESEARCH ASSISTANT / 06" title="AI 분석 에이전트" description="연구 데이터 검증과 통계 결과 해석을 돕는 분석 보조 기능입니다." />
    <div className="agent-hero"><div className="agent-orb">✳</div><div><div className="eyebrow">SONORA ANALYST</div><h2>연구 결과를 더 명확하게</h2><p>데이터를 확인하고, 통계 결과를 쉬운 한국어로 설명하는 연구 보조 에이전트를 준비하고 있습니다.</p></div><span className="tag tag-amber">AI API 연동 준비 중</span></div>
    <div className="agent-layout"><div className="panel agent-chat"><div className="panel-heading"><div><div className="eyebrow">ANALYSIS PROMPT</div><h3>분석 요청</h3></div><span className="chat-status"><i /> 로컬 요약</span></div><label className="field-label" htmlFor="agent-question">무엇을 분석할까요?</label><textarea id="agent-question" value={question} onChange={e=>setQuestion(e.target.value)} rows={4} /><div className="prompt-chips"><button onClick={()=>setQuestion("두 조건의 음악 선호도 평균을 비교해줘.")}>선호도 비교</button><button onClick={()=>setQuestion("만족도와 감정적 몰입의 결과를 요약해줘.")}>감정 반응 요약</button><button onClick={()=>setQuestion("분석 결과의 한계와 주의점을 정리해줘.")}>연구 한계 점검</button></div><div className="agent-answer"><div className="answer-heading"><span>✳</span><b>분석 보조 응답</b><small>{rows ? "업로드 데이터 기반" : "데이터 대기"}</small></div><p>{answer}</p></div><button className="primary-button" disabled={!rows} title={!rows?"먼저 익명 CSV를 업로드해 주세요.":"업로드 데이터의 요약이 준비되었습니다."}>분석 데이터 준비됨 <span>✓</span></button></div>
      <div className="panel agent-capabilities"><div className="eyebrow">AGENT CAPABILITIES</div><h3>구현 예정 기능</h3>{[{n:"01",t:"데이터 검증",d:"필수 열, 누락값, 중복 및 점수 범위 확인"},{n:"02",t:"기초 통계",d:"조건별 표본 수, 평균 및 표준편차 계산"},{n:"03",t:"결과 시각화",d:"선호도·만족도·몰입도 비교 그래프"},{n:"04",t:"한국어 해석",d:"과장 없이 결과와 연구 한계 설명"}].map(x=><div className="capability-row" key={x.n}><span>{x.n}</span><div><b>{x.t}</b><p>{x.d}</p></div><i>대기</i></div>)}</div></div>
    <div className="notice-box"><span>ⓘ</span><p>현재 이 화면은 API 기반 대화형 AI 모델과 연결되어 있지 않습니다. 업로드 데이터의 기술통계 요약만 브라우저에서 계산하며, AI API 연결은 별도 키와 서버 측 보안 설정 후 진행해야 합니다.</p></div>
  </>;
}
