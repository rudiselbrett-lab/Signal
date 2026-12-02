// Headless balance simulator: node tools/sim.js [games]
const fs=require('fs'), path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const core=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
const G=new Function(core+'; return {newGame,apply,endTurn,aiStep,owned,STYLES};')();
const N=+process.argv[2]||400;
const styleSets=[['balanced','aggressive','builder','balanced'],['aggressive','builder','balanced','balanced'],['builder','balanced','balanced','aggressive'],['balanced','balanced','aggressive','builder']];
const res={turns:[],reason:{},seat:[0,0,0,0],style:{},stall:0};
for(let g=0;g<N;g++){
  const styles=styleSets[g%4];
  const s=G.newGame({allAI:true, styles});
  let steps=0;
  while(!s.winner && s.turn<=80){
    let a, k=0; while(!s.winner && (a=G.aiStep(s)) && k++<200){ const e=G.apply(s,a); if(e.error){console.log('ERR',e.error,a);break;} }
    if(!s.winner) G.endTurn(s);
  }
  if(!s.winner){res.stall++;continue;}
  res.turns.push(s.turn); res.reason[s.winner.reason]=(res.reason[s.winner.reason]||0)+1;
  res.seat[s.winner.pid]++; const st=styles[s.winner.pid]; res.style[st]=(res.style[st]||0)+1;
}
const t=res.turns.sort((a,b)=>a-b), q=f=>t[Math.floor(f*(t.length-1))];
console.log(`games ${N}  stalled(>80 turns) ${res.stall}`);
console.log(`turns  p10 ${q(.1)}  median ${q(.5)}  p90 ${q(.9)}`);
console.log('win reason',res.reason); console.log('win by seat',res.seat); console.log('win by style',res.style,'(balanced plays 2 seats)');
