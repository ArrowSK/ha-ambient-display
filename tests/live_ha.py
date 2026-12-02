"""Isolated real HA bootstrap, registry, config flow, reload and removal.

Synthetic Cast registry entity only; no receiver call, no actual appliance,
no external AQI. Run only inside disposable CI configuration.
"""
import asyncio
import shutil
import tempfile
from pathlib import Path
from homeassistant import bootstrap
from homeassistant.runner import RuntimeConfig
import yaml
from homeassistant.config_entries import SOURCE_USER, ConfigEntryState
from homeassistant.helpers import entity_registry as er
from homeassistant.components.lovelace.const import LOVELACE_DATA
from homeassistant.data_entry_flow import FlowResultType

async def main(directory):
    root=Path(directory)
    shutil.copytree(Path("/src/custom_components"),root/"custom_components")
    config={"homeassistant":{"name":"CI fixture","latitude":0,"longitude":0,"elevation":0,"unit_system":"metric","time_zone":"UTC"},"frontend":{},"lovelace":{}}
    (root/"configuration.yaml").write_text(yaml.safe_dump(config))
    hass=await bootstrap.async_setup_hass(RuntimeConfig(config_dir=directory,skip_pip=True,verbose=True,log_no_color=True))
    assert hass is not None and not hass.config.recovery_mode
    try:
        await hass.async_start()
        registry=er.async_get(hass)
        target=registry.async_get_or_create("media_player","cast","ci-display",suggested_object_id="ci_display")
        hass.states.async_set(target.entity_id,"idle",{"device_class":"tv"})
        # Configuration wizard uses actual HA flow manager and selectors.
        flow=await hass.config_entries.flow.async_init("ambient_display",context={"source":SOURCE_USER})
        assert flow["type"]==FlowResultType.FORM,flow
        flow=await hass.config_entries.flow.async_configure(flow["flow_id"],{"displays":["ci-display"]})
        assert flow["step_id"]=="profile",flow
        result=await hass.config_entries.flow.async_configure(flow["flow_id"],{"enable_messages":True,"font_color":"amber","language":"uk"})
        assert result["type"]==FlowResultType.CREATE_ENTRY,result
        entry=result["result"]
        await hass.async_block_till_done()
        assert entry.state==ConfigEntryState.LOADED,entry.state
        from custom_components.ambient_display.const import DASHBOARD_PATH, RESOURCE_URL
        from custom_components.ambient_display.profiles import view_path
        data=hass.data[LOVELACE_DATA]
        cfg=await data.dashboards[DASHBOARD_PATH].async_load(False)
        assert cfg["views"][1]["path"]==view_path(entry.data,"ci-display")
        assert cfg["views"][1]["cards"][0]["font_color"]=="amber"
        assert cfg["views"][-1]["path"]=="controls"
        master=cfg["views"][-1]["cards"][0]["entities"][0]["entity"]
        assert hass.states.get(master) is not None
        assert hass.states.get(master).state=="unavailable" # Explicit auto opt-in remains off
        assert hass.services.has_service("ambient_display","show_message")
        await hass.services.async_call("ambient_display","show_message",{"display":target.entity_id,"message":"CI test","duration":5},blocking=True)
        sensor=cfg["views"][1]["cards"][0]["message_entity"]
        assert hass.states.get(sensor).attributes["message"]=="CI test"
        await hass.services.async_call("ambient_display","clear_message",{"display":target.entity_id},blocking=True)
        assert hass.states.get(sensor).state=="idle"
        original=entry.runtime_data["sessions"]
        hass.config_entries.async_update_entry(entry,data={**entry.data,"auto_cast":True,"allow_wake":True})
        assert await hass.config_entries.async_reload(entry.entry_id)
        await hass.async_block_till_done()
        assert original.closed
        manager=entry.runtime_data["sessions"]
        assert not manager.allowed and all(not s.enabled and s.cancel_timer is None and s.task is None for s in manager.sessions.values())
        assert hass.states.get(master).state=="unavailable"
        assert entry.state==ConfigEntryState.LOADED
        assert len([r for r in data.resources.async_items() if r["url"]==RESOURCE_URL])==1
        result=await hass.config_entries.async_remove(entry.entry_id)
        assert not result["require_restart"],result
        assert DASHBOARD_PATH not in data.dashboards
        assert not any(r["url"]==RESOURCE_URL for r in data.resources.async_items())
        assert not hass.services.has_service("ambient_display","show_message")
        assert registry.async_get(target.entity_id) is not None
        print("LIVE_HA_PASS: config flow, setup, message, reload, removal, unrelated registry preserved",flush=True)
    finally:
        await hass.async_stop(force=True)

if __name__=="__main__":
    with tempfile.TemporaryDirectory(prefix="ambient-rc-") as directory:
        asyncio.run(main(directory))
