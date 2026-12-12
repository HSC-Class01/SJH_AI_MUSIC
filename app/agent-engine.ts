export type MusicSource = { title:string; type:string; year:string; publisher:string; tags:string; summary:string; finding:string; url:string; sample?:string; doi?:string };

const topics = [
  { id:"preference", label:"사람들의 AI 음악 선호도", words:["선호","호감","좋아","취향","평가","liking","preference","prefer","enjoyment"] },
  { id:"disclosure", label:"AI 활용 표시 여부", words:["표시","공개","출처","라벨","label","disclosure","인지","알게","ai-labelled","human-labelled"] },
  { id:"human", label:"AI 음악과 인간 제작 음악 비교", words:["인간 제작","인간 작곡","human-composed","human-labelled","비교","차이","devalue"] },
  { id:"experience", label:"실제 청취 경험과 수용", words:["청취","듣","수용","거부","추천","의향","listen","accept","willingness"] },
  { id:"emotion", label:"감정·진정성에 따른 선호", words:["감정","진정성","몰입","감성","공감","emotion","authentic","resonance"] },
  { id:"concern", label:"선호에 관련된 우려 요인", words:["우려","위험","불편","저작권","창의성","획일","risk","concern","copyright"] },
];

const norm = (v:string) => v.toLocaleLowerCase().replace(/[\\s·–—-]/g,"");
const textOf = (s:MusicSource) => norm([s.title,s.tags,s.summary,s.finding,s.publisher].join(" "));
const containsAny = (text:string, words:string[]) => words.some(w=>text.includes(norm(w)));

export function analyzeMusicQuestion(question:string, records:MusicSource[]) {
  const q=norm(question);
  const detected=topics.filter(t=>containsAny(q,t.words));
  // Preference is always central to this research; include AI disclosure and human-vs-AI
  // comparison lenses unless the question explicitly focuses on a narrower related factor.
  const chosen=detected.length
    ? [...new Map([...detected,{id:"preference",label:"사람들의 AI 음악 선호도",words:topics[0].words}].map(t=>[t.id,t])).values()]
    : [topics[0],topics[1],topics[2]];
  const scored=records.map(source=>{
    const content=textOf(source);
    const score=chosen.reduce((sum,t)=>sum+(containsAny(content,t.words)?1:0),0);
    return {source,score};
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
  const relevant=scored.slice(0,8).map(x=>x.source);
  if(!relevant.length) return {sources:[],result:"사람들의 AI 음악 선호도와 직접 연결되는 출처를 찾지 못했습니다. ‘AI 음악 선호’, ‘AI 활용 표시’, ‘인간 제작 음악 비교’처럼 질문을 구체화해 보세요."};
  const counts=chosen.map(topic=>({label:topic.label,count:relevant.filter(s=>containsAny(textOf(s),topic.words)).length})).filter(x=>x.count>0);
  const evidence=relevant.slice(0,6).map(s=>"• "+s.publisher+" ("+s.year+"): "+s.finding+(s.sample?" [표본/범위: "+s.sample+"]":"")).join("\\n");
  const distinctions=[
    "핵심 종속 개념은 사람들의 음악 선호도이며, AI 활용 표시 유무는 선호 평가가 달라지는지 살펴보는 비교 조건입니다.",
    "AI 표시가 있는 조건과 없는 조건, AI 제작 음악과 인간 제작 음악은 같은 비교가 아닐 수 있으므로 연구 설계를 확인해야 합니다."
  ];
  if(chosen.some(t=>t.id==="emotion")) distinctions.push("감정적 공감·진정성은 선호에 관련될 수 있는 요인이지만, 모든 청취자에게 같은 영향을 준다고 단정하지 않습니다.");
  if(chosen.some(t=>t.id==="experience")) distinctions.push("청취 의향, 실제 청취 행동, 음악 선호 평가는 서로 다른 지표이므로 구분합니다.");
  if(chosen.some(t=>t.id==="concern")) distinctions.push("우려 인식이 곧 음악을 싫어한다는 뜻은 아니므로 선호 평가와 별도로 해석합니다.");
  const result="연구 초점: 사람들의 AI 음악 선호도\\n분석 질문: “"+question.trim()+"”\\n\\n관련 공개 출처 "+relevant.length+"건을 주제 적합성 기준으로 추렸습니다. 주제별 출처 수는 "+counts.map(x=>x.label+" "+x.count+"건").join(" · ")+ "입니다. 이 집계는 자료의 주제 분포이며 선호율·참여자 비율·통계적 효과 크기가 아닙니다.\\n\\n자료별 보고 결과(근거)\\n"+evidence+"\\n\\n연구 관점에서의 해석\\n"+distinctions.map(x=>"• "+x).join("\\n")+"\\n\\n결론의 범위와 한계: 이 에이전트는 저장된 공개 출처의 메타데이터·요약·핵심 결과를 검색해 정리하는 연구 보조 도구입니다. 원문 전체를 자동 검증하거나 서로 다른 연구의 결과를 합산하지 않습니다. 공개 자료에 표시 여부 조건별 직접 수치가 없는 경우 선호도 차이를 수치로 만들어내지 않습니다. 각 원문에서 표본, 실험 조건, 선호 측정 방법을 확인해야 합니다.";
  return {sources:relevant,result};
}
