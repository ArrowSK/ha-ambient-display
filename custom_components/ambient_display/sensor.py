"""One optional shared modelled AQI sensor; no requests by default."""
import asyncio
from datetime import timedelta
import logging

from aiohttp import ClientError, ClientTimeout
from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.update_coordinator import CoordinatorEntity, DataUpdateCoordinator, UpdateFailed

from .air_quality import URL, parameters, parse, unique_id
from .const import MODELLED_SOURCE
from .environment import use_modelled
from .messages import MessageSensor, enabled_profiles

_LOGGER = logging.getLogger(__name__)

async def async_setup_entry(hass, entry, async_add_entities):
    settings = entry.options or entry.data
    profiles = enabled_profiles(settings)
    if profiles:
        async_add_entities([MessageSensor(entry,uid,profile,entry.runtime_data["messages"])
                            for uid,profile in profiles.items()])
    if not use_modelled(settings):
        return
    session = async_get_clientsession(hass)
    async def update():
        try:
            async with session.get(
                URL, params=parameters(hass.config.latitude, hass.config.longitude),
                timeout=ClientTimeout(total=10), allow_redirects=False,
            ) as response:
                if response.status != 200:
                    raise ValueError("Unexpected provider status")
                return parse(await response.json())
        except (ClientError, asyncio.TimeoutError, ValueError, TypeError):
            # Do not log request URL, coordinates or response content.
            raise UpdateFailed("Modelled air quality temporarily unavailable") from None
    coordinator = DataUpdateCoordinator(
        hass, _LOGGER, config_entry=entry, name="Ambient Display modelled AQI",
        update_interval=timedelta(hours=1), update_method=update, always_update=False,
    )
    async_add_entities([ModelledAQI(coordinator, entry)])

class ModelledAQI(CoordinatorEntity, SensorEntity):
    _attr_name = "Ambient Display modelled AQI"
    _attr_device_class = SensorDeviceClass.AQI
    _attr_attribution = "Air quality data by Open-Meteo (CC BY 4.0); CAMS ENSEMBLE / Copernicus Atmosphere Monitoring Service"

    def __init__(self, coordinator, entry):
        super().__init__(coordinator)
        self._entry = entry
        self._attr_unique_id = unique_id(entry)

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self._entry.async_create_background_task(
            self.hass, self.coordinator.async_refresh(), "Ambient Display initial model refresh",
        )

    @property
    def available(self):
        return super().available and self.coordinator.data is not None

    @property
    def native_value(self):
        return (self.coordinator.data or {}).get("aqi")

    @property
    def extra_state_attributes(self):
        data = self.coordinator.data or {}
        return {"source": MODELLED_SOURCE, "aqi_scale": "european",
                "observed_at": data.get("observed_at"),
                "pm25_ug_m3": data.get("pm2_5"), "pm10_ug_m3": data.get("pm10")}
