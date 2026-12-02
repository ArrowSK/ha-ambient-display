/* Original lightweight clock card. No network calls, dependencies or telemetry. */
function numeric(value) {
  if(typeof value!=="number" && (typeof value!=="string" || !value.trim())) return null;
  const n=Number(value);
  return Number.isFinite(n)?n:null;
}
function rounded(n){return String(Math.round(n*10)/10);}
function angle(v,min,max){const n=numeric(v);return n!==null&&n>=min&&n<=max?n:null;}
function freshTime(t,hours) {
  const ms=Date.parse(t);
  return Number.isFinite(ms) && Date.now()-ms>=-900000 && Date.now()-ms<=hours*3600000;
}
function usable(s,hours) {
  if(!s || ["unknown","unavailable"].includes(s.state)) return false;
  const ts=s.last_reported||s.last_updated;
  // HA timestamps reflect state reports, not necessarily the actual measurement.
  return ts ? freshTime(ts,hours) : true;
}
function setText(element,value){if(element.textContent!==value)element.textContent=value;}
function aqiLabel(n,scale) {
  const labels={us:"US AQI",european:"European AQI",universal:"Universal AQI",unknown:"AQI (scale unspecified)"};
  let category="";
  if(scale==="us") category=n<=50?"Good":n<=100?"Moderate":n<=150?"Unhealthy for sensitive groups":n<=200?"Unhealthy":n<=300?"Very unhealthy":"Hazardous";
  if(scale==="european") category=n<=20?"Good":n<=40?"Fair":n<=60?"Moderate":n<=80?"Poor":n<=100?"Very poor":"Extremely poor";
  return (labels[scale]||labels.unknown)+" "+rounded(n)+(category?" · "+category:"");
}

/* Atmospheric renderer: procedural, local, bounded canvas work. */
const WEATHER_SCENES = Object.freeze({
  "clear-night": {cloud:0, kind:"none", night:true},
  sunny: {cloud:0, kind:"none"},
  partlycloudy: {cloud:.36, kind:"none"},
  "partly-cloudy": {cloud:.36, kind:"none"},
  cloudy: {cloud:.82, kind:"none"},
  fog: {cloud:.75, kind:"fog"},
  hail: {cloud:.9, kind:"hail"},
  lightning: {cloud:.95, kind:"none", storm:true},
  "lightning-rainy": {cloud:.95, kind:"rain", storm:true, heavy:true},
  pouring: {cloud:.92, kind:"rain", heavy:true},
  rainy: {cloud:.78, kind:"rain"},
  snowy: {cloud:.73, kind:"snow"},
  "snowy-rainy": {cloud:.81, kind:"sleet"},
  windy: {cloud:.12, kind:"wind"},
  "windy-variant": {cloud:.63, kind:"wind"},
  exceptional: {cloud:.55, kind:"none"},
  unknown: {cloud:0, kind:"none"},
});
const MOON_FRACTIONS = Object.freeze({
  new_moon:0, waxing_crescent:.25, first_quarter:.5, waxing_gibbous:.75,
  full_moon:1, waning_gibbous:.75, last_quarter:.5, waning_crescent:.25,
});
const QUALITY = Object.freeze({
  high:{fps:30, width:960, height:540, particles:72},
  low:{fps:15, width:640, height:360, particles:32},
  static:{fps:0, width:640, height:360, particles:24},
});
function clamp(n,lo,hi){return Math.max(lo,Math.min(hi,n));}
function wrap(n,period){return ((n%period)+period)%period;}
function mix(a,b,t){return a+(b-a)*t;}
function mixColor(a,b,t){return a.map((v,i)=>Math.round(mix(v,b[i],t)));}
function rgb(a){return "rgb("+a.join(",")+")";}
function sceneSpec(condition) {
  return Object.prototype.hasOwnProperty.call(WEATHER_SCENES,condition) ? WEATHER_SCENES[condition] : WEATHER_SCENES.unknown;
}
function skyPalette(elevation, condition, sunState) {
  const night=[[5,12,29],[26,43,69]], twilight=[[37,41,76],[168,99,77]], day=[[35,86,135],[120,158,181]];
  let a;
  if(elevation===null) {
    a=condition==="clear-night"||sunState==="below_horizon"?night:
      condition==="sunny"||sunState==="above_horizon"?day:[[31,50,73],[75,96,110]];
  } else if(elevation<-12) a=night;
  else if(elevation<0) a=night.map((c,i)=>mixColor(c,twilight[i],clamp((elevation+12)/12,0,1)));
  else a=twilight.map((c,i)=>mixColor(c,day[i],clamp(elevation/14,0,1)));
  const cloud=sceneSpec(condition).cloud;
  return a.map((c,i)=>mixColor(c,i?[74,87,101]:[34,47,63],cloud*.63));
}
function projectBody(elevation,azimuth) {
  // Panoramic symbolic sky: N at left, E quarter, S centre, W three quarters.
  if(elevation===null||azimuth===null||elevation<=0||elevation>90||azimuth<0||azimuth>360) return null;
  return {x:(azimuth%360)/360,y:.70-(elevation/90)*.58};
}
function sceneFromStates(states,config) {
  const weather=states[config.weather], sun=states[config.sun], moon=states[config.moon];
  const condition=usable(weather,6)?weather.state:"unknown";
  const sa=usable(sun,1)?sun.attributes||{}:{};
  const me=states[config.moon_elevation],ma=states[config.moon_azimuth];
  const degree=(s,h,lo,hi)=>usable(s,h)&&s.attributes&&s.attributes.unit_of_measurement==="°"?angle(s.state,lo,hi):null;
  const phase=usable(moon,36)&&Object.prototype.hasOwnProperty.call(MOON_FRACTIONS,moon.state)?moon.state:null;
  return {
    condition, sunState:usable(sun,1)?sun.state:null,
    sunElevation:angle(sa.elevation,-90,90), sunAzimuth:angle(sa.azimuth,0,360),
    moonElevation:degree(me,2,-90,90), moonAzimuth:degree(ma,2,0,360), phase,
  };
}
class AtmosphericRenderer {
  constructor(canvas, host) {
    this.canvas=canvas;
    this.host=host;
    this.ctx=null;
    try {if(canvas&&typeof canvas.getContext==="function")this.ctx=canvas.getContext("2d");} catch(error) { /* CSS fallback */ }
    this.epoch=Date.now();
    this.scene=null;
    this.palette=null;
    this.mode="auto";
    this.level="high";
    this.timer=null;
    this.dueAt=null;
    this.active=false;
    this.slow=0;
    this._resize=()=>this.resize();
    this._visibility=()=>this.refresh();
    this._motion=()=>{this.cancel();this.resize();this.refresh();};
    this._media=typeof window.matchMedia==="function"?window.matchMedia("(prefers-reduced-motion: reduce)"):null;
    // Fixed particle seeds, no random allocation on animation frames.
    this.seeds=Array.from({length:72},(_,i)=>({x:((i*173.37+41)%997)/997,y:((i*97.61+13)%991)/991,s:.45+(i%7)*.14}));
  }
  effectiveQuality() {
    if(this.mode==="static"||(this._media&&this._media.matches)) return "static";
    return this.mode==="low"?"low":this.level;
  }
  setMode(mode) {
    const next=["auto","low","static"].includes(mode)?mode:"auto";
    if(next===this.mode) return;
    this.mode=next;
    this.level="high";
    this.slow=0;
    this.cancel();
    if(this.active){this.resize();this.refresh();}
  }
  connect() {
    if(!this.ctx||this.active) return;
    this.active=true;
    if(typeof ResizeObserver==="function"){
      this.observer=new ResizeObserver(this._resize);
      this.observer.observe(this.host);
    } else if(window.addEventListener) window.addEventListener("resize",this._resize);
    if(typeof document!=="undefined") document.addEventListener("visibilitychange",this._visibility);
    if(this._media) {
      if(this._media.addEventListener)this._media.addEventListener("change",this._motion);
      else if(this._media.addListener)this._media.addListener(this._motion);
    }
    this.resize();
    this.refresh();
  }
  disconnect() {
    this.active=false;
    this.cancel();
    if(this.observer){this.observer.disconnect();this.observer=null;}
    else if(window.removeEventListener)window.removeEventListener("resize",this._resize);
    if(typeof document!=="undefined")document.removeEventListener("visibilitychange",this._visibility);
    if(this._media) {
      if(this._media.removeEventListener)this._media.removeEventListener("change",this._motion);
      else if(this._media.removeListener)this._media.removeListener(this._motion);
    }
  }
  visible(){return this.active&&(typeof document==="undefined"||!document.hidden);}
  cancel(){if(this.timer!==null){clearTimeout(this.timer);this.timer=null;}this.dueAt=null;}
  resize() {
    if(!this.ctx||!this.active)return;
    const q=QUALITY[this.effectiveQuality()];
    const w=this.host.clientWidth||q.width,h=this.host.clientHeight||q.height;
    const scale=Math.min(1,q.width/w,q.height/h);
    const cw=Math.max(1,Math.round(w*scale)),ch=Math.max(1,Math.round(h*scale));
    if(this.canvas.width!==cw||this.canvas.height!==ch){this.canvas.width=cw;this.canvas.height=ch;}
    this.refresh();
  }
  setScene(scene) {
    const key=JSON.stringify(scene);
    if(key===this.key)return;
    const now=Date.now();
    const next=skyPalette(scene.sunElevation,scene.condition,scene.sunState);
    const previous=this.paletteAt(now);
    this.scene=scene;this.key=key;
    this.palette=next;
    this.fromPalette=previous||next;
    this.paletteStarted=now;
    this.transition=!!previous&&JSON.stringify(previous)!==JSON.stringify(next);
    if(this.active)this.refresh();
  }
  paletteAt(now) {
    if(!this.palette)return null;
    if(!this.transition||this.effectiveQuality()==="static")return this.palette;
    const t=clamp((now-this.paletteStarted)/1800,0,1);
    if(t>=1){this.transition=false;return this.palette;}
    const eased=t*t*(3-2*t);
    return this.palette.map((c,i)=>mixColor(this.fromPalette[i],c,eased));
  }
  moving(now) {
    if(!this.scene||this.effectiveQuality()==="static")return false;
    const s=sceneSpec(this.scene.condition);
    return (this.transition&&now-this.paletteStarted<1800)||s.cloud>0||s.kind!=="none"||!!s.storm;
  }
  refresh() {
    this.cancel();
    if(!this.ctx||!this.visible()||!this.scene)return;
    this.frame();
  }
  frame() {
    this.timer=null;
    if(!this.visible()||!this.scene)return;
    const started=Date.now();
    const lateness=this.dueAt===null?0:Math.max(0,started-this.dueAt);
    this.dueAt=null;
    try {this.draw(started);} catch(error) {
      // Canvas failures degrade to the existing CSS sky; never break the clock.
      this.ctx=null;
      this.canvas.style.display="none";
      this.disconnect();
      return;
    }
    let q=QUALITY[this.effectiveQuality()];
    const elapsed=Date.now()-started;
    if(this.mode==="auto"&&q.fps>0){
      this.slow=elapsed+lateness>1000/q.fps*.8?this.slow+1:Math.max(0,this.slow-1);
      if(this.slow>=8){
        this.level=this.level==="high"?"low":"static";this.slow=0;
        this.resize();return;
      }
    }
    q=QUALITY[this.effectiveQuality()];
    if(q.fps&&this.moving(Date.now())&&this.visible()){
      const delay=Math.max(4,1000/q.fps-elapsed);
      this.dueAt=Date.now()+delay;
      this.timer=setTimeout(()=>this.frame(),delay);
    }
  }
  draw(now) {
    const x=this.ctx,W=this.canvas.width,H=this.canvas.height,s=this.scene;
    const spec=sceneSpec(s.condition),quality=this.effectiveQuality(),q=QUALITY[quality];
    const t=quality==="static"?0:Math.max(0,now-this.epoch)/1000;
    const palette=this.paletteAt(now);
    const grad=x.createLinearGradient(0,0,0,H);
    grad.addColorStop(0,rgb(palette[0]));grad.addColorStop(1,rgb(palette[1]));
    x.globalAlpha=1;x.fillStyle=grad;x.fillRect(0,0,W,H);
    const night=s.sunElevation!==null?s.sunElevation<-6:s.condition==="clear-night"||s.sunState==="below_horizon";
    if(night&&spec.cloud<.7){
      x.fillStyle="#e0e9fb";x.globalAlpha=.52*(1-spec.cloud);
      for(let i=0;i<36;i++){const p=this.seeds[i];x.fillRect(p.x*W,p.y*H*.62,Math.max(1,W/850),Math.max(1,W/850));}
      x.globalAlpha=1;
    }
    const sun=projectBody(s.sunElevation,s.sunAzimuth);
    const moon=projectBody(s.moonElevation,s.moonAzimuth);
    if(sun&&spec.cloud<.9){
      x.globalAlpha=1-spec.cloud*.7;x.fillStyle="#ffdfaa";
      x.beginPath();x.arc(sun.x*W,sun.y*H,H*.054,0,Math.PI*2);x.fill();x.globalAlpha=1;
    }
    if(moon&&s.phase&&s.phase!=="new_moon"&&spec.cloud<.9){
      const r=H*.045,cx=moon.x*W,cy=moon.y*H;
      const fraction=MOON_FRACTIONS[s.phase],waxing=!s.phase.startsWith("waning")&&s.phase!=="last_quarter";
      const side=waxing?1:-1;
      x.globalAlpha=1-spec.cloud*.65;x.fillStyle="#dce8f2";
      // Symbolic phase illumination, not a measured orientation or exact fraction.
      x.beginPath();
      if(s.phase==="full_moon")x.arc(cx,cy,r,0,Math.PI*2);
      else {
        x.moveTo(cx,cy-r);
        x.arc(cx,cy,r,-Math.PI/2,Math.PI/2,!waxing);
        const terminator=side*(1-2*fraction);
        if(terminator===0)x.lineTo(cx,cy-r);
        else x.ellipse(cx,cy,Math.abs(terminator)*r,r,0,Math.PI/2,3*Math.PI/2,terminator>0);
      }
      x.closePath();x.fill();x.globalAlpha=1;
    }
    if(spec.cloud>0){
      x.fillStyle=night?"#8593a9":"#c4d2de";x.globalAlpha=.19+spec.cloud*.34;
      const count=Math.ceil(spec.cloud*7);
      for(let i=0;i<count;i++){
        const p=this.seeds[i+7],cx=((p.x+t*.004*(spec.kind==="wind"?3:1))%1.35-.175)*W,cy=(.10+p.y*.23)*H;
        x.beginPath();x.ellipse(cx,cy,W*(.13+p.s*.07),H*(.032+p.s*.025),0,0,Math.PI*2);x.fill();
      }
      x.globalAlpha=1;
    }
    for(let i=0;i<2;i++){
      x.fillStyle=s.condition==="snowy"||s.condition==="snowy-rainy"?(i?"#506b81":"#8195a5"):(night?(i?"#142638":"#253e52"):(i?"#294a59":"#456675"));
      x.beginPath();x.moveTo(0,H);x.lineTo(0,H*(.76+i*.08));
      x.bezierCurveTo(W*.24,H*(.58+i*.12),W*.36,H*(.94+i*.01),W*.57,H*(.75+i*.12));
      x.bezierCurveTo(W*.76,H*(.58+i*.12),W*.89,H*(.77+i*.09),W,H*(.69+i*.12));
      x.lineTo(W,H);x.closePath();x.fill();
    }
    if(spec.kind==="fog"){
      x.fillStyle="#b9c9d4";x.globalAlpha=.15;
      for(let i=0;i<4;i++){const cx=((i*.37+t*.003)%1.3-.15)*W;x.beginPath();x.ellipse(cx,H*(.52+i*.11),W*.45,H*.10,0,0,Math.PI*2);x.fill();}
      x.globalAlpha=1;
    } else if(spec.kind!=="none"){
      const count=Math.floor(q.particles*(spec.heavy?1:.7));
      x.lineWidth=Math.max(1,W/640);
      for(let i=0;i<count;i++){
        const p=this.seeds[i],kind=spec.kind==="sleet"?(i%2?"rain":"snow"):spec.kind;
        const speed=kind==="snow"?.06:kind==="wind"?.08:kind==="hail"?.42:.58;
        const yy=wrap(p.y+t*speed*p.s,1)*H,xx=wrap(p.x+t*(kind==="wind"?.22:kind==="rain"?-.035:.012),1)*W;
        x.beginPath();
        if(kind==="rain"||kind==="wind"){
          x.strokeStyle=kind==="rain"?"rgba(191,218,237,.44)":"rgba(220,233,238,.35)";
          x.moveTo(xx,yy);x.lineTo(xx+(kind==="wind"?W*.045:-H*.014),yy+(kind==="wind"?H*.003:H*.05*p.s));x.stroke();
        } else {
          x.fillStyle=kind==="hail"?"#c5dbea":"#e6f0fa";x.globalAlpha=.64;
          x.arc(xx,yy,Math.max(1,H*.004*p.s*(kind==="hail"?1.5:1)),0,Math.PI*2);x.fill();x.globalAlpha=1;
        }
      }
    }
    if(spec.storm){
      // Low-contrast local bolt; no full-screen flash or rapid flashing.
      const period=18,offset=t%period,alpha=quality==="static"?.19:(offset<1.6?.35*Math.sin(Math.PI*offset/1.6):0);
      if(alpha>0){x.globalAlpha=alpha;x.strokeStyle="#f1efff";x.lineWidth=Math.max(1,W*.003);x.beginPath();x.moveTo(W*.82,H*.11);x.lineTo(W*.77,H*.28);x.lineTo(W*.81,H*.27);x.lineTo(W*.73,H*.47);x.stroke();x.globalAlpha=1;}
    }
  }
}


const CONTROL_ICONS = Object.freeze({
  light:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 22h4M8 15c0-2-3-3-3-7a7 7 0 0 1 14 0c0 4-3 5-3 7l-1 1H9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fan:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 9c-6-4-1-10 3-7 3 2 0 6-1 7m1 4c7-2 9 5 5 7-4 2-6-3-7-5m-4-1c-1 7-8 5-8 1 0-4 5-4 8-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  switch:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v10M6 5a9 9 0 1 0 12 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
});
function controlDomain(entity) {
  if(typeof entity!=="string"||!/^(light|fan|switch|input_boolean)\.[a-z0-9_]+$/.test(entity))return null;
  return entity.split(".")[0];
}
function backgroundOpacity(lux, config) {
  const valid=(v,d,min,max)=>typeof v==="number"&&Number.isFinite(v)?clamp(v,min,max):d;
  const min=valid(config.min_darkness,3,0,100)/100;
  const max=Math.max(min,valid(config.max_darkness,100,0,100)/100);
  const full=valid(config.full_lux,500,1,10000);
  if(!Number.isFinite(lux))return min+(max-min)*(.45-.03)/.97;
  return min+(max-min)*Math.min(1,Math.log1p(Math.max(0,lux))/Math.log1p(full));
}

function readWidgetEntities(values, pattern, limit) {
  return Array.isArray(values)?Array.from(new Set(values.filter(v=>typeof v==="string"&&pattern.test(v)))).slice(0,limit):[];
}
function widgetLines(states,config) {
  const values=readWidgetEntities(config.widgets,/^(sensor|binary_sensor)\.[a-z0-9_]+$/,6);
  return values.map(entity=>{
    const s=states[entity];
    if(!usable(s,24))return "";
    const a=s.attributes||{},name=String(a.friendly_name||entity).slice(0,40);
    const value=String(s.state).slice(0,40),unit=String(a.unit_of_measurement||"").slice(0,16);
    return name+": "+value+(unit?" "+unit:"");
  }).filter(Boolean);
}
function warningLines(states,config) {
  return readWidgetEntities(config.warning_entities,/^binary_sensor\.[a-z0-9_]+$/,3).map(entity=>{
    const s=states[entity];
    // Persistent active binary warnings remain visible until explicitly cleared by the source.
    return s&&s.state==="on"?String((s.attributes||{}).friendly_name||entity).slice(0,80):"";
  }).filter(Boolean);
}
function activeMessage(states,config,now=Date.now()) {
  const entity=config.message_entity;
  if(typeof entity!=="string"||!/^sensor\.[a-z0-9_]+$/.test(entity))return null;
  const s=states[entity],a=s&&s.attributes;
  if(!s||s.state!=="active"||!a||typeof a.message!=="string"||!a.message.trim())return null;
  const end=Date.parse(a.expires_at);
  if(!Number.isFinite(end)||end<=now||end-now>300000)return null;
  return {text:a.message.slice(0,160),level:["info","warning","urgent"].includes(a.level)?a.level:"info",end};
}
const RELEVANT_KEYS=["weather","illuminance","aqi","pm25","pm10","sun","moon","moon_elevation","moon_azimuth","modelled_entity","message_entity"];
const RELEVANT_ATTRS=["temperature","temperature_unit","humidity","wind_speed","wind_speed_unit","elevation","azimuth","unit_of_measurement","friendly_name","observed_at","pm25_ug_m3","pm10_ug_m3","message","level","expires_at"];
function relevantEntities(config) {
  const values=RELEVANT_KEYS.map(k=>config[k]).concat(
    readWidgetEntities(config.widgets,/^(sensor|binary_sensor)\.[a-z0-9_]+$/,6),
    readWidgetEntities(config.warning_entities,/^binary_sensor\.[a-z0-9_]+$/,3),
    Array.isArray(config.controls)?config.controls.filter(controlDomain).slice(0,4):[]);
  return Array.from(new Set(values.filter(v=>typeof v==="string")));
}
function stateFingerprint(hass, ids) {
  const values=[hass.connected!==false,(((hass.config||{}).unit_system||{}).temperature)||""];
  const states=hass.states||{};
  for(const id of ids){
    const s=states[id],a=s&&s.attributes||{};
    values.push(s?s.state:null,s?s.last_reported:null,s?s.last_updated:null);
    for(const k of RELEVANT_ATTRS) {
      const v=a[k];values.push(typeof v==="string"||typeof v==="number"||typeof v==="boolean"?v:null);
    }
  }
  return JSON.stringify(values);
}
class AmbientDisplayClock extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode: "open"});
    this.shadowRoot.innerHTML = `<style>
      :host{display:block;width:100%;height:100%;min-height:0}
      .screen{position:relative;overflow:hidden;min-height:calc(100vh - var(--header-height, 0px));display:flex;align-items:center;justify-content:center;text-align:center;background:#000;color:#fff;font-family:system-ui,sans-serif}
      .sky{position:absolute;top:0;right:0;bottom:0;left:0;z-index:0;background:linear-gradient(155deg,#233e5d,#7e9cad);opacity:.45;transition:opacity 2s ease}
      .sky canvas{display:block;width:100%;height:100%;pointer-events:none}
      .foreground{position:relative;z-index:1}
      .clock{font-size:18vw;font-size:clamp(64px,18vw,220px);line-height:1;font-weight:300;font-variant-numeric:tabular-nums;letter-spacing:-.05em;text-shadow:0 2px 12px #000}
      .date,.weather{font-size:3vw;font-size:clamp(18px,3vw,34px);line-height:1.55;text-shadow:0 2px 8px #000}
      .environment,.astronomy,.attribution{font-size:clamp(12px,1.8vw,22px);line-height:1.55;max-width:90vw;margin:auto;text-shadow:0 2px 8px #000}
      .attribution{font-size:clamp(10px,1.1vw,14px)}
      .foreground{max-width:90%;box-sizing:border-box}
      .screen[data-layout="left"]{justify-content:flex-start;text-align:left;padding-left:6%}
      .screen[data-layout="right"]{justify-content:flex-end;text-align:right;padding-right:6%}
      .screen[data-layout="left"] .environment,.screen[data-layout="right"] .environment,.screen[data-layout="left"] .astronomy,.screen[data-layout="right"] .astronomy{margin:0}
      .screen[data-clock="bold"] .clock{font-weight:650;letter-spacing:-.04em}
      .screen[data-clock="compact"] .clock{font-size:clamp(48px,12vw,150px);font-weight:400}
      .controls{position:absolute;z-index:3;top:12px;left:12px;display:flex;gap:8px;max-width:calc(100% - 24px)}
      .controls[data-corner="right"]{left:auto;right:12px}
      .control{width:48px;height:48px;display:flex;align-items:center;justify-content:center;border:1px solid rgba(255,255,255,.25);border-radius:50%;background:rgba(9,18,30,.82);color:#e6edf7;padding:10px;cursor:pointer;touch-action:manipulation;box-sizing:border-box}
      .control svg{width:26px;height:26px;pointer-events:none}
      .control[aria-pressed="true"]{color:#ffdc81;background:#41351e;border-color:#ffdc81}
      .control:disabled{opacity:.42;cursor:default}
      .control:focus-visible{outline:2px solid #fff;outline-offset:3px}
      .control-status{position:absolute;z-index:3;top:68px;left:12px;max-width:80%;background:#172335;color:#fff;border-radius:6px;padding:4px 8px;font-size:13px}
      .control-status:empty{display:none}
      .widgets{font-size:clamp(12px,1.6vw,19px);line-height:1.45;overflow-wrap:anywhere;max-width:90vw;margin:4px auto 0}
      .warning-line,.message-line{font-size:clamp(12px,1.7vw,20px);line-height:1.35;overflow-wrap:anywhere;max-width:85vw;margin:4px auto 0;padding:4px 10px;border-radius:6px;background:#1a293b;color:#fff}
      .warning-line,.message-line[data-level="warning"]{background:#654515;color:#fff0c2}
      .message-line[data-level="urgent"]{background:#672f35;color:#fff}
      .widgets:empty,.warning-line:empty,.message-line:empty{display:none}
      [hidden]{display:none!important}
      @media(max-height:500px){.clock{font-size:clamp(56px,16vw,180px)}.foreground{margin-top:42px}.controls{top:8px;left:8px}.control{width:44px;height:44px;padding:8px}}
      @media(prefers-reduced-motion:reduce){.sky{transition:none}}
    </style><main class="screen"><div class="sky" aria-hidden="true"><canvas></canvas></div><div class="foreground"><div class="clock"></div><div class="date"></div><div class="weather"></div><div class="environment"></div><div class="astronomy"></div><div class="attribution"></div><div class="widgets"></div><div class="warning-line" role="status"></div><div class="message-line" role="status" aria-live="polite"></div></div><div class="controls" role="group" aria-label="Room controls"></div><div class="control-status" role="status" aria-live="polite"></div></main>`;
    this._clock=this.shadowRoot.querySelector(".clock");
    this._date=this.shadowRoot.querySelector(".date");
    this._weather=this.shadowRoot.querySelector(".weather");
    this._sky=this.shadowRoot.querySelector(".sky");
    this._environment=this.shadowRoot.querySelector(".environment");
    this._astronomy=this.shadowRoot.querySelector(".astronomy");
    this._attribution=this.shadowRoot.querySelector(".attribution");
    this._widgets=this.shadowRoot.querySelector(".widgets");
    this._warnings=this.shadowRoot.querySelector(".warning-line");
    this._message=this.shadowRoot.querySelector(".message-line");
    this._messageTimer=null;
    this._screen=this.shadowRoot.querySelector(".screen");
    this._controls=this.shadowRoot.querySelector(".controls");
    this._controlStatus=this.shadowRoot.querySelector(".control-status");
    this._buttons=new Map();
    this._pending=new Map();
    this._renderer=new AtmosphericRenderer(this.shadowRoot.querySelector("canvas"),this.shadowRoot.querySelector(".screen"));
  }
  setConfig(config) {
    this._config=config;
    this._relevant=relevantEntities(config);
    this._fingerprint=null;
    this._applyProfile();
    this._buildControls();
    this._renderer.setMode(config.animation_quality);
    this._tick();
  }
  set hass(hass) {
    this._hass=hass;
    const key=this._formatKey();
    if(key!==this._lastFormatKey){this._tick();return;}
    if(!this._config)return;
    const fingerprint=stateFingerprint(hass,this._relevant);
    if(fingerprint!==this._fingerprint||this._service!==hass.callService)this._update();
  }
  connectedCallback() { this._renderer.connect(); this._tick(); }
  disconnectedCallback() { clearTimeout(this._timer); this._renderer.disconnect(); this._clearPending(); clearTimeout(this._messageTimer); this._messageTimer=null; }
  _formatKey() {
    const hass=this._hass||{}, config=this._config||{};
    return (hass.language||navigator.language)+"|"+(config.time_zone||(hass.config||{}).time_zone||"")+"|"+(config.clock_format==="12h"?"12h":"24h");
  }
  _tick() {
    clearTimeout(this._timer);
    const now=new Date();
    const key=this._formatKey();
    if(key!==this._lastFormatKey || !this._timeFormat) {
      const parts=key.split("|"), options=parts[1]?{timeZone:parts[1]}:{};
      this._timeFormat=new Intl.DateTimeFormat(parts[0],Object.assign({},options,{hour:"2-digit",minute:"2-digit",hourCycle:parts[2]==="12h"?"h12":"h23"}));
      this._dateFormat=new Intl.DateTimeFormat(parts[0],Object.assign({},options,{weekday:"long",month:"long",day:"numeric"}));
      this._lastFormatKey=key;
    }
    this._clock.textContent=this._timeFormat.format(now);
    this._date.textContent=this._dateFormat.format(now);
    if(this._hass) this._update();
    if(this.isConnected) this._timer=setTimeout(()=>this._tick(),60000-(Date.now()%60000)+50);
  }
  _update() {
    if(!this._config || !this._hass) return;
    this._fingerprint=stateFingerprint(this._hass,this._relevant);
    this._service=this._hass.callService;
    const states=this._hass.states||{};
    const w=states[this._config.weather];
    let weather="";
    if(usable(w, 6)) {
      const t=(w.attributes||{}).temperature;
      const unit=(w.attributes||{}).temperature_unit || (((this._hass.config||{}).unit_system||{}).temperature) || "";
      const condition=w.state.replace(/-/g," ");
      weather=(typeof t==="number" && Number.isFinite(t) ? t+(unit?" "+unit:"")+" · " : "")+condition;
    }
    if(this._weather.textContent!==weather) this._weather.textContent=weather;
    this._updateEnvironment(states);
    this._renderer.setScene(sceneFromStates(states,this._config));
    const l=states[this._config.illuminance];
    const lux=l && l.state.trim()!=="" ? Number(l.state) : NaN;
    const intensity=backgroundOpacity(lux,this._config);
    const opacity=String(Math.round(intensity*1000)/1000);
    if(this._sky.style.opacity!==opacity) this._sky.style.opacity=opacity;
    this._updateControls();
    this._updateExtras(states);
  }
  _updateExtras(states) {
    setText(this._widgets,widgetLines(states,this._config).join(" · "));
    setText(this._warnings,warningLines(states,this._config).join(" · "));
    const message=activeMessage(states,this._config);
    setText(this._message,message?message.text:"");
    if(this._message.dataset)this._message.dataset.level=message?message.level:"info";
    // Only one local expiry timer, never a polling loop.
    if(this._messageEnd!==(message&&message.end)||(!this._messageTimer&&message&&this.isConnected)){
      clearTimeout(this._messageTimer);this._messageTimer=null;
      this._messageEnd=message&&message.end;
      if(message&&this.isConnected)this._messageTimer=setTimeout(()=>{
        this._messageTimer=null;this._messageEnd=null;
        if(this._hass&&this._config)this._updateExtras(this._hass.states);
      },Math.max(1,message.end-Date.now()+10));
    }
  }
  _updateEnvironment(states) {
    const c=this._config;
    const native=states[c.aqi];
    const air=[], sky=[];
    const model=c.aqi ? null : states[c.modelled_entity];
    const m=usable(model,2) && model.attributes && freshTime(model.attributes.observed_at,2) ? model : null;
    let attribution="";
    const a=usable(native,6)?numeric(native.state):null;
    if(a!==null && a>=0) air.push(aqiLabel(a,c.aqi_scale||"unknown"));
    if(m) {
      const v=numeric(m.state);
      if(v!==null && v>=0) {
        air.push(aqiLabel(v,"european")+" (modelled)");
        attribution="Air quality: Open-Meteo (CC BY 4.0) / CAMS ENSEMBLE";
      }
    }
    for(const [key,name,attr] of [["pm25","PM2.5","pm25_ug_m3"],["pm10","PM10","pm10_ug_m3"]]) {
      const selected=states[c[key]];
      const val=usable(selected,6)?numeric(selected.state):null;
      if(val!==null && val>=0) {
        const unit=String((selected.attributes||{}).unit_of_measurement||"").replace(/μ/g,"µ");
        if(["µg/m³","ug/m³","µg/m3","ug/m3"].includes(unit)) air.push(name+" "+rounded(val)+" µg/m³");
        else if(["mg/m³","mg/m3"].includes(unit)) air.push(name+" "+rounded(val*1000)+" µg/m³");
        else if(!unit || unit.toLowerCase()==="aqi") air.push(name+" "+rounded(val)+(unit?" (AQI)":" (unitless)"));
        else air.push(name+" "+rounded(val)+" "+unit);
      } else if(!c[key] && m) {
        const v=numeric(m.attributes[attr]);
        if(v!==null && v>=0) air.push(name+" "+rounded(v)+" µg/m³ (modelled)");
      }
    }
    const w=states[c.weather];
    if(usable(w,6)) {
      const h=numeric((w.attributes||{}).humidity);
      if(h!==null && h>=0 && h<=100) air.push("Humidity "+rounded(h)+"%");
      const wind=numeric((w.attributes||{}).wind_speed), unit=(w.attributes||{}).wind_speed_unit;
      if(wind!==null && wind>=0 && unit) air.push("Wind "+rounded(wind)+" "+unit);
    }
    const sun=states[c.sun];
    if(usable(sun,1)) {
      const e=angle((sun.attributes||{}).elevation,-90,90), az=angle((sun.attributes||{}).azimuth,0,360);
      if(e!==null) sky.push("Sun "+rounded(e)+"° elevation"+(az!==null?", "+rounded(az)+"° azimuth":""));
    }
    const moon=states[c.moon];
    const phases=["new_moon","waxing_crescent","first_quarter","waxing_gibbous","full_moon","waning_gibbous","last_quarter","waning_crescent"];
    if(usable(moon,36) && phases.includes(moon.state)) sky.push("Moon: "+moon.state.replace(/_/g," "));
    const me=states[c.moon_elevation], ma=states[c.moon_azimuth];
    const degree=s=>s && s.attributes && s.attributes.unit_of_measurement==="°";
    const e=usable(me,2)&&degree(me)?angle(me.state,-90,90):null;
    const az=usable(ma,2)&&degree(ma)?angle(ma.state,0,360):null;
    if(e!==null || az!==null) sky.push("Moon "+[e!==null?rounded(e)+"° elevation":"",az!==null?rounded(az)+"° azimuth":""].filter(Boolean).join(", "));
    setText(this._environment,air.join(" · "));
    setText(this._astronomy,sky.join(" · "));
    setText(this._attribution,attribution);
  }
  _applyProfile() {
    const c=this._config;
    if(this._screen.dataset){
      this._screen.dataset.layout=["left","right"].includes(c.layout)?c.layout:"center";
      this._screen.dataset.clock=["bold","compact"].includes(c.clock_style)?c.clock_style:"classic";
    }
    for(const [key,element] of [["show_date",this._date],["show_weather",this._weather],["show_environment",this._environment],["show_astronomy",this._astronomy],["show_environment",this._attribution]])
      element.hidden=c[key]===false;
  }
  _clearPending() {
    for(const item of this._pending.values())clearTimeout(item.timer);
    this._pending.clear();
    if(this._controlStatus)this._controlStatus.textContent="";
  }
  _buildControls() {
    this._clearPending();
    this._buttons.clear();
    if(!this._controls||typeof document==="undefined"||!this._controls.appendChild)return;
    this._controls.textContent="";
    this._controlStatus.textContent="";
    this._controls.dataset.corner=this._config.controls_corner==="right"?"right":"left";
    // The backend only supplies controls for explicitly enabled profiles.
    const entities=Array.isArray(this._config.controls)?Array.from(new Set(this._config.controls.filter(controlDomain))).slice(0,4):[];
    for(const entity of entities){
      const domain=controlDomain(entity),button=document.createElement("button");
      button.type="button";button.className="control";button.disabled=true;
      button.innerHTML=CONTROL_ICONS[domain==="input_boolean"?"switch":domain];
      button.setAttribute("aria-label",entity);
      button.setAttribute("aria-pressed","false");
      button.addEventListener("click",()=>this._operateControl(entity));
      this._controls.appendChild(button);this._buttons.set(entity,button);
    }
    this._updateControls();
  }
  _updateControls() {
    const states=this._hass&&this._hass.states||{};
    for(const [entity,button] of this._buttons){
      const state=states[entity],valid=state&&["on","off"].includes(state.state);
      const pending=this._pending.get(entity);
      if(pending&&valid&&state.state===pending.target&&pending.sent){
        clearTimeout(pending.timer);this._pending.delete(entity);
        this._controlStatus.textContent="";
      }
      const name=state&&state.attributes&&state.attributes.friendly_name||entity;
      button.title=name+" · "+(valid?state.state:"unavailable");
      button.setAttribute("aria-label",button.title);
      button.setAttribute("aria-pressed",valid&&state.state==="on"?"true":"false");
      button.disabled=!valid||this._pending.has(entity)||!this._hass||this._hass.connected===false||typeof this._hass.callService!=="function";
    }
  }
  async _operateControl(entity) {
    const button=this._buttons.get(entity),domain=controlDomain(entity);
    const hass=this._hass,state=hass&&hass.states[entity];
    if(!this.isConnected||!hass||hass.connected===false||typeof hass.callService!=="function"||!button||button.disabled||!domain||!state||!["on","off"].includes(state.state)||this._pending.has(entity))return;
    const target=state.state==="on"?"off":"on";
    const pending={target,sent:false,timer:null};
    this._pending.set(entity,pending);
    button.disabled=true;
    this._controlStatus.textContent="Requesting "+target+"…";
    pending.timer=setTimeout(()=>{
      if(this._pending.get(entity)!==pending)return;
      this._pending.delete(entity);
      this._controlStatus.textContent="No state confirmation; check the device.";
      this._updateControls();
    },10000);
    try {
      // Explicit on/off, never a speculative toggle. Native HA user permissions apply.
      await hass.callService(domain,target==="on"?"turn_on":"turn_off",{entity_id:entity});
      if(this._pending.get(entity)!==pending)return;
      pending.sent=true;
      this._updateControls();
    } catch(error) {
      if(this._pending.get(entity)!==pending)return;
      clearTimeout(pending.timer);this._pending.delete(entity);
      this._controlStatus.textContent="Control failed or not permitted.";
      this._updateControls();
    }
  }
  getCardSize(){return 6;}
  static getStubConfig(){return {};}
}
if(!customElements.get("ambient-display-clock")) customElements.define("ambient-display-clock",AmbientDisplayClock);
window.customCards=window.customCards||[];
if(!window.customCards.some(card=>card.type==="ambient-display-clock")) window.customCards.push({type:"ambient-display-clock",name:"Ambient Display Clock",description:"Lightweight ambient clock"});
