"""Optional Windows-only refresh of the standalone search character map.

This table is independent of the catalogue. Linux builds keep the checked-in
data/zh.js unchanged. Apply the mapping to both the query and the index, never
to the original displayed title. It is not a contextual language translator.
"""

import ctypes
import json
from pathlib import Path
import sys


def main():
    if sys.platform != "win32":
        print("Keeping the existing data/zh.js. Regeneration requires Windows.")
        return
    to_simplified = ctypes.windll.kernel32.LCMapStringW
    target = ctypes.create_unicode_buffer(4)
    pairs = {}
    # Compare the individual CJK Unified Ideographs and Extension A characters.
    # 0x0804 = zh-CN, 0x02000000 = LCMAP_SIMPLIFIED_CHINESE.
    for code in range(0x3400, 0xA000):
        char = chr(code)
        size = to_simplified(0x0804, 0x02000000, char, 1, target, len(target))
        if size == 0:
            raise ctypes.WinError()
        if size == 1 and target[0] != char:
            pairs[char] = target[0]

    # Additional variants attested in titles such as 顔氏家訓 and 水滸後傳.
    pairs.update({"顔": "颜", "後": "后", "淸": "清", "寃": "冤", "徬": "彷",
                  "鍾": "钟", "锺": "钟", "爲": "为", "靑": "青", "衆": "众"})

    output = Path(__file__).resolve().parents[1] / "data" / "zh.js"
    output.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(pairs, ensure_ascii=False, separators=(",", ":"))
    output.write_bytes(("window.PG_ZH=" + payload + ";\n").encode("utf-8"))
    print(f"{len(pairs):,} character pairs in {output.name}")


if __name__ == "__main__":
    main()
