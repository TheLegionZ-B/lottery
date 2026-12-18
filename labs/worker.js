importScripts('legacy-models.js?v=0.4.0','candidate-policy.js?v=1.0','renewal-models.js?v=1.0','recency.js?v=0.3.0','engine.js?v=0.4.0');
self.onmessage=e=>{try{self.postMessage({ok:true,result:LabEngine.run(e.data.rows,e.data.limit,e.data.variant)});}catch(err){self.postMessage({ok:false,error:String(err.message||err)});}};
