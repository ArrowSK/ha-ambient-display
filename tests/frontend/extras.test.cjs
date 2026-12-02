const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");
const context=vm.createContext({HTMLElement:class{},customElements:{get:()=>false,define(){}},window:{},Date});
vm.runInContext(fs.readFileSync(path.join(__dirname,"../../custom_components/ambient_display/frontend/clock.js"),"utf8"),context);
const {widgetLines,warningLines,activeMessage}=vm.runInContext("({widgetLines,warningLines,activeMessage})",context);
test("widget allowlist, units, missing/stale readings and limits",()=>{
  const states={"sensor.temp":{state:"22",attributes:{friendly_name:"Temperature",unit_of_measurement:"°C"}},
    "sensor.old":{state:"1",last_updated:"2000-01-01T00:00:00Z"},"sensor.bad":{state:"unavailable"},
    "light.room":{state:"on"}};
  assert.deepEqual(Array.from(widgetLines(states,{widgets:["sensor.temp","sensor.temp","sensor.old","sensor.bad","light.room"]})),["Temperature: 22 °C"]);
});
test("only explicit active warning sensors show warnings",()=>{
  const states={"binary_sensor.storm":{state:"on",attributes:{friendly_name:"Storm warning"}},
    "binary_sensor.other":{state:"unknown"},"binary_sensor.clear":{state:"off"},"sensor.fake":{state:"on"}};
  assert.deepEqual(Array.from(warningLines(states,{warning_entities:Object.keys(states)})),["Storm warning"]);
});
test("message only for selected entity, with bounded expiry and literal text",()=>{
  const now=Date.now(),state={state:"active",attributes:{message:"<b>literal</b>",level:"warning",expires_at:new Date(now+10000).toISOString()}};
  const states={"sensor.message":state};
  assert.equal(activeMessage(states,{},now),null);
  assert.equal(activeMessage(states,{message_entity:"sensor.message"},now).text,"<b>literal</b>");
  assert.equal(activeMessage(states,{message_entity:"sensor.message"},now+11000),null);
  state.attributes.expires_at=new Date(now+301000).toISOString();
  assert.equal(activeMessage(states,{message_entity:"sensor.message"},now),null);
});
