"""Lets the study scripts find the app code and saved results."""
import sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
RESULTS=ROOT/'evaluation'/'results'
sys.path[:0]=[str(ROOT/'core'),str(ROOT/'tests')]
