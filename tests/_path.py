"""Lets the tests find the app code in core/."""
import sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
RESULTS=ROOT/'evaluation'/'results'
sys.path.insert(0,str(ROOT/'core'))
