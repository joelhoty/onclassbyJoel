"""
NodeMCU-32S 開機初始化程式 (boot.py)
關閉過多底層除錯輸出並釋放開機記憶體，隨後由 MicroPython 自動載入 main.py。
"""

import gc

try:
    import esp
    esp.osdebug(None)
except Exception:
    pass

gc.collect()
