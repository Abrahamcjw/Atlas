// Read only selected data literals. Never execute browser JavaScript.
const names = [
  "ROUTES",
  "TW_ROUTES",
  "EN_ROUTES",
  "RU_ROUTES",
  "MARKERS",
  "TW_MARKERS",
  "EN_MARKERS",
  "RU_MARKERS",
  "TRADE_ROUTES",
  "TW_TRADE_ROUTES",
  "EN_TRADE_ROUTES",
  "RU_TRADE_ROUTES",
  "CULTURE_ROUTES",
  "TW_CULTURE_ROUTES",
  "EN_CULTURE_ROUTES",
  "RU_CULTURE_ROUTES",
  "NONCOMBATANT_MARKERS",
  "TW_NONCOMBATANT_MARKERS",
  "EN_NONCOMBATANT_MARKERS",
  "RU_NONCOMBATANT_MARKERS",
  "PERIODIZATION_MARKERS",
  "TW_PERIODIZATION_MARKERS",
  "EN_PERIODIZATION_MARKERS",
  "RU_PERIODIZATION_MARKERS",
  "WAYPOINTS",
  "TW_WAYPOINTS",
  "EN_WAYPOINTS",
  "RU_WAYPOINTS",
  "GLOBAL_EVENTS",
  "TW_GLOBAL_EVENTS",
  "EN_GLOBAL_EVENTS",
  "RU_GLOBAL_EVENTS",
  "routeMapRefs",
  "TW_routeMapRefs",
  "EN_routeMapRefs",
  "RU_routeMapRefs",
  "pipMaps",
  "TW_pipMaps",
  "EN_pipMaps",
  "RU_pipMaps",
  "boundaryGeoJSON",
  "PERIOD_OVERVIEWS"
];

function extractLiteral(html,name){
  const hits=[...html.matchAll(new RegExp("^\\s*var\\s+"+name+"\\s*=\\s*(?=[\\[{])","gm"))];
  if(hits.length!==1)throw new Error(`${name}: expected one declaration, found ${hits.length}`);
  const start=hits[0].index+hits[0][0].length;
  const stack=[];let quote=null,escape=false;
  for(let i=start;i<html.length;i++){
    const ch=html[i];
    if(quote){if(escape)escape=false;else if(ch==="\\")escape=true;else if(ch===quote)quote=null;continue;}
    if(ch==='"'||ch==="'"){quote=ch;continue;}
    if(ch==="["||ch==="{")stack.push(ch);
    else if(ch==="]"||ch==="}"){
      if(stack.pop()!==(ch==="]"?"[":"{"))throw new Error(`${name}: mismatched delimiter`);
      if(stack.length===0){
        if(!/^\s*;/.test(html.slice(i+1,i+80)))throw new Error(`${name}: missing declaration terminator`);
        return {literal:html.slice(start,i+1),line:html.slice(0,start).split("\n").length};
      }
    }
  }
  throw new Error(`${name}: unterminated literal`);
}

function parseDataset(html,name){
  const {literal,line}=extractLiteral(html,name);
  let value;
  if(name==="PERIODS"){
    if(!/^\[\s*\{id:'P\d+',start:\d+,end:\d+\}(?:,\s*\{id:'P\d+',start:\d+,end:\d+\})*\s*\]$/.test(literal))throw new Error("PERIODS: unsupported format");
    value=JSON.parse(literal.replace(/\b(id|start|end):/g,'"$1":').replace(/'/g,'"'));
  }else if(name==="syncPairs"){
    if(!/^\[\s*\['[a-z0-9_]+','[a-z0-9_]+'\](?:,\s*\['[a-z0-9_]+','[a-z0-9_]+'\])*\s*\]$/i.test(literal))throw new Error("syncPairs: unsupported format");
    value=JSON.parse(literal.replace(/'/g,'"'));
  }else{
    try{value=JSON.parse(literal);}catch(error){throw new Error(`${name}: ${error.message}`);}
  }
  return {line,value};
}

function extractBaseline(html){
  const datasets=Object.create(null);
  for(const name of [...names,"PERIODS","syncPairs"])datasets[name]=parseDataset(html,name);
  return datasets;
}

function summarize(datasets){
  const count=n=>datasets[n].value.length;
  const waypoints=datasets.WAYPOINTS.value;
  return {routes:count("ROUTES")+count("TRADE_ROUTES")+count("CULTURE_ROUTES"),markers:count("MARKERS")+count("NONCOMBATANT_MARKERS")+count("PERIODIZATION_MARKERS"),waypointGroups:Object.keys(waypoints).length,waypoints:Object.values(waypoints).reduce((n,a)=>n+a.length,0),globalEvents:count("GLOBAL_EVENTS"),boundaryFeatures:datasets.boundaryGeoJSON.value.features.length,periods:count("PERIODS"),periodOverviews:count("PERIOD_OVERVIEWS"),datasets:Object.keys(datasets).length};
}

function checkBaseline(datasets){
  const actual=summarize(datasets);
  const expected={routes:187,markers:144,waypointGroups:117,waypoints:509,globalEvents:309,boundaryFeatures:22,periods:6,periodOverviews:6,datasets:44};
  for(const [k,v] of Object.entries(expected))if(actual[k]!==v)throw new Error(`${k}: expected ${v}, got ${actual[k]}`);
  const counts={ROUTES:142,MARKERS:87,TRADE_ROUTES:19,CULTURE_ROUTES:26,NONCOMBATANT_MARKERS:31,PERIODIZATION_MARKERS:26,GLOBAL_EVENTS:309,RU_ROUTES:8,RU_MARKERS:13,RU_TRADE_ROUTES:2,RU_CULTURE_ROUTES:1,RU_NONCOMBATANT_MARKERS:2,RU_PERIODIZATION_MARKERS:4,RU_GLOBAL_EVENTS:30};
  for(const [name,n] of Object.entries(counts)){
    for(const p of name.startsWith("RU_")?[""]:["","TW_","EN_"]){
      if(datasets[p+name].value.length!==n)throw new Error(`${p+name}: unexpected count`);
    }
  }
  return actual;
}

export { parseDataset, extractBaseline, summarize, checkBaseline };
