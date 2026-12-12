export type MusicSource = { title:string; type:string; year:string; publisher:string; tags:string; summary:string; finding:string; url:string; sample?:string; doi?:string };

type EvidenceKind = "direct-preference" | "label-disclosure" | "listening-intention" | "acceptance-rejection" | "attitude-risk" | "general-awareness" | "metadata-only";

const norm=(v:string)=>v.toLocaleLowerCase().replace(/[\\s·–—-]/g,"");
const allText=(s:MusicSource)=>[s.title,s.tags,s.summary,s.finding].join(" ");
const has=(text:string,terms:string[])=>terms.some(term=>norm(text).includes(norm(term)));
const patterns:Record<EvidenceKind,string[]> = {
  "direct-preference":["선호도","선호 점수","preference score","liking score","선호 평가"],
  "label-disclosure":["ai 표시","ai-labelled","ai-labeled","표시 여부","출처 표기","ai 제작 표시","label disclosure","labelled vs human"],
  "listening-intention":["청취 의향","청취 욕구","listen intention","willingness to listen"],
  "acceptance-rejection":["수용","거부","회피","acceptance","rejection","avoidance"],
  "attitude-risk":["지각된 위험","태도","불편감","perceived risk","attitude"],
  "general-awareness":["대중 인식","투명성","표시해야","우려","awareness"],
  "metadata-only":["crossref","자동수집","초록이 공개","서지 메타데이터"]
};
function classify(s:MusicSource):EvidenceKind[]{
  const text=allText(s);
  return (Object.keys(patterns) as EvidenceKind[]).filter(k=>has(text,patterns[k]));
}
function relevance(question:string,s:MusicSource){
  const q=norm(question), kinds=classify(s), text=norm(allText(s));
  let score=0;
  if(q.includes("표시")||q.includes("공개")||q.includes("label")) score+=kinds.includes("label-disclosure")?7:0;
  if(q.includes("선호")||q.includes("좋아")||q.includes("평가")) score+=kinds.includes("direct-preference")?8:0;
  if(q.includes("인간")||q.includes("사람이만든")||q.includes("비교")) score+=has(text,["인간 음악","human-composed","human-labelled","human music"])?5:0;
  if(q.includes("청취")||q.includes("듣")) score+=kinds.includes("listening-intention")?6:0;
  if(q.includes("수용")||q.includes("거부")) score+=kinds.includes("acceptance-rejection")?6:0;
  if(q.includes("위험")||q.includes("태도")) score+=kinds.includes("attitude-risk")?5:0;
  if(kinds.includes("metadata-only")) score-=3;
  if(kinds.includes("direct-preference")) score+=2;
  return score;
}
const resultLine=(s:MusicSource)=>`• ${s.publisher} (${s.year}) — ${s.finding} ${s.sample?("| 표본/범위: "+s.sample):""} | 출처: ${s.url}`;

export function analyzeMusicQuestion(question:string,records:MusicSource[]){
  const q=question.trim();
  if(!q)return {sources:[],result:"분석할 질문을 입력해 주세요."};
  const ranked=records.map(source=>({source,score:relevance(q,source),kinds:classify(source)}))
    .filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
  const relevant=ranked.slice(0,8).map(x=>x.source);
  const direct=records.filter(s=>classify(s).includes("direct-preference")&&has(s.finding,["/5","선호도"]));
  const label=records.filter(s=>classify(s).includes("label-disclosure")&&!classify(s).includes("metadata-only"));
  const listen=records.filter(s=>classify(s).includes("listening-intention"));
  const accept=records.filter(s=>classify(s).includes("acceptance-rejection"));
  const measured=direct.filter(s=>/\\d+(?:\\.\\d+)?\\s*\\/\\s*5/.test(s.finding));
  const lines=[
    "분석 대상: 사람들의 AI 음악 선호도 및 AI 제작 표시와의 관계",
    "질문: "+q,
    "",
    "핵심 분석"
  ];
  if(measured.length){
    lines.push("직접적인 점수형 선호 자료:");
    measured.slice(0,4).forEach(s=>lines.push(resultLine(s)));
  }else lines.push("현재 등록 자료에서 비교 가능한 점수형 선호 수치를 충분히 확인하지 못했습니다. 점수나 비율을 추정하지 않습니다.");
  lines.push("", "AI 제작 표시·출처 인식 관련 연구:");
  if(label.length)label.slice(0,5).forEach(s=>lines.push(resultLine(s)));
  else lines.push("표시 조건을 직접 다룬 결과가 등록 자료에서 확인되지 않았습니다.");
  lines.push("", "선호와 구별되는 청취 의향:");
  if(listen.length)listen.slice(0,4).forEach(s=>lines.push(resultLine(s)));
  else lines.push("청취 의향 지표가 현재 자료에서 확인되지 않았습니다.");
  lines.push("", "수용·거부 행동 관련 근거:");
  if(accept.length)accept.slice(0,4).forEach(s=>lines.push(resultLine(s)));
  else lines.push("수용·거부를 직접 측정한 자료가 현재 결과에서 확인되지 않았습니다.");
  lines.push("", "종합 해석 및 검증 경계:",
    "• 선호 점수, 청취 의향, 표시 정책 지지, 수용·거부는 서로 다른 결과 변수입니다. 하나의 ‘AI 음악 선호율’로 합산하지 않습니다.",
    "• AI 제작 표시의 효과를 판단하려면 동일한 곡과 청취자 조건에서 표시만 달리한 실험 또는 통제된 비교가 가장 직접적인 근거입니다.",
    "• 공개 자료의 결과는 연구별 표본·국가·장르·측정 도구가 달라 전체 인구에 그대로 일반화할 수 없습니다.",
    "• 자동 수집된 서지정보나 초록만 있는 기록은 결과 수치의 근거로 취급하지 않습니다.",
    "",
    "근거 연결: 아래 관련 자료 링크에서 원문 또는 공개 초록을 확인할 수 있습니다. 이 모듈은 저장된 공개 근거를 검색·분류·종합하는 문헌 분석 에이전트이며, 원문에 없는 통계·효과크기·인과관계를 생성하지 않습니다."
  );
  return {sources:relevant,result:lines.join("\\n")};
}
