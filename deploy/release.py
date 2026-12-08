# 台式和笔记本都能跑的发布准备脚本。
# 只做三件事：核对补丁哈希、生成 release id、指出回滚到哪一槽。
# 不连接 Dokploy，不读取密钥。真正的发布仍走 deploy_safe。

import argparse
import datetime
import hashlib
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent

# 031145 之后的最后一槽，每个替换前一个。构建只用最后一个。
SLOTS = [
    "task77f", "task77g", "task77h", "task77i",
    "task77l", "task77m", "task77n", "task77o", "task77p",
    "task77q", "task77r",
    "task88", "task92", "task94", "task95", "task96", "task97",
    "task98", "task99", "task100", "task101", "task102",
    "task103", "task104", "task105",
]


def slot_path(name):
    return ROOT / "overlays" / "slots" / f"{name}.cjs"


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def check(expect):
    bad = 0
    for name in SLOTS:
        path = slot_path(name)
        if not path.exists():
            print(f"missing {name}")
            bad += 1
            continue
        digest = sha256(path)
        wanted = expect.get(name)
        if wanted and digest != wanted:
            print(f"mismatch {name} {digest[:12]}")
            bad += 1
    return bad


def load_expect(path):
    if not path:
        return {}
    out = {}
    for line in pathlib.Path(path).read_text(encoding="utf-8").splitlines():
        parts = line.split()
        if len(parts) >= 2:
            out[pathlib.Path(parts[0]).stem] = parts[1]
    return out


def main():
    parser = argparse.ArgumentParser(description="核对补丁并给出发布参数")
    parser.add_argument("--check", metavar="SHA_FILE",
                        default=str(ROOT / "overlays" / "slots" / "SHA256.txt"),
                        help="清单路径，默认用仓库里的 SHA256.txt")
    parser.add_argument("--slot", help="指定最后一槽，默认用最新的")
    parser.add_argument("--release-id", help="指定 release id，默认按时间生成")
    args = parser.parse_args()

    expect = load_expect(args.check)
    missing = [name for name in SLOTS if name not in expect]
    if missing:
        print("manifest missing: " + " ".join(missing))
        return 1
    bad = check(expect)
    if bad:
        print(f"check failed: {bad}")
        return 1

    slot = args.slot or SLOTS[-1]
    if slot not in SLOTS:
        print(f"unknown slot {slot}")
        return 1
    index = SLOTS.index(slot)
    path = slot_path(slot)
    release = args.release_id or "raft-" + datetime.datetime.now(
        datetime.timezone.utc).strftime("%Y%m%d-%H%M%S")

    print(json.dumps({
        "release_id": release,
        "slot": slot,
        "sha256": sha256(path),
        "bytes": path.stat().st_size,
        "rollback_slot": SLOTS[index - 1] if index else "task77e",
    }, ensure_ascii=False, indent=2))
    print("deploy still goes through deploy_safe; this script does not connect")
    return 0


if __name__ == "__main__":
    sys.exit(main())
