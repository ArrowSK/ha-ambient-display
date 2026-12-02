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
        if(!elements.has(selector)) elements.set(selector,{textContent:"",style:{}});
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
