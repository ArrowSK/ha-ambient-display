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
const DISPLAY_TEXT={"en":{"clear-night":"clear night","sunny":"sunny","partlycloudy":"partly cloudy","cloudy":"cloudy","fog":"fog","hail":"hail","lightning":"lightning","lightning-rainy":"thunderstorm with rain","pouring":"pouring","rainy":"rainy","snowy":"snowy","snowy-rainy":"snow and rain","windy":"windy","windy-variant":"windy and cloudy","exceptional":"exceptional","unknown":"unknown","new_moon":"new moon","waxing_crescent":"waxing crescent","first_quarter":"first quarter","waxing_gibbous":"waxing gibbous","full_moon":"full moon","waning_gibbous":"waning gibbous","last_quarter":"last quarter","waning_crescent":"waning crescent","US AQI":"US AQI","European AQI":"European AQI","Universal AQI":"Universal AQI","AQI (scale unspecified)":"AQI (scale unspecified)","Good":"Good","Moderate":"Moderate","Unhealthy for sensitive groups":"Unhealthy for sensitive groups","Unhealthy":"Unhealthy","Very unhealthy":"Very unhealthy","Hazardous":"Hazardous","Fair":"Fair","Poor":"Poor","Very poor":"Very poor","Extremely poor":"Extremely poor","modelled":"modelled","unitless":"unitless","Humidity":"Humidity","Wind":"Wind","Sun":"Sun","Moon":"Moon","elevation":"elevation","azimuth":"azimuth","on":"on","off":"off","unavailable":"unavailable","Room controls":"Room controls","Requesting":"Requesting","No state confirmation; check the device.":"No state confirmation; check the device.","Control failed or not permitted.":"Control failed or not permitted.","Air quality":"Air quality"},"hu":{"clear-night":"Derült éjszaka","sunny":"Napos","partlycloudy":"Részben felhős","cloudy":"Felhős","fog":"Köd","hail":"Jégeső","lightning":"Zivatar","lightning-rainy":"Zivatar esővel","pouring":"Szakadó eső","rainy":"Esős","snowy":"Havas","snowy-rainy":"Havas eső","windy":"Szeles","windy-variant":"Szeles, felhős","exceptional":"Rendkívüli időjárás","unknown":"Ismeretlen","new_moon":"Újhold","waxing_crescent":"Növekvő holdsarló","first_quarter":"Első negyed","waxing_gibbous":"Növekvő domború hold","full_moon":"Telihold","waning_gibbous":"Fogyó domború hold","last_quarter":"Utolsó negyed","waning_crescent":"Fogyó holdsarló","US AQI":"US AQI","European AQI":"Európai AQI","Universal AQI":"Univerzális AQI","AQI (scale unspecified)":"AQI (ismeretlen skála)","Good":"Jó","Moderate":"Mérsékelt","Unhealthy for sensitive groups":"Érzékeny csoportoknak egészségtelen","Unhealthy":"Egészségtelen","Very unhealthy":"Nagyon egészségtelen","Hazardous":"Veszélyes","Fair":"Elfogadható","Poor":"Rossz","Very poor":"Nagyon rossz","Extremely poor":"Rendkívül rossz","modelled":"modellezett","unitless":"mértékegység nélkül","Humidity":"Páratartalom","Wind":"Szél","Sun":"Nap","Moon":"Hold","elevation":"magasság","azimuth":"azimut","on":"be","off":"ki","unavailable":"nem elérhető","Room controls":"Helyiség vezérlése","Requesting":"Kérés","No state confirmation; check the device.":"Nincs állapot-visszajelzés; ellenőrizze az eszközt.","Control failed or not permitted.":"A vezérlés sikertelen vagy nem engedélyezett.","Air quality":"Levegőminőség"},"ru":{"clear-night":"Ясная ночь","sunny":"Солнечно","partlycloudy":"Переменная облачность","cloudy":"Облачно","fog":"Туман","hail":"Град","lightning":"Гроза","lightning-rainy":"Гроза с дождём","pouring":"Ливень","rainy":"Дождь","snowy":"Снег","snowy-rainy":"Снег с дождём","windy":"Ветрено","windy-variant":"Ветрено и облачно","exceptional":"Необычные погодные условия","unknown":"Неизвестно","new_moon":"Новолуние","waxing_crescent":"Растущий серп","first_quarter":"Первая четверть","waxing_gibbous":"Растущая Луна","full_moon":"Полнолуние","waning_gibbous":"Убывающая Луна","last_quarter":"Последняя четверть","waning_crescent":"Убывающий серп","US AQI":"US AQI","European AQI":"Европейский AQI","Universal AQI":"Универсальный AQI","AQI (scale unspecified)":"AQI (шкала не указана)","Good":"Хорошо","Moderate":"Умеренно","Unhealthy for sensitive groups":"Вредно для чувствительных групп","Unhealthy":"Вредно","Very unhealthy":"Очень вредно","Hazardous":"Опасно","Fair":"Приемлемо","Poor":"Плохо","Very poor":"Очень плохо","Extremely poor":"Крайне плохо","modelled":"модельный","unitless":"без единиц","Humidity":"Влажность","Wind":"Ветер","Sun":"Солнце","Moon":"Луна","elevation":"высота","azimuth":"азимут","on":"вкл.","off":"выкл.","unavailable":"недоступно","Room controls":"Управление комнатой","Requesting":"Запрос","No state confirmation; check the device.":"Нет подтверждения состояния; проверьте устройство.","Control failed or not permitted.":"Ошибка управления или недостаточно прав.","Air quality":"Качество воздуха"},"uk":{"clear-night":"Ясна ніч","sunny":"Сонячно","partlycloudy":"Мінлива хмарність","cloudy":"Хмарно","fog":"Туман","hail":"Град","lightning":"Гроза","lightning-rainy":"Гроза з дощем","pouring":"Злива","rainy":"Дощ","snowy":"Сніг","snowy-rainy":"Сніг із дощем","windy":"Вітряно","windy-variant":"Вітряно та хмарно","exceptional":"Незвичайні погодні умови","unknown":"Невідомо","new_moon":"Молодик","waxing_crescent":"Зростаючий серп","first_quarter":"Перша чверть","waxing_gibbous":"Зростаючий Місяць","full_moon":"Повня","waning_gibbous":"Спадний Місяць","last_quarter":"Остання чверть","waning_crescent":"Спадний серп","US AQI":"US AQI","European AQI":"Європейський AQI","Universal AQI":"Універсальний AQI","AQI (scale unspecified)":"AQI (шкалу не вказано)","Good":"Добре","Moderate":"Помірно","Unhealthy for sensitive groups":"Шкідливо для чутливих груп","Unhealthy":"Шкідливо","Very unhealthy":"Дуже шкідливо","Hazardous":"Небезпечно","Fair":"Прийнятно","Poor":"Погано","Very poor":"Дуже погано","Extremely poor":"Вкрай погано","modelled":"модельний","unitless":"без одиниць","Humidity":"Вологість","Wind":"Вітер","Sun":"Сонце","Moon":"Місяць","elevation":"висота","azimuth":"азимут","on":"увімк.","off":"вимк.","unavailable":"недоступно","Room controls":"Керування кімнатою","Requesting":"Запит","No state confirmation; check the device.":"Немає підтвердження стану; перевірте пристрій.","Control failed or not permitted.":"Помилка керування або недостатньо прав.","Air quality":"Якість повітря"}};
function displayLanguage(config,hass){
  const chosen=config&&config.language;
  const raw=chosen&&chosen!=="auto"?chosen:(hass&&hass.language)||(typeof navigator!=="undefined"?navigator.language:"en");
  const code=String(raw).toLowerCase().split(/[-_]/)[0];
  return Object.prototype.hasOwnProperty.call(DISPLAY_TEXT,code)?code:"en";
}
function tr(key,lang="en"){return (DISPLAY_TEXT[lang]||DISPLAY_TEXT.en)[key]||DISPLAY_TEXT.en[key]||key;}
function aqiLabel(n,scale,lang="en") {
  const labels={us:"US AQI",european:"European AQI",universal:"Universal AQI",openweather:"OpenWeather AQI",unknown:"AQI (scale unspecified)"};
  let category="";
  if(scale==="us") category=n<=50?"Good":n<=100?"Moderate":n<=150?"Unhealthy for sensitive groups":n<=200?"Unhealthy":n<=300?"Very unhealthy":"Hazardous";
  if(scale==="european") category=n<=20?"Good":n<=40?"Fair":n<=60?"Moderate":n<=80?"Poor":n<=100?"Very poor":"Extremely poor";
  if(scale==="openweather"&&Number.isInteger(n)&&n>=1&&n<=5)category=["Good","Fair","Moderate","Poor","Very poor"][n-1];
  return tr(labels[scale]||labels.unknown,lang)+" "+rounded(n)+(category?" · "+tr(category,lang):"");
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
      const count=Math.ceil(spec.cloud*5);
      for(let i=0;i<count;i++){
        const p=this.seeds[i+7],cx=((p.x+t*.003*(spec.kind==="wind"?3:1))%1.6-.3)*W,cy=(.10+p.y*.32)*H;
        x.save();x.translate(cx,cy);x.scale(W*(.20+p.s*.12),H*(.07+p.s*.07));
        const haze=x.createRadialGradient(0,0,0,0,0,1);
        haze.addColorStop(0,night?"rgba(140,155,177,.32)":"rgba(230,239,246,.48)");
        haze.addColorStop(.42,night?"rgba(120,139,163,.22)":"rgba(205,220,232,.28)");
        haze.addColorStop(1,"rgba(125,145,163,0)");
        x.fillStyle=haze;x.fillRect(-1,-1,2,2);x.restore();
      }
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
// Conventional northern-hemisphere phase symbols, not a measured lunar orientation.
const MOON_PICTOGRAMS=Object.freeze({
  new_moon:"",
  waxing_crescent:"M12 2 A10 10 0 0 1 12 22 A5 10 0 0 0 12 2 Z",
  first_quarter:"M12 2 A10 10 0 0 1 12 22 Z",
  waxing_gibbous:"M12 2 A10 10 0 0 1 12 22 A5 10 0 0 1 12 2 Z",
  full_moon:"M12 2 A10 10 0 1 1 12 22 A10 10 0 1 1 12 2 Z",
  waning_gibbous:"M12 2 A10 10 0 0 0 12 22 A5 10 0 0 0 12 2 Z",
  last_quarter:"M12 2 A10 10 0 0 0 12 22 Z",
  waning_crescent:"M12 2 A10 10 0 0 0 12 22 A5 10 0 0 1 12 2 Z",
});
// All palette entries pass 7:1 against the brightest possible protected background.
const FONT_FAMILIES=Object.freeze({system:"system-ui, sans-serif",humanist:"Verdana, Arial, sans-serif",serif:"Georgia, serif",mono:"ui-monospace, monospace"});
const FONT_COLORS=Object.freeze({white:"#ffffff",ivory:"#fff1d5",ice:"#dceeff",mint:"#d5f8e7",lavender:"#ede1ff",amber:"#ffe0a0"});
function safeChoice(values,key,fallback){return Object.prototype.hasOwnProperty.call(values,key)?values[key]:values[fallback];}
const WEATHER_SYMBOLS={sun:'<circle cx="16" cy="16" r="6"/><path d="M16 2v4m0 20v4M2 16h4m20 0h4M6 6l3 3m14 14 3 3M6 26l3-3M23 9l3-3"/>',moon:'<path d="M27 21A12 12 0 1 1 12 4a11 11 0 0 0 15 17Z"/>',cloud:'<path d="M8 24a6 6 0 1 1 1-12 9 9 0 0 1 17 2 5 5 0 0 1 0 10Z"/>',rain:'<path d="M8 19a6 6 0 1 1 1-12 9 9 0 0 1 17 2 5 5 0 0 1 0 10ZM10 24l-2 5m10-5-2 5m10-5-2 5"/>',snow:'<path d="M8 19a6 6 0 1 1 1-12 9 9 0 0 1 17 2 5 5 0 0 1 0 10ZM10 23v6m-3-3h6m7-3v6m-3-3h6"/>',storm:'<path d="M8 19a6 6 0 1 1 1-12 9 9 0 0 1 17 2 5 5 0 0 1 0 10M17 16l-6 9h8l-3 6"/>',fog:'<path d="M3 9h26M7 16h18M3 23h26"/>',wind:'<path d="M2 9h21a4 4 0 1 0-4-4M2 16h28M2 23h17a4 4 0 1 1-4 4"/>'};
function weatherSymbol(state){return WEATHER_SYMBOLS[state==="sunny"?"sun":state==="clear-night"?"moon":state==="fog"?"fog":state.startsWith("wind")?"wind":state.startsWith("lightning")?"storm":["snowy","snowy-rainy","hail"].includes(state)?"snow":["rainy","pouring"].includes(state)?"rain":"cloud"];}
const AMBIENT_LABELS={en:["Details","Back","Scale unknown","Daylight","Twilight","Night"],hu:["Részletek","Vissza","Ismeretlen skála","Nappal","Szürkület","Éjszaka"],ru:["Подробнее","Назад","Шкала неизвестна","День","Сумерки","Ночь"],uk:["Докладніше","Назад","Шкала невідома","День","Сутінки","Ніч"]};
function solarState(s){
 if(!usable(s,1))return null;
 const e=angle((s.attributes||{}).elevation,-90,90);
 if(e!==null)return e>=0?"day":e>=-6?"twilight":"night";
 return s.state==="above_horizon"?"day":s.state==="below_horizon"?"night":null;
}
const SUN_SYMBOLS={day:'<path d="M3 19h26M16 3v3M5 8l3 3m16 0 3-3"/><circle cx="16" cy="12" r="5"/>',twilight:'<path d="M3 19h26M9 19a7 7 0 0 1 14 0M16 5v4M5 11l3 3m16 0 3-3M8 24h16"/>',night:'<path d="M3 13h26M9 13a7 7 0 0 0 14 0" stroke-dasharray="2 2"/><path d="M3 13h26M8 24h16"/>'};
// The scene is composited over black. Cap every channel behind text at 63/255.
// At low lux no additional dimming is needed; at higher lux the protection grows.
function contrastProtection(intensity){
  return Math.max(0,1-(63/255)/Math.max(.0001,clamp(intensity,0,1)));
}
function displayDensity(w,h,choice){
 if(w<420||h>w*1.12)return "portrait";
 if(w<700||h<420||choice==="compact")return "compact";
 if(w>=1150&&h>=620&&choice!=="standard")return "expanded";
 return choice==="standard"||w>1024?"standard":"compact";
}
class AmbientDisplayClock extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode: "open"});
    this.shadowRoot.innerHTML = `<style>
      :host{display:block;width:100%;height:100%;min-height:0}
      .screen{position:relative;overflow:hidden;height:calc(100vh - var(--header-height, 0px));min-height:0;display:flex;align-items:center;justify-content:center;text-align:center;background:#000;color:var(--ambient-color,#fff);font-family:var(--ambient-font,system-ui,sans-serif);box-sizing:border-box;padding:12px}
      .screen[data-has-controls="true"]{padding-top:68px}
      .foreground{background:rgba(0,0,0,.82);border-radius:18px;padding:12px 20px;display:flex;flex-direction:column;align-items:stretch;max-height:100%;min-height:0;overflow:hidden}
      .primary{flex:none}
      .details{min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#b9c9dc transparent;touch-action:pan-y;padding:3px 4px;box-sizing:border-box}
      .details:focus-visible{outline:2px solid #fff;outline-offset:-2px}
      .sky{position:absolute;top:0;right:0;bottom:0;left:0;z-index:0;background:linear-gradient(155deg,#233e5d,#7e9cad);opacity:.45;transition:opacity 2s ease}
      .sky canvas{display:block;width:100%;height:100%;pointer-events:none}
      .foreground{position:relative;z-index:1}
      .clock{font-size:clamp(58px,min(16vw,28vh),220px);line-height:1.04;font-weight:500;white-space:nowrap;font-variant-numeric:tabular-nums;letter-spacing:-.05em;text-shadow:0 2px 12px #000}
      .date,.weather{font-size:clamp(18px,min(3vw,5.2vh),34px);font-weight:500;line-height:1.32;overflow-wrap:anywhere;text-shadow:0 2px 8px #000}
      .environment,.astronomy,.attribution{font-size:clamp(16px,2.1vw,22px);font-weight:500;line-height:1.35;max-width:100%;margin:auto;overflow-wrap:anywhere;text-shadow:0 2px 8px #000}
      .moon-phase{display:inline-flex;align-items:center;gap:6px;max-width:90vw;font-size:clamp(14px,1.8vw,18px);line-height:1.35;color:inherit;text-shadow:0 2px 8px #000;vertical-align:middle}
      .moon-phase svg{width:clamp(24px,3.2vw,38px);height:clamp(24px,3.2vw,38px);flex:none;filter:drop-shadow(0 1px 3px #000)}
      .astronomy:empty{display:none}
      .attribution{font-size:clamp(12px,1.5vw,14px)}
      .foreground{max-width:100%;box-sizing:border-box;width:max-content;min-width:0}
      .screen[data-layout="left"]{justify-content:flex-start;text-align:left;padding-left:6%}
      .screen[data-layout="right"]{justify-content:flex-end;text-align:right;padding-right:6%}
      .screen[data-layout="left"] .environment,.screen[data-layout="right"] .environment,.screen[data-layout="left"] .astronomy,.screen[data-layout="right"] .astronomy{margin:0}
      .screen[data-clock="bold"] .clock{font-weight:650;letter-spacing:-.04em}
      .screen[data-clock="compact"] .clock{font-size:clamp(52px,min(12vw,24vh),150px);font-weight:500}
      .controls{position:absolute;z-index:3;top:12px;left:12px;display:flex;gap:8px;max-width:calc(100% - 24px)}
      .controls[data-corner="right"]{left:auto;right:12px}
      .control{width:48px;height:48px;display:flex;align-items:center;justify-content:center;border:1px solid rgba(255,255,255,.25);border-radius:50%;background:rgba(9,18,30,.82);color:#e6edf7;padding:10px;cursor:pointer;touch-action:manipulation;box-sizing:border-box}
      .control svg{width:26px;height:26px;pointer-events:none}
      .control[aria-pressed="true"]{color:#ffdc81;background:#41351e;border-color:#ffdc81}
      .control:disabled{opacity:.42;cursor:default}
      .control:focus-visible{outline:2px solid #fff;outline-offset:3px}
      .control-status{position:absolute;z-index:3;top:68px;left:12px;max-width:80%;background:#172335;color:#fff;border-radius:6px;padding:4px 8px;font-size:13px}
      .control-status:empty{display:none}
      .widgets{font-size:clamp(16px,2vw,20px);line-height:1.35;overflow-wrap:anywhere;max-width:100%;margin:4px auto 0}
      .warning-line,.message-line{font-size:clamp(16px,2vw,20px);line-height:1.35;overflow-wrap:anywhere;max-width:100%;margin:4px auto 0;padding:4px 10px;border-radius:6px;background:#1a293b;color:#fff}
      .warning-line,.message-line[data-level="warning"]{background:#654515;color:#fff0c2}
      .message-line[data-level="urgent"]{background:#672f35;color:#fff}
      .widgets:empty,.warning-line:empty,.message-line:empty{display:none}
      [hidden]{display:none!important}
      @media(max-height:500px),(max-width:600px){.screen{padding:8px}.screen[data-has-controls="true"]{padding-top:60px}.foreground{padding:8px 12px;border-radius:12px}.clock{font-size:clamp(52px,min(15vw,25vh),144px)}.screen[data-clock="compact"] .clock{font-size:clamp(48px,min(12vw,22vh),110px)}.date,.weather{font-size:clamp(18px,3.3vw,24px)}.controls{top:8px;left:8px}.control{width:44px;height:44px;padding:8px}.control-status{top:56px}}
      @media(max-width:420px){.clock{font-size:clamp(42px,12vw,60px)}.screen[data-clock="compact"] .clock{font-size:42px}.foreground{padding:6px 8px}.screen[data-layout="left"],.screen[data-layout="right"]{padding-left:8px;padding-right:8px}}
      .date:empty,.weather:empty,.environment:empty,.attribution:empty{display:none}
      @media(prefers-reduced-motion:reduce){.sky{transition:none}}
      /* Ambient RC: no card rectangle; guaranteed contrast over the whole scene. */
      :host{background:#000}
      .screen{height:var(--ambient-height,100vh);padding:62px 5% 10px;--clock-size:120px;--reading-size:24px;--label-size:16px}
      .screen[data-has-controls="true"]{padding-top:62px}
      .scrim{position:absolute;top:0;right:0;bottom:0;left:0;pointer-events:none;background:linear-gradient(to bottom,transparent 0px,rgba(0,0,0,var(--ambient-scrim,.76)) 58px,rgba(0,0,0,var(--ambient-scrim,.76)) 100%)}
      .sky{transition:none}
      .foreground{background:none;border-radius:0;padding:0;margin:0;width:100%;height:100%;max-width:1260px;display:flex;flex-direction:column;justify-content:flex-start;overflow:hidden}
      .primary{display:flex;flex-direction:column;align-items:center;gap:var(--primary-gap,10px);min-width:0;margin-block:auto;flex:none}
      .clock{font-size:var(--clock-size);line-height:1;font-weight:400;letter-spacing:-.055em;max-width:100%}
      .screen[data-clock="compact"] .clock{font-size:calc(var(--clock-size)*.8)}
      .date{order:-1;font-size:var(--label-size);line-height:1.25}
      .weather{font-size:var(--reading-size);line-height:1.25}
      .weather-row{display:flex;align-items:center;justify-content:center;gap:8px;max-width:100%;min-width:0}
      .weather-symbol{width:32px;height:32px;flex:none;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
      .screen[data-short="true"] .weather-symbol{width:24px;height:24px}
      .glance{display:flex;align-items:flex-start;justify-content:center;gap:clamp(12px,3vw,42px);width:min(84%,840px);max-width:100%;margin-top:var(--metric-gap,12px);padding-top:8px;border-top:1px solid rgba(220,235,250,.22);box-sizing:border-box}
      .metric{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;flex:1 1 0}
      .metric-value{font-size:var(--reading-size);font-weight:500;line-height:1.1;white-space:nowrap;font-variant-numeric:tabular-nums}
      .metric-label{font-size:var(--label-size);line-height:1.2;overflow-wrap:normal;word-break:normal}.metric-source{font-size:var(--label-size);line-height:1.2}.metric-source:empty{display:none}.aqi-label[data-category="Good"]{color:#d5f8e7}.aqi-label[data-category="Fair"]{color:#dceeff}.aqi-label[data-category="Moderate"]{color:#ffe0a0}.aqi-label[data-category="Poor"],.aqi-label[data-category="Unhealthy"],.aqi-label[data-category="Very poor"]{color:#fff1d5}
      .celestial{display:flex;justify-content:center;align-items:center;gap:clamp(16px,4vw,48px);max-width:100%;margin-top:var(--metric-gap,12px);flex-wrap:wrap}
      .moon-phase,.sun-phase{display:flex;align-items:center;gap:7px;min-width:0;font-size:var(--label-size);line-height:1.2}
      .moon-phase svg,.sun-phase svg{width:32px;height:32px;flex:none}
      .sun-phase svg{stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round}
      .details{display:none;position:absolute;top:0;right:0;bottom:0;left:0;background:#111923;border-radius:12px;padding:12px;z-index:2;overflow:auto;text-align:left}
      .screen[data-details="true"] .details{display:block}
      .screen[data-details="true"] .primary{visibility:hidden}
      .details-toggle{position:absolute;top:10px;right:14px;z-index:3;min-width:48px;height:48px;border-radius:50%;border:1px solid #738395;background:#172331;color:#edf3fa;cursor:pointer;font-size:24px;touch-action:manipulation}
      .screen[data-corner="right"] .details-toggle{right:auto;left:14px}
      .details-toggle:focus-visible{outline:2px solid #fff;outline-offset:3px}
      .controls{top:10px;left:14px;max-width:calc(100% - 86px)}
      .controls[data-corner="right"]{right:14px;left:auto}
      .control{width:48px;height:48px}
      .alerts{max-height:56px;overflow:auto;margin-top:4px;flex:none}
      .screen[data-size="compact"] .glance,.screen[data-size="portrait"] .glance{gap:16px;width:100%;max-width:520px}
      .screen[data-size="compact"] .metric:nth-child(n+3),.screen[data-size="portrait"] .metric:nth-child(n+3){display:none}
      .screen[data-layout="left"] .primary{align-items:flex-start}
      .screen[data-layout="right"] .primary{align-items:flex-end}
      .screen[data-tight="true"] .primary{gap:3px}.screen[data-tight="true"] .glance{margin-top:3px;padding-top:4px}.screen[data-tight="true"] .celestial{margin-top:3px}.screen[data-tight="true"] .metric{gap:2px}.screen[data-short="true"] .primary{gap:3px}.screen[data-short="true"] .glance{margin-top:3px;padding-top:4px}.screen[data-short="true"] .metric{gap:2px}
      .screen[data-short="true"] .celestial{gap:10px;margin-top:0}
      .screen[data-short="true"] .moon-phase svg,.screen[data-short="true"] .sun-phase svg{width:24px;height:24px}
      .screen[data-short="true"] .alerts{max-height:36px}
      .environment,.astronomy,.widgets{font-size:var(--label-size);text-align:left;line-height:1.5;margin:6px 0}
      .screen[data-size="portrait"] .celestial{gap:9px}
    </style><main class="screen"><div class="sky" aria-hidden="true"><canvas></canvas></div><div class="scrim" aria-hidden="true"></div><div class="foreground"><div class="primary"><div class="clock"></div><div class="date"></div><div class="weather-row"><svg class="weather-symbol" viewBox="0 0 32 32" aria-hidden="true"></svg><div class="weather"></div></div><div class="glance"><div class="metric" hidden><span class="metric-value aqi-value"></span><span class="metric-label aqi-label"></span><span class="metric-source aqi-source"></span></div><div class="metric" hidden><span class="metric-value humidity-value"></span><span class="metric-label humidity-label"></span></div><div class="metric" hidden><span class="metric-value wind-value"></span><span class="metric-label wind-label"></span></div></div><div class="celestial"><div class="sun-phase" hidden><svg class="sun-symbol" viewBox="0 0 32 32" aria-hidden="true"></svg><span class="sun-label"></span></div><div class="moon-phase" hidden><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10" fill="#263449"/><path class="moon-light" fill="#f3edda"/><text class="moon-unknown" x="12" y="16" text-anchor="middle" fill="#f3edda" font-size="12" hidden>?</text><circle cx="12" cy="12" r="10" fill="none" stroke="#9eacbd" stroke-width=".8"/></svg><span class="moon-label"></span></div></div></div><div class="details" tabindex="0" role="region" aria-label="Environmental information"><div class="environment"></div><div class="astronomy"></div><div class="attribution"></div><div class="widgets"></div></div><div class="alerts" hidden><div class="warning-line" role="status"></div><div class="message-line" role="status" aria-live="polite"></div></div></div><div class="controls" role="group" aria-label="Room controls"></div><button class="details-toggle" type="button" aria-label="Details" aria-expanded="false">≡</button><div class="control-status" role="status" aria-live="polite"></div></main>`;
    this._clock=this.shadowRoot.querySelector(".clock");
    this._date=this.shadowRoot.querySelector(".date");
    this._weather=this.shadowRoot.querySelector(".weather");
    this._sky=this.shadowRoot.querySelector(".sky");
    this._environment=this.shadowRoot.querySelector(".environment");
    this._astronomy=this.shadowRoot.querySelector(".astronomy");
    this._moonPhase=this.shadowRoot.querySelector(".moon-phase");
    this._moonLight=this.shadowRoot.querySelector(".moon-light");
    this._moonLabel=this.shadowRoot.querySelector(".moon-label");
    this._moonUnknown=this.shadowRoot.querySelector(".moon-unknown");
    this._lastMoonPhase=null;
    this._attribution=this.shadowRoot.querySelector(".attribution");
    this._widgets=this.shadowRoot.querySelector(".widgets");
    this._warnings=this.shadowRoot.querySelector(".warning-line");
    this._message=this.shadowRoot.querySelector(".message-line");
    this._messageTimer=null;
    this._screen=this.shadowRoot.querySelector(".screen");
    this._controls=this.shadowRoot.querySelector(".controls");
    this._controlStatus=this.shadowRoot.querySelector(".control-status");
    this._details=this.shadowRoot.querySelector(".details");
    this._detailsToggle=this.shadowRoot.querySelector(".details-toggle");
    this._alerts=this.shadowRoot.querySelector(".alerts");
    this._weatherRow=this.shadowRoot.querySelector(".weather-row");
    this._weatherSymbol=this.shadowRoot.querySelector(".weather-symbol");
    this._sunPhase=this.shadowRoot.querySelector(".sun-phase");
    this._sunSymbol=this.shadowRoot.querySelector(".sun-symbol");
    this._sunLabel=this.shadowRoot.querySelector(".sun-label");
    this._layoutResize=()=>this._measure();
    if(this._detailsToggle.addEventListener)this._detailsToggle.addEventListener("click",()=>this._toggleDetails());
    this._buttons=new Map();
    this._pending=new Map();
    this._renderer=new AtmosphericRenderer(this.shadowRoot.querySelector("canvas"),this.shadowRoot.querySelector(".screen"));
  }
  setConfig(config) {
    this._config=config;
    this._relevant=relevantEntities(config);
    this._fingerprint=null;
    this._applyProfile();
    this._measure();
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
  connectedCallback() { this._measure(); if(typeof ResizeObserver==='function'){this._layoutObserver=new ResizeObserver(this._layoutResize);this._layoutObserver.observe(this);} if(window.addEventListener)window.addEventListener('resize',this._layoutResize); this._renderer.connect(); this._tick(); }
  disconnectedCallback() { if(this._layoutObserver){this._layoutObserver.disconnect();this._layoutObserver=null;} if(window.removeEventListener)window.removeEventListener('resize',this._layoutResize); clearTimeout(this._timer); this._renderer.disconnect(); this._clearPending(); clearTimeout(this._messageTimer); this._messageTimer=null; }
  _measure(){
    if(!this.getBoundingClientRect||!this._screen.style.setProperty)return;
    const rect=this.getBoundingClientRect(),width=rect.width||window.innerWidth;
    const viewport=window.visualViewport?window.visualViewport.height:window.innerHeight;
    const height=Math.max(1,viewport-Math.max(0,rect.top));
    if(!width||!height)return;
    const c=this._config||{},size=displayDensity(width,height,c.display_size),short=height<420,tight=height<=520;
    const clock=Math.max(42,Math.min(width*(c.clock_format==="12h"?.15:.255),height*(short?.19:tight?.25:.31),size==="expanded"?340:220));
    const style=this._screen.style;
    style.setProperty("--ambient-height",height+"px");style.setProperty("--clock-size",clock+"px");
    style.setProperty("--reading-size",Math.max(18,Math.min(38,width*.035,height*.065))+"px");
    style.setProperty("--label-size",Math.max(16,Math.min(24,width*.023,height*.047))+"px");
    style.setProperty("--primary-gap",Math.max(4,Math.min(16,height*.014))+"px");
    style.setProperty("--metric-gap",Math.max(4,Math.min(20,height*.022))+"px");
    this._screen.dataset.size=size;this._screen.dataset.short=String(short);this._screen.dataset.tight=String(tight);
  }
  _toggleDetails(){
    if(!this._screen.dataset)return;
    const opened=this._screen.dataset.details!=="true";
    this._screen.dataset.details=String(opened);
    this._detailsToggle.setAttribute("aria-expanded",String(opened));
    this._detailsToggle.setAttribute("aria-label",AMBIENT_LABELS[this._language()][opened?1:0]);
    if(opened&&this._details.focus)this._details.focus();
  }
  _metric(key,value,label){
    const v=this.shadowRoot.querySelector("."+key+"-value"),l=this.shadowRoot.querySelector("."+key+"-label");
    setText(v,value||"");setText(l,label||"");
    if(v.parentElement)v.parentElement.hidden=!value||this._config.show_environment===false;
  }
  _formatKey() {
    const hass=this._hass||{}, config=this._config||{};
    return (config.language&&config.language!=="auto"?displayLanguage(config,hass):(hass.language||navigator.language))+"|"+(config.time_zone||(hass.config||{}).time_zone||"")+"|"+(config.clock_format==="12h"?"12h":"24h");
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
  _language(){return displayLanguage(this._config,this._hass);}
  _update() {
    if(!this._config || !this._hass) return;
    const lang=this._language();
    this._detailsToggle.setAttribute("aria-label",AMBIENT_LABELS[lang][this._screen.dataset&&this._screen.dataset.details==="true"?1:0]);
    if(this._controls.setAttribute)this._controls.setAttribute("aria-label",tr("Room controls",lang));
    const details=this.shadowRoot.querySelector(".details");
    if(details.setAttribute)details.setAttribute("aria-label",({en:"Environmental information",hu:"Környezeti adatok",ru:"Параметры среды",uk:"Дані довкілля"})[lang]||"Environmental information");
    this._fingerprint=stateFingerprint(this._hass,this._relevant);
    this._service=this._hass.callService;
    const states=this._hass.states||{};
    const w=states[this._config.weather];
    let weather="";
    if(usable(w, 6)) {
      const t=(w.attributes||{}).temperature;
      const unit=(w.attributes||{}).temperature_unit || (((this._hass.config||{}).unit_system||{}).temperature) || "";
      const condition=tr(w.state==="partly-cloudy"?"partlycloudy":w.state,lang);
      weather=(typeof t==="number" && Number.isFinite(t) ? t+(unit?" "+unit:"")+" · " : "")+condition;
    }
    if(this._weather.textContent!==weather) this._weather.textContent=weather;
    this._weatherRow.hidden=!weather||this._config.show_weather===false;
    const condition=usable(w,6)?w.state:"";
    if(this._lastWeatherSymbol!==condition){this._weatherSymbol.innerHTML=condition?weatherSymbol(condition):"";this._lastWeatherSymbol=condition;}
    this._updateEnvironment(states);
    this._renderer.setScene(sceneFromStates(states,this._config));
    const l=states[this._config.illuminance];
    const lux=l && l.state.trim()!=="" ? Number(l.state) : NaN;
    const intensity=backgroundOpacity(lux,this._config);
    const opacity=String(Math.round(intensity*1000)/1000);
    if(this._sky.style.opacity!==opacity) this._sky.style.opacity=opacity;
    if(this._screen.style.setProperty)this._screen.style.setProperty("--ambient-scrim",String(contrastProtection(Number(opacity))));
    this._updateControls();
    this._updateExtras(states);
  }
  _updateExtras(states) {
    setText(this._widgets,widgetLines(states,this._config).join(" · "));
    setText(this._warnings,warningLines(states,this._config).join(" · "));
    const message=activeMessage(states,this._config);
    setText(this._message,message?message.text:"");
    this._alerts.hidden=!this._warnings.textContent&&!this._message.textContent;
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
    const c=this._config,lang=this._language();
    const native=states[c.aqi];
    const air=[], sky=[];
    const model=c.aqi ? null : states[c.modelled_entity];
    const m=usable(model,2) && model.attributes && freshTime(model.attributes.observed_at,2) ? model : null;
    let attribution="",aqi="",quality="",source="",humidity="",windReading="",windLabel="";
    const a=usable(native,6)?numeric(native.state):null;
    if(a!==null && a>=0){
      const scale=c.aqi_scale||"unknown",label=aqiLabel(a,scale,lang);
      air.push(label);aqi=rounded(a);
      source=({us:tr("US AQI",lang),european:tr("European AQI",lang),universal:tr("Universal AQI",lang),openweather:"OpenWeather AQI"})[scale]||"AQI";
      quality=label.includes(" · ")?label.split(" · ").slice(1).join(" · "):AMBIENT_LABELS[lang][2];
    }
    if(m) {
      const v=numeric(m.state);
      if(v!==null && v>=0) {
        air.push(aqiLabel(v,"european",lang)+" ("+tr("modelled",lang)+")");
        aqi=rounded(v);source=tr("European AQI",lang);quality=aqiLabel(v,"european",lang).split(" · ")[1]+" · "+tr("modelled",lang);
        attribution=tr("Air quality",lang)+": Open-Meteo (CC BY 4.0) / CAMS ENSEMBLE";
      }
    }
    for(const [key,name,attr] of [["pm25","PM2.5","pm25_ug_m3"],["pm10","PM10","pm10_ug_m3"]]) {
      const selected=states[c[key]];
      const val=usable(selected,6)?numeric(selected.state):null;
      if(val!==null && val>=0) {
        const unit=String((selected.attributes||{}).unit_of_measurement||"").replace(/μ/g,"µ");
        if(["µg/m³","ug/m³","µg/m3","ug/m3"].includes(unit)) air.push(name+" "+rounded(val)+" µg/m³");
        else if(["mg/m³","mg/m3"].includes(unit)) air.push(name+" "+rounded(val*1000)+" µg/m³");
        else if(!unit || unit.toLowerCase()==="aqi") air.push(name+" "+rounded(val)+(unit?" (AQI)":" ("+tr("unitless",lang)+")"));
        else air.push(name+" "+rounded(val)+" "+unit);
      } else if(!c[key] && m) {
        const v=numeric(m.attributes[attr]);
        if(v!==null && v>=0) air.push(name+" "+rounded(v)+" µg/m³ ("+tr("modelled",lang)+")");
      }
    }
    const w=states[c.weather];
    if(usable(w,6)) {
      const h=numeric((w.attributes||{}).humidity);
      if(h!==null && h>=0 && h<=100) {humidity=rounded(h)+"%";air.push(tr("Humidity",lang)+" "+humidity);}
      const wind=numeric((w.attributes||{}).wind_speed), unit=(w.attributes||{}).wind_speed_unit;
      if(wind!==null && wind>=0 && unit) {windReading=rounded(wind);windLabel=tr("Wind",lang)+" · "+unit;air.push(tr("Wind",lang)+" "+windReading+" "+unit);}
    }
    const sun=states[c.sun];
    const solar=solarState(sun);
    this._sunPhase.hidden=!solar||c.show_astronomy===false;
    if(this._lastSolar!==solar){this._sunSymbol.innerHTML=solar?SUN_SYMBOLS[solar]:"";this._lastSolar=solar;}
    setText(this._sunLabel,solar?AMBIENT_LABELS[lang][{day:3,twilight:4,night:5}[solar]]:"");
    if(usable(sun,1)) {
      const e=angle((sun.attributes||{}).elevation,-90,90), az=angle((sun.attributes||{}).azimuth,0,360);
      if(e!==null) sky.push(tr("Sun",lang)+" "+rounded(e)+"° "+tr("elevation",lang)+(az!==null?", "+rounded(az)+"° "+tr("azimuth",lang):""));
    }
    const moon=states[c.moon];
    const phase=usable(moon,36)&&Object.prototype.hasOwnProperty.call(MOON_PICTOGRAMS,moon.state)?moon.state:null;
    this._moonPhase.hidden=c.show_astronomy===false;
    this._moonUnknown.hidden=!!phase;
    if(phase!==this._lastMoonPhase){
      this._moonLight.setAttribute("d",phase?MOON_PICTOGRAMS[phase]:"");
      this._lastMoonPhase=phase;
    }
    const moonMissing={en:"Moon · No data",hu:"Hold · Nincs adat",ru:"Луна · Нет данных",uk:"Місяць · Немає даних"};
    setText(this._moonLabel,phase?tr(phase,lang):moonMissing[lang]);
    const me=states[c.moon_elevation], ma=states[c.moon_azimuth];
    const degree=s=>s && s.attributes && s.attributes.unit_of_measurement==="°";
    const e=usable(me,2)&&degree(me)?angle(me.state,-90,90):null;
    const az=usable(ma,2)&&degree(ma)?angle(ma.state,0,360):null;
    if(e!==null || az!==null) sky.push(tr("Moon",lang)+" "+[e!==null?rounded(e)+"° "+tr("elevation",lang):"",az!==null?rounded(az)+"° "+tr("azimuth",lang):""].filter(Boolean).join(", "));
    this._metric("aqi",aqi,quality);
    setText(this.shadowRoot.querySelector(".aqi-source"),source);
    const category=this.shadowRoot.querySelector(".aqi-label");if(category.dataset)category.dataset.category=Object.keys(DISPLAY_TEXT.en).find(key=>["Good","Fair","Moderate","Poor","Unhealthy","Very poor"].includes(key)&&tr(key,lang)===quality)||"";
    this._metric("humidity",humidity,tr("Humidity",lang));
    this._metric("wind",windReading,windLabel);
    setText(this._environment,air.join(" · "));
    setText(this._astronomy,sky.join(" · "));
    setText(this._attribution,attribution);
  }
  _applyProfile() {
    const c=this._config;
    this._moonPhase.hidden=c.show_astronomy===false;
    this._sunPhase.hidden=c.show_astronomy===false||!this._lastSolar;
    this._weatherRow.hidden=c.show_weather===false||!this._weather.textContent;
    if(this._screen.style.setProperty){
      this._screen.style.setProperty("--ambient-font",safeChoice(FONT_FAMILIES,c.font_family,"system"));
      this._screen.style.setProperty("--ambient-color",safeChoice(FONT_COLORS,c.font_color,"white"));
    }
    if(this._screen.dataset){
      this._screen.dataset.hasControls=String(Array.isArray(c.controls)&&c.controls.some(controlDomain));
      this._screen.dataset.corner=c.controls_corner==="right"?"right":"left";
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
      button.title=name+" · "+tr(valid?state.state:"unavailable",this._language());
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
    this._controlStatus.textContent=tr("Requesting",this._language())+" "+tr(target,this._language())+"…";
    pending.timer=setTimeout(()=>{
      if(this._pending.get(entity)!==pending)return;
      this._pending.delete(entity);
      this._controlStatus.textContent=tr("No state confirmation; check the device.",this._language());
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
      this._controlStatus.textContent=tr("Control failed or not permitted.",this._language());
      this._updateControls();
    }
  }
  getCardSize(){return 6;}
  static getStubConfig(){return {};}
}
if(!customElements.get("ambient-display-clock")) customElements.define("ambient-display-clock",AmbientDisplayClock);
window.customCards=window.customCards||[];
if(!window.customCards.some(card=>card.type==="ambient-display-clock")) window.customCards.push({type:"ambient-display-clock",name:"Ambient Display Clock",description:"Lightweight ambient clock"});
