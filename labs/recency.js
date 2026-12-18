/* Experimental ranking model. No randomness or forced rotation across draws.
 * Hyperparameters are fixed in advance; fit only on the supplied training rows.
 */
const RecencyEngine=(()=>{
  const dimensions={last2:2,front3:3,back3:3,six:6};
  const config=[{halfLife:6,weight:.50},{halfLife:18,weight:.30},{halfLife:48,weight:.20}];
  function actual(row,kind){
    const width=dimensions[kind];
    if(kind==='last2')return typeof row.last2==='string'&&/^\d{2}$/.test(row.last2)?[row.last2]:[];
    if(kind==='six')return typeof row.firstPrize==='string'&&/^\d{6}$/.test(row.firstPrize)?[row.firstPrize]:[];
    const summary=buildPrizeSummary_(row.prizes||[]),a=summary[kind]?.numbers;
    return Array.isArray(a)&&a.length===2&&a.every(n=>new RegExp('^\\d{'+width+'}$').test(n))?a:[];
  }
  function fit(rows,kind){
    if(!dimensions[kind])throw Error('Unknown prize category');
    // Ages count real draw positions, including draws missing this category.
    const window=rows.slice(0,80),valid=window.filter(r=>actual(r,kind).length);
    if(valid.length<20)return null;
    const width=dimensions[kind],space=10**width;
    return config.map(c=>{
      const position=Array.from({length:width},()=>Array(10).fill(2)),exact=new Map();let observations=0;
      window.forEach((row,age)=>{
        const nums=actual(row,kind),w=2**(-age/c.halfLife);
        nums.forEach(n=>{observations+=w;for(let p=0;p<width;p++)position[p][+n[p]]+=w;exact.set(n,(exact.get(n)||0)+w);});
      });
      return {weight:c.weight,position:position.map(a=>a.map(v=>v/(observations+20))),exact,observations,space};
    });
  }
  function score(model,number){
    return model.reduce((sum,m)=>{
      let position=1;for(let p=0;p<number.length;p++)position*=m.position[p][+number[p]];
      const exact=((m.exact.get(number)||0)+50/m.space)/(m.observations+50);
      // Six-digit exact counts are too sparse for an exact-frequency term.
      return sum+m.weight*(number.length===6?position:.75*position+.25*exact);
    },0);
  }
  const order=(a,b)=>b.score-a.score||a.number.localeCompare(b.number);
  function shortPick(rows,kind){
    if(kind==='six')return sixPick(rows);
    const model=fit(rows,kind);if(!model)return[];
    return Array.from({length:10**dimensions[kind]},(_,i)=>{
      const number=String(i).padStart(dimensions[kind],'0');return {number,score:score(model,number)};
    }).sort(order).slice(0,5).map(x=>x.number);
  }
  function sixPick(rows){
    const model=fit(rows,'six');if(!model)return[];
    const front=fit(rows,'front3'),back=fit(rows,'back3'),last=fit(rows,'last2');
    function partial(n,offset){return model.reduce((sum,m)=>{
      let p=1;for(let j=0;j<3;j++)p*=m.position[j+offset][+n[j]];return sum+m.weight*p;
    },0);}
    function three(offset,sub){return Array.from({length:1000},(_,i)=>{
      const number=String(i).padStart(3,'0');const position=partial(number,offset);
      let value=sub ? .7*position+.3*score(sub,number) : position;
      if(offset===3&&last)value=.8*value+.2*score(last,number.slice(-2))/10;
      return {number,score:value};
    }).sort(order).slice(0,128);}
    const fronts=three(0,front),backs=three(3,back),pool=[];
    for(const f of fronts)for(const b of backs){
      const number=f.number+b.number;
      // Relative density ratios combine prize groups with different widths.
      let total=.6*Math.log(Math.max(score(model,number)*1e6,1e-12)),weight=.6;
      if(front){total+=.15*Math.log(Math.max(score(front,f.number)*1e3,1e-12));weight+=.15;}
      if(back){total+=.15*Math.log(Math.max(score(back,b.number)*1e3,1e-12));weight+=.15;}
      if(last){total+=.1*Math.log(Math.max(score(last,number.slice(-2))*100,1e-12));weight+=.1;}
      pool.push({number,score:total/weight});
    }
    pool.sort(order);
    const chosen=[],prefix=new Set(),suffix=new Set(),last2=new Set();
    for(const p of pool){
      if(prefix.has(p.number.slice(0,3))||suffix.has(p.number.slice(-3))||last2.has(p.number.slice(-2)))continue;
      chosen.push(p.number);prefix.add(p.number.slice(0,3));suffix.add(p.number.slice(-3));last2.add(p.number.slice(-2));
      if(chosen.length===5)break;
    }
    return chosen;
  }
  return {fit,score,shortPick,sixPick};
})();
if(typeof module!=='undefined')module.exports=RecencyEngine;
