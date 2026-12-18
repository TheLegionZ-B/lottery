/** Shared pure scoring adapters for Apps Script and the Lab Worker. */
const RenewalModels=(()=>{
  function two(results,previous){
    const rows=results.slice().sort((a,b)=>b.drawDate.localeCompare(a.drawDate));
    const performance=runTwoWalkForwardArena_(rows),maps={};
    twoArenaModels_().forEach(m=>maps[m.id]=twoModelScores_(rows,m.id));
    const scores=ensembleScoreMap_(maps,performance.models),excluded=rows[0].last2;
    const baseline=selectTwoDiverse_(scores,excluded,5).map(p=>({number:p.number,score:p.score}));
    return CandidateRenewal.select({width:2,baseline,ranked:topTwoFromScores_(scores,excluded,100),previous});
  }
  function six(results,previous){
    const rows=results.slice().sort((a,b)=>b.drawDate.localeCompare(a.drawDate));
    const pool=makeSixCandidates_(rows,rows[0].firstPrize,{returnPool:true,extraCandidates:previous});
    return CandidateRenewal.select({width:6,baseline:pool.baseline,ranked:pool.ranked,previous});
  }
  function replay(rows){
    const hist=rows.slice().sort((a,b)=>a.drawDate.localeCompare(b.drawDate)),byTargetDate={};
    let previousTwo=[],previousSix=[],latest=null;
    for(let t=20;t<=hist.length;t++){
      const train=hist.slice(0,t).reverse(),out={};
      for(const kind of ['last2','six']){
        try{out[kind]=(kind==='last2'?two:six)(train,kind==='last2'?previousTwo:previousSix);
          if(kind==='last2')previousTwo=out[kind].picks.map(p=>p.number);else previousSix=out[kind].picks.map(p=>p.number);
        }catch(err){out[kind]={picks:[],status:'quality-blocked',error:String(err.message||err)};}
      }
      if(t<hist.length)byTargetDate[hist[t].drawDate]=out;else latest=out;
    }
    return {byTargetDate,latest};
  }
  return {two,six,replay};
})();
if(typeof module!=='undefined')module.exports=RenewalModels;
