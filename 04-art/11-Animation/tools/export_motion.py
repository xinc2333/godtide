import hashlib
import json
import struct
import sys
import urllib.request
import zipfile
from pathlib import Path

import numpy as np
from scipy.spatial.transform import Rotation, Slerp

ROOT = Path(__file__).resolve().parents[3]
CACHE = ROOT / '.cache/motion'
DATA = Path(__file__).resolve().parents[1] / 'data'
BASE = 'https://media.githubusercontent.com/media/MightyBubble/Ludots-Assets/main/animations/'
PACKS = {
    'K': ('KayKit-Character-Animations-Free-1.1', '65882f31f905ad2e953819648a59287cdeab8f623908d5ef701971d3758be20f', 'Kay Lousberg', 'kaylousberg.itch.io/kaykit-character-animations'),
    'U': ('Quaternius-Universal-Animation-Library-Standard', 'cc73fc4e495b82958207316596317a3f40b9fa38065bde1027937452da537724', '@Quaternius', 'quaternius.itch.io/universal-animation-library'),
    'V': ('Quaternius-Universal-Animation-Library-2-Standard', '4008ea208a604773a2b2177d965f0f5d3195498b5bf838c3f5785d68e95f2a68', '@Quaternius', 'quaternius.itch.io/universal-animation-library-2'),
}
CLIPS = '''
U.Idle_Loop K.Melee_Unarmed_Idle U.Walk_Loop
U.Sprint_Loop K.Walking_Backwards K.Running_Strafe_Left
K.Running_B V.Slide_Start V.Slide_Exit
V.Melee_Hook_Rec K.Dodge_Forward K.Dodge_Backward
K.Dodge_Right U.Roll K.Hit_A
V.Hit_Knockback V.LayToIdle V.Consume
V.Sword_Regular_A V.Sword_Regular_B V.Sword_Regular_C
K.Melee_2H_Idle U.Sword_Attack K.Melee_2H_Attack_Chop
V.Sword_Dash K.Melee_2H_Attack_Slice V.Sword_Block
K.Melee_1H_Attack_Slice_Diagonal K.Melee_Block_Attack K.Melee_2H_Attack_Stab
K.Melee_1H_Attack_Jump_Chop V.Sword_Heavy_Combo K.Melee_1H_Attack_Slice_Horizontal
V.Melee_Hook K.Melee_2H_Attack_Spin U.Punch_Cross
K.Ranged_1H_Shoot K.Ranged_2H_Shooting K.Ranged_2H_Shoot
K.Ranged_Bow_Aiming_Idle K.Ranged_Bow_Release K.Ranged_Bow_Release_Up
K.Running_HoldingRifle K.Ranged_1H_Shooting K.Melee_Block_Hit
U.Pistol_Shoot K.Throw K.Ranged_Bow_Draw
K.Ranged_Bow_Draw_Up U.Pistol_Reload K.Jump_Full_Short
K.Ranged_2H_Reload K.Fishing_Cast K.Ranged_1H_Reload
U.Spell_Simple_Shoot K.Ranged_Magic_Shoot U.Punch_Jab
U.Spell_Simple_Idle_Loop K.Ranged_Magic_Raise K.Ranged_Magic_Summon
V.Slide_Loop V.OverhandThrow V.Shield_OneShot
U.Spell_Simple_Exit K.Ranged_Magic_Spellcasting U.Spell_Simple_Enter
K.Ranged_Magic_Spellcasting_Long K.Melee_Dualwield_Attack_Stab U.Interact
U.Push_Loop K.Interact K.Fishing_Reeling
K.Walking_A K.Hammer K.Melee_Dualwield_Attack_Slice
K.Melee_Block K.Pickaxe K.Hit_B
K.Running_A K.Jump_Full_Long V.NinjaJump_Start
V.Zombie_Scratch U.Hit_Head K.Crawling
V.Idle_Lantern_Loop U.Idle_Torch_Loop U.Pistol_Aim_Up+K.Throw
V.Idle_Shield_Loop K.Fishing_Tug U.Hit_Chest
V.Walk_Carry_Loop V.Shield_Dash K.Melee_1H_Attack_Stab
U.Fixing_Kneeling V.Idle_Shield_Break K.Jump_Land
U.Walk_Formal_Loop K.Ranged_Bow_Idle+K.Ranged_Bow_Draw_Up K.Melee_1H_Attack_Chop
V.NinjaJump_Land V.Idle_FoldArms_Loop K.Cheering
K.Melee_2H_Attack_Spinning K.Melee_Dualwield_Attack_Chop V.Sword_Regular_Combo
K.Melee_Unarmed_Attack_Kick K.Sit_Floor_Down U.Death01
'''.split()


def load_assets():
    lookup = {}
    for prefix, (pack, digest, author, site) in PACKS.items():
        filename = CACHE / (pack + '.zip')
        if '--download' in sys.argv and not filename.exists():
            CACHE.mkdir(parents=True, exist_ok=True)
            urllib.request.urlretrieve(BASE + filename.name, filename)
        if hashlib.sha256(filename.read_bytes()).hexdigest() != digest:
            raise ValueError(filename)
        with zipfile.ZipFile(filename) as archive:
            license_path = next(name for name in archive.namelist() if name.endswith('/License.txt'))
            if b'CC0' not in archive.read(license_path):
                raise ValueError(license_path)
            for name in archive.namelist():
                if not (name.endswith('Standard.glb') or ('Rig_Medium/' in name and name.endswith('.glb'))):
                    continue
                blob = archive.read(name)
                magic, version, size, count, kind = struct.unpack_from('<4sIII4s', blob)
                assert (magic, version, size, kind) == (b'glTF', 2, len(blob), b'JSON')
                doc = json.loads(blob[20:20 + count])
                for clip in doc['animations']:
                    lookup[prefix + '.' + clip['name']] = (name, doc, memoryview(blob)[28 + count:], clip)
    return lookup


def sample(entry):
    name, doc, blob, clip = entry
    nodes = doc['nodes']
    names = {node['name']: index for index, node in enumerate(nodes)}
    parent = {child: index for index, node in enumerate(nodes) for child in node.get('children', [])}
    kay = 'Rig_Medium' in name
    joints = ['hips', 'spine', 'chest', 'head'] if kay else ['pelvis', 'spine_01', 'spine_03', 'Head']
    for side in ['r', 'l']:
        joints.extend([part + '.' + side for part in ['upperarm', 'lowerarm', 'hand', 'upperleg', 'lowerleg', 'foot']] if kay else
                      [part + '_' + side for part in ['upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot']])

    def values(index):
        accessor = doc['accessors'][index]
        view = doc['bufferViews'][accessor['bufferView']]
        assert accessor['componentType'] == 5126 and 'byteStride' not in view
        width = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[accessor['type']]
        start = accessor.get('byteOffset', 0) + view.get('byteOffset', 0)
        return np.frombuffer(blob, '<f4', accessor['count'] * width, start).reshape(-1, width)

    tracks = {}
    for channel in clip['channels']:
        sampler = clip['samplers'][channel['sampler']]
        target = channel['target']
        assert sampler.get('interpolation', 'LINEAR') == 'LINEAR'
        tracks[target['node'], target['path']] = (values(sampler['input']).ravel(), values(sampler['output']))
    duration = max(times[-1] for times, keys in tracks.values())
    timeline = np.linspace(0, duration, int(np.clip(round(duration * 24) + 1, 16, 64)))
    cache = {}

    def world(index, bind):
        if (index, bind) in cache:
            return cache[index, bind]
        node = nodes[index]
        rotation = Rotation.from_quat(node.get('rotation', [0, 0, 0, 1]))
        translation = np.array(node.get('translation', [0, 0, 0]))
        if not bind:
            if (index, 'rotation') in tracks:
                times, keys = tracks[index, 'rotation']
                rotation = Slerp(times, Rotation.from_quat(keys))(np.clip(timeline, times[0], times[-1])) if len(times) > 1 else Rotation.from_quat(keys[0])
            if (index, 'translation') in tracks:
                times, keys = tracks[index, 'translation']
                translation = np.column_stack([np.interp(timeline, times, axis) for axis in keys.T])
        if index in parent:
            origin, basis = world(parent[index], bind)
            translation = origin + basis.apply(translation)
            rotation = basis * rotation
        cache[index, bind] = translation, rotation
        return translation, rotation

    rest = [world(names[joint], True) for joint in joints]
    frames = [world(names[joint], False) for joint in joints]
    columns = []
    for index, (point, orientation) in enumerate(frames):
        if index == 0:
            columns.append((point - rest[0][0]) / rest[0][0][1])
        rotation = orientation * rest[index][1].inv()
        columns.append(rotation.as_rotvec())
        if index in (5, 6, 8, 9, 11, 12, 14, 15):
            origin = index - (1 if index in (5, 8, 11, 14) else 2)
            extent = sum(np.linalg.norm(rest[num][0] - rest[num - 1][0]) for num in range(origin + 1, index + 1))
            columns.append((point - frames[origin][0]) / extent)
    return float(duration), np.column_stack([np.broadcast_to(col, (len(timeline), 3)) for col in columns])


def export():
    assets = load_assets()
    assert len(CLIPS) == len(set(CLIPS)) == 108
    DATA.mkdir(exist_ok=True)
    ledger = ['# 动作素材许可与重定向映射', '', '三套源包均按 [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) 公开，已核对包内 License.txt。保留作者署名供追溯。仅提取动作数据，不分发源包、模型或材质。', '', '首次运行 python -B -X utf8 04-art/11-Animation/tools/export_motion.py --download。源包位于 .cache/motion，后续省略 --download 可离线重建。依赖 Python、NumPy 和 SciPy。']
    for prefix, (pack, digest, author, site) in PACKS.items():
        ids = [f'A{index:03}' for index, ref in enumerate(CLIPS, 1) if prefix + '.' in ref]
        ledger.extend(['', f'## {pack}', '', f'- 作者为 [{author}](https://{site})，按 CC0 1.0 贡献至公有领域。', f'- [镜像下载]({BASE}{pack}.zip)', f'- SHA-256 为 {digest}', '- 映射到 ' + '、'.join(ids)])
    ledger.extend(['', '## 逐通道来源', '', '以秒记录源时长。等间隔采样，局部四元数经球面插值后沿层级正向求解。输出相对绑定姿势的旋转向量、髋部位移与归一化肢端轨迹。双源组合从次源取躯干以上的旋转和肢端轨迹。', '', '| ID | 原始文件 | 动作 | 时长 | 帧数 |', '|---|---|---|---|---|'])
    binary = bytearray()
    for index, ref in enumerate(CLIPS, 1):
        sources = ref.split('+')
        duration, keys = sample(assets[sources[0]])
        for extra in sources[1:]:
            _, extra_keys = sample(assets[extra])
            extra_keys = np.column_stack([np.interp(np.linspace(0, 1, len(keys)), np.linspace(0, 1, len(axis)), axis) for axis in extra_keys.T])
            for start, end in [(6, 30), (45, 60)]:
                keys[:, start:end] = extra_keys[:, start:end]
        assert keys.shape[1] == 75 and np.isfinite(keys).all()
        binary.extend(struct.pack('<HH', len(keys), round(duration * 1000)))
        binary.extend(np.rint(keys.clip(-3.25, 3.25) * 10000).astype('<i2').tobytes())
        names = ' + '.join(assets[key][0].split('/')[-1] for key in sources)
        ledger.append(f'| A{index:03} | {names} | {ref} | {duration:.3f} | {len(keys)} |')
    (DATA / 'motion.bin').write_bytes(binary)
    (DATA / 'OPEN_SOURCE_MOTION_LICENSES.md').write_text(chr(10).join(ledger) + chr(10), encoding='utf-8', newline=chr(10))
    print(len(CLIPS), 'motions', len(binary), 'bytes', hashlib.sha256(binary).hexdigest())


if __name__ == '__main__':
    export()
