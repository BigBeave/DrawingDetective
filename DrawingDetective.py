"""
Drawing Detective — Standalone Desktop Application
Pure Python stdlib — no external dependencies needed.
Starts a local HTTP server and opens the app in your default browser.
"""
import http.server
import socketserver
import threading
import webbrowser
import os
import sys
import socket
import signal
import time
import ctypes


def get_app_dir():
    """Get the directory where web app files are located."""
    if getattr(sys, 'frozen', False):
        # Running as compiled .exe
        base = sys._MEIPASS
    else:
        base = os.path.dirname(os.path.abspath(__file__))

    web_dir = os.path.join(base, 'web')
    if os.path.exists(web_dir):
        return web_dir
    return base


def find_free_port():
    """Find a free port on localhost."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(('127.0.0.1', 0))
        return s.getsockname()[1]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    """HTTP handler that suppresses console logging."""

    def log_message(self, format, *args):
        pass  # Silence all request logs

    def end_headers(self):
        # Add CORS and caching headers
        self.send_header('Cache-Control', 'no-cache')
        self.send_header('Access-Control-Allow-Origin', '*')
        super().end_headers()


def main():
    app_dir = get_app_dir()
    port = find_free_port()

    # Change to the web directory so the server serves the right files
    os.chdir(app_dir)

    # Create the HTTP server
    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', port), QuietHandler)

    # Start server in a daemon thread
    server_thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    server_thread.start()

    url = f'http://127.0.0.1:{port}/index.html'

    # Open in default browser
    webbrowser.open(url)

    # Show a small message box so the user knows the server is running
    # and can close it when done
    try:
        MB_OK = 0x00000000
        MB_ICONINFORMATION = 0x00000040
        MB_TOPMOST = 0x00040000
        # Brief pause to let browser open first
        time.sleep(2)
        ctypes.windll.user32.MessageBoxW(
            0,
            f"Drawing Detective is running!\n\n"
            f"Your browser should have opened to:\n{url}\n\n"
            f"Click OK to shut down the server when you're done.",
            "Drawing Detective",
            MB_OK | MB_ICONINFORMATION | MB_TOPMOST
        )
    except Exception:
        # Fallback: just wait for keyboard interrupt
        print(f"\nDrawing Detective is running at: {url}")
        print("Press Ctrl+C to stop the server.\n")
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            pass

    # Shutdown
    httpd.shutdown()


if __name__ == '__main__':
    main()
