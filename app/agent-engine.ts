export type MusicSource = { title:string; type:string; year:string; publisher:string; tags:string; summary:string; finding:string; url:string; sample?:string; doi?:string };

type Category = "preference" | "disclosure" | "intention" | "acceptance" | "attitude" | "awareness" | "metadata";
const normalize=(value:string)=>value.toLocaleLowerCase().replace(/[\s·–—-]/g,"");
const sourceText=(s:MusicSource)=>[s.title,s.tags,s.summary,s.finding].join(" ");
const includesAny=(text:string,terms:string[])=>terms.some(term=>normalize(text).includes(normalize(term)));
const categoryTerms:Record<Category,string[]>={
 preference:["선호도","선호 점수","선호 평가","preference","liking","aesthetic evaluations"],
 disclosure:["ai 표시","ai-labelled","ai-labeled","표시 여부","출처 표기","ai 제작 표시","label disclosure","labelled vs human","creator attribution"],
 intention:["청취 의향","청취 욕구","listen intention","willingness to listen","consumption intention"],
 acceptance:["수용","거부","회피","acceptance","rejection","avoidance"],
 attitude:["지각된 위험","태도","불편감","perceived risk","attitude"],
 awareness:["대중 인식","투명성","표시해야","우려","awareness"],
 metadata:["crossref","자동수집","초록이 공개","서지 메타데이터"]
};
function categories(s:MusicSource):Category[]{const text=sourceText(s);return (Object.keys(categoryTerms) as Category[]).filter(c=>includesAny(text,categoryTerms[c]));}
function rank(question:string,s:MusicSource){
 const q=normalize(question), text=normalize(sourceText(s)), cats=categories(s);let score=0;
 if(q.includes("표시")||q.includes("공개")||q.includes("label"))score+=cats.includes("disclosure")?8:0;
 if(q.includes("선호")||q.includes("좋아")||q.includes("평가"))score+=cats.includes("preference")?9:0;
 if(q.includes("인간")||q.includes("사람이만든")||q.includes("비교"))score+=includesAny(text,["인간 음악","human-composed","human-labelled","human music","인간 작곡"])?7:0;
 if(q.includes("청취")||q.includes("듣"))score+=cats.includes("intention")?7:0;
 if(q.includes("수용")||q.includes("거부"))score+=cats.includes("acceptance")?7:0;
 if(q.includes("위험")||q.includes("태도"))score+=cats.includes("attitude")?6:0;
 if(q.includes("인식")||q.includes("우려"))score+=cats.includes("awareness")?6:0;
 const terms=question.toLocaleLowerCase().match(/[가-힣]{2,}|[a-z]{3,}/g)||[];
 const ignored=["사람","사람들","음악","ai","대한","어떤","얼마나","연구","자료","분석"];
 const overlap=[...new Set(terms.map(normalize).filter(t=>!ignored.includes(t)))].filter(t=>text.includes(t)).length;
 if(score===0&&overlap>0)score=Math.min(5,overlap*2);
 if(cats.includes("metadata"))score-=4;
 if(cats.includes("preference"))score+=2;
 return score;
}
const evidence=(s:MusicSource)=>"• "+s.publisher+" ("+s.year+") — "+s.finding+(s.sample?" | 표본/범위: "+s.sample:"")+" | 출처: "+s.url;
function getNumericPreference(s:MusicSource){
 const text=s.finding;
 const match=text.match(/(?:선호도|선호(?: 점수)?)\s*(?:는|:)?\s*(\d+(?:\.\d+)?)\s*\/\s*5/i);
 const human=text.match(/(?:인간(?: 제작)? 음악(?:의)? 선호도|human music preference)\s*(?:는|:)?\s*(\d+(?:\.\d+)?)\s*\/\s*5/i);
 return match?{ai:Number(match[1]),human:human?Number(human[1]):null}:null;
}
export function analyzeMusicQuestion(question:string,records:MusicSource[]){
 const q=question.trim();if(!q)return{sources:[],result:"분석할 질문을 입력해 주세요."};
 const ranked=records.map(source=>({source,score:rank(q,source),cats:categories(source)})).filter(x=>x.score>0&&!x.cats.includes("metadata")).sort((a,b)=>b.score-a.score);
 const related=ranked.slice(0,7).map(x=>x.source);
 const preference=records.filter(s=>categories(s).includes("preference")&&!categories(s).includes("metadata"));
 const disclosure=records.filter(s=>categories(s).includes("disclosure")&&!categories(s).includes("metadata"));
 const intention=records.filter(s=>categories(s).includes("intention")&&!categories(s).includes("metadata"));
 const acceptance=records.filter(s=>categories(s).includes("acceptance")&&!categories(s).includes("metadata"));
 const risk=records.filter(s=>categories(s).includes("attitude")&&!categories(s).includes("metadata"));
 const relatedUrls=new Set(related.map(s=>s.url));
 const scoreEvidence=preference.filter(s=>relatedUrls.has(s.url)).map(s=>({source:s,parsed:getNumericPreference(s)})).filter(x=>x.parsed);
 const queryPreference=/선호|좋아|평가|비교/i.test(q);
 const queryDisclosure=/표시|공개|label/i.test(q);
 const queryListening=/청취|듣|의향/i.test(q);
 const lines=[
 "AI 음악 선호도 분석 리포트",
 "질문: "+q,
 "",
 "1. 질문 맞춤 핵심 요약",
 queryPreference&&scoreEvidence.length
  ? "직접 점수 근거가 포함된 자료 "+scoreEvidence.length+"건을 확인했습니다. 아래 인용 점수는 각 연구의 보고값이며, 전체 대중의 통합 선호율을 뜻하지 않습니다."
  : queryDisclosure&&disclosure.length
  ? "AI 제작 표시와 평가를 다룬 자료 "+disclosure.length+"건을 확인했습니다. 표시 효과는 연구 조건에 따라 해석해야 하며, 정책 지지 응답을 음악 선호도 점수로 간주하지 않습니다."
  : queryListening&&intention.length
  ? "청취 의향을 다룬 자료 "+intention.length+"건을 확인했습니다. 한 번 들어볼 의향은 실제 선호 점수나 반복 청취 행동과 동일하지 않습니다."
  : "질문과 관련된 출처를 우선 검색하고, 확인된 자료의 결과와 해석 한계를 함께 제시합니다. 자료에 없는 결과는 추정하지 않습니다.",
 "",
 "2. 질문과 관련된 자료 범위",
 "저장된 공개 문헌·기관 조사 레코드 "+records.length+"건을 검색했습니다. 질문 관련 근거 "+related.length+"건을 우선 정렬했습니다."
 ];
 if(queryPreference&&scoreEvidence.length){
  lines.push("","3. 직접적인 점수형 선호 근거");
  scoreEvidence.forEach(x=>lines.push(evidence(x.source)));
  const paired=scoreEvidence.filter(x=>x.parsed?.human!==null);
  if(paired.length)paired.forEach(x=>lines.push("같은 레코드에 기재된 점수 차이(AI−인간): "+((x.parsed!.ai-x.parsed!.human!).toFixed(2))+"점 / 5점 척도. 이는 해당 연구 보고값이며, 연구 간 통합 평균이 아닙니다."));
  else lines.push("현재 기록에서 AI 음악과 인간 음악의 점수가 한 연구 안에서 함께 확인되는 자료는 제한적입니다.");
 }else if(queryPreference)lines.push("","3. 직접적인 점수형 선호 근거","등록 자료에서 자동 추출 가능한 비교 점수를 확인하지 못했습니다. 선호도 수치를 임의로 계산하거나 만들어내지 않았습니다.");
 const queryHasDisclosure=/표시|공개|label/i.test(q);
 const queryHasIntention=/청취|듣|의향/i.test(q);
 const queryHasAcceptance=/수용|거부|회피/i.test(q);
 const queryHasRisk=/위험|태도|불편/i.test(q);
 if(queryHasDisclosure){
  lines.push("","3. AI 제작 표시·출처 공개와 평가");
  if(disclosure.length)disclosure.slice(0,5).forEach(s=>lines.push(evidence(s)));
  else lines.push("표시 조건을 직접 다룬 결과가 등록 자료에서 확인되지 않았습니다.");
 }
 if(queryHasIntention){
  lines.push("","4. 청취 의향 (선호 점수와 다른 변수)");
  if(intention.length)intention.slice(0,4).forEach(s=>lines.push(evidence(s)));else lines.push("관련 청취 의향 결과가 확인되지 않았습니다.");
 }
 if(queryHasAcceptance||queryHasRisk){
  lines.push("","5. 수용·거부 및 태도");
  if(queryHasAcceptance&&acceptance.length)acceptance.slice(0,4).forEach(s=>lines.push(evidence(s)));
  if(queryHasRisk&&risk.length)risk.slice(0,3).forEach(s=>lines.push(evidence(s)));
  if((!queryHasAcceptance||!acceptance.length)&&(!queryHasRisk||!risk.length))lines.push("관련 수용·거부 및 태도 자료가 확인되지 않았습니다.");
 }
 lines.push("","6. 관련 출처 우선순위 (키워드 규칙 점수; 통계적 관련도 아님)");
 if(ranked.length)ranked.slice(0,5).forEach((x,i)=>lines.push((i+1)+". "+x.source.title+" — "+x.source.publisher+" ("+x.source.year+") | 규칙 점수 "+x.score+" | "+x.source.url));
 else lines.push("질문과 키워드가 일치하는 근거가 없습니다. 질문 표현을 바꾸거나 공개 자료 목록에서 검색해 주세요.");
 lines.push("","7. 결론과 해석 경계",
 "• 선호도, 청취 의향, 표시 정책 지지, 수용 의도는 별개의 측정 변수이며 하나의 선호율로 합치지 않습니다.",
 "• AI 제작 표시의 효과를 엄밀히 판단하려면 동일한 음악과 조건에서 출처 표시만 달리한 통제 실험 근거가 중요합니다.",
 "• 공개 연구의 표본·국가·장르·척도가 서로 다르므로 결과를 전체 인구에 일반화하거나 서로 다른 수치를 단순 평균하지 않습니다.",
 "• 초록·메타데이터만 있는 레코드는 구체적 통계의 근거로 사용하지 않습니다.",
 "• 이 에이전트는 GitHub Pages에서 실행되는 저장 자료 기반 검색·분류·근거 종합 모듈입니다. 실시간 뉴스 수집이나 외부 생성형 AI API 호출은 아직 하지 않습니다."
 );
 let sectionNumber=0;
 const numberedLines=lines.map(line=>line.replace(/^\d+\.\s+/,match=>{sectionNumber+=1;return sectionNumber+". ";}));
 return{sources:related,result:numberedLines.join("\n")};
}
