const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../../custom_components/ambient_display/frontend/clock.js"),"utf8");

function environment() {
  let seq=0,now=1700000000000;
  const timers=new Map(), listeners=new Map(), mediaListeners=new Map();
  const media={matches:false,addEventListener:(k,v)=>mediaListeners.set(k,v),removeEventListener:k=>mediaListeners.delete(k)};
  const document={hidden:false,addEventListener:(k,v)=>listeners.set(k,v),removeEventListener:k=>listeners.delete(k)};
  const calls=[];
  const ctx=new Proxy({},{
    get(target,key){
      if(key==="createLinearGradient"||key==="createRadialGradient")return ()=>({addColorStop(){}});
      if(key in target)return target[key];
      return (...args)=>calls.push([key,...args]);
    },
    set(target,key,value){target[key]=value;return true;}
  });
  const canvas={width:0,height:0,style:{},getContext:()=>ctx};
  const host={clientWidth:1024,clientHeight:600};
  const clock={now:()=>now,parse:Date.parse};
  const context=vm.createContext({HTMLElement:class{},customElements:{get:()=>false,define(){}},window:{matchMedia:()=>media,addEventListener(){},removeEventListener(){}},document,Date:clock,setTimeout:(fn,delay)=>{timers.set(++seq,{fn,delay});return seq;},clearTimeout:id=>timers.delete(id)});
  vm.runInContext(source,context);
  const api=vm.runInContext("({AtmosphericRenderer,sceneSpec,sceneFromStates,skyPalette,projectBody,QUALITY,MOON_FRACTIONS})",context);
  return {api,canvas,host,ctx,calls,timers,media,document,listeners,mediaListeners,advance:ms=>{now+=ms;}};
}
function scene(condition="sunny",extra={}){return {condition,sunState:"above_horizon",sunElevation:25,sunAzimuth:180,moonElevation:null,moonAzimuth:null,phase:null,...extra};}
test("every native weather condition is classified, unknown weather stays neutral",()=>{
  const {api}=environment();
  for(const name of ["clear-night","sunny","partlycloudy","cloudy","exceptional","fog","hail","lightning","lightning-rainy","pouring","rainy","snowy","snowy-rainy","windy","windy-variant"])
    assert.notEqual(api.sceneSpec(name),api.sceneSpec("unknown"),name);
  assert.equal(api.sceneSpec("rainy").kind,"rain");
  assert.equal(api.sceneSpec("snowy-rainy").kind,"sleet");
  assert.equal(api.sceneSpec("lightning-rainy").storm,true);
  assert.equal(api.sceneSpec("nonsense"),api.sceneSpec("unknown"));
});
test("projection respects elevation and azimuth and never invents missing positions",()=>{
  const {api}=environment();
  assert.equal(api.projectBody(-1,180),null);
  assert.equal(api.projectBody(10,null),null);
  assert.equal(api.projectBody(45,180).x,.5);
  assert.ok(api.projectBody(75,180).y<api.projectBody(15,180).y);
  const noon=api.skyPalette(30,"sunny","above_horizon");
  const night=api.skyPalette(-30,"clear-night","below_horizon");
  assert.ok(noon[0][2]>night[0][2]);
  assert.equal(api.MOON_FRACTIONS.full_moon,1);
});
test("scene data excludes stale weather and requires degree units for lunar position",()=>{
  const {api}=environment();
  const states={"weather.a":{state:"rainy",last_updated:"2000-01-01T00:00:00Z"},
  "sun.a":{state:"above_horizon",attributes:{elevation:15,azimuth:180}},
  "sensor.moon":{state:"waxing_crescent"},"sensor.el":{state:"30",attributes:{unit_of_measurement:"rad"}},
  "sensor.az":{state:"90",attributes:{unit_of_measurement:"°"}}};
  const s=api.sceneFromStates(states,{weather:"weather.a",sun:"sun.a",moon:"sensor.moon",moon_elevation:"sensor.el",moon_azimuth:"sensor.az"});
  assert.equal(s.condition,"unknown");
  assert.equal(s.sunElevation,15);assert.equal(s.moonElevation,null);assert.equal(s.moonAzimuth,90);assert.equal(s.phase,"waxing_crescent");
});
test("clear scene is idle, animation bounded, hidden and disconnected cancel all work",()=>{
  const e=environment(),r=new e.api.AtmosphericRenderer(e.canvas,e.host);
  r.setScene(scene());r.connect();
  assert.equal(e.timers.size,0);
  assert.ok(e.canvas.width<=960&&e.canvas.height<=540);
  r.setScene(scene("rainy"));assert.equal(e.timers.size,1);
  assert.ok([...e.timers.values()][0].delay>=1000/30-1);
  r.setScene(scene("rainy"));assert.equal(e.timers.size,1);
  r.setMode("low");assert.equal(e.timers.size,1);assert.ok(e.canvas.width<=640&&e.canvas.height<=360);
  assert.ok([...e.timers.values()][0].delay>=1000/15-1);
  e.document.hidden=true;e.listeners.get("visibilitychange")();assert.equal(e.timers.size,0);
  e.document.hidden=false;e.listeners.get("visibilitychange")();assert.equal(e.timers.size,1);
  r.disconnect();assert.equal(e.timers.size,0);assert.equal(e.listeners.size,0);assert.equal(e.mediaListeners.size,0);
});
test("static and reduced-motion modes render weather without scheduling animation",()=>{
  const e=environment(),r=new e.api.AtmosphericRenderer(e.canvas,e.host);
  r.setScene(scene("snowy"));r.connect();
  e.media.matches=true;e.mediaListeners.get("change")();assert.equal(e.timers.size,0);
  assert.equal(r.effectiveQuality(),"static");
  e.media.matches=false;e.mediaListeners.get("change")();assert.equal(e.timers.size,1);
  r.setMode("static");assert.equal(e.timers.size,0);
  for(const kind of ["fog","hail","windy","lightning-rainy","snowy-rainy","clear-night"])r.setScene(scene(kind,{phase:"full_moon",moonElevation:30,moonAzimuth:270}));
  assert.ok(e.calls.some(c=>c[0]==="ellipse"));
  assert.ok(e.calls.some(c=>c[0]==="arc"));
  assert.equal(e.timers.size,0);r.disconnect();
});
test("solar palette transitions settle and stop for clear skies",()=>{
  const e=environment(),r=new e.api.AtmosphericRenderer(e.canvas,e.host);
  r.setScene(scene());r.connect();r.setScene(scene("clear-night",{sunElevation:-20,sunState:"below_horizon"}));
  assert.equal(e.timers.size,1);
  e.advance(2000);const [id,t]=[...e.timers.entries()][0];e.timers.delete(id);t.fn();
  assert.equal(e.timers.size,0);r.disconnect();
});

test("long-running rain retains particles within the canvas",()=>{
  const e=environment(),r=new e.api.AtmosphericRenderer(e.canvas,e.host);
  r.setScene(scene("rainy"));r.connect();
  e.advance(60*60*24*365*1000);
  e.calls.length=0;
  r.draw(1700000000000+60*60*24*365*1000);
  const moves=e.calls.filter(c=>c[0]==="moveTo").slice(2);
  assert.ok(moves.length>0);
  assert.ok(moves.every(c=>c[1]>=0&&c[1]<=e.canvas.width&&c[2]>=0&&c[2]<=e.canvas.height));
  r.disconnect();
});
test("automatic mode steps down on persistent late frames and eventually stops",()=>{
  const e=environment(),r=new e.api.AtmosphericRenderer(e.canvas,e.host);
  r.setScene(scene("rainy"));r.connect();
  for(let i=0;i<8;i++){
    const [id,t]=[...e.timers.entries()][0];e.timers.delete(id);e.advance(250);t.fn();
  }
  assert.equal(r.effectiveQuality(),"low");
  for(let i=0;i<8;i++){
    const [id,t]=[...e.timers.entries()][0];e.timers.delete(id);e.advance(250);t.fn();
  }
  assert.equal(r.effectiveQuality(),"static");assert.equal(e.timers.size,0);
  r.disconnect();
});
test("unavailable Canvas leaves a safe inactive renderer",()=>{
  const e=environment();
  const r=new e.api.AtmosphericRenderer({getContext(){throw Error("unsupported");}},e.host);
  r.setScene(scene("rainy"));r.connect();
  assert.equal(r.active,false);assert.equal(e.timers.size,0);
});

test("100 connect/disconnect cycles leave no renderer timers or listeners",()=>{
  const e=environment(),r=new e.api.AtmosphericRenderer(e.canvas,e.host);
  r.setScene(scene("rainy"));
  for(let i=0;i<100;i++){
    r.connect();assert.equal(e.timers.size,1);
    r.disconnect();assert.equal(e.timers.size,0);
    assert.equal(e.listeners.size,0);assert.equal(e.mediaListeners.size,0);
  }
});
