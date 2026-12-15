"""
感測器與系統資源擷取模組
- DHT22 (GPIO 32): 溫濕度讀取與錯誤容錯
- PIR (GPIO 16): 紅外線人體移動感應 (中斷 + 輪詢雙重保障)
- ESP32 系統資訊與即時資源 (RAM、Flash、CPU 頻率、Uptime、Wi-Fi RSSI、晶片溫度)
"""

import gc
import os
import sys
import time

try:
    import machine
    import dht
except ImportError:
    machine = None
    dht = None

try:
    import asyncio
except ImportError:
    try:
        import uasyncio as asyncio
    except ImportError:
        asyncio = None

try:
    import esp32
except ImportError:
    esp32 = None


def _ticks_ms():
    if hasattr(time, "ticks_ms"):
        return time.ticks_ms()
    return int(time.time() * 1000)


def _ticks_diff(a, b):
    if hasattr(time, "ticks_diff"):
        return time.ticks_diff(a, b)
    return a - b


class DHT22Sensor:
    """封裝 DHT22 感測器 (預設 GPIO 32)，保留最後一次有效讀值避免瞬時通訊錯誤造成閃爍。"""

    def __init__(self, pin_num):
        self.pin_num = pin_num
        self._sensor = (
            dht.DHT22(machine.Pin(pin_num, machine.Pin.IN, machine.Pin.PULL_UP))
            if (machine and dht)
            else None
        )
        self.temperature = None
        self.humidity = None
        self.ok = False
        self.error_count = 0
        self.last_error = None
        self.read_count = 0

    def read(self):
        if self._sensor is None:
            self.last_error = "DHT22 hardware unavailable"
            return self.to_dict()
        try:
            self._sensor.measure()
            temp = round(float(self._sensor.temperature()), 1)
            hum = round(float(self._sensor.humidity()), 1)
            # 過濾超出 DHT22 規格的異常極端值
            if -40.0 <= temp <= 80.0 and 0.0 <= hum <= 100.0:
                self.temperature = temp
                self.humidity = hum
                self.ok = True
                self.last_error = None
                self.read_count += 1
            else:
                self.error_count += 1
                self.last_error = "Out of range"
        except Exception as exc:
            self.error_count += 1
            self.last_error = str(exc)
        return self.to_dict()

    def to_dict(self):
        return {
            "pin": self.pin_num,
            "temperature": self.temperature,
            "humidity": self.humidity,
            "ok": self.ok,
            "read_count": self.read_count,
            "error_count": self.error_count,
            "last_error": self.last_error,
        }


class PIRSensor:
    """封裝 PIR 紅外線人體感應器 (預設 GPIO 16)，結合硬體 IRQ + ThreadSafeFlag 實現毫秒級即時通知。"""

    def __init__(self, pin_num):
        self.pin_num = pin_num
        self._pin = machine.Pin(pin_num, machine.Pin.IN) if machine else None
        self.motion = False
        self.trigger_count = 0
        self.last_trigger_uptime_s = None
        self._irq_triggered = False
        self._irq_seen_high = False
        self._flag = (
            asyncio.ThreadSafeFlag()
            if (asyncio is not None and hasattr(asyncio, "ThreadSafeFlag"))
            else None
        )

        if self._pin is not None:
            self.motion = bool(self._pin.value())
            try:
                self._pin.irq(
                    trigger=machine.Pin.IRQ_RISING | machine.Pin.IRQ_FALLING,
                    handler=self._irq_handler,
                )
            except Exception:
                pass

    def _irq_handler(self, pin):
        # IRQ 內僅設置布林旗標與 ThreadSafeFlag，不進行任何堆積記憶體配置
        self._irq_triggered = True
        if pin.value():
            self._irq_seen_high = True
        if self._flag is not None:
            self._flag.set()

    async def wait_for_change(self, fallback_ms=200):
        """等待硬體中斷喚醒，若無中斷則於 fallback_ms 後醒來輪詢一次作為保險。"""
        if self._flag is not None:
            try:
                await asyncio.wait_for_ms(self._flag.wait(), fallback_ms)
            except Exception:
                pass
        else:
            if hasattr(asyncio, "sleep_ms"):
                await asyncio.sleep_ms(fallback_ms)
            else:
                await asyncio.sleep(fallback_ms / 1000.0)

    def poll(self, uptime_s):
        """檢查 PIR 狀態是否變化 (包含短脈衝捕捉)，若有變化回傳 True。"""
        if self._pin is None:
            return False
        current = bool(self._pin.value())
        irq_fired = self._irq_triggered
        seen_high = self._irq_seen_high
        self._irq_triggered = False
        self._irq_seen_high = False

        changed = (current != self.motion) or irq_fired
        if (current and not self.motion) or (seen_high and not self.motion):
            self.trigger_count += 1
            self.last_trigger_uptime_s = uptime_s
        elif current and self.last_trigger_uptime_s is None:
            self.last_trigger_uptime_s = uptime_s
        self.motion = current
        return changed

    def to_dict(self, uptime_s=0):
        seconds_since = None
        if self.last_trigger_uptime_s is not None:
            seconds_since = max(0, uptime_s - self.last_trigger_uptime_s)
        raw_val = int(self._pin.value()) if self._pin is not None else int(self.motion)
        return {
            "pin": self.pin_num,
            "raw_value": raw_val,
            "motion": self.motion,
            "status_text": "偵測到人員移動" if self.motion else "無人移動 (待命)",
            "trigger_count": self.trigger_count,
            "last_trigger_ago_s": seconds_since,
        }


class SystemMonitor:
    """收集 NodeMCU-32S 系統資訊、記憶體、儲存空間、CPU、Uptime 與 Wi-Fi 狀態。"""

    def __init__(self):
        self._last_ticks = _ticks_ms()
        self._uptime_ms = 0

    def get_uptime_s(self):
        now = _ticks_ms()
        delta = _ticks_diff(now, self._last_ticks)
        if delta > 0:
            self._uptime_ms += delta
            self._last_ticks = now
        return self._uptime_ms // 1000

    def _get_flash_info(self):
        try:
            st = os.statvfs("/")
            block_size = st[0]
            total = st[2] * block_size
            free = st[3] * block_size
            used = total - free
            pct = round((used / total) * 100, 1) if total > 0 else 0.0
            return {
                "total_kb": round(total / 1024, 1),
                "used_kb": round(used / 1024, 1),
                "free_kb": round(free / 1024, 1),
                "used_pct": pct,
            }
        except Exception:
            return {"total_kb": 0, "used_kb": 0, "free_kb": 0, "used_pct": 0.0}

    def _get_ram_info(self):
        try:
            free = gc.mem_free()
            used = gc.mem_alloc()
            total = free + used
            pct = round((used / total) * 100, 1) if total > 0 else 0.0
            return {
                "total_kb": round(total / 1024, 1),
                "used_kb": round(used / 1024, 1),
                "free_kb": round(free / 1024, 1),
                "used_pct": pct,
            }
        except Exception:
            return {"total_kb": 0, "used_kb": 0, "free_kb": 0, "used_pct": 0.0}

    def _get_chip_temp_c(self):
        if esp32 is not None and hasattr(esp32, "raw_temperature"):
            try:
                tf = esp32.raw_temperature()
                return round((tf - 32.0) * 5.0 / 9.0, 1)
            except Exception:
                return None
        return None

    def collect(self, wifi_info, ws_clients=0):
        uptime_s = self.get_uptime_s()
        cpu_mhz = 0
        if machine is not None and hasattr(machine, "freq"):
            try:
                cpu_mhz = machine.freq() // 1_000_000
            except Exception:
                cpu_mhz = 0

        try:
            uname = os.uname()
            board = uname.machine
            fw_release = uname.release
        except Exception:
            board = "NodeMCU-32S (ESP32)"
            fw_release = sys.version.split(" ")[0]

        return {
            "board": board,
            "platform": sys.platform,
            "micropython": fw_release,
            "cpu_freq_mhz": cpu_mhz,
            "uptime_s": uptime_s,
            "chip_temp_c": self._get_chip_temp_c(),
            "ram": self._get_ram_info(),
            "flash": self._get_flash_info(),
            "wifi": wifi_info,
            "ws_clients": ws_clients,
        }
