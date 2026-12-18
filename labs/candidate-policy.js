/** Deterministic cross-draw renewal within a competitive score pool.
 * Changes presentation/coverage policy, not the probability of a lottery draw.
 */
const CandidateRenewal=(()=>{
  const VERSION='scored-renewal-v1';
  function select(input){
    const width=input.width,count=5;
    if(width!==2&&width!==6)throw Error('RENEWAL_INVALID_WIDTH');
    const valid=n=>typeof n==='string'&&new RegExp('^\\d{'+width+'}$').test(n);
    const baseline=input.baseline||[],prior=(input.previous||[]).filter(valid);
    if(baseline.length!==count||baseline.some(p=>!valid(p.number)||!Number.isFinite(p.score)))throw Error('RENEWAL_INVALID_BASELINE');
    const previous=new Set(prior),previousPrefixes=new Set(prior.map(n=>n.slice(0,3))),previousLast2=new Set(prior.map(n=>n.slice(-2))),floor=Math.min(...baseline.map(p=>p.score))*.90;
    const by=new Map();
    for(const p of baseline.concat(input.ranked||[])){
      if(!valid(p.number)||!Number.isFinite(p.score)||p.score<floor)continue;
      if(!by.has(p.number)||p.score>by.get(p.number).score)by.set(p.number,{number:p.number,score:p.score});
    }
    const pool=Array.from(by.values()).sort((a,b)=>b.score-a.score||a.number.localeCompare(b.number));
    if(!previous.size)return {version:VERSION,picks:baseline,retained:0,newCount:5,hasPrevious:false,minNewRequested:2,minNewAchieved:null,qualityFloor:floor,status:'initial'};
    const top=pool.length?pool[0].score:1;
    function build(maxRepeat){
      const selected=[];
      function choose(mode){
        let best=null;
        for(const p of pool){
          if(selected.some(s=>s.number===p.number))continue;
          const repeats=selected.filter(s=>previous.has(s.number)).length;
          if(previous.has(p.number)&&repeats>=maxRepeat)continue;
          if(width===6&&previousPrefixes.has(p.number.slice(0,3))&&selected.filter(s=>previousPrefixes.has(s.number.slice(0,3))).length>=maxRepeat)continue;
          if(width===6&&previousLast2.has(p.number.slice(-2))&&selected.filter(s=>previousLast2.has(s.number.slice(-2))).length>=maxRepeat)continue;
          let spread=1;
          if(width===2){
            const sameT=selected.some(s=>s.number[0]===p.number[0]),sameO=selected.some(s=>s.number[1]===p.number[1]);
            if(mode===0&&(sameT||sameO))continue;
            if(mode===1&&sameT&&sameO)continue;
            spread=.5*Number(!sameT)+.5*Number(!sameO);
          }else{
            let distance=6,sameF=false,sameB=false,sameL=false;
            for(const s of selected){let d=0;for(let j=0;j<6;j++)if(s.number[j]!==p.number[j])d++;distance=Math.min(distance,d);
              sameF=s.number.slice(0,3)===p.number.slice(0,3)||sameF;sameB=s.number.slice(-3)===p.number.slice(-3)||sameB;sameL=s.number.slice(-2)===p.number.slice(-2)||sameL;}
            if(mode===0&&(distance<3||sameF||sameB||sameL))continue;
            if(mode===1&&(distance<3||sameL))continue;
            if(mode===2&&distance<2)continue;
            spread=.55*distance/6+.15*Number(!sameF)+.15*Number(!sameB)+.15*Number(!sameL);
          }
          const objective=(width===2?.86:.76)*(top>0?p.score/top:0)+(width===2?.14:.24)*spread;
          if(!best||objective>best.objective||objective===best.objective&&(p.score>best.score||p.score===best.score&&p.number<best.number))best={number:p.number,score:p.score,objective};
        }
        return best;
      }
      while(selected.length<count){let p=null;for(let mode=0;mode<4&&!p;mode++)p=choose(mode);if(!p)break;selected.push(p);}
      return selected;
    }
    // Aim for two new picks. One is allowed only if quality leaves no second.
    let picks=build(3),status='renewed';
    if(picks.length!==count){picks=build(4);status='limited-renewal';}
    if(picks.length!==count)throw Error('RENEWAL_NO_QUALITY_ALTERNATIVE');
    const retained=picks.filter(p=>previous.has(p.number)).length;
    const newPrefixes=width===6?picks.filter(p=>!previousPrefixes.has(p.number.slice(0,3))).length:null;
    const newLast2=width===6?picks.filter(p=>!previousLast2.has(p.number.slice(-2))).length:null;
    return {version:VERSION,picks,newPrefixes,newLast2,retained,newCount:count-retained,hasPrevious:true,minNewRequested:2,minNewAchieved:count-retained,qualityFloor:floor,status};
  }
  return {VERSION,select};
})();
if(typeof module!=='undefined')module.exports=CandidateRenewal;
