import hashlib
import json
import re

LOCKS = {
    '03-world/08-Level/data/bridge-waves.json': '8f6fc8de7aa94ed5bc68282497757e1feee2ad24ecaaa4052c7e9cd42070a602',
    '02-gameplay/06-Balance/tests/sluice.cjs': 'ca3404a51c9c4ff52cbdcf01c947021451fa8b079701cef08f0e411221743549',
    '08-engineering/23-QA/data/baselines/sluice.json': '69b08a4f58704dea2d60e58e4757536c76a088a89fd99f39f679b6234dfddcbf',
}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def catalog(root, modules, write):
    def register(path, contents):
        if write:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(json.dumps(contents, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        if json.loads(path.read_text('utf-8')) != contents:
            raise ValueError(f'索引与文件不一致 {path}')

    for name, expected in LOCKS.items():
        if digest(root / name) != expected:
            raise ValueError(f'文件字节发生变化 {name}')
    inventory = []
    destinations = set()
    if len(set(modules)) != len(modules):
        raise ValueError('模块重复')
    for module in modules:
        metadata = json.loads((module / 'module.json').read_text('utf-8'))
        entry = module / metadata['entry']
        if not entry.resolve().is_relative_to(module) or not entry.is_file() or metadata['id'] != module.name[:2]:
            raise ValueError(f'请检查模块入口 {module}')
        records = []
        for source in sorted(module.rglob('*')):
            if source.is_symlink() or source.is_junction() or not source.resolve().is_relative_to(root):
                raise ValueError(f'请检查独立路径 {source}')
            if not source.is_file() or source.name == 'assets.json':
                continue
            relative = source.relative_to(module)
            if source.suffix in {'.js', '.cjs'}:
                for target in re.findall(r'''(?:from\s+|import\s+|require\()['"](\.[^'"]+)['"]''', source.read_text('utf-8')):
                    dependency = (source.parent / target).resolve()
                    if not dependency.is_relative_to(root) or not dependency.is_file():
                        raise ValueError(f'无法解析 {source} -> {target}')
            if relative.parts[0] not in {'assets', 'data'} and source.suffix != '.glb':
                continue
            if source.suffix == '.json':
                json.loads(source.read_text('utf-8'))
            if source.suffix in {'.mp3', '.png', '.jpg', '.webp', '.mp4', '.woff2'}:
                if relative in destinations:
                    raise ValueError(f'输出路径冲突 {relative}')
                destinations.add(relative)
            records.append({'path': source.relative_to(root).as_posix(), 'bytes': source.stat().st_size, 'sha256': digest(source)})
        register(module / 'assets.json', records)
        inventory.extend(records)
    register(root / '09-manifests/assets.json', inventory)
    print(f'PASS {len(modules)} modules, {len(inventory)} assets, {len(destinations)} media files')
