function fmt(s){return s&&s.tests?`${s.hits} / ${s.tests} · ${(100*s.hits/s.tests).toFixed(2)}%`:'ข้อมูลไม่พอ';}
// Both models are evaluated on the same latest target window by the Worker.
// A single eligibility list drives every visible result; partial windows never enter the UI.
function eligibleCategories(d,limit){
  const q=d.quality;
  if(![20,40,60].includes(limit)||!q||q.requested!==limit||q.window!==limit)return [];
  const names={last2:'เลขท้าย 2 ตัว',front3:'เลขหน้า 3 ตัว',back3:'เลขท้าย 3 ตัว',six:'รางวัลที่ 1 (6 หลัก)'};
  const out=[];
  function add(k,title,a,b,base){
    const v=q.categories?.[k];
    if(chartRate(a)===null||chartRate(b)===null||a.tests!==limit||b.tests!==limit||!v||v.window!==limit||v.tested!==limit||v.missing!==0||v.training!==0||v.formula!==0||!Array.isArray(v.skipped)||v.skipped.length!==0)return;
    out.push({k,title,a,b,base:Number.isFinite(base)&&base>=0&&base<=100?base:null});
  }
  for(const k of Object.keys(names)){const x=d.categories?.[k];if(!x)continue;add(k,names[k],x.older,x.newer,x.baseline);if(k==='six')add('any','เลขสลาก 6 หลัก — ตรงรางวัลใดก็ได้',x.anyOld,x.anyNew,null);}
  return out;
}
function overview(items,limit){const box=$('#resultOverview');box.replaceChildren();let better=0,tied=0,worse=0;for(const {a,b} of items){if(b.hits>a.hits)better++;else if(b.hits<a.hits)worse++;else tied++;}box.append(el('strong',`สรุปผลย้อนหลัง ${limit} งวด`),el('p',`สูตรใหม่ตรงมากกว่า ${better} หมวด · เท่ากัน ${tied} หมวด · น้อยกว่า ${worse} หมวด`),el('p','ตัวเลขเป็นผลทดสอบย้อนหลังเท่านั้น ไม่ได้พิสูจน์ว่าสูตรใดคาดการณ์อนาคตได้แม่นกว่า'));box.hidden=!items.length;}
// Visualisation uses the Worker result; no new data, scores, or predictions.
function chartRate(s){return s&&Number.isInteger(s.tests)&&s.tests>0&&Number.isInteger(s.hits)&&s.hits>=0&&s.hits<=s.tests?100*s.hits/s.tests:null;}
function chartPct(v){if(v===null||!Number.isFinite(v))return '—';return v.toFixed(v>0&&v<.01?4:2)+'%';}
function chartScale(values){const max=Math.max(0,...values.filter(v=>v!==null&&Number.isFinite(v)));if(!max)return 1;const order=10**Math.floor(Math.log10(max));return Math.min(100,([1,2,5,10].find(n=>n*order>=max)||10)*order);}
function chartRow(label,value,detail,kind,scale){const row=el('div',undefined,'labs-chart-row'),head=el('div',undefined,'labs-chart-label');head.append(el('span',label),el('strong',chartPct(value)));row.append(head);if(value!==null){const track=el('div',undefined,'labs-chart-track'),fill=el('span',undefined,'labs-chart-fill '+kind);track.setAttribute('aria-hidden','true');fill.style.width=`${Math.min(100,Math.max(0,100*value/scale))}%`;track.append(fill);row.append(track);}row.append(el('span',detail,'labs-chart-detail'));return row;}
function comparisonCard(title,a,b,base){const ar=chartRate(a),br=chartRate(b),comparable=ar!==null&&br!==null&&a.tests===b.tests;
  const tests=comparable?a.tests:null,card=el('article',undefined,'labs-chart'),head=el('div',undefined,'labs-chart-head');
  head.append(el('h4',title),el('span',tests!==null?`ทดสอบ ${tests} งวด`:ar===null&&br===null?'ข้อมูลไม่พอ':'จำนวนงวดไม่ตรงกัน'));card.append(head);
  const scale=chartScale([ar,br,base]);const detail=s=>chartRate(s)===null?'ข้อมูลไม่พอสำหรับทดสอบ':`ตรงรางวัล ${s.hits} จาก ${s.tests} งวด`;
  const oldLabel=a?.label==='Production v3'?'สูตรเดิม v3':a?.label==='Production v2'||a?.label==='Production — any prize'?'สูตรเดิม v2':'สูตรความถี่ (อ้างอิง)';
  card.append(chartRow(oldLabel,ar,detail(a),'older',scale),chartRow('สูตรใหม่ Lab',br,detail(b),'newer',scale));
  if(base!==null){const expected=tests===null?null:tests*base/100;const count=expected===null?'':` · คาดหมายเฉลี่ย ${Number(expected.toPrecision(3))} งวดจาก ${tests} งวด`;card.append(chartRow('โอกาสจากการสุ่ม',base,'Baseline ตามทฤษฎี'+count,'random',scale));}else{card.append(el('p','Baseline สุ่มรวมทุกรางวัล: ยังไม่ประเมินใน Lab รุ่นนี้','labs-chart-caution'));}
  if([ar,br,base].some(v=>v!==null)){const axis=el('div',undefined,'labs-chart-scale');axis.append(el('span','0%'),el('span','สเกลกราฟ '+chartPct(scale)));card.append(axis);}
  let note='ยังเปรียบเทียบไม่ได้ เนื่องจากข้อมูลไม่พอหรือจำนวนงวดทดสอบไม่เท่ากัน';
  if(comparable){if(a.hits===0&&b.hits===0)note=`ทั้งสองสูตรยังไม่ตรงรางวัลใน ${tests} งวดที่ทดสอบ`;else if(a.hits===b.hits)note=`ทั้งสองสูตรตรงรางวัลเท่ากัน ${a.hits} จาก ${tests} งวด`;else note=`${b.hits>a.hits?'สูตรใหม่':'สูตรเดิม / อ้างอิง'} ตรงรางวัลมากกว่า ${Math.abs(b.hits-a.hits)} งวดในชุดทดสอบนี้`;
    if(base!==null){const expected=tests*base/100;if(expected>=.01)note+=` ส่วน Baseline คาดหมายเฉลี่ย ${Number(expected.toPrecision(3))} งวด`;}}
  card.append(el('p',note,'labs-chart-summary'),el('p',tests!==null&&tests<20?'จำนวนงวดทดสอบน้อยมาก ยังใช้ยืนยันความแม่นยำไม่ได้':'ผลย้อนหลังไม่ใช่หลักฐานว่าคาดการณ์งวดถัดไปได้แม่นกว่า','labs-chart-caution'));return card;
}
function renderComparison(items){const root=$('#comparisonCards'),section=$('#comparison');root.replaceChildren();for(const {title,a,b,base} of items)root.append(comparisonCard(title,a,b,base));section.hidden=!items.length;}
function resetResults(){ $('#modelReview').hidden=true;$('#modelReview').replaceChildren(); $('#comparison').hidden=true;$('#comparisonCards').replaceChildren();$('#resultOverview').hidden=true;$('#resultOverview').replaceChildren();$('#resultTable').hidden=true;$('#results').replaceChildren();$('#summary').textContent=''; }
function render(d,limit){
  resetResults();const items=eligibleCategories(d,limit),root=$('#results');
  $('#summary').textContent=`ข้อมูล ${d.draws} งวด · ล่าสุด ${thDate(d.latest)} · แสดงเฉพาะหมวดที่ทดสอบครบ ${limit} งวด (${items.length} จาก 5 หมวด)`;
  if(!items.length)return false;
  overview(items,limit);renderComparison(items);renderModelReview(d,items);
  for(const {k,title,a,b,base} of items){const row=el('tr');for(const txt of [title,`${a.label} — ${fmt(a)}`,fmt(b),base===null?'ไม่ประเมินใน Lab รุ่นนี้':chartPct(base)])row.append(el('td',txt));root.append(row);}
  $('#resultTable').hidden=false;return true;
}
function renderModelReview(d,items){
  const root=$('#modelReview');root.replaceChildren();
  root.append(el('h3',`ประเมิน ${d.modelLabel||'สูตรทดลอง'}`),el('p','เลขคงเดิมมากหรือน้อยเป็นพฤติกรรมของสูตร ไม่ใช่หลักฐานความแม่นยำ'));
  for(const {k,title,a,b} of items){
    if(k==='any')continue;
    const box=el('article',undefined,'labs-chart');box.append(el('h4',title));
    const turnover=x=>x.transitions?`${(x.retained/x.transitions).toFixed(1)} จาก 5 หมายเลข (${x.transitions} คู่ของงวดติดกัน)`:'ยังไม่มีคู่ของงวดติดกันให้เปรียบเทียบ';
    box.append(el('p','คงเดิมเฉลี่ย · สูตรเดิม: '+turnover(a)),el('p','คงเดิมเฉลี่ย · สูตรทดลอง: '+turnover(b)));
    const c=d.categories[k];if(c.preview?.length===5){box.append(el('strong','ชุดทดลองล่าสุด: '+c.preview.join(' · ')),el('p',`อิงผลถึง ${thDate(c.basedOn)} · สูตร ${d.modelLabel} · ไม่ใช่ Snapshot ที่เคยประกาศ`));}
    root.append(box);
  }
  root.hidden=!items.length;
}
$('#variant').addEventListener('change',()=>{resetResults();$('#status').textContent='เปลี่ยนสูตรแล้ว กดทดสอบอีกครั้ง';});
$('#limit').addEventListener('change',()=>{resetResults();const s=$('#status');s.className='status';s.textContent='เลือกจำนวนงวดแล้ว กดทดสอบอีกครั้ง';});
$('#run').addEventListener('click',async()=>{const b=$('#run'),s=$('#status'),limit=Number($('#limit').value),variant=$('#variant').value;b.disabled=true;$('#limit').disabled=true;$('#variant').disabled=true;s.className='status';s.textContent='กำลังโหลดผลย้อนหลัง…';resetResults();let w,timer;try{if(!labUrl())throw Error('กรุณาตั้ง DATA_URL ใน labs-config.js');const d=await request(labUrl(),'history');if(!Array.isArray(d.results))throw Error('รูปแบบผลย้อนหลังไม่ถูกต้อง');s.textContent='กำลังทดสอบ Walk-forward ในเครื่องของคุณ…';const result=await new Promise((resolve,reject)=>{w=new Worker('worker.js?v=0.4.2');timer=setTimeout(()=>reject(Error('ทดสอบเกินเวลา ลองลดจำนวนงวด')),90000);w.onmessage=e=>e.data.ok?resolve(e.data.result):reject(Error(e.data.error));w.onerror=()=>reject(Error('โหลด Algorithm Worker ไม่สำเร็จ'));w.postMessage({rows:d.results,limit,variant});});const hasResults=render(result,limit);s.textContent=hasResults?'ทดสอบเสร็จแล้ว · ไม่มีการแก้ระบบหลัก':`ยังไม่มีหมวดที่ทดสอบได้ครบ ${limit} งวด · ลองเลือกจำนวนงวดน้อยลง`;s.className=hasResults?'status ok':'status';}catch(e){resetResults();s.textContent=errorText(e);s.className='status error';}finally{clearTimeout(timer);if(w)w.terminate();b.disabled=false;$('#limit').disabled=false;$('#variant').disabled=false;}});
