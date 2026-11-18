"""Command-line entry point. Usage: python pipeline.py [--no-figures] [--input PATH] [--output DIR]"""

import sys

from mindscope_analytics.pipeline import main

if __name__ == "__main__":
    sys.exit(main())
