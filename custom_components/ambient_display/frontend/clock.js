/* Original lightweight clock card. No network calls, dependencies or telemetry. */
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
      @media(prefers-reduced-motion:reduce){.sky{transition:none}}
    </style><main class="screen"><div class="sky" aria-hidden="true"></div><div class="foreground"><div class="clock"></div><div class="date"></div><div class="weather"></div></div></main>`;
    this._clock=this.shadowRoot.querySelector(".clock");
    this._date=this.shadowRoot.querySelector(".date");
    this._weather=this.shadowRoot.querySelector(".weather");
    this._sky=this.shadowRoot.querySelector(".sky");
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
    if(this.isConnected) this._timer=setTimeout(()=>this._tick(),60000-(Date.now()%60000)+50);
  }
  _update() {
    if(!this._config || !this._hass) return;
    const states=this._hass.states;
    const w=states[this._config.weather];
    let weather="";
    if(w && !["unknown","unavailable"].includes(w.state)) {
      const t=w.attributes.temperature;
      const unit=w.attributes.temperature_unit || (((this._hass.config||{}).unit_system||{}).temperature) || "";
      const condition=w.state.replace(/-/g," ");
      weather=(typeof t==="number" && Number.isFinite(t) ? t+(unit?" "+unit:"")+" · " : "")+condition;
    }
    if(this._weather.textContent!==weather) this._weather.textContent=weather;
    const l=states[this._config.illuminance];
    const lux=l && l.state.trim()!=="" ? Number(l.state) : NaN;
    const intensity=Number.isFinite(lux) ? .03+.97*Math.min(1,Math.log1p(Math.max(0,lux))/Math.log1p(500)) : .45;
    const opacity=String(Math.round(intensity*1000)/1000);
    if(this._sky.style.opacity!==opacity) this._sky.style.opacity=opacity;
  }
  getCardSize(){return 6;}
  static getStubConfig(){return {};}
}
if(!customElements.get("ambient-display-clock")) customElements.define("ambient-display-clock",AmbientDisplayClock);
window.customCards=window.customCards||[];
if(!window.customCards.some(card=>card.type==="ambient-display-clock")) window.customCards.push({type:"ambient-display-clock",name:"Ambient Display Clock",description:"Lightweight ambient clock"});
