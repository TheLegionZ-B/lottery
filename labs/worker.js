importScripts('legacy-models.js?v=0.4.1','candidate-policy.js?v=2.1','renewal-models.js?v=2.0','recency.js?v=0.3.0','engine.js?v=0.4.2');
self.onmessage=e=>{try{self.postMessage({ok:true,result:LabEngine.run(e.data.rows,e.data.limit,e.data.variant)});}catch(err){self.postMessage({ok:false,error:String(err.message||err)});}};
