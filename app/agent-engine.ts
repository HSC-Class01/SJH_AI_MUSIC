export type MusicSource = { title:string; type:string; year:string; publisher:string; tags:string; summary:string; finding:string; url:string; sample?:string; doi?:string };

const topics = [
  { id:"disclosure", label:"AI 활용 표시·출처 공개", words:["표시","공개","출처","라벨","label","disclosure","인지","알게"] },
  { id:"preference", label:"선호도·품질 평가", words:["선호","호감","평가","품질","좋아","취향","preference","liking","quality"] },
  { id:"emotion", label:"감정·진정성·몰입", words:["감정","진정성","몰입","감성","공감","emotion","authentic","resonance"] },
  { id:"behavior", label:"청취·수용·추천 의향", words:["청취","듣","수용","거부","추천","의향","행동","willingness","listen","accept"] },
  { id:"risk", label:"우려·위험·저작권", words:["우려","위험","불편","저작권","창의성","획일","risk","concern","copyright","creativity"] },
  { id:"collaboration", label:"AI-인간 협업·창작 주체", words:["협업","인간","창작","작곡","커버","공동","co-created","human","creator"] },
];

const norm = (v:string) => v.toLocaleLowerCase().replace(/[\\s·–—-]/g,"");
const textOf = (s:MusicSource) => norm([s.title,s.tags,s.summary,s.finding,s.publisher].join(" "));
const containsAny = (text:string, words:string[]) => words.some(w=>text.includes(norm(w)));

export function analyzeMusicQuestion(question:string, records:MusicSource[]) {
  const q=norm(question);
  const detected=topics.filter(t=>containsAny(q,t.words));
  const chosen=detected.length?detected:[topics[1],topics[0]];
  const scored=records.map(source=>{
    const content=textOf(source);
    const score=chosen.reduce((sum,t)=>sum+(containsAny(content,t.words)?1:0),0);
    return {source,score};
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
  const relevant=scored.slice(0,8).map(x=>x.source);
  if(!relevant.length) return {sources:[],result:"질문과 직접 연결되는 자료를 찾지 못했습니다. ‘AI 표시’, ‘선호도’, ‘감정’, ‘청취 의향’, ‘저작권’ 같은 주제로 질문을 구체화해 보세요."};
  const counts=chosen.map(topic=>({label:topic.label,count:relevant.filter(s=>containsAny(textOf(s),topic.words)).length})).filter(x=>x.count>0);
  const evidence=relevant.slice(0,5).map(s=>"• "+s.publisher+" ("+s.year+"): "+s.finding).join("\\n");
  const distinctions=[];
  if(chosen.some(t=>t.id==="disclosure")&&chosen.some(t=>t.id==="preference")) distinctions.push("AI 제작 사실을 알기 전의 음악 자체 평가와, 제작 출처를 공개한 뒤의 평가는 구분해 해석해야 합니다.");
  if(chosen.some(t=>t.id==="emotion")) distinctions.push("감정적 공감·몰입은 선호를 설명하는 한 요인이지만, 모든 청취자에게 동일하게 작용한다고 단정할 수 없습니다.");
  if(chosen.some(t=>t.id==="risk")) distinctions.push("우려 응답이나 위험 인식은 실제 청취 거부 행동과 동일하지 않으므로 태도와 행동 의향을 나누어 보아야 합니다.");
  if(chosen.some(t=>t.id==="collaboration")) distinctions.push("완전 AI 생성, AI 보조, 인간-AI 협업은 서로 다른 제작 조건이므로 한 범주로 묶지 않는 것이 중요합니다.");
  const result="질문 분석: “"+question.trim()+"”\\n\\n관련 공개 출처 "+relevant.length+"건을 주제 적합성 기준으로 추렸습니다. 자료에서 다루는 주제별 출처 수는 "+counts.map(x=>x.label+" "+x.count+"건").join(" · ")+ "입니다. 이 수치는 출처의 주제 분포를 나타내며 사람들의 선호율이나 통계적 효과 크기가 아닙니다.\\n\\n자료에서 보고한 핵심 내용(출처별)\\n"+evidence+"\\n\\n해석 시 구분할 점\\n"+(distinctions.length?distinctions.map(x=>"• "+x).join("\\n"):"• 연구마다 표본, 국가, 장르, 조사 설계가 달라 결과를 직접 합산하기 어렵습니다.")+"\\n\\n한계: 현재 분석은 저장된 출처 메타데이터와 요약 문구를 검색·분류한 근거 기반 연구 보조 기능입니다. 원문 전체를 자동 검증하거나 새로운 통계적 결론을 생성하지 않으며, 요약의 세부사항은 각 원문 링크에서 확인해야 합니다.";
  return {sources:relevant,result};
}