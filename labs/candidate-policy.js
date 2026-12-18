/** Deterministic cross-draw renewal within a competitive score pool.
 * Changes presentation/coverage policy, not the probability of a lottery draw.
 */
const CandidateRenewal=(()=>{
  const VERSION='scored-renewal-v2.1';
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
    if(!previous.size)return {version:VERSION,picks:baseline,retained:0,newCount:5,hasPrevious:false,minNewRequested:3,minNewAchieved:null,qualityFloor:floor,status:'initial'};
    const top=pool.length?pool[0].score:1;
    function build(maxRepeat){
      const wantedNew=count-maxRepeat;
      const selected=[];
      function choose(mode,keepOld){
        let best=null;
        for(const p of pool){
          if(selected.some(s=>s.number===p.number))continue;
          if(previous.has(p.number)!==keepOld)continue;
          const repeats=selected.filter(s=>previous.has(s.number)).length;
          if(previous.has(p.number)&&repeats>=maxRepeat)continue;
          if(!previous.has(p.number)&&selected.length-repeats>=wantedNew)continue;
          if(width===6&&previousPrefixes.has(p.number.slice(0,3))&&selected.filter(s=>previousPrefixes.has(s.number.slice(0,3))).length>=3)continue;
          if(width===6&&previousLast2.has(p.number.slice(-2))&&selected.filter(s=>previousLast2.has(s.number.slice(-2))).length>=3)continue;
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
      // Reserve the best qualifying old picks first so fresh candidates cannot
      // consume the prefix/suffix budget and make an otherwise feasible plan fail.
      for(const keepOld of [true,false]){
        const required=keepOld?maxRepeat:wantedNew;
        for(let i=0;i<required;i++){let p=null;for(let mode=0;mode<4&&!p;mode++)p=choose(mode,keepOld);if(!p)return [];selected.push(p);}
      }
      return selected.sort((a,b)=>b.score-a.score||a.number.localeCompare(b.number));
    }
    // Compare the two valid plans within THIS category's own score scale.
    const three=build(2),four=build(1);
    const validThree=three.length===count,validFour=four.length===count;
    const mean=a=>a.reduce((total,p)=>total+p.score,0)/count;
    let picks,decision;
    if(validFour&&(!validThree||mean(four)>=mean(three)*.98)){
      picks=four;decision=validThree?'four-within-two-percent':'four-only-qualified';
    }else if(validThree){picks=three;decision=validFour?'three-preserves-score':'three-only-qualified';}
    else throw Error('RENEWAL_NO_QUALITY_ALTERNATIVE');
    const status='renewed';
    const retained=picks.filter(p=>previous.has(p.number)).length;
    const newPrefixes=width===6?picks.filter(p=>!previousPrefixes.has(p.number.slice(0,3))).length:null;
    const newLast2=width===6?picks.filter(p=>!previousLast2.has(p.number.slice(-2))).length:null;
    return {version:VERSION,picks,decision,planScores:{three:validThree?mean(three):null,four:validFour?mean(four):null},newPrefixes,newLast2,retained,newCount:count-retained,hasPrevious:true,minNewRequested:3,minNewAchieved:count-retained,qualityFloor:floor,status};
  }
  return {VERSION,select};
})();
if(typeof module!=='undefined')module.exports=CandidateRenewal;
