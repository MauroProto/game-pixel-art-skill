"""Create a clean starting project with the shared engine."""
import argparse
import shutil
from pathlib import Path

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    dest = parser.parse_args().folder
    if dest.exists() and (not dest.is_dir() or any(dest.iterdir())):
        parser.error(f"Choose an empty directory. {dest} already contains files.")
    assets = Path(__file__).resolve().parents[1] / "assets"
    shutil.copytree(assets / "base", dest, dirs_exist_ok=True)
    shutil.copytree(assets / "engine", dest / "engine")
    print(f'Edit {dest}/game.js and preview with python -m http.server --bind 127.0.0.1 -d "{dest}"')
