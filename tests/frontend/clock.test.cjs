const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../../custom_components/ambient_display/frontend/clock.js"),"utf8");

function mount() {
  const elements=new Map(), types=new Map();
  class Element {
    attachShadow() {
      this.shadowRoot={querySelector(selector){
        if(!elements.has(selector)) elements.set(selector,{textContent:"",style:{},attributes:{},setAttribute(name,value){this.attributes[name]=value;}});
        return elements.get(selector);
      }};
    }
  }
  const context={HTMLElement:Element,customElements:{get:name=>types.get(name),define:(name,cls)=>types.set(name,cls)},
    window:{},navigator:{language:"en-GB"},Intl,Date,clearTimeout,setTimeout};
  vm.runInNewContext(source,context);
  const card=new (types.get("ambient-display-clock"))();
  card.setConfig({time_zone:"UTC",weather:"weather.home",illuminance:"sensor.lux"});
  return {card,elements};
}
function hass(lux,weather) {
  return {language:"en-GB",config:{time_zone:"UTC",unit_system:{temperature:"°C"}},
    states:{"sensor.lux":{state:lux},"weather.home":{state:weather,attributes:{temperature:12}}}};
}
test("weather and darkness update independently of the clock",()=>{
  const {card,elements}=mount();
  card.hass=hass("0","partly-cloudy");
  assert.equal(elements.get(".sky").style.opacity,"0.03");
  assert.equal(elements.get(".weather").textContent,"12 °C · partly cloudy");
  assert.match(elements.get(".clock").textContent,/^\d{2}:\d{2}$/);
  const before=elements.get(".clock").style.opacity;
  card.hass=hass("500","sunny");
  assert.equal(elements.get(".sky").style.opacity,"1");
  assert.equal(elements.get(".clock").style.opacity,before);
  card.disconnectedCallback();
});
test("unavailable values are not shown as valid readings",()=>{
  const {card,elements}=mount();
  card.hass=hass("unavailable","unavailable");
  assert.equal(elements.get(".weather").textContent,"");
  assert.equal(elements.get(".sky").style.opacity,"0.45");
  card.disconnectedCallback();
});

test("native AQI scale, particulate units, sun and moon",()=>{
  const {card,elements}=mount();
  card.setConfig({time_zone:"UTC",aqi:"sensor.aqi",aqi_scale:"us",pm25:"sensor.pm25",pm10:"sensor.pm10",sun:"sun.sun",moon:"sensor.moon"});
  card.hass={...hass("0","sunny"),states:{
    "sensor.aqi":{state:"85",attributes:{}},
    "sensor.pm25":{state:"0.015",attributes:{unit_of_measurement:"mg/m³"}},
    "sensor.pm10":{state:"32",attributes:{}},
    "sun.sun":{state:"above_horizon",attributes:{elevation:22,azimuth:180}},
    "sensor.moon":{state:"full_moon",attributes:{}}
  }};
  assert.match(elements.get(".environment").textContent,/US AQI 85 · Moderate/);
  assert.match(elements.get(".environment").textContent,/PM2\.5 15 µg\/m³/);
  assert.match(elements.get(".environment").textContent,/PM10 32 \(unitless\)/);
  assert.match(elements.get(".astronomy").textContent,/Sun 22° elevation, 180° azimuth/);
  assert.equal(elements.get(".moon-label").textContent,"full moon");
  assert.equal(elements.get(".moon-phase").hidden,false);
});
test("stale, invalid and unknown-scale data are not misrepresented",()=>{
  const {card,elements}=mount();
  card.setConfig({time_zone:"UTC",aqi:"sensor.aqi",pm25:"sensor.pm",sun:"sun.sun"});
  card.hass={...hass("0","sunny"),states:{
    "sensor.aqi":{state:"60",attributes:{}},
    "sensor.pm":{state:"20",attributes:{unit_of_measurement:"µg/m³"},last_updated:"2000-01-01T00:00:00Z"},
    "sun.sun":{state:"above_horizon",attributes:{elevation:999,azimuth:180}}
  }};
  assert.equal(elements.get(".environment").textContent,"AQI (scale unspecified) 60");
  assert.equal(elements.get(".astronomy").textContent,"");
});

test("modelled attribution, freshness and native precedence",()=>{
  const {card,elements}=mount();
  const model={state:"35",attributes:{observed_at:new Date().toISOString(),pm25_ug_m3:12,pm10_ug_m3:null}};
  const data={...hass("0","sunny"),states:{"sensor.model":model,"sensor.native":{state:"unavailable",attributes:{}}}};
  card.setConfig({time_zone:"UTC",modelled_entity:"sensor.model"});
  card.hass=data;
  assert.match(elements.get(".environment").textContent,/European AQI 35 · Fair \(modelled\)/);
  assert.match(elements.get(".environment").textContent,/PM2\.5 12 µg\/m³ \(modelled\)/);
  assert.doesNotMatch(elements.get(".environment").textContent,/PM10/);
  assert.match(elements.get(".attribution").textContent,/Open-Meteo.*CAMS/);
  card.setConfig({time_zone:"UTC",modelled_entity:"sensor.model",aqi:"sensor.native"});
  assert.equal(elements.get(".environment").textContent,"");
  assert.equal(elements.get(".attribution").textContent,"");
  card.setConfig({time_zone:"UTC",modelled_entity:"sensor.model"});
  model.attributes.observed_at="2000-01-01T00:00:00Z";
  card.hass=data;
  assert.equal(elements.get(".environment").textContent,"");
});

test("unrelated HA updates skip work; configured values and minute refresh still update",()=>{
  const {card,elements}=mount();
  const data=hass("0","sunny");
  card.hass=data;
  let updates=0;
  const original=card._update.bind(card);
  card._update=()=>{updates++;original();};
  for(let i=0;i<1000;i++){
    card.hass={...data,states:{...data.states,"sensor.unrelated":{state:String(i)}}};
  }
  assert.equal(updates,0);
  data.states["sensor.lux"].state="500";
  card.hass=data;
  assert.equal(updates,1);
  assert.equal(elements.get(".sky").style.opacity,"1");
  card._tick();
  assert.equal(updates,2);
  card.disconnectedCallback();
});

test("four display languages, explicit override and English fallback",()=>{
  const {card,elements}=mount();
  const data=hass("0","sunny");
  for(const [language,expected] of [["en","sunny"],["hu","Napos"],["ru","Солнечно"],["uk","Сонячно"]]){
    card.setConfig({time_zone:"UTC",language,weather:"weather.home"});
    card.hass=data;
    assert.equal(elements.get(".weather").textContent,"12 °C · "+expected);
  }
  card.setConfig({time_zone:"UTC",language:"auto",weather:"weather.home"});
  card.hass={...data,language:"uk-UA"};
  assert.match(elements.get(".weather").textContent,/Сонячно/);
  card.hass={...data,language:"de-DE"};
  assert.match(elements.get(".weather").textContent,/sunny/);
});

test("eight distinct lunar pictograms without position data; missing phase explicit",()=>{
  const {card,elements}=mount();
  card.setConfig({time_zone:"UTC",moon:"sensor.moon",language:"en"});
  const data=hass("0","sunny");
  const paths=new Set();
  for(const phase of ["new_moon","waxing_crescent","first_quarter","waxing_gibbous","full_moon","waning_gibbous","last_quarter","waning_crescent"]){
    data.states["sensor.moon"]={state:phase};card.hass=data;
    assert.equal(elements.get(".moon-phase").hidden,false);
    assert.equal(elements.get(".moon-label").textContent,phase.replace(/_/g," "));
    paths.add(elements.get(".moon-light").attributes.d);
  }
  assert.equal(paths.size,8);
  assert.equal(elements.get(".astronomy").textContent,"");
  card.setConfig({time_zone:"UTC",moon:"sensor.moon",language:"hu"});
  assert.equal(elements.get(".moon-label").textContent,"Fogyó holdsarló");
  card.setConfig({time_zone:"UTC",moon:"sensor.moon",show_astronomy:false});
  assert.equal(elements.get(".moon-phase").hidden,true);
  card.setConfig({time_zone:"UTC",moon:"sensor.moon"});
  data.states["sensor.moon"]={state:"full_moon",last_updated:"2000-01-01T00:00:00Z"};card.hass=data;
  assert.equal(elements.get(".moon-phase").hidden,false);
  assert.equal(elements.get(".moon-unknown").hidden,false);
  data.states["sensor.moon"]={state:"unavailable"};card.hass=data;
  assert.equal(elements.get(".moon-label").textContent,"Moon · No data");
  card.disconnectedCallback();
});

test("all approved foreground colours exceed 7:1 against maximum protected background",()=>{
  const context=vm.createContext({HTMLElement:class{},customElements:{get:()=>false,define(){}},window:{}});
  vm.runInContext(source,context);
  const colors=vm.runInContext("FONT_COLORS",context);
  const luminance=rgb=>rgb.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
  const worst=luminance([63,63,63]); // Maximum protected scene channel
  for(const hex of Object.values(colors)){
    const rgb=hex.slice(1).match(/../g).map(v=>parseInt(v,16));
    assert.ok((luminance(rgb)+.05)/(worst+.05)>=7,hex);
  }
  assert.equal(vm.runInContext('safeChoice(FONT_COLORS,"#000","white")',context),"#ffffff");
});

test("solar glyph state and explicit AQI category",()=>{
  const {card,elements}=mount();
  card.setConfig({time_zone:"UTC",aqi:"sensor.aqi",aqi_scale:"openweather",sun:"sun.sun",moon:"sensor.moon",language:"en"});
  const data=hass("0","sunny");data.states["sensor.aqi"]={state:"3"};data.states["sensor.moon"]={state:"full_moon"};data.states["sun.sun"]={state:"below_horizon",attributes:{elevation:-3}};
  card.hass=data;
  assert.equal(elements.get(".aqi-value").textContent,"3");
  assert.match(elements.get(".aqi-label").textContent,/Moderate/);
  assert.equal(elements.get(".sun-label").textContent,"Twilight");
  assert.equal(elements.get(".moon-label").textContent,"full moon");
  data.states["sun.sun"].attributes.elevation=-25;card.hass=data;
  assert.equal(elements.get(".sun-label").textContent,"Night");
  card.setConfig({...card._config,aqi_scale:"unknown"});
  assert.match(elements.get(".aqi-label").textContent,/Scale unknown/);
  card.setConfig({...card._config,show_astronomy:false});
  assert.equal(elements.get(".sun-phase").hidden,true);
  assert.equal(elements.get(".moon-phase").hidden,true);
});

test("adaptive scrim does not double-dim the scene and bounds bright backgrounds",()=>{
 const context=vm.createContext({HTMLElement:class{},customElements:{get:()=>false,define(){}},window:{}});
 vm.runInContext(source,context);
 const protect=vm.runInContext("contrastProtection",context);
 assert.equal(protect(.03),0);
 for(let i=0;i<=1000;i++){const intensity=i/1000;assert.ok(255*intensity*(1-protect(intensity))<=63.00001);}
});
