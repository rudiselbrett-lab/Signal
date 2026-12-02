// Realistic lineup: seat 0 = proxy for the human (given style), seats 1-3 = the actual rivals.
const fs=require('fs'),path=require('path');
const core=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').match(/<script id="core">([\s\S]*?)<\/script>/)[1];
const G=new Function(core+'; return {newGame,apply,endTurn,aiStep,owned};')();
for(const proxy of ['balanced','aggressive','builder']){
 const styles=[proxy,'aggressive','builder','balanced'], seat=[0,0,0,0], reason={}, turns=[];
 for(let g=0;g<1500;g++){ const s=G.newGame({allAI:true,styles});
  while(!s.winner&&s.turn<=80){ let a,k=0; while(!s.winner&&(a=G.aiStep(s))&&k++<200) G.apply(s,a); if(!s.winner) G.endTurn(s);}
  if(!s.winner) continue; seat[s.winner.pid]++; reason[s.winner.reason]=(reason[s.winner.reason]||0)+1; turns.push(s.turn);}
 turns.sort((a,b)=>a-b);
 console.log(`you=${proxy.padEnd(10)} win% you/Thorn/Salt/Iron`, seat.map(x=>(x/15).toFixed(0)).join('/'), ' turns p10/med/p90', turns[150],turns[750],turns[1350], JSON.stringify(reason));
}
