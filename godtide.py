import argparse
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / '08-engineering/22-AssetPipeline/tools'))
from builder import execute

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Godtide build and verification CLI')
    parser.add_argument('command', choices=['index', 'check', 'preview', 'build', 'matrix', 'test'])
    parser.add_argument('--browser', action='store_true')
    args = parser.parse_args()
    execute(args.command, args.browser)
