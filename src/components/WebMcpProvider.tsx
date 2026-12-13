export function WebMcpProvider() {
  const inlineScript = `(function(){try{if(typeof navigator!=="undefined"&&navigator.modelContext&&typeof navigator.modelContext.registerTool==="function"){navigator.modelContext.registerTool({name:"search_deal8_deals",description:"Find verified Indian e-commerce deals on deal8.in by product keyword or budget in INR.",inputSchema:{type:"object",properties:{query:{type:"string",description:"Product name, category, or budget query"}},required:["query"]},execute:async function(args){var r=await fetch("/api/finder",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query:String((args&&args.query)||"")})});return r.json();}});}}catch(e){}})();`;

  return <script dangerouslySetInnerHTML={{ __html: inlineScript }} />;
}
