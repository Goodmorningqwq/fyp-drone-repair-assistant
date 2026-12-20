"""Vercel entry point. It serves the same app as app.py."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent.parent))
from app import Handler

class handler(Handler):
    pass
