import os
import math
import urllib.request
import time
from concurrent.futures import ThreadPoolExecutor

def deg2num(lat_deg, lon_deg, zoom):
    lat_rad = math.radians(lat_deg)
    n = 2.0 ** zoom
    xtile = int((lon_deg + 180.0) / 360.0 * n)
    ytile = int((1.0 - math.log(math.tan(lat_rad) + (1 / math.cos(lat_rad))) / math.pi) / 2.0 * n)
    return (xtile, ytile)

def download_tile(z, x, y, base_path):
    url = f"https://tile.openstreetmap.org/{z}/{x}/{y}.png"
    target_dir = os.path.join(base_path, str(z), str(x))
    os.makedirs(target_dir, exist_ok=True)
    target_file = os.path.join(target_dir, f"{y}.png")

    if os.path.exists(target_file):
        return

    headers = {
        'User-Agent': 'LaiyuanZHLD-OfflineMapDownloader/1.0 (Educational Use)'
    }

    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=10) as response:
            if response.status == 200:
                with open(target_file, 'wb') as f:
                    f.write(response.read())
                print(f"Downloaded {z}/{x}/{y}")
                # Small delay
                time.sleep(0.1)
            else:
                print(f"Failed to download {z}/{x}/{y}: Status {response.status}")
    except Exception as e:
        print(f"Error downloading {z}/{x}/{y}: {e}")

def main():
    # Bounding box for Laiyuan County
    lat_min, lat_max = 39.1, 39.6
    lon_min, lon_max = 114.2, 115.1

    # Range of zoom levels
    zoom_levels = range(10, 16)
    base_path = "server/data/map_tiles"

    tasks = []
    for z in zoom_levels:
        x_min, y_min = deg2num(lat_max, lon_min, z)
        x_max, y_max = deg2num(lat_min, lon_max, z)

        for x in range(x_min, x_max + 1):
            for y in range(y_min, y_max + 1):
                tasks.append((z, x, y))

    print(f"Total tiles to download: {len(tasks)}")

    with ThreadPoolExecutor(max_workers=4) as executor:
        for z, x, y in tasks:
            executor.submit(download_tile, z, x, y, base_path)

if __name__ == "__main__":
    main()
