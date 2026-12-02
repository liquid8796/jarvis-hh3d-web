#!/usr/bin/env python3
"""Keep the two Jarvis web slot targets. Invoke under the backend deployment lock."""

import argparse
import os
from pathlib import Path
import re
import shutil


RELEASE = re.compile(r'[a-f0-9]{7,40}-[0-9]{6}')


def release_in_use(root):
    mountinfo = Path('/proc/self/mountinfo')
    if mountinfo.is_file():
        for line in mountinfo.read_text().splitlines():
            path = line.split()[4]
            yield Path(re.sub(r'\\([0-7]{3})', lambda match: chr(int(match[1], 8)), path))
    for process in Path('/proc').glob('[0-9]*'):
        try:
            for entry in (process / 'exe', process / 'cwd', process / 'root', *(process / 'fd').iterdir()):
                try:
                    yield Path(os.readlink(entry).removesuffix(' (deleted)'))
                except (FileNotFoundError, ProcessLookupError):
                    continue
            with (process / 'maps').open(errors='replace') as maps:
                for line in maps:
                    fields = line.split(maxsplit=5)
                    if len(fields) == 6 and fields[5].startswith(str(root) + '/'):
                        yield Path(fields[5].strip().removesuffix(' (deleted)'))
        except (FileNotFoundError, ProcessLookupError):
            continue


def prune(base, dry_run):
    root = base / 'releases'
    if root.is_symlink() or root.resolve(strict=True) != root:
        raise ValueError('Unexpected release root.')
    keep = set()
    for port in (3000, 3001):
        link = base / f'slot-{port}'
        if not link.is_symlink():
            raise ValueError(f'Missing slot symlink: {link}')
        active = link.resolve(strict=True)
        if active.parent != root or not RELEASE.fullmatch(active.name) or not active.is_dir():
            raise ValueError(f'Unexpected release for slot {port}: {active}')
        if not (active / '.next' / 'BUILD_ID').is_file():
            raise ValueError(f'Incomplete build for slot {port}: {active}')
        keep.add(active)
    if len(keep) != 2:
        raise ValueError('Both slots must have distinct release targets.')
    print('Retained: ' + ', '.join(path.name for path in sorted(keep)), flush=True)

    live = {path for path in release_in_use(root) if path.is_relative_to(root)}
    live.update(path.resolve() for path in base.iterdir() if path.is_symlink())
    for candidate in sorted(root.iterdir()):
        if (candidate in keep or not RELEASE.fullmatch(candidate.name)
                or candidate.is_symlink() or not candidate.is_dir()
                or not (candidate / '.next' / 'BUILD_ID').is_file()):
            continue
        if any(path.is_relative_to(candidate) for path in live):
            print(f'Skipped referenced release {candidate.name}', flush=True)
            continue
        if not dry_run:
            shutil.rmtree(candidate)
        print(f'{"Would prune" if dry_run else "Pruned"} backend release {candidate.name}', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dry-run', action='store_true')
    try:
        prune(Path('/opt/jarvis'), parser.parse_args().dry_run)
    except (OSError, ValueError) as error:
        parser.exit(1, f'Backend release retention refused or incomplete: {error}\n')
