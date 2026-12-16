"""Shared browser and local server setup for Windvale checks."""
import base64, io, sys, json, os, tempfile, zipfile
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
root=here.parent/'docs/windvale'
q=json.loads((here/'quality.json').read_text())
ref=q['reference']
name='windvale-'+ref['version']
flags=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
       '--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-gpu-watchdog']
