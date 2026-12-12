export type MusicSource = { title:string; type:string; year:string; publisher:string; tags:string; summary:string; finding:string; url:string; sample?:string; doi?:string };

const normalize=(v:string)=>v.toLocaleLowerCase().replace(/[\\s·–—-]/g,"");
const fullText=(s:MusicSource)=>normalize([s.title,s.tags,s.summary,s.finding,s.publisher].join(" "));
const has=(text:string,terms:string[])=>terms.some(term=>text.includes(normalize(term)));

const preferenceTerms=["선호도","선호","liking","preference","prefer","평가"];
const disclosureTerms=["ai 표시","ai-label","ai labelled","ai-labelled","표시 여부","출처 표기","ai 제작 표시","공개"];
const humanComparisonTerms=["인간 음악","인간 작곡","human-composed","human-labelled","인간 제작 음악","비교"];

function extractNumericEvidence(source:MusicSource){
  const text=source.finding;
  const matches=text.match(/(?:\\d+(?:\\.\\d+)?\\s*\/\s*\\d+|\\d+(?:\\.\\d+)?\s*%|n\s*=\s*\\d+|표본\s*\\d+명)/gi);
  return matches?.join(", ")||"요약에 직접 수치 없음";
}

export function analyzeMusicQuestion(question:string,records:MusicSource[]){
  const q=normalize(question);
  const disclosureFocus=has(q,disclosureTerms)||q.includes("표시");
  const humanFocus=has(q,humanComparisonTerms)||q.includes("인간");
  const preferenceFocus=has(q,preferenceTerms)||q.includes("사람");
  const ranked=records.map(source=>{
    const text=fullText(source);
    let score=0;
    if(has(text,preferenceTerms)) score+=3;
    if(has(text,disclosureTerms)) score+=disclosureFocus?3:1;
    if(has(text,humanComparisonTerms)) score+=humanFocus?3:1;
    if(has(text,["청취 의향","수용","만족","거부","listen","acceptance"])) score+=2;
    if(has(text,["선호도","선호"])) score+=2;
    return {source,score};
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
  const relevant=ranked.slice(0,7).map(x=>x.source);
  if(!relevant.length)return {sources:[],result:"관련 근거 자료를 찾지 못했습니다. ‘AI 음악 선호도’, ‘AI 활용 표시 여부’, ‘인간 제작 음악 비교’로 질문을 다시 입력해 주세요."};

  // Separate the distinct outcome measures; do not pool unlike study measures.
  const directPreference=records.filter(s=>has(fullText(s),["선호도"])&&has(s.finding,["/5","선호도","선호"]));
  const disclosureEvidence=records.filter(s=>has(fullText(s),disclosureTerms)&&has(fullText(s),["선호","평가","label"]));
  const willingness=records.filter(s=>has(fullText(s),["청취 의향","청취 욕구","listen","willingness","수용 의도"]));
  const sampleEvidence=records.filter(s=>has(s.finding,["표본","명 설문","n="]));

  const lines:string[]=[];
  lines.push("연구 주제: AI 활용 표시 여부에 따른 사람들의 AI 음악 선호도");
  lines.push("질문: "+question.trim());
  lines.push("");
  lines.push("1) 직접 보고된 음악 선호도 결과");
  if(directPreference.length){
    directPreference.slice(0,3).forEach(s=>lines.push("• "+s.publisher+" ("+s.year+") — "+s.finding+" | "+(s.sample||"표본 정보는 요약에서 확인되지 않음")+" | 출처: "+s.url));
  }else lines.push("• 현재 저장된 요약에서는 직접적인 선호도 점수/비율이 확인되지 않았습니다.");
  lines.push("");
  lines.push("2) AI 활용 표시와 관련된 근거");
  if(disclosureEvidence.length){
    disclosureEvidence.slice(0,4).forEach(s=>lines.push("• "+s.publisher+" ("+s.year+") — "+s.finding+" | 출처: "+s.url));
  }else lines.push("• 표시 조건별 선호도를 직접 비교한 결과가 저장 자료에서 확인되지 않았습니다.");
  lines.push("");
  lines.push("3) 선호와 구분해야 할 청취 의향·수용 지표");
  if(willingness.length){
    willingness.slice(0,4).forEach(s=>lines.push("• "+s.publisher+" ("+s.year+") — "+s.finding+" | 출처: "+s.url));
  }else lines.push("• 관련 청취 의향/수용 지표가 저장 자료에서 확인되지 않았습니다.");
  lines.push("");
  lines.push("4) 연구 자료 해석");
  lines.push("• 점수형 선호도, 청취 의향, AI 표시 정책 지지, 우려 응답은 서로 다른 측정값입니다. 한 개의 ‘AI 음악 선호율’로 합산할 수 없습니다.");
  lines.push("• AI 활용 표시 유무의 효과를 확정하려면 동일한 음악·동일한 청취자 집단을 표시 조건만 바꾸어 비교한 연구 결과가 필요합니다.");
  lines.push("• 현재 공개 자료 요약만으로는 표시 여부에 따른 통합 효과크기 또는 전체 대중의 선호 비율을 산출할 수 없습니다.");
  lines.push("");
  lines.push("5) 분석 한계");
  lines.push("이 결과는 저장된 공개 논문·기관·설문 요약을 근거로 정리한 연구 보조 분석입니다. 원문 전체와 각 실험의 표본·통계적 유의성은 출처 링크에서 확인해야 하며, 자료에 없는 수치는 생성하지 않았습니다.");
  return {sources:relevant,result:lines.join("\\n")};
}
