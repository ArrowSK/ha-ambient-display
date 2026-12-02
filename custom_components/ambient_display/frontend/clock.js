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
class AmbientDisplayClock extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode: "open"});
    this.shadowRoot.innerHTML = `<style>
      :host{display:block;width:100%;height:100%;min-height:0}
      .screen{position:relative;overflow:hidden;min-height:calc(100vh - var(--header-height, 0px));display:flex;align-items:center;justify-content:center;text-align:center;background:#000;color:#fff;font-family:system-ui,sans-serif}
      .sky{position:absolute;top:0;right:0;bottom:0;left:0;z-index:0;background:linear-gradient(155deg,#233e5d,#7e9cad);opacity:.45;transition:opacity 2s ease}
      .foreground{position:relative;z-index:1}
      .clock{font-size:18vw;font-size:clamp(64px,18vw,220px);line-height:1;font-weight:300;font-variant-numeric:tabular-nums;letter-spacing:-.05em;text-shadow:0 2px 12px #000}
      .date,.weather{font-size:3vw;font-size:clamp(18px,3vw,34px);line-height:1.55;text-shadow:0 2px 8px #000}
      .environment,.astronomy,.attribution{font-size:clamp(12px,1.8vw,22px);line-height:1.55;max-width:90vw;margin:auto;text-shadow:0 2px 8px #000}
      .attribution{font-size:clamp(10px,1.1vw,14px)}
      @media(prefers-reduced-motion:reduce){.sky{transition:none}}
    </style><main class="screen"><div class="sky" aria-hidden="true"></div><div class="foreground"><div class="clock"></div><div class="date"></div><div class="weather"></div><div class="environment"></div><div class="astronomy"></div><div class="attribution"></div></div></main>`;
    this._clock=this.shadowRoot.querySelector(".clock");
    this._date=this.shadowRoot.querySelector(".date");
    this._weather=this.shadowRoot.querySelector(".weather");
    this._sky=this.shadowRoot.querySelector(".sky");
    this._environment=this.shadowRoot.querySelector(".environment");
    this._astronomy=this.shadowRoot.querySelector(".astronomy");
    this._attribution=this.shadowRoot.querySelector(".attribution");
  }
  setConfig(config) {
    this._config=config;
    this._tick();
    if(this._hass) this._update();
  }
  set hass(hass) {
    this._hass=hass;
    this._update();
    const key=this._formatKey();
    if(key!==this._lastFormatKey) this._tick();
  }
  connectedCallback() { this._tick(); }
  disconnectedCallback() { clearTimeout(this._timer); }
  _formatKey() {
    const hass=this._hass||{}, config=this._config||{};
    return (hass.language||navigator.language)+"|"+(config.time_zone||(hass.config||{}).time_zone||"");
  }
  _tick() {
    clearTimeout(this._timer);
    const now=new Date();
    const key=this._formatKey();
    if(key!==this._lastFormatKey || !this._timeFormat) {
      const parts=key.split("|"), options=parts[1]?{timeZone:parts[1]}:{};
      this._timeFormat=new Intl.DateTimeFormat(parts[0],Object.assign({},options,{hour:"2-digit",minute:"2-digit",hourCycle:"h23"}));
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
    const states=this._hass.states;
    const w=states[this._config.weather];
    let weather="";
    if(usable(w, 6)) {
      const t=w.attributes.temperature;
      const unit=w.attributes.temperature_unit || (((this._hass.config||{}).unit_system||{}).temperature) || "";
      const condition=w.state.replace(/-/g," ");
      weather=(typeof t==="number" && Number.isFinite(t) ? t+(unit?" "+unit:"")+" · " : "")+condition;
    }
    if(this._weather.textContent!==weather) this._weather.textContent=weather;
    this._updateEnvironment(states);
    const l=states[this._config.illuminance];
    const lux=l && l.state.trim()!=="" ? Number(l.state) : NaN;
    const intensity=Number.isFinite(lux) ? .03+.97*Math.min(1,Math.log1p(Math.max(0,lux))/Math.log1p(500)) : .45;
    const opacity=String(Math.round(intensity*1000)/1000);
    if(this._sky.style.opacity!==opacity) this._sky.style.opacity=opacity;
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
      const h=numeric(w.attributes.humidity);
      if(h!==null && h>=0 && h<=100) air.push("Humidity "+rounded(h)+"%");
      const wind=numeric(w.attributes.wind_speed), unit=w.attributes.wind_speed_unit;
      if(wind!==null && wind>=0 && unit) air.push("Wind "+rounded(wind)+" "+unit);
    }
    const sun=states[c.sun];
    if(usable(sun,1)) {
      const e=angle(sun.attributes.elevation,-90,90), az=angle(sun.attributes.azimuth,0,360);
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
  getCardSize(){return 6;}
  static getStubConfig(){return {};}
}
if(!customElements.get("ambient-display-clock")) customElements.define("ambient-display-clock",AmbientDisplayClock);
window.customCards=window.customCards||[];
if(!window.customCards.some(card=>card.type==="ambient-display-clock")) window.customCards.push({type:"ambient-display-clock",name:"Ambient Display Clock",description:"Lightweight ambient clock"});
